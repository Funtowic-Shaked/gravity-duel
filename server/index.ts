import { WebSocketServer, WebSocket } from "ws";
import { updateShip, updateBullets, WORLD, findHit, makeShip } from "../src/shared/physics";
import type { Bullet, Planet } from "../src/shared/physics";
import type { NetMessage, Player, Phase } from "../src/shared/messages";
import { makePlayer, makeSnapshot } from "../src/shared/messages";

const freeColors = [0x35bb94, 0xff8a3d, 0xff4d6d, 0xffd166, 0x7f8cff, 0xc77dff];
const wss = new WebSocketServer({ port: 3000 });
const players = new Map<WebSocket, Player>();
let bullets: Bullet[] = [];
const planet: Planet = { posX: WORLD.width / 2, posY: WORLD.height / 2 };
const TICK_RATE = 60;
let tickCount = 0;
let over = 0;
let phase: Phase = "waiting";



setInterval(() => {
    const seconds = 1 / TICK_RATE;
    if (phase === "waiting" && players.size >= 2) {
        phase = "playing";
    }
    if (phase === "playing") {
        for (const player of players.values()) {
            if (player.lives > 0) {
                updateShip(seconds, player.ship, bullets, player.input, planet);
                player.input.fire = false;                       // fire once per press
            }
        }
        bullets = updateBullets(seconds, planet, bullets); // ONCE per tick, outside the loop
        const justDied: Player[] = [];
        const players_ = [...players.values()];
        bullets = bullets.filter(bullet => {
            const hit = findHit(bullet, players_);
            if (hit === undefined) return true;   // no hit → keep the bullet
            hit.lives--; // hit → remove the bullet
            if (hit.lives <= 0) justDied.push(hit);
            return false;
        });
        for (const [socket, p] of players) {
            if (justDied.includes(p)) {
                socket.send(JSON.stringify({ tag: "lose" }));
            }
        }
        const alive = [...players.values()].filter(p => p.lives > 0);
        if (phase === "playing" && alive.length === 1) {
            for (const [socket, p] of players) {
                if(alive[0].id === p.id){
                    socket.send(JSON.stringify({ tag: "win" }));
                }
            }
            phase = "over";
            over = tickCount;
        }
    }
    if (phase === "over" && tickCount - over >= 3 * TICK_RATE) {
        phase = "waiting";
        over = 0;
        for (const player of players.values()) {
            const a = Math.random() * Math.PI * 2;
            player.ship = makeShip(WORLD.width / 2 + Math.cos(a) * 160
                , WORLD.height / 2 + Math.sin(a) * 160
                , player.id);
            player.lives = 3;

        }
        bullets = [];
    }
    if (tickCount % 3 === 0) {                         // 20 snapshots/sec
        const snapshot = JSON.stringify(makeSnapshot([...players.values()], bullets, phase));
        for (const client of wss.clients) client.send(snapshot);
    }
    tickCount++;
}, 1000 / TICK_RATE);


wss.on("connection", (socket) => {
    const color = freeColors.shift() ?? 0xffffff;
    const a = Math.random() * Math.PI * 2;                // random direction
    const x = WORLD.width / 2 + Math.cos(a) * 160;        // 160 px from the planet's centre
    const y = WORLD.height / 2 + Math.sin(a) * 160;
    const player = makePlayer(crypto.randomUUID(), color, x, y);   // the SERVER creates the player and id
    players.set(socket, player);
    socket.send(JSON.stringify({ tag: "welcome", id: player.id, color }));
    console.log("player connected", player.id);

    socket.on("message", (data) => {
        const msg: NetMessage = JSON.parse(data.toString());
        if (msg.tag === "input") {
            // keep a pending fire until the tick uses it
            player.input = { ...msg.input, fire: player.input.fire || msg.input.fire };
        }
        // no relaying anymore: everyone gets the snapshot instead
    });

    socket.on("close", () => {
        console.log("player left", player.id);
        players.delete(socket);                    // gone from the next snapshot automatically
        if (color !== 0xffffff) freeColors.push(color);
    });
});