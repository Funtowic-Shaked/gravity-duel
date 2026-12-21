import { WebSocketServer} from "ws";
import { WORLD, PLANET_RADIUS } from "../src/shared/physics";
import {makePlanet, fillStars} from "./maps.ts"; 
import { Room } from "./room.ts";
import type { NetMessage } from "../src/shared/messages.ts";
const PALETTE = [0x35bb94, 0xff8a3d, 0xff4d6d, 0xffd166, 0x7f8cff, 0xc77dff];
const PORT = Number(process.env.PORT ?? 3000);
const wss = new WebSocketServer({ port: PORT });
const planets = [makePlanet(WORLD.width / 2, WORLD.height / 2, PLANET_RADIUS)];

// rooms are opened on demand when someone joins a mode, and removed when they empty out
let rooms: Room[] = [];

setInterval(() => {
    for (const room of rooms) room.tick();
    rooms = rooms.filter(r => !r.isEmpty());   // everyone left -> drop the room
}, 1000 / Room.TICK_RATE);

wss.on("connection", (socket) => {
    let room: Room | undefined;          // 1. no room yet

    socket.on("message", (data) => {
        const text = data.toString();

        if (room !== undefined) {        // 2. already in a room → normal input
            room.handleMessage(socket, text);
            return;
        }

        // 3. no room yet → the only message we accept is "join"
        let msg: NetMessage;
        try { msg = JSON.parse(text); } catch { return; }
        if (msg.tag !== "join") return;

        // 4. find an open room for this mode, or open a new one
        room = rooms.find(r => r.canJoin(msg.mode));
        if (room === undefined) {
            room = new Room(fillStars(), planets, [...PALETTE], msg.mode);
            rooms.push(room);
        }
        room.addPlayer(socket);
    });

    socket.on("close", () => room?.removePlayer(socket));
});