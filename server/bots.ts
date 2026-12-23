import type { Asteroid, Bullet, Planet, Range, Ship, ShipInput } from "../src/shared/physics";
import { BULLET_LIFE, BULLET_SPEED, MAX_SPEED, SHIP_BACK, SHIP_NOSE, THRUST, TURN_SPEED, WORLD, applyGravity, contactWithPlanet, gravityToPlanet, limitSpeed, makeInput, makeRange, pointAt, updateShip } from "../src/shared/physics";
import type { Player } from "../src/shared/messages";
import type { BotLevel } from "../src/shared/modes";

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

const FIRST_SHOT = 1.5;   // seconds after the start before a bot may shoot
const STEP = 1 / 60;      // seconds, one tick of the game
const LOOK_AHEAD = 1.2;   // seconds a bot looks ahead for planets and asteroids

// what a bot can see. It gets the same things a player sees on the screen, nothing more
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
    private side = Math.random() < 0.5 ? -1 : 1;   // which way it slides during a fight

    constructor(player: Player, level: BotLevel) {
        this.player = player;
        this.skill = BOT_SKILLS[level];
    }

    // once per tick
    think(seconds: number, view: BotView) {
        const { ship, input } = this.player;
        this.reload -= seconds;
        if (this.ticks++ % this.skill.thinkEvery === 0) this.decide(view);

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
        this.player.input = keys;

        const planet = nearestPlanet(ship, view.planets);
        if (planet !== undefined && (isLow(ship, planet) || crashesSoon(ship, view.planets))) {
            this.climb(ship, planet, keys);
            return;
        }
        const rock = view.asteroids.find(a => hitsSoon(ship, a));
        if (rock !== undefined) {
            this.dodge(ship, rock, keys);
            return;
        }
        const target = nearestEnemy(this.player, view.players);
        if (target !== undefined) this.fight(ship, target.ship, view.planets, keys);
    }

    // too close to a planet: fly sideways around it and a little outward. Straight up is too heavy
    private climb(ship: Ship, planet: Planet, keys: ShipInput) {
        const up = Math.atan2(ship.y - planet.posY, ship.x - planet.posX);
        const around = Math.cos(up) * ship.velY - Math.sin(up) * ship.velX;   // > 0 = already flying clockwise
        if (Math.abs(around) > 20) this.side = around > 0 ? 1 : -1;            // keep going the way we already fly
        this.heading = up + this.side * (isLow(ship, planet) ? 1.4 : 0.8);
        keys.thrust = this.facing(ship, 0.8);
    }

    // fly at a right angle to the asteroid's path, to the side we are already on
    private dodge(ship: Ship, rock: Asteroid, keys: ShipInput) {
        const path = Math.atan2(rock.velY - ship.velY, rock.velX - ship.velX);
        const side = Math.cos(path) * (ship.y - rock.y) - Math.sin(path) * (ship.x - rock.x);
        this.heading = path + (side >= 0 ? Math.PI / 2 : -Math.PI / 2);
        keys.thrust = this.facing(ship, 1);
    }

    private fight(ship: Ship, enemy: Ship, planets: Planet[], keys: ShipInput) {
        const dist = Math.hypot(enemy.x - ship.x, enemy.y - ship.y);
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

function nearestPlanet(ship: Ship, planets: Planet[]): Planet | undefined {
    const height = (p: Planet) => Math.hypot(p.posX - ship.x, p.posY - ship.y) - p.radius;
    return planets.reduce<Planet | undefined>((a, b) => a === undefined || height(b) < height(a) ? b : a, undefined);
}

function nearestEnemy(me: Player, players: Player[]): Player | undefined {
    const dist = (p: Player) => Math.hypot(p.ship.x - me.ship.x, p.ship.y - me.ship.y);
    const enemies = players.filter(p => p.lives > 0 && p.ship.team !== me.ship.team);
    return enemies.reduce<Player | undefined>((a, b) => a === undefined || dist(b) < dist(a) ? b : a, undefined);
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
        ghost.x += ghost.velX * step;
        ghost.y += ghost.velY * step;
        if (planets.some(p => gravityToPlanet(ghost, p).dist < p.radius + SHIP_BACK + 15)) return true;
    }
    return false;
}

// both keep flying straight: does the asteroid come too close?
function hitsSoon(ship: Ship, rock: Asteroid): boolean {
    const x = rock.x - ship.x, y = rock.y - ship.y;
    const velX = rock.velX - ship.velX, velY = rock.velY - ship.velY;
    const closest = -(x * velX + y * velY) / (velX * velX + velY * velY || 1);   // seconds until they are closest
    if (closest < 0 || closest > LOOK_AHEAD) return false;
    return Math.hypot(x + velX * closest, y + velY * closest) < rock.radius + SHIP_BACK + 15;
}

// Planets bend the shots, so try one: fly a pretend bullet, see by how much it misses, correct the angle, try again
function findShot(ship: Ship, enemy: Ship, planets: Planet[], lead: number): { angle: number; hits: boolean } {
    const dist = Math.max(100, Math.hypot(enemy.x - ship.x, enemy.y - ship.y));
    const straight = Math.atan2(enemy.y - ship.y, enemy.x - ship.x);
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
function guessPath(enemy: Ship, planets: Planet[], lead: number): { x: number; y: number }[] {
    const ghost: Ship = { ...enemy };
    const path: { x: number; y: number }[] = [];
    for (let t = 0; t < BULLET_LIFE; t += STEP) {
        updateShip(STEP, ghost, [], makeInput(), planets);
        path.push({ x: enemy.x + (ghost.x - enemy.x) * lead, y: enemy.y + (ghost.y - enemy.y) * lead });
    }
    return path;
}

// how far (x, y) the bullet is from the enemy at the closest moment
function missOf(ship: Ship, angle: number, path: { x: number; y: number }[], planets: Planet[]): { x: number; y: number } {
    const nose = pointAt(ship, angle, SHIP_NOSE);
    const bullet: Bullet = { tag: "bullet", x: nose.x, y: nose.y, velX: Math.cos(angle) * BULLET_SPEED, velY: Math.sin(angle) * BULLET_SPEED, life: BULLET_LIFE, ownerId: ship.ownerId, color: ship.color, team: ship.team };
    let best = { x: Infinity, y: Infinity };
    for (const enemy of path) {
        for (const planet of planets) applyGravity(bullet, gravityToPlanet(bullet, planet), STEP);
        bullet.x += bullet.velX * STEP;
        bullet.y += bullet.velY * STEP;
        const miss = { x: bullet.x - enemy.x, y: bullet.y - enemy.y };
        if (Math.hypot(miss.x, miss.y) < Math.hypot(best.x, best.y)) best = miss;
        const gone = bullet.x < 0 || bullet.x > WORLD.width || bullet.y < 0 || bullet.y > WORLD.height;
        if (gone || planets.some(p => contactWithPlanet(bullet, gravityToPlanet(bullet, p)))) break;
    }
    return best;
}
