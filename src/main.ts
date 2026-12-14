import Phaser from "phaser";

// ---- tuning constants ----
const SHIP_NOSE = 14;
const SHIP_BACK = 10;
const TURN_SPEED = 3.5;
const THRUST = 200;

class GameScene extends Phaser.Scene {
  private shipX = 300;
  private shipY = 400;
  private gfx!: Phaser.GameObjects.Graphics;
  private dotX = 0;
  private dotY = 200;
  private velX = 0;
  private velY = 0;
  private cursors! :Phaser.Types.Input.Keyboard.CursorKeys;
  private angle = -Math.PI / 2;
  constructor() { super("game"); }

  create() {
    this.gfx! = this.add.graphics();       // a "pen" for drawing shapes
    this.gfx!.fillStyle(0x3b4cca);               // colour as hex: 0xRRGGBB
    this.gfx!.fillCircle(this.scale.width / 2, this.scale.height / 2, 30);          // x, y, radius
    this.gfx!.fillStyle(0x35bb94).fillTriangle(this.shipX - 8, this.shipY + 10, this.shipX, this.shipY - 10, this.shipX + 8, this.shipY + 10);
    this.cursors! = this.input.keyboard!.createCursorKeys();
  }
  
  update(_time: number, delta: number) {
    const seconds = delta / 1000;
    this.gfx.clear();
    const turnLeftRight = this.cursors.left.isDown ? -1 : this.cursors.right.isDown ? 1 : 0;
    this.angle += turnLeftRight * TURN_SPEED * seconds;
    if (this.cursors.up.isDown) {
      this.velX += Math.cos(this.angle) * THRUST * seconds;
      this.velY += Math.sin(this.angle) * THRUST * seconds;
    }
    
    const nextX = this.shipX + this.velX * seconds;
    const nextY = this.shipY + this.velY * seconds;

    this.shipX = nextX >= this.scale.width ? nextX - this.scale.width
           : nextX < 0 ? nextX + this.scale.width
           : nextX;
    this.shipY = nextY >= this.scale.height ? nextY - this.scale.height
           : nextY < 0 ? nextY + this.scale.height
           : nextY;

           
    const nose = this.pointAt(this.angle, SHIP_NOSE);
    const left = this.pointAt(this.angle + 2.5, SHIP_BACK);
    const right = this.pointAt(this.angle - 2.5, SHIP_BACK);
    this.gfx.fillStyle(0x3b4cca);               // colour as hex: 0xRRGGBB
    this.gfx.fillCircle(this.scale.width / 2, this.scale.height / 2, 30);          // x, y, radius

    this.gfx.fillStyle(0x35bb94).fillTriangle(nose.x, nose.y, left.x, left.y, right.x, right.y);
    
    this.cursors = this.input.keyboard!.createCursorKeys();
  }

  private pointAt(a: number, r: number) {
    return{ x: this.shipX + Math.cos(a) * r , y: this.shipY + Math.sin(a) * r};   // fill in using the formula above
  }
}

new Phaser.Game({
  type: Phaser.AUTO,
  width: 960,
  height: 640,
  backgroundColor: "#05060f",
  scene: [GameScene],
});