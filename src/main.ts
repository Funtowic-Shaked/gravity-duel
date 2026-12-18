import Phaser from "phaser";
import { Keyboard } from "./client/input";
import { Connection } from "./client/net";
import { drawWorld } from "./client/render";
import { WORLD, updateShip, updateBullets } from "./shared/physics";
import type { Planet } from "./shared/physics";

const PLANET: Planet = { posX: WORLD.width / 2, posY: WORLD.height / 2 };

class GameScene extends Phaser.Scene {
  private keyboard!: Keyboard;
  private net!: Connection;
  private gfx!: Phaser.GameObjects.Graphics;

  constructor() { super("game"); }

  create() {
    this.gfx = this.add.graphics();
    this.keyboard = new Keyboard(this);
    this.net = new Connection("ws://localhost:3000");
  }

  update(_time: number, delta: number) {
    const seconds = delta / 1000;
    const input = this.keyboard.read();
    this.net.sendInput(input);

    // predict between snapshots with the shared physics
    const world = this.net.latest;
    if (world) {
      for (const p of world.players) {
        const keys = p.id === this.net.myId ? input : p.input;
        updateShip(seconds, p.ship, world.bullets, { ...keys, fire: false }, PLANET);
      }
      world.bullets = updateBullets(seconds, PLANET, world.bullets);
    }
    this.draw();
  }

  draw() {
    this.gfx.clear();
    if (this.net.latest) drawWorld(this.gfx, this.net.latest);
  }
}

new Phaser.Game({
  type: Phaser.AUTO,
  width: WORLD.width,
  height: WORLD.height,
  backgroundColor: "#05060f",
  scene: [GameScene],
});