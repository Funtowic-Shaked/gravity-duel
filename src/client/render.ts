import Phaser from "phaser";
import { pointAt, SHIP_BACK, SHIP_NOSE } from "../shared/physics";
import type { Asteroid, Planet, Ship, ShipInput, Star } from "../shared/physics";
import type {SnapshotMessage } from "../shared/messages";

// blues/purples mixed with reds (crimson, magenta, red-orange) so the sky isn't all one tone
const NEBULA_COLORS = [0x5b3cc4, 0xc2185b, 0x1e4fd8, 0xd84315, 0x8a2be2, 0x9c1c3a, 0x0f6f8f];

// Drawn ONCE on its own Graphics (never cleared): nebula clouds, then stars.
// The nebula is built from the star positions, so every player in the room
// (who all got the same stars from the server) sees the same sky.
export function drawBackGround(gfx: Phaser.GameObjects.Graphics, stars: Star[]){
    // nebula: a few clouds, each made of overlapping faint circles
    const PER_CLOUD = 16;
    const clouds = Math.min(7, Math.floor(stars.length / PER_CLOUD));   // one cloud per colour
    for (let c = 0; c < clouds; c++) {
        const center = stars[c * PER_CLOUD].pos;
        const color = NEBULA_COLORS[c % NEBULA_COLORS.length];
        for (let k = 1; k < PER_CLOUD; k++) {
            const s = stars[c * PER_CLOUD + k];
            const dx = (s.pos.x % 300) - 150;
            const dy = (s.pos.y % 300) - 150;
            gfx.fillStyle(color, 0.022);
            gfx.fillCircle(center.x + dx, center.y + dy, 70 + s.size * 90);
        }
    }
    // stars (bright ones get a soft halo)
    for (const star of stars) {
        if (star.size > 1.7) {
            gfx.fillStyle(0xbfd4ff, 0.12);
            gfx.fillCircle(star.pos.x, star.pos.y, star.size * 3);
        }
        gfx.fillStyle(0xffffff, star.alpha);
        gfx.fillCircle(star.pos.x, star.pos.y, star.size);
    }
}

export function drawWorld(gfx: Phaser.GameObjects.Graphics, snapshot: SnapshotMessage, planets: Planet[]) {
    for (const planet of planets) {
        drawPlanet(gfx, planet.posX, planet.posY, planet.radius);
    }

    // bullets (under the ships)
    for (const bullet of snapshot.bullets) {
        // trail: a short line backwards along the velocity
        gfx.lineStyle(2, bullet.color, 0.45);
        gfx.lineBetween(bullet.x, bullet.y, bullet.x - bullet.velX * 0.04, bullet.y - bullet.velY * 0.04);
        // glow + core + hot centre
        gfx.fillStyle(bullet.color, 0.25);
        gfx.fillCircle(bullet.x, bullet.y, 6);
        gfx.fillStyle(bullet.color);
        gfx.fillCircle(bullet.x, bullet.y, 3);
        gfx.fillStyle(0xffffff, 0.8);
        gfx.fillCircle(bullet.x, bullet.y, 1.2);
    }

    for (const asteroid of snapshot.asteroids) {
        drawAsteroid(gfx, asteroid);
    }

    // ships
    for (const player of snapshot.players) {
        if (player.lives > 0)
            drawShip(gfx, player.ship, player.input);
    }
}

// a bumpy rock: 10 points around a circle, each pushed in a bit by a fixed pseudo-random amount
function drawAsteroid(gfx: Phaser.GameObjects.Graphics, a: Asteroid) {
    const points: { x: number; y: number }[] = [];
    for (let k = 0; k < 10; k++) {
        const bump = 0.72 + 0.28 * fract(Math.sin((k + 1) * 12.9898 + a.seed) * 43758.5453);
        const ang = a.angle + (k / 10) * Math.PI * 2;
        points.push({ x: a.x + Math.cos(ang) * a.radius * bump, y: a.y + Math.sin(ang) * a.radius * bump });
    }
    gfx.fillStyle(0x5e5048, 1);
    fillPoly(gfx, points);
    // two craters, rotating with the rock
    gfx.fillStyle(0x3f352f, 0.9);
    gfx.fillCircle(a.x + Math.cos(a.angle) * a.radius * 0.35, a.y + Math.sin(a.angle) * a.radius * 0.35, a.radius * 0.22);
    gfx.fillCircle(a.x + Math.cos(a.angle + 2.4) * a.radius * 0.3, a.y + Math.sin(a.angle + 2.4) * a.radius * 0.3, a.radius * 0.15);
    gfx.lineStyle(1.5, 0x9c8a7a, 0.9);
    strokePoly(gfx, points);
}

function fract(v: number): number {
    return v - Math.floor(v);
}

function drawPlanet(gfx: Phaser.GameObjects.Graphics, x: number, y: number, r: number) {
    // glow: big faint circles
    gfx.fillStyle(0x4f6dff, 0.05);
    gfx.fillCircle(x, y, r * 2.2);
    gfx.fillStyle(0x4f6dff, 0.08);
    gfx.fillCircle(x, y, r * 1.6);
    gfx.fillStyle(0x4f6dff, 0.12);
    gfx.fillCircle(x, y, r * 1.25);
    // body
    gfx.fillStyle(0x3b4cca);
    gfx.fillCircle(x, y, r);
    // shadow (bottom-right) and highlight (top-left) give it a 3D look
    gfx.fillStyle(0x1f2a80, 0.8);
    gfx.fillCircle(x + r * 0.25, y + r * 0.25, r * 0.75);
    gfx.fillStyle(0x7f95ff, 0.45);
    gfx.fillCircle(x - r * 0.35, y - r * 0.35, r * 0.35);
    // atmosphere ring
    gfx.lineStyle(2, 0x9fb4ff, 0.5);
    gfx.strokeCircle(x, y, r + 3);
}

function drawShip(gfx: Phaser.GameObjects.Graphics, ship: Ship, input: ShipInput) {
  const back = ship.angle + Math.PI;
  // glow
  gfx.fillStyle(ship.color, 0.12);
  gfx.fillCircle(ship.x, ship.y, 20);
  // flame: random length every frame makes it flicker
  if (input.thrust) {
    const outer = [
      pointAt(ship, back - 0.35, 7),
      pointAt(ship, back, 12 + Math.random() * 9),
      pointAt(ship, back + 0.35, 7),
    ];
    gfx.fillStyle(0xff8a3d, 0.9);
    fillPoly(gfx, outer);
    const inner = [
      pointAt(ship, back - 0.2, 6),
      pointAt(ship, back, 9 + Math.random() * 5),
      pointAt(ship, back + 0.2, 6),
    ];
    gfx.fillStyle(0xffe08a, 1);
    fillPoly(gfx, inner);
  }
  // side thrusters (A/D): a short white puff. Strafe pushes along the screen's x axis,
  // so the gas comes out the opposite way: strafe right (+1) -> puff on the left.
  if (input.strafe !== 0) {
    for (let i = 0; i < 4; i++) {
      const dist = 9 + i * 4 + Math.random() * 2;
      gfx.fillStyle(0xffffff, 0.8 - i * 0.2);
      gfx.fillCircle(ship.x - input.strafe * dist, ship.y + (Math.random() - 0.5) * 3, 2.5 - i * 0.5);
    }
  }
  // front thrusters (Down): two small white puffs from the sides of the nose, pointing forward
  if (input.reverse) {
    const fx = Math.cos(ship.angle);
    const fy = Math.sin(ship.angle);
    for (const side of [-0.7, 0.7]) {
      const base = pointAt(ship, ship.angle + side, 9);
      for (let i = 0; i < 3; i++) {
        const dist = 3 + i * 3 + Math.random() * 1.5;
        gfx.fillStyle(0xffffff, 0.75 - i * 0.22);
        gfx.fillCircle(base.x + fx * dist, base.y + fy * dist, 1.8 - i * 0.4);
      }
    }
  }
  // body: an arrowhead with a notch at the back
  const body = [
    pointAt(ship, ship.angle, SHIP_NOSE + 2),
    pointAt(ship, ship.angle + 2.4, SHIP_BACK + 2),
    pointAt(ship, back, 5),
    pointAt(ship, ship.angle - 2.4, SHIP_BACK + 2),
  ];
  gfx.fillStyle(ship.color);
  fillPoly(gfx, body);
  gfx.lineStyle(1.5, 0xffffff, 0.55);
  strokePoly(gfx, body);
  // cockpit
  const cockpit = pointAt(ship, ship.angle, 4);
  gfx.fillStyle(0xffffff, 0.75);
  gfx.fillCircle(cockpit.x, cockpit.y, 2.5);
}

// trace a closed shape through the points (Phaser's fillPoints wants Vector2 objects,
// so we draw the path ourselves from plain {x, y} points)
function tracePoly(gfx: Phaser.GameObjects.Graphics, pts: { x: number; y: number }[]) {
  gfx.beginPath();
  gfx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) gfx.lineTo(pts[i].x, pts[i].y);
  gfx.closePath();
}
function fillPoly(gfx: Phaser.GameObjects.Graphics, pts: { x: number; y: number }[]) {
  tracePoly(gfx, pts);
  gfx.fillPath();
}
function strokePoly(gfx: Phaser.GameObjects.Graphics, pts: { x: number; y: number }[]) {
  tracePoly(gfx, pts);
  gfx.strokePath();
}

export function drawResult(text: Phaser.GameObjects.Text, result: "win" | "lose", lives: Phaser.GameObjects.Text) {
    text.setText(result === "win" ? "You win!" : "You're out!");
    if(result === "lose")
        lives.setText("lives: 0");

}
