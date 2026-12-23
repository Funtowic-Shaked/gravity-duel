# Gravity Duel

An online multiplayer space shooter that runs in the browser. Ships fly around a planet, and every bullet bends under the planet's gravity, so you can aim around it and shoot someone on the far side. The last ship (or team) still flying wins.

![Gameplay](docs/gameplay.png)

**Play:** _link coming soon_

## Modes

| Mode  | Players | Rules |
|-------|---------|-------|
| 1v1   | 2       | Last ship flying wins |
| FFA   | 3 to 8  | Free for all, last ship flying wins. Starts right away with 8 players, or after the same number of players (3 or more) has waited 30 seconds |
| Teams | 4 to 8 (even) | Blue team vs red team, no friendly fire, the last team with a ship left wins. Starts right away with 8 players, or after the same even number of players (4 or more) has waited 30 seconds |

Pick a mode in the menu and you are matched into an open room for that mode. The round starts when the room is full (or, in FFA and Teams, after the 30 second countdown). During that countdown every player can press **Skip**, and once all of them have, the round starts in 5 seconds. When it ends you see the result and go back to the menu.

**Bots:** in the waiting room, press **Easy**, **Medium** or **Hard** to fill a free seat with a bot. You can add several, mix the levels, and play with friends and bots in the same round. The bots live in `server/bots.ts`: each one presses the same keys as a player, so they follow the same physics.

**Developer mode:** type `shaked` in the menu (no text box, just type), then pick any mode to play alone in a private room. It starts at once and runs until you lose your last life or press Esc. Type the name again to turn it off.

## Controls

| Key | Action |
|-----|--------|
| Z / X | Rotate left / right |
| Up | Main engine |
| Down | Front thrusters (brake / reverse) |
| Left / Right | Side thrusters (strafe) |
| Space | Fire |

Land on the planet to rest. Thrust harder to take off again.

## How it works

The interesting part is the networking, not the drawing.

- **Server-authoritative.** The Node server owns the real game. Clients only send their input (keys held, not positions), and the server runs the physics at **60 ticks/second**. Nobody can cheat by sending a fake position.
- **Snapshots.** The server sends the world state to every player in the room **20 times a second**. Static things like the star field are sent once in the `welcome` message, not in every snapshot.
- **Client prediction.** Between snapshots, the client runs the **same physics code** (`src/shared/physics.ts`) so the movement stays smooth at the screen's frame rate. The next snapshot corrects any drift.
- **Shared code.** `src/shared/` is imported by both the browser and the server: physics, message types and game modes. The server never trusts the client's numbers; input is validated and clamped (`server/validate.ts`).
- **Rooms and matchmaking.** Each match is a `Room` object with its own players, bullets and phase (`waiting → playing → over`). One server loop ticks every room, rooms are created on demand when someone joins a mode, and empty rooms are removed.
- **Gravity.** Ships and bullets are pulled by every planet with an inverse-square force, bigger planets pull harder, and ships have a top speed. Bullets that hit a planet are removed.
- **Maps.** Every room picks a random map from the 20 in `server/largeMapList.ts`. The world is 6400 x 3600, 16 screens big, and its edges are joined: fly out on the right and you come in on the left. The maps were chosen by letting bots play on 250 random ones. On two of them the planets orbit a sun: their place depends only on the room's clock, so nothing extra is sent over the network.
- **Camera and sonar.** You see 1600 x 900 around your ship. Every 2.5 seconds the sonar shows where the other ships were, on the small map and as arrows at the edge of the screen. The server sends each player only the bullets and asteroids near their own screen.

```
browser (Phaser)                         server (Node + ws)
┌──────────────────────┐   input 60/s    ┌──────────────────────────┐
│ input.ts  → net.ts   │ ──────────────► │ index.ts  matchmaking    │
│ physics (prediction) │                 │ room.ts   tick @ 60 Hz   │
│ render.ts            │ ◄────────────── │ physics.ts (shared)      │
└──────────────────────┘ snapshot 20/s   └──────────────────────────┘
```

## Tech stack

- **TypeScript** (strict) on both sides
- **Phaser 4** for rendering in the browser
- **Node.js** with **ws** for the WebSocket game server
- **Vite** for the client dev server and build, **tsx** to run the server

## Run it locally

You need Node.js 20 or newer.

```bash
npm install
npm run server    # game server on ws://localhost:3000
npm run dev       # client on http://localhost:5173 (in a second terminal)
```

Open the client in two browser tabs and pick **1v1** in both to play against yourself.

The client connects to `VITE_SERVER_URL` if it is set, otherwise to `ws://localhost:3000`. The server listens on `PORT` (default 3000).

## Project structure

```
server/
  index.ts       WebSocket server, matchmaking, the global tick loop
  room.ts        one match: players, bullets, phases, start countdown, hits, win/lose, teams
  largeMapList.ts  the 20 maps, picks a random one for each room, start spots
  mapList.ts     the 15 old one-screen maps (not used now)
  bots.ts        the computer players
  maps.ts        planet and star makers, the random star field
  validate.ts    input clamping
src/
  main.ts        Phaser game scene: prediction, drawing, back to menu
  client/
    menu.ts      mode selection menu
    net.ts       WebSocket connection and incoming messages
    input.ts     keyboard → ShipInput
    render.ts    planets, stations, ships, thrusters, bullets
    camera.ts    which part of the map you see
    sky.ts       stars and nebula clouds
    sonar.ts     small map and arrows
    smooth.ts    hides the small jumps when a snapshot arrives
  shared/
    physics.ts   constants, gravity, ship and bullet updates, hit detection
    messages.ts  network message types
    modes.ts     game modes (size, teams)
```

## Ideas for later

- Scoreboard and kill feed
- Unit tests for the physics and CI
