import type { Ship } from "./physics";

// src/shared/messages.ts
export interface Player {
  id: string;
  ship: Ship;
}

export interface StateMessage {
  tag: "state";
  player: Player;   // reuse it here too
}

export function makeStateMessage(player: Player): StateMessage {
  return { tag: "state", player };
}

export type NetMessage = StateMessage;   // more message types will join later