import Phaser from "phaser";
import type { Nebula, Star } from "../shared/physics";
import { VIEW, WORLD } from "../shared/physics";
import type { Camera } from "./camera";

const PUFFS = 15;          // circles in one nebula cloud
const CLOUD_SCALE = 0.25;  // the clouds are blurry anyway, so a small picture is enough
const FAR = 0.5;           // the small stars move at half the speed, so they look farther away

// The background: nebula clouds and stars. Each layer is painted once on a picture that repeats
// in every direction, and then we only slide the pictures. The server sends the clouds and stars, so everybody sees the same sky
export class Sky {
    private clouds: Phaser.GameObjects.TileSprite;
    private farStars: Phaser.GameObjects.TileSprite;
    private nearStars: Phaser.GameObjects.TileSprite;

    constructor(scene: Phaser.Scene, stars: Star[], nebulas: Nebula[]) {
        const layer = (key: string, width: number, height: number, paint: (ctx: CanvasRenderingContext2D) => void) => {
            if (scene.textures.exists(key)) scene.textures.remove(key);   // left over from the last game
            const texture = scene.textures.createCanvas(key, width, height)!;
            paint(texture.getContext());
            texture.refresh();
            return scene.add.tileSprite(0, 0, VIEW.width, VIEW.height, key).setOrigin(0).setDepth(-1);
        };
        this.clouds = layer("clouds", WORLD.width * CLOUD_SCALE, WORLD.height * CLOUD_SCALE, ctx => paintClouds(ctx, nebulas));
        this.clouds.setTileScale(1 / CLOUD_SCALE);
        // one screen of stars, repeated. The map is exactly 4 x 4 screens, so it fits without a seam
        this.farStars = layer("farStars", VIEW.width, VIEW.height, ctx => paintStars(ctx, stars.filter(s => s.size < 1)));
        this.nearStars = layer("nearStars", VIEW.width, VIEW.height, ctx => paintStars(ctx, stars.filter(s => s.size >= 1)));
    }

    follow(camera: Camera) {
        this.clouds.setTilePosition(camera.left * CLOUD_SCALE, camera.top * CLOUD_SCALE);
        this.farStars.setTilePosition(camera.left * FAR, camera.top * FAR);
        this.nearStars.setTilePosition(camera.left, camera.top);
    }
}

function css(color: number, alpha: number): string {
    return `rgba(${color >> 16}, ${(color >> 8) & 255}, ${color & 255}, ${alpha})`;
}

function circle(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
}

// each cloud is many faint circles on top of each other, so the middle glows and the edges fade.
// the "random" offsets come from the cloud's position, so a map looks the same every time
function paintClouds(ctx: CanvasRenderingContext2D, nebulas: Nebula[]) {
    ctx.scale(CLOUD_SCALE, CLOUD_SCALE);
    for (const n of nebulas) {
        const rand = (k: number) => {   // 0..1
            const v = Math.sin(k * 12.9898 + n.x + n.y * 0.37) * 43758.5453;
            return v - Math.floor(v);
        };
        ctx.fillStyle = css(n.color, 0.022);
        for (let k = 0; k < PUFFS; k++) {
            const x = n.x + (rand(k * 3) - 0.5) * 300 * n.size;
            const y = n.y + (rand(k * 3 + 1) - 0.5) * 300 * n.size;
            const radius = (115 + rand(k * 3 + 2) * 90) * n.size;
            // a cloud that sticks out of the map comes back on the other side
            for (const dx of [-WORLD.width, 0, WORLD.width]) {
                for (const dy of [-WORLD.height, 0, WORLD.height]) circle(ctx, x + dx, y + dy, radius);
            }
        }
    }
}

// stars (bright ones get a soft halo)
function paintStars(ctx: CanvasRenderingContext2D, stars: Star[]) {
    for (const star of stars) {
        if (star.size > 1.7) {
            ctx.fillStyle = css(0xbfd4ff, 0.12);
            circle(ctx, star.pos.x, star.pos.y, star.size * 3);
        }
        ctx.fillStyle = css(0xffffff, star.alpha);
        circle(ctx, star.pos.x, star.pos.y, star.size);
    }
}
