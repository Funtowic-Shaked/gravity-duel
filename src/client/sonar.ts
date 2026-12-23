import Phaser from "phaser";
import type { Planet, Position } from "../shared/physics";
import { VIEW, WORLD } from "../shared/physics";
import { type Player, SONAR_EVERY } from "../shared/messages";
import type { Camera } from "./camera";

const MAP = { width: 256, height: 144 };                 // the small map, same shape as the big one
const MAP_X = VIEW.width - MAP.width - 20;               // bottom-right corner
const MAP_Y = VIEW.height - MAP.height - 20;
const SCALE = MAP.width / WORLD.width;
const EDGE = 34;                                         // px from the screen's edge to the arrows
const BOTTOM_EDGE = 85;                                  // more room at the bottom, the hearts are there
const RING_TIME = 0.9;                                   // seconds the sonar wave takes to leave the screen

interface Blip extends Position {
    color: number;
}

// Every few seconds a ping finds all the other ships. Until the next ping you see where they WERE:
// as fading dots on the small map, and as arrows at the edge for ships outside your screen
export class Sonar {
    private blips: Blip[] = [];
    private age = SONAR_EVERY;   // seconds since the last ping

    update(seconds: number, players: Player[], myId: string) {
        this.age += seconds;
        if (this.age < SONAR_EVERY) return;
        this.age = 0;
        this.blips = players
            .filter(p => p.id !== myId && p.lives > 0)
            .map(p => ({ x: p.ship.x, y: p.ship.y, color: p.ship.color }));
    }

    draw(gfx: Phaser.GameObjects.Graphics, camera: Camera, planets: Planet[], me: Player | undefined) {
        // the wave that runs out from the middle of the screen
        if (this.age < RING_TIME) {
            const t = this.age / RING_TIME;
            gfx.lineStyle(2, 0x7fd8ff, 0.22 * (1 - t));
            gfx.strokeCircle(VIEW.width / 2, VIEW.height / 2, 30 + t * 900);
        }
        const fade = 1 - 0.75 * this.age / SONAR_EVERY;   // bright right after a ping
        this.drawMap(gfx, camera, planets, me, fade);
        this.drawArrows(gfx, camera, fade);
    }

    private drawArrows(gfx: Phaser.GameObjects.Graphics, camera: Camera, fade: number) {
        const halfX = VIEW.width / 2 - EDGE;
        for (const blip of this.blips) {
            if (camera.sees(blip, 0)) continue;
            const spot = camera.near(blip);
            const dx = spot.x - camera.x;
            const dy = spot.y - camera.y;
            const halfY = VIEW.height / 2 - (dy > 0 ? BOTTOM_EDGE : EDGE);
            const shrink = Math.min(halfX / Math.abs(dx), halfY / Math.abs(dy));   // walk back along the line until we are on the screen
            const x = VIEW.width / 2 + dx * shrink;
            const y = VIEW.height / 2 + dy * shrink;
            const a = Math.atan2(dy, dx);
            const corner = (turn: number, r: number) => ({ x: x + Math.cos(a + turn) * r, y: y + Math.sin(a + turn) * r });
            const tip = corner(0, 14), left = corner(2.5, 12), right = corner(-2.5, 12);
            gfx.fillStyle(blip.color, fade);
            gfx.fillTriangle(tip.x, tip.y, left.x, left.y, right.x, right.y);
        }
    }

    private drawMap(gfx: Phaser.GameObjects.Graphics, camera: Camera, planets: Planet[], me: Player | undefined, fade: number) {
        gfx.fillStyle(0x0a0e1f, 0.7);
        gfx.fillRect(MAP_X, MAP_Y, MAP.width, MAP.height);
        for (const p of planets) {
            gfx.fillStyle(p.color, 0.6);
            gfx.fillCircle(MAP_X + p.posX * SCALE, MAP_Y + p.posY * SCALE, Math.max(1.5, p.radius * SCALE));
        }
        for (const blip of this.blips) {
            gfx.fillStyle(blip.color, fade);
            gfx.fillCircle(MAP_X + blip.x * SCALE, MAP_Y + blip.y * SCALE, 3.5);
        }
        // you: a white dot that always moves
        if (me !== undefined && me.lives > 0) {
            gfx.fillStyle(0xffffff, 1);
            gfx.fillCircle(MAP_X + camera.x * SCALE, MAP_Y + camera.y * SCALE, 3);
        }
        gfx.lineStyle(1, 0x7fd8ff, 0.5);
        gfx.strokeRect(MAP_X, MAP_Y, MAP.width, MAP.height);
    }
}
