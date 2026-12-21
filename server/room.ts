import type { Bullet, Planet, Star } from "../src/shared/physics";
import { WORLD, updateShip, updateBullets, findHit, makeShip } from "../src/shared/physics";
import { type Player, makePlayer, makeSnapshot } from "../src/shared/messages";
import type { Phase, NetMessage } from "../src/shared/messages";
import { clamp } from "./validate";
import type {ModeId} from "../src/shared/modes.ts";
import {MODES} from "../src/shared/modes.ts";
import WebSocket from "ws"

const TEAM_COLORS = [0x4da6ff, 0xff4d6d];   // 2v2: blue team, red team
const SPAWN_DISTANCE = 160;                  // px from the planet's centre

export class Room {
    
    readonly mode: ModeId;
    static readonly TICK_RATE = 60;
    private tickCount = 0;
    private over = 0;
    private freeColors: number[];
    private players = new Map<WebSocket, Player>();
    private bullets: Bullet[] = [];
    private stars: Star[];
    private planets: Planet[];
    private phase: Phase = "waiting";


    constructor(stars: Star[], planets: Planet[], freeColors: number[], mode: ModeId) {
        this.freeColors = freeColors;
        this.stars = stars
        this.planets = planets;
        this.mode = mode;
    }
    addPlayer(socket: WebSocket) {
        const team = this.pickTeam();
        // 2v2: one colour per team so you can tell friend from enemy, otherwise one colour per player
        const color = MODES[this.mode].teams ? TEAM_COLORS[team] : (this.freeColors.shift() ?? 0xffffff);
        const spawn = this.spawnPoint(this.players.size);
        const player = makePlayer(crypto.randomUUID(), color, spawn.x, spawn.y, team);   // the SERVER creates the player and id
        this.players.set(socket, player);
        socket.send(JSON.stringify({ tag: "welcome", id: player.id, color, stars: this.stars }));
        console.log("player connected", player.id);
    }
    removePlayer(socket: WebSocket) {
        const player = this.players.get(socket);
        if (player !== undefined) {
            console.log("player left", player.id);                    // gone from the next snapshot automatically
            if (!MODES[this.mode].teams && player.color !== 0xffffff) this.freeColors.push(player.color);
        }
        this.players.delete(socket);
    }

    broadcast(msg: NetMessage) {
        const text = JSON.stringify(msg);
        for (const socket of this.players.keys()) {
            socket.send(text);
        }
    }

    tick() {
        const seconds = 1 / Room.TICK_RATE;
        if (this.phase === "waiting" && this.isFull()) {
            this.phase = "playing";
        }
        if (this.phase === "playing") {
            for (const player of this.players.values()) {
                if (player.lives > 0) {
                    updateShip(seconds, player.ship, this.bullets, player.input, this.planets);
                    player.input.fire = false;                       // fire once per press
                }
            }
            this.bullets = updateBullets(seconds, this.planets, this.bullets); // ONCE per tick, outside the loop
            const justDied: Player[] = [];
            const players_ = [...this.players.values()];
            this.bullets = this.bullets.filter(bullet => {
                const hit = findHit(bullet, players_);
                if (hit === undefined) return true;   // no hit → keep the bullet
                hit.lives--; // hit → remove the bullet
                if (hit.lives <= 0) justDied.push(hit);
                return false;
            });
            // a team is out when none of its ships has lives left -> everyone on it lost
            const teamAlive = (team: number) => players_.some(p => p.ship.team === team && p.lives > 0);
            const outTeams = new Set(justDied.map(p => p.ship.team).filter(t => !teamAlive(t)));
            for (const [socket, p] of this.players) {
                if (outTeams.has(p.ship.team)) {
                    socket.send(JSON.stringify({ tag: "lose" }));
                }
            }
            // one team left (or none, if the last ships died together) -> round over
            const aliveTeams = new Set(players_.filter(p => p.lives > 0).map(p => p.ship.team));
            if (aliveTeams.size <= 1) {
                const winner = [...aliveTeams][0];   // undefined when nobody survived
                for (const [socket, p] of this.players) {
                    if (p.ship.team === winner) {
                        socket.send(JSON.stringify({ tag: "win" }));   // dead teammates win too
                    }
                }
                this.phase = "over";
                this.over = this.tickCount;
            }
        }
        if (this.phase === "over" && this.tickCount - this.over >= 3 * Room.TICK_RATE) {
            this.phase = "waiting";
            this.over = 0;
            let slot = 0;
            for (const player of this.players.values()) {
                const spawn = this.spawnPoint(slot++);
                player.ship = makeShip(spawn.x, spawn.y, player.id, player.color, player.ship.team);   // same team next round
                player.lives = 3;

            }
            this.bullets = [];
        }
        if (this.tickCount % 3 === 0) {                         // 20 snapshots/sec
            const snapshot = JSON.stringify(makeSnapshot([...this.players.values()], this.bullets, this.phase));
            for (const socket of this.players.keys()) {
                socket.send(snapshot);
            }
        }
        this.tickCount++;
    }
    handleMessage(socket: WebSocket, data: string) {
        try {
            const player = this.players.get(socket);
            if (player === undefined) return;
            const msg: NetMessage = JSON.parse(data);
            if (msg.tag === "input") {
                // keep a pending fire until the tick uses it
                const strafe = clamp(msg.input.strafe);
                const turn = clamp(msg.input.turn);
                player.input = { turn: turn, thrust: msg.input.thrust === true, reverse: msg.input.reverse === true, strafe: strafe, fire: player.input.fire || msg.input.fire === true };
            }
        } catch {
            return;
        }
    }

    isEmpty(): boolean {
        return this.players.size === 0;
    }

    isFull(): boolean {
        return this.players.size >= MODES[this.mode].size;
    }

    canJoin(mode: ModeId): boolean{
        return this.phase === "waiting" && this.mode === mode && !this.isFull();
    }

    // 2v2: fill team 0 up to half the room, then team 1. Other modes: every player is a team of one
    private pickTeam(): number {
        const used = [...this.players.values()].map(p => p.ship.team);
        if (MODES[this.mode].teams) {
            const half = MODES[this.mode].size / 2;
            return used.filter(t => t === 0).length < half ? 0 : 1;
        }
        let team = 0;
        while (used.includes(team)) team++;   // smallest free number
        return team;
    }

    // spread the ships evenly around the planet by slot number, slot 0 on top
    private spawnPoint(slot: number): { x: number; y: number } {
        const a = (slot / MODES[this.mode].size) * Math.PI * 2 - Math.PI / 2;
        return { x: WORLD.width / 2 + Math.cos(a) * SPAWN_DISTANCE, y: WORLD.height / 2 + Math.sin(a) * SPAWN_DISTANCE };
    }
}
