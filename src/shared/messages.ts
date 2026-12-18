import { type Ship, type Bullet, type ShipInput, makeShip, makeInput} from "./physics";


/*Interfaces
---------------------------------------------------------------
*/
export interface Player {
  id: string;
  ship: Ship;
  color: number;
  input: ShipInput;
}
export interface WelcomeMessage {
  tag: "welcome";
  color: number;
  id: string;
}

export interface InputMessage {
  tag: "input";
  input: ShipInput
}

export interface SnapshotMessage{
  tag: "snapshot";
  players: Player[];
  bullets: Bullet[];
}


/*Makers
---------------------------------------------------------------
*/
export function makePlayer(id: string, color: number, x: number, y: number): Player {
  return {
    id,
    color,
    ship: makeShip(x, y),
    input: makeInput(),
  };
}

export function makeSnapshot(players: Player[], bullets: Bullet[]): SnapshotMessage {
  return { tag: "snapshot", players, bullets };
}

export function makeInputMessage(input: ShipInput){
  return {tag: "input", input: input};
}

/*Types
---------------------------------------------------------------
*/
export type NetMessage = SnapshotMessage| InputMessage | WelcomeMessage ;   // more message types will join later