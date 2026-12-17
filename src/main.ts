import Phaser from "phaser";
import { updateShip, updateBullets, pointAt, WORLD, PLANET_RADIUS, SHIP_NOSE, SHIP_BACK } from "./shared/physics";
import type { Bullet, Planet, Ship, ShipInput } from "./shared/physics";
import type { Player, StateMessage } from "./shared/messages";
import { makeStateMessage } from "./shared/messages";

class GameScene extends Phaser.Scene {
  private me: Player = { id: crypto.randomUUID(), ship: { tag: "ship", x: 200, y: 320, velX: 0, velY: -85, angle: -Math.PI / 2 } };
  private others = new Map<string, Player>();
  private socket!: WebSocket;
  private planet: Planet = { posX: 0, posY: 0 };
  private bullets: Bullet[] = [];
  private gfx!: Phaser.GameObjects.Graphics;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private keyA!: Phaser.Input.Keyboard.Key;
  private keyD!: Phaser.Input.Keyboard.Key;
  constructor() { super("game"); }

  // runs once: create things
  create() {
    this.planet.posX = this.scale.width / 2;
    this.planet.posY = this.scale.height / 2;
    this.gfx = this.add.graphics();
    this.cursors = this.input.keyboard!.createCursorKeys();
    this.keyA = this.input.keyboard!.addKey("A");
    this.keyD = this.input.keyboard!.addKey("D");
    this.socket = new WebSocket("ws://localhost:3000");
    this.time.addEvent({ delay: 50, loop: true, callback: () => this.sendState() });
  }

  // runs every frame: the game loop, one idea per line
  update(_time: number, delta: number) {
    const seconds = delta / 1000;

    updateShip(seconds, this.me.ship, this.bullets, this.readInput() ,this.planet);
    this.bullets = updateBullets(seconds, this.planet, this.bullets);


    this.draw();
  }

  // ---------- ship ----------

  private readInput(): ShipInput {
    return {
      turn: this.cursors.left.isDown ? -1 : this.cursors.right.isDown ? 1 : 0,
      thrust: this.cursors.up.isDown,
      strafe: this.keyD.isDown ? 1 : this.keyA.isDown ? -1 : 0,
      fire: Phaser.Input.Keyboard.JustDown(this.cursors.space)};
  }

  // ---------- drawing ----------

  private draw() {
    this.gfx.clear();

    // planet
    this.gfx.fillStyle(0x3b4cca);
    this.gfx.fillCircle(this.planet.posX, this.planet.posY, PLANET_RADIUS);

    // ship
    const nose = pointAt(this.me.ship, this.me.ship.angle, SHIP_NOSE);
    const backRight = pointAt(this.me.ship, this.me.ship.angle + 2.5, SHIP_BACK);
    const backLeft = pointAt(this.me.ship, this.me.ship.angle - 2.5, SHIP_BACK);
    this.gfx.fillStyle(0x35bb94);
    this.gfx.fillTriangle(nose.x, nose.y, backRight.x, backRight.y, backLeft.x, backLeft.y);

    // bullets
    this.gfx.fillStyle(0xff0000);
    for (const bullet of this.bullets) {
      this.gfx.fillCircle(bullet.x, bullet.y, 3);
    }
  }

  private sendState(){
    if(this.socket.readyState !== WebSocket.OPEN) return;
    this.socket.send(JSON.stringify(makeStateMessage(this.me)));
  }
}

new Phaser.Game({
  type: Phaser.AUTO,
  width: WORLD.width,
  height: WORLD.height,
  backgroundColor: "#05060f",
  scene: [GameScene],
});
