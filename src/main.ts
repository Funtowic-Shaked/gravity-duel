import Phaser from "phaser";
import { Keyboard } from "./client/input";
import { Connection } from "./client/net";
import { drawResult, drawWorld } from "./client/render";
import { type ShipInput, VIEW, placeAt, updateShip, updateBullets, updateAsteroids } from "./shared/physics";
import { Effects } from "./client/effects";
import { Hearts } from "./client/hearts";
import { Camera } from "./client/camera";
import { Sky } from "./client/sky";
import { Smoother } from "./client/smooth";
import { Sonar } from "./client/sonar";
import { type Player, type SnapshotMessage, watchedSpot } from "./shared/messages";
import "./style.css";
import { BOT_LEVELS, MODES, type BotLevel, type ModeId } from "./shared/modes";
import { MenuScene } from "./client/menu"
import { cheat, onTyped } from "./client/secret";





class GameScene extends Phaser.Scene {
  private keyboard!: Keyboard;
  private net!: Connection;
  private gfx!: Phaser.GameObjects.Graphics;
  private sky: Sky | null = null;                // stars + nebula, made when the welcome message is here
  private view = new Camera();                   // follows your ship
  private sonar = new Sonar();
  private smoother = new Smoother();
  private players: Player[] = [];                // the players as we draw them, without the small jumps of the snapshots
  private resultText!: Phaser.GameObjects.Text;
  private hudGfx!: Phaser.GameObjects.Graphics;   // hearts, drawn on top of everything
  private hearts = new Hearts();
  private skipButton!: Phaser.GameObjects.Text;   // lobby only: start early when everyone presses it
  private botButtons!: Phaser.GameObjects.Container;   // lobby only: fill a free seat with a bot
  private mode!: ModeId;
  private dev = false;   // developer mode: alone in a private room
  private effects = new Effects();   // explosion particles
  private leaving = false;   // true once the game ended and we're heading back to the menu

  constructor() { super("game"); }
  init(data: { mode: ModeId; dev?: boolean }){
     this.mode= data.mode
     this.dev = data.dev === true;
     // the scene object is reused for the next game, so reset its flags
     this.leaving = false;
     this.effects = new Effects();
     this.hearts = new Hearts();
     this.sky = null;
     this.view = new Camera();
     this.sonar = new Sonar();
     this.smoother = new Smoother();
     this.players = [];
  }
  create() {
    // creation order = drawing order: world, then text on top (the sky comes later but has a lower depth)
    this.gfx = this.add.graphics();
    this.resultText = this.add.text(VIEW.width / 2, 40, "", { fontSize: "32px", color: "#ffffff" }).setOrigin(0.5);
    this.hudGfx = this.add.graphics();
    this.skipButton = this.add.text(VIEW.width / 2, 95, "", { fontSize: "24px", color: "#ffffff", backgroundColor: "#3b4cca", padding: { x: 16, y: 8 } })
      .setOrigin(0.5).setVisible(false).setInteractive({ useHandCursor: true });
    this.skipButton.on("pointerdown", () => this.net.sendSkip());
    // "Add a bot:  Easy  Medium  Hard", at the bottom of the screen
    this.botButtons = this.add.container(VIEW.width / 2, VIEW.height - 40).setVisible(false);
    this.botButtons.add(this.add.text(-180, 0, "Add a bot:", { fontSize: "24px", color: "#ffffff" }).setOrigin(1, 0.5));
    (Object.keys(BOT_LEVELS) as BotLevel[]).forEach((level, i) => {
      const button = this.add.text(-90 + i * 130, 0, BOT_LEVELS[level].label, { fontSize: "24px", color: "#ffffff", backgroundColor: BOT_LEVELS[level].color, padding: { x: 16, y: 8 } })
        .setOrigin(0.5).setInteractive({ useHandCursor: true });
      button.on("pointerdown", () => this.net.sendAddBot(level));
      this.botButtons.add(button);
    });
    this.keyboard = new Keyboard(this);
    this.net = new Connection(import.meta.env.VITE_SERVER_URL ?? "ws://localhost:3000", this.mode, this.dev);
    if (this.dev) {
      // alone there is no winner, so Esc is the way out
      this.add.text(20, 20, "DEVELOPER MODE  (Esc = menu)", { fontSize: "18px", color: "#ffd166" });
      this.input.keyboard!.on("keydown-ESC", () => {
        if (!this.leaving) this.scene.start("menu");   // after a loss the 3 second timer already does this
      });
    }
    // only you see this text, your friends don't
    const cheatText = this.add.text(20, 50, "CHEAT MODE", { fontSize: "18px", color: "#ff4d6d" }).setVisible(cheat.on);
    onTyped(this, "iownyou", () => {
      cheat.on = !cheat.on;
      cheatText.setVisible(cheat.on);
    });
    // when this scene closes (back to the menu), close the connection so the server removes us from the room
    this.events.once("shutdown", () => this.net.close());
  }

  update(_time: number, delta: number) {
    const seconds = delta / 1000;
    const input = this.keyboard.read();
    this.net.sendInput(input, cheat.on);

    // predict between snapshots with the shared physics
    const world = this.net.latest;
    if (world !== null) {
      // small steps like on the server: in one big step (a slow frame) a ship could fly into a planet
      const steps = Math.max(1, Math.round(Math.min(seconds, 0.25) * 60));
      for (let i = 0; i < steps; i++) this.predict(world, input, Math.min(seconds, 0.25) / steps);
      const me = world.players.find(p => p.id === this.net.myId);
      if (me !== undefined) this.hearts.setLives(me.lives);         // a lost life breaks a heart
      this.players = this.smoother.update(seconds, world.players);
      this.view.lookAt(watchedSpot(this.players, this.net.myId));
      if (world.phase !== "waiting") this.sonar.update(seconds, this.players, this.net.myId);
    }
    // explosions the server told us about: particles + a small screen shake for big ones
    for (const e of this.net.explosions) {
      this.effects.explode(e.x, e.y, e.size);
      if (e.size > 14) this.cameras.main.shake(180, 0.002 + e.size * 0.0002);
    }
    this.net.explosions = [];
    this.effects.update(seconds);
    this.hearts.update(seconds);
    this.draw();
  }

  // move everything a little further, with the same physics as the server
  private predict(world: SnapshotMessage, input: ShipInput, seconds: number) {
    world.time += seconds;
    const planets = placeAt(this.net.planets, world.time);
    updateAsteroids(seconds, planets, world.asteroids);   // asteroids move in every phase
    if (world.phase !== "playing") return;
    for (const p of world.players) {
      const keys = p.id === this.net.myId ? input : p.input;
      updateShip(seconds, p.ship, world.bullets, { ...keys, fire: false }, planets);
    }
    world.bullets = updateBullets(seconds, planets, world.bullets);
  }

  // shown while the lobby countdown runs, until every player pressed it
  private drawSkipButton() {
    const world = this.net.latest;
    const show = world !== null && world.phase === "waiting" && world.startsIn !== null && world.skips.length < world.players.length;
    this.skipButton.setVisible(show);
    if (!show) return;
    const pressed = world.skips.includes(this.net.myId);
    const votes = `${world.skips.length}/${world.players.length}`;
    this.skipButton.setText(pressed ? `Waiting for the others (${votes})` : `Skip (${votes})`);
    this.skipButton.setAlpha(pressed ? 0.5 : 1);
  }

  // shown in the lobby while there are free seats
  private drawBotButtons() {
    const world = this.net.latest;
    this.botButtons.setVisible(world !== null && world.phase === "waiting" && !this.dev && world.players.length < MODES[this.mode].size);
  }

  draw() {
    // the stars arrive once, in the welcome, so make the sky the first time they are here
    if (this.sky === null && this.net.stars.length > 0) this.sky = new Sky(this, this.net.stars, this.net.nebulas);
    this.sky?.follow(this.view);
    this.gfx.clear();
    this.gfx.setPosition(-this.view.left, -this.view.top);
    this.hudGfx.clear();
    this.drawSkipButton();
    this.drawBotButtons();
    if (this.net.latest) {
      const planets = placeAt(this.net.planets, this.net.latest.time);
      drawWorld(this.gfx, { ...this.net.latest, players: this.players }, planets, this.net.myId, this.view);
      this.effects.draw(this.gfx, this.view);
      if (this.net.latest.phase !== "waiting") this.sonar.draw(this.hudGfx, this.view, planets, this.players.find(p => p.id === this.net.myId));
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
    if (this.net.result) drawResult(this.resultText, this.net.result);
    this.hearts.draw(this.hudGfx);

    // the game ended for us: show the result for 3 seconds, then back to the menu (only schedule it once)
    if (this.net.result && !this.leaving) {
      this.leaving = true;
      // real-time timer: Phaser's clock (this.time) stops in a background tab, so tabs would leave one after another
      setTimeout(() => {
        this.net.close();              // leave the room now, even if this tab isn't drawing
        this.scene.start("menu");
      }, 3000);
    }

  }
}

new Phaser.Game({
  type: Phaser.AUTO,
  width: VIEW.width,
  height: VIEW.height,
  backgroundColor: "#05060f",
  parent: "app",
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: [MenuScene, GameScene]
});