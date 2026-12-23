import type { Asteroid, Planet, Position } from "../src/shared/physics";
import { WORLD, distance, inView, makeRange } from "../src/shared/physics";

// ---------- asteroid config ----------
export const ASTEROIDS = {
    max: 32,                       // most asteroids on the whole map at once (the map is 16 screens big)
    every: makeRange(0.3, 0.6),    // seconds between new asteroids
    radius: makeRange(10, 22),     // rock sizes, px
    speed: makeRange(70, 140),     // px/s when they appear
};
const PLANET_GAP = 200;            // a new asteroid is at least this far from every planet's surface

function between(start: number, end: number): number {
    return start + Math.random() * (end - start);
}

export function makeAsteroid(x: number, y: number, velX: number, velY: number, radius: number): Asteroid {
    return { tag: "asteroid", x, y, velX, velY, radius, angle: 0, spin: between(-1.5, 1.5), seed: Math.random() * 1000 };
}

// a new asteroid at a random spot, flying in a random direction.
// It never appears on somebody's screen or next to a planet: then this returns undefined, and the room tries again later
export function randomAsteroid(planets: Planet[], watchers: Position[]): Asteroid | undefined {
    const radius = between(ASTEROIDS.radius.start, ASTEROIDS.radius.end);
    const pos = { x: Math.random() * WORLD.width, y: Math.random() * WORLD.height };
    if (watchers.some(w => inView(w, pos, radius))) return undefined;
    if (planets.some(p => distance({ x: p.posX, y: p.posY }, pos) < p.radius + PLANET_GAP)) return undefined;
    const direction = Math.random() * Math.PI * 2;
    const speed = between(ASTEROIDS.speed.start, ASTEROIDS.speed.end);
    return makeAsteroid(pos.x, pos.y, Math.cos(direction) * speed, Math.sin(direction) * speed, radius);
}
