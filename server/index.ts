import { WebSocketServer, WebSocket } from "ws";
import { updateShip, updateBullets, WORLD, findHit } from "../src/shared/physics";
import type { Bullet, Planet } from "../src/shared/physics";
import type { NetMessage, Player } from "../src/shared/messages";
import { makePlayer, makeSnapshot } from "../src/shared/messages";

const freeColors = [0x35bb94, 0xff8a3d, 0xff4d6d, 0xffd166, 0x7f8cff, 0xc77dff];
const wss = new WebSocketServer({ port: 3000 });
const players = new Map<WebSocket, Player>();
let bullets: Bullet[] = [];
const planet: Planet = { posX: WORLD.width / 2, posY: WORLD.height / 2 };
const TICK_RATE = 60;
let tickCount = 0;
let someOneLost = false;
let gameOver = false;

setInterval(() => {
    const seconds = 1 / TICK_RATE;
    for (const player of players.values()) {
        updateShip(seconds, player.ship, bullets, player.input, planet);
        player.input.fire = false;                       // fire once per press
    }
    bullets = updateBullets(seconds, planet, bullets); // ONCE per tick, outside the loop
    const players_ = [...players.values()];
    bullets = bullets.filter(bullet => {
    const hit = findHit(bullet, players_);
    if (hit === undefined) return true;   // no hit → keep the bullet
    hit.lives--;
    return false;                         // hit → remove the bullet
    });
    for (const [socket, p] of players) {
        if (p.lives <= 0){
            socket.send(JSON.stringify({ tag: "lose" }));
            console.log("left")
            players.delete(socket);
            console.log(players.size)
            someOneLost = true;
        }
    }
    console.log(gameOver);
    if(players.size === 1 && someOneLost && !gameOver){
        [...players.keys()][0].send(JSON.stringify({ tag: "win" }));
        gameOver = true;
        
    }
    
            
    if (tickCount % 3 === 0) {                         // 20 snapshots/sec
        const snapshot = JSON.stringify(makeSnapshot([...players.values()], bullets));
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
        if(players.size === 0) gameOver = false;
        if (color !== 0xffffff) freeColors.push(color);
    });
});