[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/h663244-gif/mushroom-grotto-makefun-v10/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/h663244-gif/mushroom-grotto-makefun-v10/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

# Mushroom Grotto

Deep underground, giant mushrooms glow in the dark. Gather every
glow-spore to unseal the grotto exit, light glow-caps to reveal the map
forever, ride bounce-shrooms two tiles at a time — and beware the
drifting spore clouds: walk through one and your controls reverse.

## How to play

- The maze is fully visible, with unexplored corridors kept dim. The
  glowing archway marked EXIT is the way out, padlocked until every
  glow-spore is gathered.
- The live map in the right-hand panel starts dark and fills in only
  where you have walked, or where a lit glow-cap has revealed its patch
  forever. The exit glows on the map once glimpsed.
- Your run is timed and counted from your first step: time, moves,
  glow-spores, vitality and map percentage are always visible in the
  top bar, with a status line that says EXIT SEALED, EXIT OPEN, or
  REVERSED while a spore cloud's effect lasts.
- Glow-spores open the exit. Glow-caps, stepped on, light up and
  permanently reveal the cells around them. Bounce-shrooms launch you
  two tiles onward in the direction you were walking.
- Spore clouds drift through the corridors. Each carries a dashed
  warning halo one cell wide: walk through a cloud and your controls
  reverse for 8 seconds, 5 seconds are added to your time, and you lose
  a vitality. Lose all vitality and the level restarts.
- A wrong turn costs time: dead ends are announced, and the Hint button
  traces the shortest route for +5 seconds.
- Levels get harder for a reason: bigger grottos, more glow-spores,
  more drifting clouds, and glow-caps and bounce-shrooms farther from
  the safe route.

## Controls

- Arrow keys or WASD: move one cell (smooth slide). While reversed,
  every direction is flipped.
- Click any reachable square: the explorer walks the shortest safe
  route there, avoiding spore clouds.
- R: restart the level. N: new grotto (new seed). H: hint. P: pause.
  M: sound on/off.
- Buttons: New Grotto, Hint, Restart, Pause, Sound on/off.

## Features

- 6 levels, seeded recursive-backtracker caverns with braided loops.
- Glow-spores that gate the exit, glow-caps that permanently reveal
  map patches, bounce-shrooms, and drifting spore clouds with warning
  halos that temporarily reverse controls.
- Fog-of-war minimap, HUD timer / move / spore / vitality / map
  counters and status line.
- Click-to-walk pathfinding that avoids clouds, dead-end feedback,
  bump feedback, pause.
- WebAudio oscillator sounds only — no audio files, no network requests.
- Deterministic screenshot scenes via `?shot=start|play|map|win`.

## How to run

Serve `game/` with any static server and open `index.html` in desktop
Chrome, for example:

```
python3 -m http.server 8080 --directory game
```

Then open http://localhost:8080/ in the browser. No build step.

## How the screenshots were taken

Each screenshot is a real render of this game's own code in headless
Chrome at 1280×720, driven over the Chrome DevTools Protocol by a capture
script that loads `game/index.html?shot=...` for each scene, waits for the
game to draw, and saves the viewport as a JPEG. The scenes stage a fresh
seeded world and play the real rules forward (scripted moves through the
same step function real play uses), so each frame is what real play looks
like. No screenshot was edited or composited.

## How to run main.ts locally

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

This copies `game/` and `screenshots/` to the output directory and writes
`dossier.json` there with the kit's `buildDossier` library.

## Structure

- `game/index.html` — page, layout, HUD, panels and buttons.
- `game/src/config.js` — levels, palette and tuning.
- `game/src/rng.js` — seeded random numbers.
- `game/src/maze.js` — cavern generation (recursive backtracker + braid) and corridor paths.
- `game/src/world.js` — rules: spores, glow-caps, bounce-shrooms, clouds, reversed controls, exit, hints.
- `game/src/input.js` — keyboard, click-to-walk and reversed directions.
- `game/src/render.js` — main cavern canvas drawing.
- `game/src/minimap.js` — fog-of-war map drawing.
- `game/src/audio.js` — WebAudio oscillator sounds.
- `game/src/shots.js` — deterministic `?shot=` scenes.
- `game/src/main.js` — boot, game loop and screen wiring.
- `main.ts` — hand-in program: copies the game and screenshots, writes the dossier.
- `vendor/makefun-game.ts` — the kit's dossier library, copied unchanged.
