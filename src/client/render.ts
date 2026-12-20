import Phaser from "phaser";
import { pointAt, SHIP_BACK, SHIP_NOSE, PLANET_RADIUS, WORLD} from "../shared/physics";
import type { Ship, Star } from "../shared/physics";
import type {SnapshotMessage } from "../shared/messages";

export function drawBackGround(gfx: Phaser.GameObjects.Graphics, stars: Star[]){
    for (let index = 0; index < stars.length; index++) {
        const star = stars[index]
        gfx.fillStyle(0xffffff, star.alpha);
        gfx.fillCircle(star.pos.x, star.pos.y, star.size);
    }
}
export function drawWorld(gfx: Phaser.GameObjects.Graphics, snapshot: SnapshotMessage) {
    // planet
    gfx.fillStyle(0x3b4cca);
    gfx.fillCircle(WORLD.width / 2, WORLD.height / 2, PLANET_RADIUS);
    
    //Ships
    for (let index = 0; index < snapshot.players.length; index++){
        const player = snapshot.players[index];
        if(player.lives > 0)
            drawShip(gfx, player.ship);
    }
    // bullets
    for (let index = 0; index < snapshot.bullets.length; index++){
       const bullet = snapshot.bullets[index];
       gfx.fillStyle(bullet.color);
       gfx.fillCircle(bullet.x, bullet.y, 3);
    }
}
function drawShip(gfx: Phaser.GameObjects.Graphics, ship: Ship) {
  const nose = pointAt(ship, ship.angle, SHIP_NOSE);
  const backRight = pointAt(ship, ship.angle + 2.5, SHIP_BACK);
  const backLeft = pointAt(ship, ship.angle - 2.5, SHIP_BACK);
  gfx.fillStyle(ship.color);
  gfx.fillTriangle(nose.x, nose.y, backRight.x, backRight.y, backLeft.x, backLeft.y);
  // nose / backRight / backLeft + fillStyle(color) + fillTriangle
}

export function drawResult(text: Phaser.GameObjects.Text, result: "win" | "lose", lives: Phaser.GameObjects.Text) {
    text.setText(result === "win" ? "You win!" : "You're out!");
    if(result === "lose")
        lives.setText("lives: 0");

}
