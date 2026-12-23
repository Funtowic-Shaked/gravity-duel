import type { Position } from "../shared/physics";
import { VIEW, WORLD, inView, offset, wrap } from "../shared/physics";

// The part of the map you see. It follows one point, which stays in the middle of the screen.
export class Camera {
    x = WORLD.width / 2;    // the middle of the screen, in map coordinates
    y = WORLD.height / 2;

    lookAt(spot: Position) {
        this.x = wrap(spot.x, WORLD.width);
        this.y = wrap(spot.y, WORLD.height);
    }

    // how far to move a drawing in map coordinates, so that the right part lands on the screen
    get left(): number { return this.x - VIEW.width / 2; }
    get top(): number { return this.y - VIEW.height / 2; }

    sees(spot: Position, extra: number): boolean {
        return inView(this, spot, extra);
    }

    // The edges of the map are joined, so near an edge you see things from the other side.
    // This gives the same thing with the x and y it needs to be drawn next to you
    near<T extends Position>(thing: T): T {
        const way = offset(this, thing);
        return { ...thing, x: this.x + way.x, y: this.y + way.y };
    }
}
