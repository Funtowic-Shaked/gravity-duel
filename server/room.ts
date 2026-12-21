import type { Bullet, Planet, Star } from "../src/shared/physics";
import { WORLD, updateShip, updateBullets, findHit, makeShip } from "../src/shared/physics";
import { type Player, makePlayer, makeSnapshot } from "../src/shared/messages";
import type { Phase, NetMessage } from "../src/shared/messages";
import { clamp } from "./validate";
import type {ModeId} from "../src/shared/modes.ts";
import {MODES} from "../src/shared/modes.ts";
import WebSocket from "ws"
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
        const color = this.freeColors.shift() ?? 0xffffff;
        const a = Math.random() * Math.PI * 2;                // random direction
        const x = WORLD.width / 2 + Math.cos(a) * 160;        // 160 px from the planet's centre
        const y = WORLD.height / 2 + Math.sin(a) * 160;
        const player = makePlayer(crypto.randomUUID(), color, x, y);   // the SERVER creates the player and id
        this.players.set(socket, player);
        socket.send(JSON.stringify({ tag: "welcome", id: player.id, color, stars: this.stars }));
        console.log("player connected", player.id);
    }
    removePlayer(socket: WebSocket) {
        const player = this.players.get(socket);
        if (player !== undefined) {
            console.log("player left", player.id);                    // gone from the next snapshot automatically
            if (player.color !== 0xffffff) this.freeColors.push(player.color);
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
            for (const [socket, p] of this.players) {
                if (justDied.includes(p)) {
                    socket.send(JSON.stringify({ tag: "lose" }));
                }
            }
            const alive = [...this.players.values()].filter(p => p.lives > 0);
            if (this.phase === "playing" && alive.length === 1) {
                for (const [socket, p] of this.players) {
                    if (alive[0].id === p.id) {
                        socket.send(JSON.stringify({ tag: "win" }));
                    }
                }
                this.phase = "over";
                this.over = this.tickCount;
            }
        }
        if (this.phase === "over" && this.tickCount - this.over >= 3 * Room.TICK_RATE) {
            this.phase = "waiting";
            this.over = 0;
            for (const player of this.players.values()) {
                const a = Math.random() * Math.PI * 2;
                player.ship = makeShip(WORLD.width / 2 + Math.cos(a) * 160
                    , WORLD.height / 2 + Math.sin(a) * 160
                    , player.id, player.color);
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
}
