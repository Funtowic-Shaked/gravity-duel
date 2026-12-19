import type { Player } from "./messages.ts";
export const SHIP_NOSE = 14;
export const SHIP_BACK = 10;
export const TURN_SPEED = 3.5;
export const THRUST = 200;
export const SIDE_THRUST = 100;
export const LAUNCH_BOOST = 10;
export const PLANET_RADIUS = 30;
export const PLANET_MASS = 2000000;
export const BULLET_SPEED = 300;
export const BULLET_LIFE = 2.5;
export const WORLD = { width: 960, height: 640 };

export interface Body {
  x: number;
  y: number;
  velX: number;
  velY: number;
}
export interface ShipInput {
  turn: number;    // -1 left, 0 none, 1 right
  thrust: boolean;
  strafe: number;  // -1 A, 0 none, 1 D
  fire: boolean;
}

export interface Ship extends Body {
  tag: "ship";
  angle: number;
  ownerId: string
}

export interface Bullet extends Body {
  tag: "bullet";
  life: number;
  ownerId: string;
}

export interface Planet {
  posX: number;
  posY: number;
}

export interface Gravity {
  dist: number;
  directionX: number;
  directionY: number;
  strength: number;
}

export type Entity = Ship | Bullet;

const isShip = (x: Entity): x is Ship => x.tag === "ship";
const isBullet = (x: Entity): x is Bullet => x.tag === "bullet";

//makers
export function makeShip(x: number, y: number, ownerId: string): Ship{
  return{tag: "ship", angle: -Math.PI / 2, velY: 0, velX: 0, y: y, x: x, ownerId: ownerId};
}

export function makeInput(): ShipInput{
  return{turn: 0, thrust: false, strafe: 0, fire: false};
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
    strength: PLANET_MASS / (dist * dist),
  };
}

export function applyInput(ship: Ship, bullets: Bullet[], input: ShipInput, gravity: Gravity, seconds: number) {
  ship.angle += input.turn * TURN_SPEED * seconds;
  // main thrust (stronger while standing on the planet)
  const onSurface = gravity.dist < PLANET_RADIUS + SHIP_BACK + 1;
  const power = onSurface ? THRUST * LAUNCH_BOOST : THRUST;
  if (input.thrust) {
    ship.velX += Math.cos(ship.angle) * power * seconds;
    ship.velY += Math.sin(ship.angle) * power * seconds;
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
  if (isShip(body)) return gravity.dist < PLANET_RADIUS + SHIP_BACK;
  if (isBullet(body)) return gravity.dist < PLANET_RADIUS;
  return false;
}

export function landOnPlanet(ship: Ship, gravity: Gravity, planet: Planet) {
  const minDist = PLANET_RADIUS + SHIP_BACK;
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
export function updateShip(seconds: number, ship: Ship, bullets: Bullet[], shipInput: ShipInput, planet: Planet) {
  const gravity = gravityToPlanet(ship, planet);
  applyInput(ship, bullets, shipInput, gravity, seconds);
  applyGravity(ship, gravity, seconds);
  if (contactWithPlanet(ship, gravity)) {
    landOnPlanet(ship, gravity, planet);
  }
  move(ship, seconds);
}

export function updateBullets(seconds: number, planet: Planet, bullets: Bullet[]) {
  for (const bullet of bullets) {
    const gravity = gravityToPlanet(bullet, planet);
    applyGravity(bullet, gravity, seconds);
    bullets = bullets.filter(b => b.x + b.velX * seconds <= WORLD.width && b.y + b.velY * seconds <= WORLD.height && b.x > 0 && b.y > 0);
    move(bullet, seconds);
    bullet.life -= seconds;
  }
  // keep only bullets that are still alive and didn't hit the planet
  return bullets.filter(b => b.life > 0 && !contactWithPlanet(b, gravityToPlanet(b, planet)) && b.x >= 0 && b.x <= WORLD.width && b.y >= 0 && b.y <= WORLD.height);
}

export function fireBullet(ship: Ship, bullets: Bullet[]) {
  const nose = pointAt(ship, ship.angle, SHIP_NOSE);
  const bullet: Bullet = {
    tag: "bullet",
    x: nose.x,
    y: nose.y,
    velX: ship.velX + Math.cos(ship.angle) * BULLET_SPEED,
    velY: ship.velY + Math.sin(ship.angle) * BULLET_SPEED,
    life: BULLET_LIFE,
    ownerId: ship.ownerId
  };
  bullets.push(bullet);
}

// a point at distance r from the body's centre, in direction a
export function pointAt(body: Body, a: number, r: number) {
  return { x: body.x + Math.cos(a) * r, y: body.y + Math.sin(a) * r };
}
export function findHit(bullet: Bullet, players: Player[]): Player | undefined {
  return players.find(p =>
  p.ship.ownerId !== bullet.ownerId &&
  Math.hypot(p.ship.x - bullet.x, p.ship.y - bullet.y) < SHIP_BACK
  );
}
