import Phaser from "phaser";
import type { ShipInput } from "../shared/physics";

// Controls:
//   Z / X        turn left / right
//   Up           main engine
//   Down         front thrusters (push backwards)
//   Left / Right side thrusters
//   Space        fire
export class Keyboard {
    private cursors: Phaser.Types.Input.Keyboard.CursorKeys;
    private keyZ: Phaser.Input.Keyboard.Key;
    private keyX: Phaser.Input.Keyboard.Key;
    constructor(scene: Phaser.Scene) {
        const kb = scene.input.keyboard!;
        this.cursors = kb.createCursorKeys();
        this.keyZ = kb.addKey("Z");
        this.keyX = kb.addKey("X");
    }
    read(): ShipInput {
        return {
            turn: this.keyZ.isDown ? -1 : this.keyX.isDown ? 1 : 0,
            thrust: this.cursors.up.isDown,
            reverse: this.cursors.down.isDown,
            strafe: this.cursors.right.isDown ? 1 : this.cursors.left.isDown ? -1 : 0,
            fire: Phaser.Input.Keyboard.JustDown(this.cursors.space)
        };
    }
}
