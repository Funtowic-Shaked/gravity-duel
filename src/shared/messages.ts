import { type Ship, type Bullet, type ShipInput, makeShip, makeInput, type Star, type Planet, type Nebula, type Asteroid} from "./physics";
import type { BotLevel, ModeId } from "./modes";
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
    dev?: boolean   // developer mode: a private room that starts with one player
  }

export interface Player {
  id: string;
  ship: Ship;
  color: number;
  input: ShipInput;
  lives: number;
  spawn: { x: number; y: number };   // where this player's ship starts: a station is drawn there
}
export interface WelcomeMessage {
  tag: "welcome";
  color: number;
  id: string;
  stars: Star[];
  planets: Planet[];   // this room's map, sent once like the stars
  nebulas: Nebula[];
}

export interface InputMessage {
  tag: "input";
  input: ShipInput
  cheat: boolean   // cheat mode. Not inside ShipInput, because that is sent to every player
}

// "I'm ready, start early": when every player in the room sent it, the round starts in 5 seconds
export interface SkipMessage {
  tag: "skip";
}

// fill one free seat in the waiting room with a computer player
export interface AddBotMessage {
  tag: "addBot";
  level: BotLevel;
}

export interface SnapshotMessage{
  tag: "snapshot";
  players: Player[];
  bullets: Bullet[];
  asteroids: Asteroid[];
  phase: Phase;
  startsIn: number | null;   // seconds until the round starts, null = not enough players yet
  skips: string[];           // ids of the players who pressed skip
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
    lives: 3,
    spawn: { x, y }
  };
}

export function makeSnapshot(players: Player[], bullets: Bullet[], asteroids: Asteroid[], phase: Phase, startsIn: number | null, skips: string[]): SnapshotMessage {
  return { tag: "snapshot", players, bullets, asteroids, phase, startsIn, skips};
}

export function makeInputMessage(input: ShipInput, cheat: boolean): InputMessage{
  return {tag: "input", input: input, cheat: cheat};
}

export function makeJoinMessage(mode: ModeId){
  return {tag: "join", mode: mode};
}

/*Types
---------------------------------------------------------------
*/
export type NetMessage = SnapshotMessage| InputMessage | WelcomeMessage| WinMessage| LoseMessage | JoinMessage | ExplosionMessage | SkipMessage | AddBotMessage;   // more message types will join later
export type Phase = "waiting" | "playing" | "over";