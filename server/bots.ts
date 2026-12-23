import type { Asteroid, Bullet, Planet, Position, Range, Ship, ShipInput } from "../src/shared/physics";
import { BULLET_LIFE, BULLET_SPEED, MAX_SPEED, SHIP_BACK, SHIP_NOSE, THRUST, TURN_SPEED, applyGravity, contactWithPlanet, distance, gravityToPlanet, inView, limitSpeed, makeInput, makeRange, move, offset, pointAt, updateShip } from "../src/shared/physics";
import type { Player } from "../src/shared/messages";
import type { BotLevel } from "../src/shared/modes";
import { SONAR_EVERY } from "../src/shared/messages";

// ---------- how good the bots are ----------
interface BotSkill {
    thinkEvery: number;   // ticks between two decisions: a higher number = slower reactions
    aimError: number;     // radians the aim can be off to each side: higher = more misses
    lead: number;         // 0 = shoots at where you are now, 1 = at where you will be
    reload: Range;        // seconds between shots
}

export const BOT_SKILLS: Record<BotLevel, BotSkill> = {
    easy:   { thinkEvery: 18, aimError: 0.14, lead: 0,   reload: makeRange(1.2, 2.2) },
    medium: { thinkEvery: 10, aimError: 0.07, lead: 0.7, reload: makeRange(0.7, 1.4) },
    hard:   { thinkEvery: 4,  aimError: 0.02, lead: 1,   reload: makeRange(0.35, 0.7) },
};

const CLIMB_THINK = 6;    // ticks between two decisions while getting away from a planet
const FIRST_SHOT = 1.5;   // seconds after the start before a bot may shoot
const STEP = 1 / 60;      // seconds, one tick of the game
const LOOK_AHEAD = 1.2;   // seconds a bot looks ahead for planets and asteroids
const FIGHT_RANGE = 700;  // px, a shot flies about 900
const TRAVEL_SPEED = 260; // px/s on the way to a far enemy
const PULL_RANGE = 900;   // px, planets farther away hardly pull, so the bot leaves them out of its plans

// the room gives this to every bot. A bot uses only what a player could know too:
// what is on its own screen, and where the others were at the last sonar ping
export interface BotView {
    players: Player[];
    asteroids: Asteroid[];
    planets: Planet[];
}

// A bot is a normal Player whose keys are pressed by code: think() fills player.input,
// and the room moves the ship with the same updateShip() as everybody else's
export class Bot {
    readonly player: Player;
    private readonly skill: BotSkill;
    private ticks = Math.floor(Math.random() * 20);   // so the bots don't all think in the same tick
    private reload = FIRST_SHOT;   // seconds until the next shot
    private heading = -Math.PI / 2;    // where the bot wants its nose to point
    private aiming = false;            // true while the heading is a good shot
    private climbing = false;          // true while it gets away from a planet
    private sonar = new Map<string, Position>();   // where everybody was at the last ping, by player id
    private pingIn = 0;                // seconds until the next ping
    private side = Math.random() < 0.5 ? -1 : 1;   // which way it slides during a fight

    constructor(player: Player, level: BotLevel) {
        this.player = player;
        this.skill = BOT_SKILLS[level];
    }

    // once per tick
    think(seconds: number, view: BotView) {
        const { ship, input } = this.player;
        this.reload -= seconds;
        this.pingIn -= seconds;
        if (this.pingIn <= 0) {
            this.pingIn = SONAR_EVERY;
            for (const p of view.players) this.sonar.set(p.id, { x: p.ship.x, y: p.ship.y });
        }
        // near a planet every bot thinks fast, otherwise the slow ones never get away from it
        const thinkEvery = this.climbing ? Math.min(CLIMB_THINK, this.skill.thinkEvery) : this.skill.thinkEvery;
        if (this.ticks++ % thinkEvery === 0) this.decide(view);

        // turn toward the heading. Smaller than one tick of turning = close enough
        const off = angleDiff(this.heading, ship.angle);
        input.turn = clampTurn(off / (TURN_SPEED * seconds));
        if (this.aiming && this.reload <= 0 && Math.abs(off) < 0.05) {
            input.fire = true;
            this.reload = between(this.skill.reload.start, this.skill.reload.end);
        }
    }

    // the order is the priority: stay alive first, then fight
    private decide(view: BotView) {
        const ship = this.player.ship;
        const keys = makeInput();
        this.aiming = false;
        this.climbing = false;
        this.player.input = keys;

        const planets = view.planets.filter(p => heightOver(p, ship) < PULL_RANGE);
        const planet = nearestPlanet(ship, planets);
        if (planet !== undefined && (isLow(ship, planet) || crashesSoon(ship, planets))) {
            this.climbing = true;
            this.climb(ship, planet, keys);
            return;
        }
        const rock = view.asteroids.find(a => hitsSoon(ship, a));
        if (rock !== undefined) {
            this.dodge(ship, rock, keys);
            return;
        }
        // an enemy on the screen: fight. Otherwise fly to the closest one on the sonar
        const enemies = view.players.filter(p => p.lives > 0 && p.ship.team !== ship.team);
        const seen = nearest(ship, enemies.map(p => p.ship).filter(s => inView(ship, s)));
        if (seen !== undefined && distance(ship, seen) < FIGHT_RANGE) {
            this.fight(ship, seen, planets, keys);
            return;
        }
        const goal = seen ?? nearest(ship, enemies.map(p => this.sonar.get(p.id)).filter(pos => pos !== undefined));
        if (goal !== undefined) this.travel(ship, goal, planets, keys);
    }

    // too close to a planet: fly sideways around it and a little outward. Straight up is too heavy
    private climb(ship: Ship, planet: Planet, keys: ShipInput) {
        const down = gravityToPlanet(ship, planet);
        const up = Math.atan2(-down.directionY, -down.directionX);
        const around = Math.cos(up) * (ship.velY - planet.velY) - Math.sin(up) * (ship.velX - planet.velX);   // > 0 = already flying clockwise
        if (Math.abs(around) > 20) this.side = around > 0 ? 1 : -1;            // keep going the way we already fly
        this.heading = up + this.side * (isLow(ship, planet) ? 1.4 : 0.8);
        keys.thrust = this.facing(ship, 0.8);
    }

    // fly at a right angle to the asteroid's path, to the side we are already on
    private dodge(ship: Ship, rock: Asteroid, keys: ShipInput) {
        const path = Math.atan2(rock.velY - ship.velY, rock.velX - ship.velX);
        const from = offset(rock, ship);
        const side = Math.cos(path) * from.y - Math.sin(path) * from.x;
        this.heading = path + (side >= 0 ? Math.PI / 2 : -Math.PI / 2);
        keys.thrust = this.facing(ship, 1);
    }

    // compare the speed we want with the speed we have, and push in the direction of the difference
    private travel(ship: Ship, goal: Position, planets: Planet[], keys: ShipInput) {
        const way = offset(ship, goal);
        const dist = Math.hypot(way.x, way.y) || 1;
        let pushX = way.x / dist * TRAVEL_SPEED - ship.velX;
        let pushY = way.y / dist * TRAVEL_SPEED - ship.velY;
        for (const planet of planets) {   // and hold against the pull of the planets
            const pull = gravityToPlanet(ship, planet);
            pushX -= pull.directionX * pull.strength;
            pushY -= pull.directionY * pull.strength;
        }
        if (Math.hypot(pushX, pushY) < 40) return;   // good enough, just coast
        this.heading = Math.atan2(pushY, pushX);
        keys.thrust = this.facing(ship, 0.5);
    }

    private fight(ship: Ship, enemy: Ship, planets: Planet[], keys: ShipInput) {
        const dist = distance(ship, enemy);
        if (Math.random() < 0.01 * this.skill.thinkEvery) this.side = -this.side;
        keys.strafe = this.side;

        const shot = findShot(ship, enemy, planets, this.skill.lead);
        if (!shot.hits) {
            // a planet is in the way: fly around it to get a clear shot
            this.heading = shot.angle + this.side * 0.9;
            keys.thrust = this.facing(ship, 0.6) && Math.hypot(ship.velX, ship.velY) < 200;
            return;
        }
        this.aiming = true;
        this.heading = shot.angle + between(-this.skill.aimError, this.skill.aimError);

        // the engine pushes where the nose points: come closer when far away, back off when very close
        const towards = Math.cos(shot.angle) * ship.velX + Math.sin(shot.angle) * ship.velY;   // speed toward the enemy
        keys.thrust = dist > 280 && towards < 150 && this.facing(ship, 0.5);
        keys.reverse = dist < 180 || towards > 200;
    }

    private facing(ship: Ship, within: number): boolean {
        return Math.abs(angleDiff(this.heading, ship.angle)) < within;
    }
}

// ---------- helpers ----------
function between(start: number, end: number): number {
    return start + Math.random() * (end - start);
}

function clampTurn(v: number): number {
    return Math.max(-1, Math.min(1, v));
}

// shortest turn from angle b to angle a, between -PI and PI
function angleDiff(a: number, b: number): number {
    return Math.atan2(Math.sin(a - b), Math.cos(a - b));
}

// from the planet's surface to the ship
function heightOver(planet: Planet, ship: Ship): number {
    return gravityToPlanet(ship, planet).dist - planet.radius;
}

function nearestPlanet(ship: Ship, planets: Planet[]): Planet | undefined {
    return planets.reduce<Planet | undefined>((a, b) => a === undefined || heightOver(b, ship) < heightOver(a, ship) ? b : a, undefined);
}

function nearest<T extends Position>(from: Position, things: T[]): T | undefined {
    return things.reduce<T | undefined>((a, b) => a === undefined || distance(from, b) < distance(from, a) ? b : a, undefined);
}

// low = the planet pulls harder than the engine can push
function isLow(ship: Ship, planet: Planet): boolean {
    return gravityToPlanet(ship, planet).strength > THRUST * 0.8;
}

// coast ahead without touching the keys: do we run into a planet?
function crashesSoon(ship: Ship, planets: Planet[]): boolean {
    const step = 0.05;
    const ghost: Ship = { ...ship };
    for (let t = 0; t < LOOK_AHEAD; t += step) {
        for (const planet of planets) applyGravity(ghost, gravityToPlanet(ghost, planet), step);
        limitSpeed(ghost, MAX_SPEED);
        move(ghost, step);
        if (planets.some(p => gravityToPlanet(ghost, p).dist < p.radius + SHIP_BACK + 15)) return true;
    }
    return false;
}

// both keep flying straight: does the asteroid come too close?
function hitsSoon(ship: Ship, rock: Asteroid): boolean {
    const { x, y } = offset(ship, rock);
    const velX = rock.velX - ship.velX, velY = rock.velY - ship.velY;
    const closest = -(x * velX + y * velY) / (velX * velX + velY * velY || 1);   // seconds until they are closest
    if (closest < 0 || closest > LOOK_AHEAD) return false;
    return Math.hypot(x + velX * closest, y + velY * closest) < rock.radius + SHIP_BACK + 15;
}

// Planets bend the shots, so try one: fly a pretend bullet, see by how much it misses, correct the angle, try again
function findShot(ship: Ship, enemy: Ship, planets: Planet[], lead: number): { angle: number; hits: boolean } {
    const way = offset(ship, enemy);
    const dist = Math.max(100, Math.hypot(way.x, way.y));
    const straight = Math.atan2(way.y, way.x);
    const path = guessPath(enemy, planets, lead);
    let angle = straight;
    for (let attempt = 0; attempt < 4; attempt++) {
        const miss = missOf(ship, angle, path, planets);
        if (Math.hypot(miss.x, miss.y) < SHIP_BACK) return { angle, hits: true };
        const sideways = Math.cos(angle) * miss.y - Math.sin(angle) * miss.x;
        angle += Math.max(-0.6, Math.min(0.6, -sideways / dist));
    }
    return { angle: straight, hits: false };   // a planet is in the way, or too far
}

// where the enemy will be in every tick of the bullet's life, if they don't touch the keys.
// lead 0 = the bot thinks they stay where they are, 1 = the real path, with gravity
function guessPath(enemy: Ship, planets: Planet[], lead: number): Position[] {
    const ghost: Ship = { ...enemy };
    const path: Position[] = [];
    for (let t = 0; t < BULLET_LIFE; t += STEP) {
        updateShip(STEP, ghost, [], makeInput(), planets);
        const moved = offset(enemy, ghost);
        path.push({ x: enemy.x + moved.x * lead, y: enemy.y + moved.y * lead });
    }
    return path;
}

// how far (x, y) the bullet is from the enemy at the closest moment
function missOf(ship: Ship, angle: number, path: Position[], planets: Planet[]): Position {
    const nose = pointAt(ship, angle, SHIP_NOSE);
    const bullet: Bullet = { tag: "bullet", x: nose.x, y: nose.y, velX: Math.cos(angle) * BULLET_SPEED, velY: Math.sin(angle) * BULLET_SPEED, life: BULLET_LIFE, ownerId: ship.ownerId, color: ship.color, team: ship.team };
    let best = { x: Infinity, y: Infinity };
    for (const enemy of path) {
        for (const planet of planets) applyGravity(bullet, gravityToPlanet(bullet, planet), STEP);
        move(bullet, STEP);
        const miss = offset(enemy, bullet);
        if (Math.hypot(miss.x, miss.y) < Math.hypot(best.x, best.y)) best = miss;
        if (planets.some(p => contactWithPlanet(bullet, gravityToPlanet(bullet, p)))) break;
    }
    return best;
}
