import type { Planet, Star, Position } from "../src/shared/physics";
import {  makeSize, makeRange, WORLD, PLANET_RADIUS, PLANET_MASS } from "../src/shared/physics";

export const STARS_SIZE = makeSize(makeRange(0.5, 1.5), makeRange(0.3, 1));

export function makePosition(x: number, y: number): Position {
    return {x: x, y: y};
}

export function makeStar(size: number, alpha: number, pos: Position): Star {
    return {size: size, alpha: alpha, pos: pos};
}

export function makePlanet(posX: number, posY: number, radius: number): Planet {
    const mass = PLANET_MASS * (radius / PLANET_RADIUS);   // bigger planet -> stronger pull
    return {posX: posX, posY: posY, radius: radius, mass: mass};
}

// ---------- maps ----------
// every room gets its own random map built from this config
export const MAP_CONFIG = {
    minPlanets: 1,
    maxPlanets: 3,
    radius: makeRange(24, 42),   // planet sizes, px
    edgeMargin: 140,             // keep planets away from the screen edges
    minGap: 300,                 // smallest distance between two planet centres
};

export function randomPlanets(): Planet[] {
    const c = MAP_CONFIG;
    const count = c.minPlanets + Math.floor(Math.random() * (c.maxPlanets - c.minPlanets + 1));
    const planets: Planet[] = [];
    // try random spots, skip the ones too close to a planet we already placed
    for (let tries = 0; planets.length < count && tries < 200; tries++) {
        const x = c.edgeMargin + Math.random() * (WORLD.width - 2 * c.edgeMargin);
        const y = c.edgeMargin + Math.random() * (WORLD.height - 2 * c.edgeMargin);
        if (planets.some(p => Math.hypot(p.posX - x, p.posY - y) < c.minGap)) continue;
        const radius = c.radius.start + Math.random() * (c.radius.end - c.radius.start);
        planets.push(makePlanet(x, y, radius));
    }
    return planets;
}

export function randomStar():Star{    
    const size = STARS_SIZE.sizeRange.start + Math.random() * (STARS_SIZE.sizeRange.end - STARS_SIZE.sizeRange.start);
    const alpha = STARS_SIZE.alphaRange.start + Math.random() * (STARS_SIZE.alphaRange.end - STARS_SIZE.alphaRange.start);
    const pos = makePosition(Math.random() * (WORLD.width - 0), Math.random() * (WORLD.height - 0));
    if (Math.random() < 0.08) return makeStar(1.8 + Math.random() * 0.8, 1, pos);   // a few bright stars
    return makeStar(size, alpha, pos);
}


export function fillStars(): Star[]{
    const stars: Star[] = [];
    const count = Math.round(WORLD.width * WORLD.height / 3000);   // about 480 for 1600x900
    for (let index = 0; index < count; index++) {
        const star = randomStar();
        stars.push(star);
    }
    return stars;
}