import Phaser from "phaser";
import type { ShipInput } from "../shared/physics";
export class Keyboard {
    private cursors: Phaser.Types.Input.Keyboard.CursorKeys;
    private keyA: Phaser.Input.Keyboard.Key;
    private keyD: Phaser.Input.Keyboard.Key;
    constructor(scene: Phaser.Scene) {
        const kb = scene.input.keyboard!;
        this.cursors = kb.createCursorKeys();
        this.keyA = kb.addKey("A");
        this.keyD = kb.addKey("D");
        /* createCursorKeys, addKey A/D */
    }
    read(): ShipInput {
        return {
            turn: this.cursors.left.isDown ? -1 : this.cursors.right.isDown ? 1 : 0,
            thrust: this.cursors.up.isDown,
            strafe: this.keyD.isDown ? 1 : this.keyA.isDown ? -1 : 0,
            fire: Phaser.Input.Keyboard.JustDown(this.cursors.space)
        };
    }
}