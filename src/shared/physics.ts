import type { Player } from "./messages.ts";
export const SHIP_NOSE = 14;
export const SHIP_BACK = 10;
export const TURN_SPEED = 3.5;
export const THRUST = 200;
export const SIDE_THRUST = 100;
export const REVERSE_THRUST = 120;   // the two small front thrusters
export const LAUNCH_BOOST = 20;
export const PLANET_RADIUS = 30;      // a "normal" planet; maps pick sizes around it
export const PLANET_MASS = 3000000;   // mass of a PLANET_RADIUS planet (bigger planets are heavier)
export const MAX_SPEED = 350;         // speed limiter for ships, px/s
export const BULLET_SPEED = 600;      // lasers: always this fast, the ship's speed is NOT added (faster than MAX_SPEED, so you never catch your own shot)
export const BULLET_LIFE = 1.5;       // seconds -> about 900 px of reach
export const WORLD = { width: 1600, height: 900 };
export const ASTEROID_MARGIN = 80;   // asteroids are removed once this far outside the screen


export interface Body {
  x: number;
  y: number;
  velX: number;
  velY: number;
}
export interface ShipInput {
  turn: number;    // -1 Z, 0 none, 1 X
  thrust: boolean; // Up: main engine
  reverse: boolean; // Down: front thrusters push the ship backwards
  strafe: number;  // -1 Left, 0 none, 1 Right
  fire: boolean;
}

export interface Ship extends Body {
  tag: "ship";
  angle: number;
  ownerId: string;
  color: number;
  team: number;   // ships on the same team can't hit each other
}

export interface Range{
    start: number;
    end: number;
}

export interface Size{
    sizeRange: Range;
    alphaRange: Range;
}

export interface Bullet extends Body {
  tag: "bullet";
  life: number;
  ownerId: string;
  color: number;
  team: number;   // copied from the ship that fired it
}


export interface Asteroid extends Body {
  tag: "asteroid";
  radius: number;
  angle: number;   // current rotation (just for drawing)
  spin: number;    // rotation speed, rad/s
  seed: number;    // picks the rock's bumpy outline, so every player sees the same shape
}

export interface Star {
  size: number;
  alpha: number;
  pos: Position;
}

export interface Position {
  x: number;
  y: number;
}

export interface Planet {
  posX: number;
  posY: number;
  radius: number;
  mass: number;
}

// a glowing gas cloud in the background (only for looks, it has no gravity)
export interface Nebula {
  x: number;
  y: number;
  size: number;    // 1 = a normal cloud, about 500 px wide
  color: number;
}

export interface Gravity {
  dist: number;
  directionX: number;
  directionY: number;
  strength: number;
  radius: number;   // radius of the planet this gravity comes from
}

export type Entity = Ship | Bullet | Asteroid;

const isShip = (x: Entity): x is Ship => x.tag === "ship";
const isBullet = (x: Entity): x is Bullet => x.tag === "bullet";
const isAsteroid = (x: Entity): x is Asteroid => x.tag === "asteroid";

//makers
export function makeSize(sizeRange: Range, alphaRange: Range):Size{
    return {sizeRange: sizeRange, alphaRange: alphaRange};
}

export function makeRange(start: number, end: number):Range{
    return {start: start, end: end};
}
export function makeShip(x: number, y: number, ownerId: string, color: number, team: number): Ship{
  return{tag: "ship", angle: -Math.PI / 2, velY: 0, velX: 0, y: y, x: x, ownerId: ownerId, color: color, team: team};
}

export function makeInput(): ShipInput{
  return{turn: 0, thrust: false, reverse: false, strafe: 0, fire: false};
}       

// ---------- shared physics (works for ships AND bullets) ----------
export function gravityToPlanet(body: Body, planet: Planet): Gravity {
  const dx = planet.posX - body.x;
  const dy = planet.posY - body.y;
  const dist = Math.hypot(dx, dy);
  return {
    dist,
    directionX: dx / dist,
    directionY: dy / dist,
    strength: planet.mass / (dist * dist),
    radius: planet.radius,
  };
}

export function applyInput(ship: Ship, bullets: Bullet[], input: ShipInput, gravity: Gravity, seconds: number) {
  ship.angle += input.turn * TURN_SPEED * seconds;
  // main thrust (stronger while standing on the planet)
  const onSurface = gravity.dist < gravity.radius + SHIP_BACK + 1;
  const power = onSurface ? THRUST * LAUNCH_BOOST : THRUST;
  if (input.thrust) {
    ship.velX += Math.cos(ship.angle) * power * seconds;
    ship.velY += Math.sin(ship.angle) * power * seconds;
  }

  // front thrusters: push opposite to where the nose points
  if (input.reverse) {
    ship.velX -= Math.cos(ship.angle) * REVERSE_THRUST * seconds;
    ship.velY -= Math.sin(ship.angle) * REVERSE_THRUST * seconds;
  }

  // side thrusters
  const strafe = input.strafe
  ship.velX += SIDE_THRUST * strafe * seconds;

  // fire
  if (input.fire) {
    fireBullet(ship, bullets);
  }
}

export function applyGravity(body: Body, gravity: Gravity, seconds: number) {
  body.velX += gravity.directionX * gravity.strength * seconds;
  body.velY += gravity.directionY * gravity.strength * seconds;
}

export function move(body: Entity, seconds: number) {
  const nextX = body.x + body.velX * seconds;
  const nextY = body.y + body.velY * seconds;
  if (isShip(body)) {
    body.x = wrap(nextX, WORLD.width);
    body.y = wrap(nextY, WORLD.height);
  } else {
    body.x = nextX;
    body.y = nextY;
  }
}

export function wrap(value: number, max: number): number {
  return value >= max ? value - max
    : value < 0 ? value + max
      : value;
}

export function contactWithPlanet(body: Entity, gravity: Gravity): boolean {
  if (isShip(body)) return gravity.dist < gravity.radius + SHIP_BACK;
  if (isBullet(body)) return gravity.dist < gravity.radius;
  if (isAsteroid(body)) return gravity.dist < gravity.radius + body.radius;
  return false;
}

export function landOnPlanet(ship: Ship, gravity: Gravity, planet: Planet) {
  const minDist = planet.radius + SHIP_BACK;
  // 1. place the ship exactly on the surface
  ship.x = planet.posX - gravity.directionX * minDist;
  ship.y = planet.posY - gravity.directionY * minDist;
  // 2. remove the velocity going into the planet
  const inward = ship.velX * gravity.directionX + ship.velY * gravity.directionY;
  if (inward > 0) {
    ship.velX -= inward * gravity.directionX;
    ship.velY -= inward * gravity.directionY;
  }
}
export function updateShip(seconds: number, ship: Ship, bullets: Bullet[], shipInput: ShipInput, planets: Planet[]) {
  let nearest: Gravity | undefined;
  for (const planet of planets) {
      const gravity = gravityToPlanet(ship, planet);
      applyGravity(ship, gravity, seconds);
      if (nearest === undefined || gravity.dist < nearest.dist) nearest = gravity;
  }
  if(nearest !== undefined)
    applyInput(ship, bullets, shipInput, nearest, seconds);
  limitSpeed(ship, MAX_SPEED);

  const touching = planets.find(p => contactWithPlanet(ship, gravityToPlanet(ship, p)));
    if (touching !== undefined) {
      landOnPlanet(ship, gravityToPlanet(ship, touching), touching);
  }
    move(ship, seconds);
  }

// speed limiter: if the body is faster than max, scale its velocity down (the direction stays the same)
export function limitSpeed(body: Body, max: number) {
  const speed = Math.hypot(body.velX, body.velY);
  if (speed > max) {
    body.velX *= max / speed;
    body.velY *= max / speed;
  }
}

// asteroids fall like bullets (pulled by every planet) and spin; the server decides crashes
export function updateAsteroids(seconds: number, planets: Planet[], asteroids: Asteroid[]) {
  for (const asteroid of asteroids) {
    for (const planet of planets) {
      applyGravity(asteroid, gravityToPlanet(asteroid, planet), seconds);
    }
    limitSpeed(asteroid, MAX_SPEED);
    move(asteroid, seconds);
    asteroid.angle += asteroid.spin * seconds;
  }
}

export function outsideWorld(body: Body, margin: number): boolean {
  return body.x < -margin || body.x > WORLD.width + margin || body.y < -margin || body.y > WORLD.height + margin;
}

export function updateBullets(seconds: number, planets: Planet[], bullets: Bullet[]) {
  for (const bullet of bullets) {
    for (const planet of planets) {
      applyGravity(bullet, gravityToPlanet(bullet, planet), seconds);
    }
    move(bullet, seconds);
    bullet.life -= seconds;
  }
  // keep only bullets that are still alive and didn't hit the planet
  return bullets.filter(b => b.life > 0 && !planets.some(p => contactWithPlanet(b, gravityToPlanet(b, p))) && b.x >= 0 && b.x <= WORLD.width && b.y >= 0 && b.y <= WORLD.height);
}
export function fireBullet(ship: Ship, bullets: Bullet[]) {
  const nose = pointAt(ship, ship.angle, SHIP_NOSE);
  const bullet: Bullet = {
    tag: "bullet",
    x: nose.x,
    y: nose.y,
    velX: Math.cos(ship.angle) * BULLET_SPEED,   // only the nose direction matters
    velY: Math.sin(ship.angle) * BULLET_SPEED,
    life: BULLET_LIFE,
    ownerId: ship.ownerId,
    color: ship.color,
    team: ship.team
  };
  bullets.push(bullet);
}

// a point at distance r from the body's centre, in direction a
export function pointAt(body: Body, a: number, r: number) {
  return { x: body.x + Math.cos(a) * r, y: body.y + Math.sin(a) * r };
}
export function findHit(bullet: Bullet, players: Player[]): Player | undefined {
  return players.find(p =>
  p.ship.team !== bullet.team &&   // no friendly fire (you are on your own team too)
  Math.hypot(p.ship.x - bullet.x, p.ship.y - bullet.y) < SHIP_BACK 
  && p.lives > 0
  );
}
