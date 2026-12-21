import { type Ship, type Bullet, type ShipInput, makeShip, makeInput, type Star, type Planet, type Asteroid} from "./physics";
import type { ModeId } from "./modes";
/*
isType
---------------------------------------------------------------
*/
export const isLoseMsg = (x: NetMessage): x is LoseMessage => x.tag === "lose";
export const isWinMsg = (x: NetMessage): x is WinMessage => x.tag === "win";
export const isSnapshotMsg = (x: NetMessage): x is SnapshotMessage => x.tag === "snapshot";


/*Interfaces
---------------------------------------------------------------
*/
export interface JoinMessage {
    tag: "join";
    mode: ModeId 
  }

export interface Player {
  id: string;
  ship: Ship;
  color: number;
  input: ShipInput;
  lives: number;
}
export interface WelcomeMessage {
  tag: "welcome";
  color: number;
  id: string;
  stars: Star[];
  planets: Planet[];   // this room's map, sent once like the stars
}

export interface InputMessage {
  tag: "input";
  input: ShipInput
}

export interface SnapshotMessage{
  tag: "snapshot";
  players: Player[];
  bullets: Bullet[];
  asteroids: Asteroid[];
  phase: Phase;
  startsIn: number | null;   // seconds until the round starts, null = not enough players yet
}
export interface LoseMessage { 
  tag: "lose"; 
}
export interface WinMessage  { 
  tag: "win"; 
}
// one-time event: something blew up at (x, y). size = radius of what exploded
export interface ExplosionMessage {
  tag: "explosion";
  x: number;
  y: number;
  size: number;
}


/*Makers
---------------------------------------------------------------
*/
export function makePlayer(id: string, color: number, x: number, y: number, team: number): Player {
  return {
    id,
    color,
    ship: makeShip(x, y, id, color, team),
    input: makeInput(),
    lives: 3
  };
}

export function makeSnapshot(players: Player[], bullets: Bullet[], asteroids: Asteroid[], phase: Phase, startsIn: number | null): SnapshotMessage {
  return { tag: "snapshot", players, bullets, asteroids, phase, startsIn};
}

export function makeInputMessage(input: ShipInput): InputMessage{
  return {tag: "input", input: input};
}

export function makeJoinMessage(mode: ModeId){
  return {tag: "join", mode: mode};
}

/*Types
---------------------------------------------------------------
*/
export type NetMessage = SnapshotMessage| InputMessage | WelcomeMessage| WinMessage| LoseMessage | JoinMessage | ExplosionMessage;   // more message types will join later
export type Phase = "waiting" | "playing" | "over";