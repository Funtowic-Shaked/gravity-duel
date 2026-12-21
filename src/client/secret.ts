import Phaser from "phaser";

// Cheat mode: type "iownyou" in the menu or during a game. Kept until you type it again or reload the page.
export const cheat = { on: false };

// Calls action every time the player types the word on the keyboard (no text box needed).
// Compares key POSITIONS (event.code), so it also works with a Hebrew keyboard layout or caps lock.
export function onTyped(scene: Phaser.Scene, word: string, action: () => void) {
  const code = [...word.toUpperCase()].map(letter => "Key" + letter);
  let lastKeys: string[] = [];
  scene.input.keyboard!.on("keydown", (event: KeyboardEvent) => {
    if (event.repeat || !event.code.startsWith("Key")) return;   // flying with the arrows doesn't break the word
    lastKeys = [...lastKeys, event.code].slice(-code.length);
    if (lastKeys.join() === code.join()) action();
  });
}
