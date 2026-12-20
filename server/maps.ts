import type { Planet, Star, Position } from "../src/shared/physics";
import {  makeSize, makeRange, WORLD } from "../src/shared/physics";

export const STARS_SIZE = makeSize(makeRange(0.5, 1.5), makeRange(0.3, 1));

export function makePosition(x: number, y: number): Position {
    return {x: x, y: y};
}

export function makeStar(size: number, alpha: number, pos: Position): Star {
    return {size: size, alpha: alpha, pos: pos};
}

export function makePlanet(posX: number, posY: number, radius: number): Planet {
    return {posX: posX, posY: posY, radius: radius};
}

export function randomStar():Star{    
    const size = STARS_SIZE.sizeRange.start + Math.random() * (STARS_SIZE.sizeRange.end - STARS_SIZE.sizeRange.start);
    const alpha = STARS_SIZE.alphaRange.start + Math.random() * (STARS_SIZE.alphaRange.end - STARS_SIZE.alphaRange.start);
    const pos = makePosition(Math.random() * (WORLD.width - 0), Math.random() * (WORLD.height - 0));
    return makeStar(size, alpha, pos);
}


export function fillStars(): Star[]{
    const stars: Star[] = [];
    for (let index = 0; index < 150; index++) {
        const star = randomStar();
        stars.push(star);
    }
    return stars;
}