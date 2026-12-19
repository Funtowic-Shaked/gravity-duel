import Phaser from "phaser";
import { pointAt, SHIP_BACK, SHIP_NOSE, PLANET_RADIUS, WORLD} from "../shared/physics";
import type { Ship } from "../shared/physics";
import type {SnapshotMessage } from "../shared/messages";


export function drawWorld(gfx: Phaser.GameObjects.Graphics, snapshot: SnapshotMessage) {
    // planet
    gfx.fillStyle(0x3b4cca);
    gfx.fillCircle(WORLD.width / 2, WORLD.height / 2, PLANET_RADIUS);
    
    //Ships
    for (let index = 0; index < snapshot.players.length; index++){
        const player = snapshot.players[index];
        drawShip(gfx, player.ship, player.color);
    }
    // bullets
    gfx.fillStyle(0xff0000);
    for (let index = 0; index < snapshot.bullets.length; index++){
       gfx.fillCircle(snapshot.bullets[index].x, snapshot.bullets[index].y, 3);
    }
}
function drawShip(gfx: Phaser.GameObjects.Graphics, ship: Ship, color: number) {
  const nose = pointAt(ship, ship.angle, SHIP_NOSE);
  const backRight = pointAt(ship, ship.angle + 2.5, SHIP_BACK);
  const backLeft = pointAt(ship, ship.angle - 2.5, SHIP_BACK);
  gfx.fillStyle(color);
  gfx.fillTriangle(nose.x, nose.y, backRight.x, backRight.y, backLeft.x, backLeft.y);
  // nose / backRight / backLeft + fillStyle(color) + fillTriangle
}

export function drawResult(text: Phaser.GameObjects.Text, result: "win" | "lose", lives: Phaser.GameObjects.Text) {
    text.setText(result === "win" ? "You win!" : "You're out!");
    if(result === "lose")
        lives.setText("lives: 0");

}