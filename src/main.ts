import Phaser from "phaser";

class GameScene extends Phaser.Scene {
  constructor() { super("game"); }

  create() {
    const g = this.add.graphics();       // a "pen" for drawing shapes
    g.fillStyle(0x3b4cca);               // colour as hex: 0xRRGGBB
    g.fillCircle(100, 100, 30);          // x, y, radius
  }

  update(time: number, delta: number) {
    // runs every frame
  }
}

new Phaser.Game({
  type: Phaser.AUTO,
  width: 960,
  height: 640,
  backgroundColor: "#05060f",
  scene: [GameScene],
});