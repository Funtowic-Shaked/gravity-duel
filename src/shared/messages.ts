import { type Ship, type Bullet, type ShipInput, makeShip, makeInput, type Star, type Planet, type Nebula, type Asteroid, type Position} from "./physics";
import type { BotLevel, ModeId } from "./modes";
/*
isType
---------------------------------------------------------------
*/
export const isLoseMsg = (x: NetMessage): x is LoseMessage => x.tag === "lose";
export const isWinMsg = (x: NetMessage): x is WinMessage => x.tag === "win";
export const isSnapshotMsg = (x: NetMessage): x is SnapshotMessage => x.tag === "snapshot";


// seconds between two sonar pings. The sonar shows every player where the others are
export const SONAR_EVERY = 2.5;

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
  time: number;              // the room's clock in seconds: it says where the moving planets are
  players: Player[];         // everybody, the sonar needs them
  bullets: Bullet[];         // only the ones near your screen
  asteroids: Asteroid[];     // only the ones near your screen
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

export function makeSnapshot(time: number, players: Player[], bullets: Bullet[], asteroids: Asteroid[], phase: Phase, startsIn: number | null, skips: string[]): SnapshotMessage {
  return { tag: "snapshot", time, players, bullets, asteroids, phase, startsIn, skips};
}

// What a player's camera follows: their own ship, or a teammate who still flies after they lost.
// The server uses it too, to send only the things near that spot
export function watchedSpot(players: Player[], myId: string): Position {
  const me = players.find(p => p.id === myId);
  if (me === undefined) return { x: 0, y: 0 };
  if (me.lives > 0) return me.ship;
  return players.find(p => p.lives > 0 && p.ship.team === me.ship.team)?.ship ?? me.ship;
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