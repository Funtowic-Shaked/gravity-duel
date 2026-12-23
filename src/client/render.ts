import Phaser from "phaser";
import { pointAt, SHIP_BACK, SHIP_NOSE } from "../shared/physics";
import type { Asteroid, Nebula, Planet, Ship, ShipInput, Star } from "../shared/physics";
import type {SnapshotMessage } from "../shared/messages";

const PUFFS = 15;   // circles in one nebula cloud

// Drawn ONCE on its own Graphics (never cleared): nebula clouds, then stars.
// The server sends both, so every player in the room sees the same sky.
export function drawBackGround(gfx: Phaser.GameObjects.Graphics, stars: Star[], nebulas: Nebula[]){
    // each cloud is many faint circles on top of each other, so the middle glows and the edges fade.
    // the "random" offsets come from the cloud's position, so a map looks the same every time
    for (const n of nebulas) {
        const rand = (k: number) => fract(Math.sin(k * 12.9898 + n.x + n.y * 0.37) * 43758.5453);   // 0..1
        gfx.fillStyle(n.color, 0.022);
        for (let k = 0; k < PUFFS; k++) {
            const dx = (rand(k * 3) - 0.5) * 300 * n.size;
            const dy = (rand(k * 3 + 1) - 0.5) * 300 * n.size;
            gfx.fillCircle(n.x + dx, n.y + dy, (115 + rand(k * 3 + 2) * 90) * n.size);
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

export function drawWorld(gfx: Phaser.GameObjects.Graphics, snapshot: SnapshotMessage, planets: Planet[], myId: string) {
    for (const planet of planets) {
        drawPlanet(gfx, planet.posX, planet.posY, planet.radius);
    }
    // a small station at every start spot, marked in the colour of the ship that starts there
    for (const player of snapshot.players) {
        drawStation(gfx, player.spawn.x, player.spawn.y, player.color);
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
            drawShip(gfx, player.ship, player.input, player.id === myId);
    }
}

// start station: a metal octagon pad with a ring and 4 marker lights in the ship's colour (looks only, nothing collides with it)
function drawStation(gfx: Phaser.GameObjects.Graphics, x: number, y: number, color: number) {
    gfx.lineStyle(1, color, 0.25);                      // faint outer ring
    gfx.strokeCircle(x, y, 30);
    const pad: { x: number; y: number }[] = [];
    for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
        pad.push({ x: x + Math.cos(a) * 17, y: y + Math.sin(a) * 17 });
    }
    gfx.fillStyle(0x2a2f45, 0.9);
    fillPoly(gfx, pad);
    gfx.lineStyle(1.5, 0x8a93b8, 0.8);
    strokePoly(gfx, pad);
    gfx.lineStyle(2, color, 0.8);                       // coloured landing ring
    gfx.strokeCircle(x, y, 10);
    gfx.fillStyle(0x161a28, 1);
    gfx.fillCircle(x, y, 5);
    for (let k = 0; k < 4; k++) {                       // marker lights on the corners
        const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
        const lx = x + Math.cos(a) * 14, ly = y + Math.sin(a) * 14;
        gfx.fillStyle(color, 0.3);
        gfx.fillCircle(lx, ly, 4);
        gfx.fillStyle(color, 1);
        gfx.fillCircle(lx, ly, 2);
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

// isMe: your own ship is a bit bigger, has a thick outline and a faint circle in its colour,
// so you find it at a glance (in Teams your teammates have the same colour, but no circle)
function drawShip(gfx: Phaser.GameObjects.Graphics, ship: Ship, input: ShipInput, isMe: boolean) {
  const back = ship.angle + Math.PI;
  const scale = isMe ? 1.2 : 1;
  if (isMe) {
    gfx.fillStyle(ship.color, 0.14);
    gfx.fillCircle(ship.x, ship.y, 26);
    gfx.lineStyle(2, ship.color, 0.5);
    gfx.strokeCircle(ship.x, ship.y, 26);
  }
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
    pointAt(ship, ship.angle, (SHIP_NOSE + 2) * scale),
    pointAt(ship, ship.angle + 2.4, (SHIP_BACK + 2) * scale),
    pointAt(ship, back, 5 * scale),
    pointAt(ship, ship.angle - 2.4, (SHIP_BACK + 2) * scale),
  ];
  gfx.fillStyle(ship.color);
  fillPoly(gfx, body);
  if (isMe) gfx.lineStyle(3, 0xffffff, 0.95);   // bold outline for your ship
  else gfx.lineStyle(1.5, 0xffffff, 0.55);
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

export function drawResult(text: Phaser.GameObjects.Text, result: "win" | "lose") {
    text.setText(result === "win" ? "You win!" : "You're out!");

}
