import type { Asteroid, Bullet, Planet, Position, Star } from "../src/shared/physics";
import { updateShip, updateBullets, findHit, makeShip, updateAsteroids, contactWithPlanet, gravityToPlanet, distance, inView, placeAt, SHIP_BACK } from "../src/shared/physics";
import { randomAsteroid, ASTEROIDS } from "./asteroids";
import { Bot } from "./bots";
import type { GameMap } from "./mapList";
import { startAngle, startSpots } from "./largeMapList";
import { type Player, makePlayer, makeSnapshot, watchedSpot } from "../src/shared/messages";
import type { Phase, NetMessage } from "../src/shared/messages";
import { clamp } from "./validate";
import type {BotLevel, ModeId} from "../src/shared/modes.ts";
import {BOT_LEVELS, MODES} from "../src/shared/modes.ts";
import WebSocket from "ws"

const TEAM_COLORS = [0x4da6ff, 0xff4d6d];   // Teams: blue team, red team
const START_DELAY = 30;                      // FFA/Teams: seconds the player count must stay the same before starting
const SKIP_DELAY = 5;                        // seconds until the start once every player pressed skip
const NEARBY = 300;                          // px around a player's screen: things in there are sent too, they may fly in

export class Room {
    
    readonly mode: ModeId;
    readonly dev: boolean;   // developer mode: private room, starts with one player
    static readonly TICK_RATE = 60;
    private tickCount = 0;
    private countSince = 0;   // tick when the number of players last changed
    private skips = new Set<string>();         // ids of the players who pressed skip
    private skippedAt: number | null = null;   // tick when the last player pressed skip, null = not everyone has
    private cheaters = new Set<string>();      // ids of the players in cheat mode: their shots always hit
    private freeColors: number[];
    private players = new Map<WebSocket, Player>();   // the real people
    private bots: Bot[] = [];                         // computer players, they have no socket
    private bullets: Bullet[] = [];
    private asteroids: Asteroid[] = [];
    private nextAsteroid = 2 * Room.TICK_RATE;   // tick when the next asteroid flies in
    private stars: Star[];
    private map: GameMap;
    private planets: Planet[];                 // where the map's planets are right now
    private phase: Phase = "waiting";


    constructor(stars: Star[], map: GameMap, freeColors: number[], mode: ModeId, dev = false) {
        this.freeColors = freeColors;
        this.stars = stars
        this.map = map;
        this.planets = map.planets;
        this.mode = mode;
        this.dev = dev;
    }
    // everybody with a ship: the people first, then the bots
    private everyone(): Player[] {
        return [...this.players.values(), ...this.bots.map(b => b.player)];
    }

    // the SERVER creates every player: team, colour, start spot and id
    private newPlayer(): Player {
        const team = this.pickTeam();
        // Teams: one colour per team so you can tell friend from enemy, otherwise one colour per player
        const color = MODES[this.mode].teams ? TEAM_COLORS[team] : (this.freeColors.shift() ?? 0xffffff);
        const total = MODES[this.mode].size;
        const spot = startSpots(this.map, total)[this.everyone().length % total];
        const player = makePlayer(crypto.randomUUID(), color, spot.x, spot.y, team);
        player.ship.angle = startAngle(spot);
        return player;
    }

    // fill one free seat with a bot, only before the round starts
    private addBot(level: BotLevel) {
        if (this.phase !== "waiting" || this.dev || this.isFull()) return;
        const bot = new Bot(this.newPlayer(), level);
        this.bots.push(bot);
        this.skips.add(bot.player.id);      // bots are always ready
        this.countSince = this.tickCount;   // count changed -> the 30s start timer restarts
    }

    addPlayer(socket: WebSocket) {
        const player = this.newPlayer();
        this.players.set(socket, player);
        this.countSince = this.tickCount;   // count changed -> the 30s start timer restarts
        this.updateSkip();                  // the new player hasn't pressed skip yet
        socket.send(JSON.stringify({ tag: "welcome", id: player.id, color: player.color, stars: this.stars, planets: this.map.planets, nebulas: this.map.nebulas }));
        console.log("player connected", player.id);
    }
    removePlayer(socket: WebSocket) {
        const player = this.players.get(socket);
        if (player !== undefined) {
            console.log("player left", player.id);                    // gone from the next snapshot automatically
            this.skips.delete(player.id);
            this.cheaters.delete(player.id);
            if (!MODES[this.mode].teams && player.color !== 0xffffff) this.freeColors.push(player.color);
        }
        this.players.delete(socket);
        this.countSince = this.tickCount;
        this.updateSkip();                  // maybe everyone who is left already pressed skip
    }

    // call after a join, a leave or a new skip: if every player pressed skip, the 5s countdown starts now
    private updateSkip() {
        const everyone = [...this.players.values()].every(p => this.skips.has(p.id));
        this.skippedAt = everyone ? this.tickCount : null;
    }

    tick() {
        const seconds = 1 / Room.TICK_RATE;
        if (this.phase === "waiting" && this.startsIn() === 0) {
            this.startRound();
        }
        this.planets = placeAt(this.map.planets, this.time());
        this.tickAsteroids(seconds);   // asteroids fly in every phase, so the waiting screen is alive too
        if (this.phase === "playing") {
            const cheatShots: Player[] = [];   // cheaters who fired in this tick
            for (const bot of this.bots) {
                if (bot.player.lives > 0) bot.think(seconds, { players: this.everyone(), asteroids: this.asteroids, planets: this.planets });
            }
            for (const player of this.everyone()) {
                if (player.lives > 0) {
                    if (player.input.fire && this.cheaters.has(player.id)) {
                        cheatShots.push(player);
                        player.input.fire = false;                   // no normal bullet for this shot
                    }
                    updateShip(seconds, player.ship, this.bullets, player.input, this.planets);
                    player.input.fire = false;                       // fire once per press
                }
            }
            this.bullets = updateBullets(seconds, this.planets, this.bullets); // ONCE per tick, outside the loop
            const justDied: Player[] = [];
            const players_ = this.everyone();
            this.bullets = this.bullets.filter(bullet => {
                const hit = findHit(bullet, players_);
                if (hit === undefined) return true;   // no hit → keep the bullet
                hit.lives--; // hit → remove the bullet
                if (hit.lives <= 0) justDied.push(hit);
                return false;
            });
            for (const shooter of cheatShots) this.cheatHit(shooter, players_, justDied);
            this.asteroidHits(players_, justDied);
            // a team is out when none of its ships has lives left -> everyone on it lost
            const teamAlive = (team: number) => players_.some(p => p.ship.team === team && p.lives > 0);
            const outTeams = new Set(justDied.map(p => p.ship.team).filter(t => !teamAlive(t)));
            for (const [socket, p] of this.players) {
                if (outTeams.has(p.ship.team)) {
                    socket.send(JSON.stringify({ tag: "lose" }));
                }
            }
            // one team left (or none, if the last ships died together) -> round over.
            // developer mode has only one team from the start, so there the round ends when nobody is left
            const aliveTeams = new Set(players_.filter(p => p.lives > 0).map(p => p.ship.team));
            if (aliveTeams.size <= (this.dev ? 0 : 1)) {
                const winner = [...aliveTeams][0];   // undefined when nobody survived
                for (const [socket, p] of this.players) {
                    if (p.ship.team === winner) {
                        socket.send(JSON.stringify({ tag: "win" }));   // dead teammates win too
                    }
                }
                this.phase = "over";   // the room is finished: it never restarts, players go back to the menu and it empties out
            }
        }
        if (this.tickCount % 3 === 0) {                         // 20 snapshots/sec
            const everyone = this.everyone();
            const startsIn = this.phase === "waiting" ? this.startsIn() : null;
            for (const [socket, player] of this.players) {
                // the map is big, so everyone gets only the bullets and asteroids near their own screen
                const spot = watchedSpot(everyone, player.id);
                const near = (thing: Position) => inView(spot, thing, NEARBY);
                socket.send(JSON.stringify(makeSnapshot(this.time(), everyone, this.bullets.filter(near), this.asteroids.filter(near), this.phase, startsIn, [...this.skips])));
            }
        }
        this.tickCount++;
    }
    // seconds since the room opened
    private time(): number {
        return this.tickCount / Room.TICK_RATE;
    }

    // spawn new asteroids, move them, and blow up the ones that hit a planet
    private tickAsteroids(seconds: number) {
        if (this.tickCount >= this.nextAsteroid) {
            const rock = this.asteroids.length < ASTEROIDS.max ? randomAsteroid(this.planets, this.everyone().map(p => p.ship)) : undefined;
            if (rock !== undefined) this.asteroids.push(rock);
            const wait = ASTEROIDS.every.start + Math.random() * (ASTEROIDS.every.end - ASTEROIDS.every.start);
            this.nextAsteroid = this.tickCount + Math.round(wait * Room.TICK_RATE);
        }
        updateAsteroids(seconds, this.planets, this.asteroids);
        this.asteroids = this.asteroids.filter(a => {
            if (this.planets.some(p => contactWithPlanet(a, gravityToPlanet(a, p)))) {
                this.explode(a.x, a.y, a.radius);   // crashed into a planet
                return false;
            }
            return true;
        });
    }

    // while playing: bullets break asteroids, and an asteroid that hits a ship costs it a life
    private asteroidHits(players: Player[], justDied: Player[]) {
        this.asteroids = this.asteroids.filter(a => {
            const bullet = this.bullets.find(b => distance(a, b) < a.radius);
            if (bullet !== undefined) {
                this.bullets = this.bullets.filter(b => b !== bullet);
                this.explode(a.x, a.y, a.radius * 0.7);
                return false;
            }
            const ship = players.find(p => p.lives > 0 && distance(p.ship, a) < a.radius + SHIP_BACK);
            if (ship !== undefined) {
                ship.lives--;
                if (ship.lives <= 0) justDied.push(ship);
                this.explode(a.x, a.y, a.radius);
                return false;
            }
            return true;
        });
    }

    // cheat mode: the shot hits the nearest enemy at once, wherever they are
    private cheatHit(shooter: Player, players: Player[], justDied: Player[]) {
        const enemies = players.filter(p => p.lives > 0 && p.ship.team !== shooter.ship.team);
        if (enemies.length === 0) return;
        const target = enemies.reduce((a, b) => distance(a.ship, shooter.ship) <= distance(b.ship, shooter.ship) ? a : b);
        target.lives--;
        if (target.lives <= 0) justDied.push(target);
        this.explode(target.ship.x, target.ship.y, 12);
    }

    // an explosion is an EVENT (like win/lose): sent once to everyone who can see it, the clients play the effect
    private explode(x: number, y: number, size: number) {
        const text = JSON.stringify({ tag: "explosion", x, y, size });
        const everyone = this.everyone();
        for (const [socket, player] of this.players) {
            if (inView(watchedSpot(everyone, player.id), { x, y }, size)) socket.send(text);
        }
    }

    handleMessage(socket: WebSocket, data: string) {
        try {
            const player = this.players.get(socket);
            if (player === undefined) return;
            const msg: NetMessage = JSON.parse(data);
            if (msg.tag === "input") {
                if (msg.cheat === true) this.cheaters.add(player.id);
                else this.cheaters.delete(player.id);
                // keep a pending fire until the tick uses it
                const strafe = clamp(msg.input.strafe);
                const turn = clamp(msg.input.turn);
                player.input = { turn: turn, thrust: msg.input.thrust === true, reverse: msg.input.reverse === true, strafe: strafe, fire: player.input.fire || msg.input.fire === true };
            }
            if (msg.tag === "addBot" && Object.hasOwn(BOT_LEVELS, msg.level)) this.addBot(msg.level);   // never trust the client: only a level we know
            // skip counts once per player, and only while a countdown is running (enough players are here)
            if (msg.tag === "skip" && this.phase === "waiting" && this.startsIn() !== null && !this.skips.has(player.id)) {
                this.skips.add(player.id);
                this.updateSkip();
            }
        } catch {
            return;
        }
    }

    isEmpty(): boolean {
        return this.players.size === 0;   // bots don't count: without people the room closes
    }

    isFull(): boolean {
        return this.everyone().length >= MODES[this.mode].size;
    }

    canJoin(mode: ModeId): boolean{
        return !this.dev && this.phase === "waiting" && this.mode === mode && !this.isFull();
    }

    // seconds until the round can start: 0 = start now, null = can't start with this many players
    private startsIn(): number | null {
        const mode = MODES[this.mode];
        if (this.dev || this.isFull()) return 0;   // developer mode never waits for more players
        const count = this.everyone().length;
        if (count < mode.min) return null;
        if (mode.teams && count % 2 !== 0) return null;   // Teams needs an even count
        const waited = (this.tickCount - this.countSince) / Room.TICK_RATE;
        const countdown = START_DELAY - waited;
        if (this.skippedAt === null) return Math.max(0, countdown);
        const skipCountdown = SKIP_DELAY - (this.tickCount - this.skippedAt) / Room.TICK_RATE;
        return Math.max(0, Math.min(countdown, skipCountdown));   // skipping never makes the wait longer
    }

    private startRound() {
        this.phase = "playing";
        this.bullets = [];
        const players = this.everyone();
        if (MODES[this.mode].teams) {
            // people may have left while waiting, so split evenly now: keep blue players first, first half -> blue
            players.sort((a, b) => a.ship.team - b.ship.team);
            players.forEach((p, i) => {
                const team = i < players.length / 2 ? 0 : 1;
                p.color = TEAM_COLORS[team];
                p.ship.team = team;
                p.ship.color = p.color;
            });
        }
        // spread everyone around the map for the number of players actually here. No start spot is perfectly fair,
        // so every round starts at another slot. Teams only swap sides, so teammates stay together
        const spots = startSpots(this.map, players.length);
        const shift = MODES[this.mode].teams ? Math.floor(Math.random() * 2) * players.length / 2 : Math.floor(Math.random() * players.length);
        players.forEach((p, i) => {
            const spawn = spots[(i + shift) % players.length];
            p.ship = makeShip(spawn.x, spawn.y, p.id, p.color, p.ship.team);
            p.ship.angle = startAngle(spawn);   // facing the middle of the map
            p.spawn = spawn;   // the station moves with the start spot
            p.lives = 3;
        });
    }

    // Teams: join the smaller team. Other modes: every player is a team of one
    private pickTeam(): number {
        const used = this.everyone().map(p => p.ship.team);
        if (MODES[this.mode].teams) {
            const blue = used.filter(t => t === 0).length;
            return blue <= used.length - blue ? 0 : 1;
        }
        let team = 0;
        while (used.includes(team)) team++;   // smallest free number
        return team;
    }
}
