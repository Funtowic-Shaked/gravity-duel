import Phaser from "phaser";
import { Keyboard } from "./client/input";
import { Connection } from "./client/net";
import { drawBackGround, drawResult, drawWorld } from "./client/render";
import { WORLD, PLANET_RADIUS, updateShip, updateBullets } from "./shared/physics";
import type { Planet } from "./shared/physics";
import "./style.css";
import type { ModeId } from "./shared/modes";
import { MenuScene } from "./client/menu"




const PLANET: Planet = { posX: WORLD.width / 2, posY: WORLD.height / 2, radius: PLANET_RADIUS };

class GameScene extends Phaser.Scene {
  private keyboard!: Keyboard;
  private net!: Connection;
  private gfx!: Phaser.GameObjects.Graphics;
  private bgGfx!: Phaser.GameObjects.Graphics;   // stars + nebula, drawn once
  private bgDrawn = false;
  private resultText!: Phaser.GameObjects.Text;
  private livesText!: Phaser.GameObjects.Text;
  private mode!: ModeId;
  private leaving = false;   // true once the game ended and we're heading back to the menu

  constructor() { super("game"); }
  init(data: { mode: ModeId }){
     this.mode= data.mode
     // the scene object is reused for the next game, so reset its flags
     this.leaving = false;
     this.bgDrawn = false;
  }
  create() {
    // creation order = drawing order: background, world, then text on top
    this.bgGfx = this.add.graphics();
    this.gfx = this.add.graphics();
    this.resultText = this.add.text(WORLD.width / 2, 40, "", { fontSize: "32px", color: "#ffffff" }).setOrigin(0.5);
    this.livesText = this.add.text(WORLD.width / 8, WORLD.height - 40, "", { fontSize: "18px", color: "#ffffff" }).setOrigin(0.5);
    this.keyboard = new Keyboard(this);
    this.net = new Connection(import.meta.env.VITE_SERVER_URL ?? "ws://localhost:3000", this.mode);
    // when this scene closes (back to the menu), close the connection so the server removes us from the room
    this.events.once("shutdown", () => this.net.close());
  }

  update(_time: number, delta: number) {
    const seconds = delta / 1000;
    const input = this.keyboard.read();
    this.net.sendInput(input);

    // predict between snapshots with the shared physics
    const world = this.net.latest;
    if (world !== null) {
      if (world.phase === "playing") {
        for (const p of world.players) {
          const keys = p.id === this.net.myId ? input : p.input;
          updateShip(seconds, p.ship, world.bullets, { ...keys, fire: false }, [PLANET]);
        }
        world.bullets = updateBullets(seconds, [PLANET], world.bullets);
        const player = world.players.find((p) => (p.id === this.net.myId));
        if (player !== undefined) {
          this.livesText.setText("lives: " + player.lives)
        }
      }
    }
    this.draw();
  }

  draw() {
    // the stars arrive once, in the welcome, so draw the background the first time they are here
    if (!this.bgDrawn && this.net.stars.length > 0) {
      drawBackGround(this.bgGfx, this.net.stars);
      this.bgDrawn = true;
    }
    this.gfx.clear();
    if (this.net.latest) {
      drawWorld(this.gfx, this.net.latest);
      if (this.net.latest.phase === "playing") {
        this.resultText.setText("")
      }
      if (!this.leaving && this.net.latest.phase === "waiting") {
        const count = this.net.latest.players.length;
        const startsIn = this.net.latest.startsIn;
        this.resultText.setText(startsIn === null
          ? `Waiting for players ... (${count})`
          : `Starting in ${Math.ceil(startsIn)}s  (${count} players)`);
      }
    }
    if (this.net.result) drawResult(this.resultText, this.net.result, this.livesText);

    // the game ended for us: show the result for 3 seconds, then back to the menu (only schedule it once)
    if (this.net.result && !this.leaving) {
      this.leaving = true;
      this.time.delayedCall(3000, () => this.scene.start("menu"));
    }

  }
}

new Phaser.Game({
  type: Phaser.AUTO,
  width: WORLD.width,
  height: WORLD.height,
  backgroundColor: "#05060f",
  parent: "app",
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: [MenuScene, GameScene]
});