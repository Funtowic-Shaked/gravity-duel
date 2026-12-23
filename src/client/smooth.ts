import type { Player } from "../shared/messages";
import type { Ship } from "../shared/physics";
import { WORLD, offset, wrap } from "../shared/physics";

const CATCH_UP = 12;   // higher = follows the real position faster, lower = smoother
const JUMP = 250;      // px, farther than this is a new start and not a small correction

// Every snapshot moves the ships a few pixels, because the server knows better than our guess.
// With a camera on your ship, those small jumps would shake the whole screen.
// So we draw the ships a bit differently: they fly on normally and slide to the real position
export class Smoother {
    private drawn = new Map<string, Ship>();   // what we drew last, by player id

    update(seconds: number, players: Player[]): Player[] {
        const part = 1 - Math.exp(-CATCH_UP * seconds);   // how much of the error to fix in this frame
        const result = players.map(p => {
            const last = this.drawn.get(p.id);
            if (last === undefined) return p;
            const guess: Ship = { ...p.ship, x: last.x + p.ship.velX * seconds, y: last.y + p.ship.velY * seconds };
            const error = offset(guess, p.ship);
            if (Math.hypot(error.x, error.y) > JUMP) return p;
            const turn = Math.atan2(Math.sin(p.ship.angle - last.angle), Math.cos(p.ship.angle - last.angle));   // the short way round
            guess.x = wrap(guess.x + error.x * part, WORLD.width);
            guess.y = wrap(guess.y + error.y * part, WORLD.height);
            guess.angle = last.angle + turn * Math.min(1, part * 2);
            return { ...p, ship: guess };
        });
        this.drawn = new Map(result.map(p => [p.id, p.ship]));
        return result;
    }
}
