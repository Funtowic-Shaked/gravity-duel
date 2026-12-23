import type { Planet, Star, Position } from "../src/shared/physics";
import {  makeSize, makeRange, VIEW, PLANET_RADIUS, PLANET_MASS } from "../src/shared/physics";

export const STARS_SIZE = makeSize(makeRange(0.5, 1.5), makeRange(0.3, 1));

export function makePosition(x: number, y: number): Position {
    return {x: x, y: y};
}

export function makeStar(size: number, alpha: number, pos: Position): Star {
    return {size: size, alpha: alpha, pos: pos};
}

export function makePlanet(posX: number, posY: number, radius: number): Planet {
    const mass = PLANET_MASS * (radius / PLANET_RADIUS);   // bigger planet -> stronger pull
    return {posX: posX, posY: posY, velX: 0, velY: 0, radius: radius, mass: mass, color: 0x3b4cca};
}

export function randomStar():Star{    
    const size = STARS_SIZE.sizeRange.start + Math.random() * (STARS_SIZE.sizeRange.end - STARS_SIZE.sizeRange.start);
    const alpha = STARS_SIZE.alphaRange.start + Math.random() * (STARS_SIZE.alphaRange.end - STARS_SIZE.alphaRange.start);
    const pos = makePosition(Math.random() * VIEW.width, Math.random() * VIEW.height);
    if (Math.random() < 0.08) return makeStar(1.8 + Math.random() * 0.8, 1, pos);   // a few bright stars
    return makeStar(size, alpha, pos);
}


export function fillStars(): Star[]{
    const stars: Star[] = [];
    const count = Math.round(VIEW.width * VIEW.height / 3000);   // about 480: one screen of stars, the client repeats it over the whole map
    for (let index = 0; index < count; index++) {
        const star = randomStar();
        stars.push(star);
    }
    return stars;
}