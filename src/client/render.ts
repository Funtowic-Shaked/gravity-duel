import Phaser from "phaser";
import { pointAt, SHIP_BACK, SHIP_NOSE } from "../shared/physics";
import type { Asteroid, Planet, Ship, ShipInput } from "../shared/physics";
import type {SnapshotMessage } from "../shared/messages";
import type { Camera } from "./camera";

// everything is drawn in map coordinates. gfx itself is moved, so the right part of the map is on the screen.
// camera.near() handles the joined edges, camera.sees() skips what is outside the screen
export function drawWorld(gfx: Phaser.GameObjects.Graphics, snapshot: SnapshotMessage, planets: Planet[], myId: string, camera: Camera) {
    for (const planet of planets) {
        const spot = { x: planet.posX, y: planet.posY };
        if (!camera.sees(spot, planet.radius * 2.2)) continue;
        const { x, y } = camera.near(spot);
        drawPlanet(gfx, x, y, planet.radius, planet.color);
    }
    // a small station at every start spot, marked in the colour of the ship that starts there
    for (const player of snapshot.players) {
        if (!camera.sees(player.spawn, 40)) continue;
        const { x, y } = camera.near(player.spawn);
        drawStation(gfx, x, y, player.color);
    }

    // bullets (under the ships)
    for (const shot of snapshot.bullets) {
        if (!camera.sees(shot, 40)) continue;
        const bullet = camera.near(shot);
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
        if (camera.sees(asteroid, 40)) drawAsteroid(gfx, camera.near(asteroid));
    }

    // ships
    for (const player of snapshot.players) {
        if (player.lives > 0 && camera.sees(player.ship, 40))
            drawShip(gfx, camera.near(player.ship), player.input, player.id === myId);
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

// k < 1 = darker, k > 1 = brighter
function shade(color: number, k: number): number {
    const part = (shift: number) => Math.min(255, Math.round(((color >> shift) & 255) * k));
    return (part(16) << 16) | (part(8) << 8) | part(0);
}

function drawPlanet(gfx: Phaser.GameObjects.Graphics, x: number, y: number, r: number, color: number) {
    // glow: big faint circles
    const glow = shade(color, 1.35);
    gfx.fillStyle(glow, 0.05);
    gfx.fillCircle(x, y, r * 2.2);
    gfx.fillStyle(glow, 0.08);
    gfx.fillCircle(x, y, r * 1.6);
    gfx.fillStyle(glow, 0.12);
    gfx.fillCircle(x, y, r * 1.25);
    // body
    gfx.fillStyle(color);
    gfx.fillCircle(x, y, r);
    // shadow (bottom-right) and highlight (top-left) give it a 3D look
    gfx.fillStyle(shade(color, 0.6), 0.8);
    gfx.fillCircle(x + r * 0.25, y + r * 0.25, r * 0.75);
    gfx.fillStyle(shade(color, 1.8), 0.45);
    gfx.fillCircle(x - r * 0.35, y - r * 0.35, r * 0.35);
    // atmosphere ring
    gfx.lineStyle(2, shade(color, 2), 0.5);
    gfx.strokeCircle(x, y, r + 3);
}

// every ship has the same size. isMe: your own ship has a brighter outline and a thin circle in its colour,
// so you find it at a glance (in Teams your teammates have the same colour, but no circle)
function drawShip(gfx: Phaser.GameObjects.Graphics, ship: Ship, input: ShipInput, isMe: boolean) {
  const back = ship.angle + Math.PI;
  const scale = 1.2;
  if (isMe) {
    gfx.lineStyle(1.5, ship.color, 0.45);
    gfx.strokeCircle(ship.x, ship.y, 21);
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
  if (isMe) gfx.lineStyle(2, 0xffffff, 0.95);   // brighter outline for your ship
  else gfx.lineStyle(2, 0xffffff, 0.6);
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
