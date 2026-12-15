import Phaser from "phaser";

// ---- tuning constants ----
const SHIP_NOSE = 14;
const SHIP_BACK = 10;
const TURN_SPEED = 3.5;
const THRUST = 200;
const SIDE_THRUST = 100;
const LAUNCH_BOOST = 10;
const PLANET_RADIUS = 30;
const PLANET_MASS = 2000000;
const BULLET_SPEED = 300;
const BULLET_LIFE = 2.5;

// ---- types ----
interface Body {        
  x: number;
  y: number;
  velX: number;
  velY: number;
}

interface Ship extends Body {
  tag: "ship";
  angle: number;
}

interface Bullet extends Body {
  tag: "bullet";
  life: number;
}

interface Planet {
  posX: number;
  posY: number;
}

interface Gravity {
  dist: number;
  directionX: number;
  directionY: number;
  strength: number;
}

type Entity = Ship | Bullet;

const isShip = (x: Entity): x is Ship => x.tag === "ship";
const isBullet = (x: Entity): x is Bullet => x.tag === "bullet";

class GameScene extends Phaser.Scene {
  private ship: Ship = { tag: "ship", x: 200, y: 320, velX: 0, velY: -85, angle: -Math.PI / 2 };
  private planet: Planet = { posX: 0, posY: 0 };
  private bullets: Bullet[] = [];
  private gfx!: Phaser.GameObjects.Graphics;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private keyA!: Phaser.Input.Keyboard.Key;
  private keyD!: Phaser.Input.Keyboard.Key;

  constructor() { super("game"); }

  // runs once: create things
  create() {
    this.planet.posX = this.scale.width / 2;
    this.planet.posY = this.scale.height / 2;
    this.gfx = this.add.graphics();
    this.cursors = this.input.keyboard!.createCursorKeys();
    this.keyA = this.input.keyboard!.addKey("A");
    this.keyD = this.input.keyboard!.addKey("D");
  }

  // runs every frame: the game loop, one idea per line
  update(_time: number, delta: number) {
    const seconds = delta / 1000;
    this.updateShip(seconds);
    this.updateBullets(seconds);
    this.draw();
  }

  // ---------- ship ----------

  private updateShip(seconds: number) {
    const gravity = this.gravityToPlanet(this.ship);
    this.handleInput(gravity, seconds);
    this.applyGravity(this.ship, gravity, seconds);
    if (this.contactWithPlanet(this.ship, gravity)) {
      this.landOnPlanet(this.ship, gravity);
    }
    this.move(this.ship, seconds);
  }

  private handleInput(gravity: Gravity, seconds: number) {
    const ship = this.ship;

    // turn
    const turn = this.cursors.left.isDown ? -1 : this.cursors.right.isDown ? 1 : 0;
    ship.angle += turn * TURN_SPEED * seconds;

    // main thrust (stronger while standing on the planet)
    const onSurface = gravity.dist < PLANET_RADIUS + SHIP_BACK + 1;
    const power = onSurface ? THRUST * LAUNCH_BOOST : THRUST;
    if (this.cursors.up.isDown) {
      ship.velX += Math.cos(ship.angle) * power * seconds;
      ship.velY += Math.sin(ship.angle) * power * seconds;
    }

    // side thrusters
    const strafe = this.keyD.isDown ? 1 : this.keyA.isDown ? -1 : 0;
    ship.velX += SIDE_THRUST * strafe * seconds;

    // fire
    if (Phaser.Input.Keyboard.JustDown(this.cursors.space)) {
      this.fireBullet();
    }
  }

  private landOnPlanet(ship: Ship, gravity: Gravity) {
    const minDist = PLANET_RADIUS + SHIP_BACK;
    // 1. place the ship exactly on the surface
    ship.x = this.planet.posX - gravity.directionX * minDist;
    ship.y = this.planet.posY - gravity.directionY * minDist;
    // 2. remove the velocity going into the planet
    const inward = ship.velX * gravity.directionX + ship.velY * gravity.directionY;
    if (inward > 0) {
      ship.velX -= inward * gravity.directionX;
      ship.velY -= inward * gravity.directionY;
    }
  }

  // ---------- bullets ----------

  private fireBullet() {
    const nose = this.pointAt(this.ship, this.ship.angle, SHIP_NOSE);
    // TODO (yours): velocity should be ship velocity + Math.cos/sin(ship.angle) * BULLET_SPEED
    const bullet: Bullet = {
      tag: "bullet",
      x: nose.x,
      y: nose.y,
      velX: this.ship.velX + Math.cos(this.ship.angle) *BULLET_SPEED,
      velY: this.ship.velY + Math.sin(this.ship.angle) *BULLET_SPEED,
      life: BULLET_LIFE,
    };
    this.bullets.push(bullet);
  }

  private updateBullets(seconds: number) {
    for (const bullet of this.bullets) {
      const gravity = this.gravityToPlanet(bullet);
      this.applyGravity(bullet, gravity, seconds);
      this.move(bullet, seconds);
      bullet.life -= seconds;
    }
    // keep only bullets that are still alive and didn't hit the planet
    this.bullets = this.bullets.filter(
      b => b.life > 0 && !this.contactWithPlanet(b, this.gravityToPlanet(b))
    );
  }

  // ---------- shared physics (works for ships AND bullets) ----------

  private gravityToPlanet(body: Body): Gravity {
    const dx = this.planet.posX - body.x;
    const dy = this.planet.posY - body.y;
    const dist = Math.hypot(dx, dy);
    return {
      dist,
      directionX: dx / dist,
      directionY: dy / dist,
      strength: PLANET_MASS / (dist * dist),
    };
  }

  private applyGravity(body: Body, gravity: Gravity, seconds: number) {
    body.velX += gravity.directionX * gravity.strength * seconds;
    body.velY += gravity.directionY * gravity.strength * seconds;
  }

  private move(body: Body, seconds: number) {
    const nextX = body.x + body.velX * seconds;
    const nextY = body.y + body.velY * seconds;
    body.x = this.wrap(nextX, this.scale.width);
    body.y = this.wrap(nextY, this.scale.height);
  }

  private wrap(value: number, max: number): number {
    return value >= max ? value - max
         : value < 0 ? value + max
         : value;
  }

  private contactWithPlanet(body: Entity, gravity: Gravity): boolean {
    if (isShip(body)) return gravity.dist < PLANET_RADIUS + SHIP_BACK;
    if (isBullet(body)) return gravity.dist < PLANET_RADIUS;
    return false;
  }

  // ---------- drawing ----------

  private draw() {
    this.gfx.clear();

    // planet
    this.gfx.fillStyle(0x3b4cca);
    this.gfx.fillCircle(this.planet.posX, this.planet.posY, PLANET_RADIUS);

    // ship
    const nose = this.pointAt(this.ship, this.ship.angle, SHIP_NOSE);
    const backRight = this.pointAt(this.ship, this.ship.angle + 2.5, SHIP_BACK);
    const backLeft = this.pointAt(this.ship, this.ship.angle - 2.5, SHIP_BACK);
    this.gfx.fillStyle(0x35bb94);
    this.gfx.fillTriangle(nose.x, nose.y, backRight.x, backRight.y, backLeft.x, backLeft.y);

    // bullets
    this.gfx.fillStyle(0xff0000);
    for (const bullet of this.bullets) {
      this.gfx.fillCircle(bullet.x, bullet.y, 3);
    }
  }

  // a point at distance r from the body's centre, in direction a
  private pointAt(body: Body, a: number, r: number) {
    return { x: body.x + Math.cos(a) * r, y: body.y + Math.sin(a) * r };
  }
}

new Phaser.Game({
  type: Phaser.AUTO,
  width: 960,
  height: 640,
  backgroundColor: "#05060f",
  scene: [GameScene],
});
