import { WebSocketServer } from "ws";

const wss = new WebSocketServer({ port: 3000 });

wss.on("connection", (socket) => {
    console.log("player connected")
    socket.on("message", (data) => { wss.clients.forEach(client => {
        if (client !== socket) client.send(data.toString()); }); console.log(data.toString());});
    socket.on("close", () => { console.log("left")});
});

