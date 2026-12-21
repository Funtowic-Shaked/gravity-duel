import type { Asteroid } from "../src/shared/physics";
import { makeRange, WORLD } from "../src/shared/physics";

// ---------- asteroid config ----------
export const ASTEROIDS = {
    max: 5,                        // most asteroids on screen at once
    every: makeRange(4, 8),        // seconds between new asteroids
    radius: makeRange(10, 22),     // rock sizes, px
    speed: makeRange(70, 140),     // px/s when they fly in
};

function between(start: number, end: number): number {
    return start + Math.random() * (end - start);
}

export function makeAsteroid(x: number, y: number, velX: number, velY: number, radius: number): Asteroid {
    return { tag: "asteroid", x, y, velX, velY, radius, angle: 0, spin: between(-1.5, 1.5), seed: Math.random() * 1000 };
}

// an asteroid starts just outside a random edge and flies toward a random point in the middle of the map
export function randomAsteroid(): Asteroid {
    const radius = between(ASTEROIDS.radius.start, ASTEROIDS.radius.end);
    const edge = Math.floor(Math.random() * 4);   // 0 top, 1 right, 2 bottom, 3 left
    const x = edge === 1 ? WORLD.width + radius : edge === 3 ? -radius : Math.random() * WORLD.width;
    const y = edge === 2 ? WORLD.height + radius : edge === 0 ? -radius : Math.random() * WORLD.height;
    const targetX = between(WORLD.width * 0.25, WORLD.width * 0.75);
    const targetY = between(WORLD.height * 0.25, WORLD.height * 0.75);
    const dist = Math.hypot(targetX - x, targetY - y);
    const speed = between(ASTEROIDS.speed.start, ASTEROIDS.speed.end);
    return makeAsteroid(x, y, (targetX - x) / dist * speed, (targetY - y) / dist * speed, radius);
}
