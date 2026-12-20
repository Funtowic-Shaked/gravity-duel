import type { ShipInput, Star } from "../shared/physics";
import type {NetMessage, SnapshotMessage} from "../shared/messages";
import { makeInputMessage } from "../shared/messages";

export class Connection {
  private readonly socket: WebSocket;
  myId = "";
  myColor = 0xffffff;
  stars: Star[] = [];
  latest: SnapshotMessage | null = null;      // only ever a snapshot
  result: "win" | "lose" | null = null;       // set once, never overwritten

  constructor(url: string) {
    this.socket = new WebSocket(url);
    this.socket.onmessage = (e) => {
      const msg: NetMessage = JSON.parse(e.data);
      switch (msg.tag) {
        case "welcome":
          this.myId = msg.id;
          this.myColor = msg.color;
          this.stars = msg.stars;
          break;
        case "snapshot":
          if (this.latest !== null && this.latest.phase === "over" && msg.phase !== "over")
            this.result = null;
          this.latest = msg;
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

  sendInput(input: ShipInput) {
    if (this.socket.readyState !== WebSocket.OPEN) return;
    this.socket.send(JSON.stringify(makeInputMessage(input)));
  }
}