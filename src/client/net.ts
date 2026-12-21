import type { Planet, ShipInput, Star } from "../shared/physics";
import type {ExplosionMessage, NetMessage, SnapshotMessage} from "../shared/messages";
import { makeInputMessage } from "../shared/messages";
import type { ModeId } from "../shared/modes";

export class Connection {
  private readonly socket: WebSocket;
  myId = "";
  myColor = 0xffffff;
  stars: Star[] = [];
  planets: Planet[] = [];                     // the room's map, from the welcome
  explosions: ExplosionMessage[] = [];        // new explosions, the scene takes them every frame
  latest: SnapshotMessage | null = null;      // only ever a snapshot
  result: "win" | "lose" | null = null;       // set once, never overwritten

  constructor(url: string, mode: ModeId) {
    this.socket = new WebSocket(url);
    this.socket.onopen = () => {
    this.socket.send(JSON.stringify({ tag: "join", mode: mode}));
    };
    this.socket.onmessage = (e) => {
      const msg: NetMessage = JSON.parse(e.data);
      switch (msg.tag) {
        case "welcome":
          this.myId = msg.id;
          this.myColor = msg.color;
          this.stars = msg.stars;
          this.planets = msg.planets;
          break;
        case "snapshot":
          if (this.latest !== null && this.latest.phase === "over" && msg.phase !== "over")
            this.result = null;
          this.latest = msg;
          break;
        case "explosion":
          this.explosions.push(msg);
          break;
        case "win":
          this.result = "win";
          break;
        case "lose":
          this.result = "lose";
          break;
      }
    };
  }

  // leaving the game: the server gets "close" and removes us from the room
  close() {
    this.socket.close();
  }

  sendInput(input: ShipInput) {
    if (this.socket.readyState !== WebSocket.OPEN) return;
    this.socket.send(JSON.stringify(makeInputMessage(input)));
  }
}