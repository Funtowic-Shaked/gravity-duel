import { WebSocketServer} from "ws";
import { WORLD, PLANET_RADIUS } from "../src/shared/physics";
import {makePlanet, fillStars} from "./maps.ts"; 

import { Room } from "./room.ts";

const PALETTE = [0x35bb94, 0xff8a3d, 0xff4d6d, 0xffd166, 0x7f8cff, 0xc77dff];
const PORT = Number(process.env.PORT ?? 3000);
const wss = new WebSocketServer({ port: PORT });
const planets = [makePlanet(WORLD.width / 2, WORLD.height / 2, PLANET_RADIUS)];
const rooms: Room[] = [new Room(fillStars(), planets, [...PALETTE])];

setInterval(() => { for (const room of rooms) room.tick(); }, 1000 / Room.TICK_RATE);

wss.on("connection", (socket) => {
    const room = rooms[0];   // later: pick a room by game mode
    room.addPlayer(socket);
    socket.on("message", (data) => room.handleMessage(socket, data.toString()));
    socket.on("close", () => room.removePlayer(socket));
});