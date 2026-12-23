import Phaser from "phaser";
import type { Camera } from "./camera";

// one spark of an explosion
interface Particle {
    x: number;
    y: number;
    velX: number;
    velY: number;
    life: number;      // seconds left
    maxLife: number;
    size: number;
    color: number;
}

// a bright circle that grows and fades in the first moment of the blast
interface Flash {
    x: number;
    y: number;
    size: number;
    life: number;
}

const FIRE_COLORS = [0xffe08a, 0xffb347, 0xff7a3d, 0xff4d2e, 0x9c8a7a];   // yellow -> red -> rock dust
const FLASH_TIME = 0.25;

// client-only eye candy: the server only says "boom at (x, y)", the particles are drawn here
export class Effects {
    private particles: Particle[] = [];
    private flashes: Flash[] = [];

    explode(x: number, y: number, size: number) {
        this.flashes.push({ x, y, size, life: FLASH_TIME });
        const count = Math.round(10 + size * 1.2);
        for (let i = 0; i < count; i++) {
            const a = Math.random() * Math.PI * 2;
            const speed = 40 + Math.random() * size * 9;
            const life = 0.4 + Math.random() * 0.6;
            this.particles.push({
                x, y,
                velX: Math.cos(a) * speed,
                velY: Math.sin(a) * speed,
                life, maxLife: life,
                size: 1 + Math.random() * 2.5,
                color: FIRE_COLORS[Math.floor(Math.random() * FIRE_COLORS.length)],
            });
        }
    }

    update(seconds: number) {
        for (const p of this.particles) {
            p.x += p.velX * seconds;
            p.y += p.velY * seconds;
            p.velX *= 0.96;   // drag: sparks slow down
            p.velY *= 0.96;
            p.life -= seconds;
        }
        for (const f of this.flashes) f.life -= seconds;
        this.particles = this.particles.filter(p => p.life > 0);
        this.flashes = this.flashes.filter(f => f.life > 0);
    }

    draw(gfx: Phaser.GameObjects.Graphics, camera: Camera) {
        for (const f of this.flashes.map(f => camera.near(f))) {
            const t = 1 - f.life / FLASH_TIME;   // 0 -> 1 over the flash
            gfx.fillStyle(0xff9a3d, 0.35 * (1 - t));
            gfx.fillCircle(f.x, f.y, f.size * (1.2 + t * 2.2));
            gfx.fillStyle(0xffffff, 0.8 * (1 - t));
            gfx.fillCircle(f.x, f.y, f.size * (0.6 + t));
        }
        for (const p of this.particles.map(p => camera.near(p))) {
            const k = p.life / p.maxLife;   // 1 -> 0: fade and shrink
            gfx.fillStyle(p.color, k);
            gfx.fillCircle(p.x, p.y, p.size * (0.5 + k * 0.5));
        }
    }
}
