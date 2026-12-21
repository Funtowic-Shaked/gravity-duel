import { WORLD } from "../shared/physics";
import { MODES, type ModeId } from "../shared/modes";
import Phaser from "phaser";

// Developer mode: type this name in the menu to turn it on, type it again to turn it off.
// These are key POSITIONS (event.code), so it also works with a Hebrew keyboard layout or caps lock.
const DEV_CODE = [..."SHAKED"].map(letter => "Key" + letter);

export class MenuScene extends Phaser.Scene {
  private devMode = false;            // kept when we come back from a game, reset when the page reloads
  private lastKeys: string[] = [];    // the last few keys pressed, compared with DEV_CODE
  private static readonly LAYOUT = {
    titleX: WORLD.width / 2,        // 800  – everything centred horizontally
    titleY: WORLD.height * 0.22,    // ~200 – the game title
    subtitleY: WORLD.height * 0.30,    // ~270 – "choose a mode"
    firstButtonY: WORLD.height * 0.45, // ~405 – the first button
    buttonGap: 80,                     // space between buttons (vertical)
    controlsY: WORLD.height - 150,      // ~830 – controls hint at the bottom
  } as const;

  constructor() {
    super("menu");
  }

  create() {
    let i = 0;
    const devText = this.add.text(20, 20, "DEVELOPER MODE: click a mode to play alone", { fontSize: "20px", color: "#ffd166" }).setVisible(this.devMode);
    this.lastKeys = [];
    this.input.keyboard!.on("keydown", (event: KeyboardEvent) => {
      this.lastKeys = [...this.lastKeys, event.code].slice(-DEV_CODE.length);
      if (this.lastKeys.join() === DEV_CODE.join()) {
        this.devMode = !this.devMode;
        devText.setVisible(this.devMode);
      }
    });
    this.add.text(MenuScene.LAYOUT.titleX, MenuScene.LAYOUT.titleY, "SpaceShips", { fontSize: "72px", color: "#ffffff", stroke: "#3b4cca", strokeThickness: 6}).setOrigin(0.5);
    this.add.text(MenuScene.LAYOUT.titleX, MenuScene.LAYOUT.subtitleY, "choose a mode", { fontSize: "32px", color: "#ffffff" }).setOrigin(0.5);
    this.add.text(MenuScene.LAYOUT.titleX + 30, MenuScene.LAYOUT.controlsY, "Z = rotate left\nX = rotate right\nUp engine Down brake\n← → side thrust\nSpace = fire ", { fontSize: "18px", color: "#ffffff" }).setOrigin(0.5);
    for (const id of Object.keys(MODES) as ModeId[]) {
      const button = this.add.text(MenuScene.LAYOUT.titleX, MenuScene.LAYOUT.firstButtonY + i * MenuScene.LAYOUT.buttonGap, MODES[id].label,
         { fontSize: "32px", color: "#ffffff" }).setOrigin(0.5).setInteractive({ useHandCursor: true });
          button.on("pointerdown", () => this.scene.start("game", { mode: id, dev: this.devMode }));
          button.on("pointerover", () => button.setStyle({ color: "#ffd166" }));
          button.on("pointerout",  () => button.setStyle({ color: "#ffffff" }));
          i++;
      }
  }


}