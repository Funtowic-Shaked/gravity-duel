import Phaser from "phaser";
import { WORLD } from "../shared/physics";

const HEART_SIZE = 1.05;                 // scale of the heart curve (about 34 px wide)
const HEART_GAP = 44;                    // px between hearts
const HEARTS_X = 40;                     // first heart, bottom-left corner
const HEARTS_Y = WORLD.height - 44;
const HEART_COLOR = 0xff4d6d;
const BREAK_TIME = 0.8;                  // seconds a broken heart takes to fall apart and vanish

type Point = { x: number; y: number };

// a heart that was just lost: its two halves split, spin, fall and fade
interface BrokenHeart {
    x: number;
    y: number;
    time: number;   // seconds since it broke
}

// one point of the classic heart curve, t in 0..2π (t = 0 is the dip at the top, t = π the tip at the bottom)
function heartPoint(t: number): Point {
    const x = 16 * Math.sin(t) ** 3;
    const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
    return { x: x * HEART_SIZE, y: y * HEART_SIZE };
}

// the zigzag crack down the middle, from the dip at the top to the tip at the bottom
const CRACK: Point[] = [
    heartPoint(0),
    { x: 3, y: -4 * HEART_SIZE },
    { x: -3, y: 1 * HEART_SIZE },
    { x: 2.5, y: 6 * HEART_SIZE },
    heartPoint(Math.PI),
];

const WHOLE: Point[] = [];
const RIGHT_HALF: Point[] = [];   // t 0..π is the right side
const LEFT_HALF: Point[] = [];    // t π..2π is the left side
for (let i = 0; i <= 40; i++) {
    const t = (i / 40) * Math.PI * 2;
    WHOLE.push(heartPoint(t));
    if (t <= Math.PI) RIGHT_HALF.push(heartPoint(t));
    if (t >= Math.PI) LEFT_HALF.push(heartPoint(t));
}
RIGHT_HALF.push(...[...CRACK].reverse());   // close each half along the crack
LEFT_HALF.push(...CRACK);

function place(points: Point[], x: number, y: number, angle: number): Point[] {
    const c = Math.cos(angle), s = Math.sin(angle);
    return points.map(p => ({ x: x + p.x * c - p.y * s, y: y + p.x * s + p.y * c }));
}

function fillShape(gfx: Phaser.GameObjects.Graphics, pts: Point[]) {
    gfx.beginPath();
    gfx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) gfx.lineTo(pts[i].x, pts[i].y);
    gfx.closePath();
    gfx.fillPath();
}

// the lives HUD: one heart per life, and a lost life breaks its heart
export class Hearts {
    private lives = -1;               // -1 = we don't know yet (no snapshot)
    private broken: BrokenHeart[] = [];

    setLives(lives: number) {
        // lost some: break the hearts from the right end
        for (let i = lives; i < this.lives; i++) {
            this.broken.push({ x: HEARTS_X + i * HEART_GAP, y: HEARTS_Y, time: 0 });
        }
        this.lives = lives;
    }

    update(seconds: number) {
        for (const b of this.broken) b.time += seconds;
        this.broken = this.broken.filter(b => b.time < BREAK_TIME);
    }

    draw(gfx: Phaser.GameObjects.Graphics) {
        for (let i = 0; i < this.lives; i++) {
            const x = HEARTS_X + i * HEART_GAP;
            gfx.fillStyle(HEART_COLOR, 0.25);                     // soft glow
            fillShape(gfx, place(WHOLE, x, HEARTS_Y, 0).map(p => ({ x: x + (p.x - x) * 1.25, y: HEARTS_Y + (p.y - HEARTS_Y) * 1.25 })));
            gfx.fillStyle(HEART_COLOR, 1);
            fillShape(gfx, place(WHOLE, x, HEARTS_Y, 0));
            gfx.fillStyle(0xffffff, 0.55);                        // shine on the upper left
            gfx.fillCircle(x - 8 * HEART_SIZE, HEARTS_Y - 6 * HEART_SIZE, 3);
        }
        for (const b of this.broken) {
            const k = b.time / BREAK_TIME;                         // 0 -> 1
            const apart = 4 + k * 22;                              // halves drift apart
            const drop = k * k * 40;                               // and fall, faster and faster
            gfx.fillStyle(HEART_COLOR, 1 - k);
            fillShape(gfx, place(LEFT_HALF, b.x - apart, b.y + drop, -k * 0.8));
            fillShape(gfx, place(RIGHT_HALF, b.x + apart, b.y + drop, k * 0.8));
        }
    }
}
