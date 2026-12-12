// Deterministic screenshot scenes for Mushroom Grotto. One job: stage
// a fresh world through the real step rules so each ?shot= frame is
// exactly what real play looks like. Clocks are staged in elapsed
// milliseconds only — the frame loop advances time by deltas, so a
// staged scene never slides the explorer off-screen.
import { applyHint, createWorld, findSafePath, mapPercent, stepPlayer, updateWorld } from './world.js';
import { findCorridorPath } from './maze.js';

function settle(world) {
  world.renderX = world.player.x;
  world.renderY = world.player.y;
  world.nowMs = 0;
  world.cloudTimerMs = 0;
}

function walkPath(world, path) {
  for (const cell of path) {
    const dx = Math.sign(cell.x - world.player.x);
    const dy = Math.sign(cell.y - world.player.y);
    const before = `${world.player.x},${world.player.y}`;
    stepPlayer(world, dx, dy);
    if (`${world.player.x},${world.player.y}` === before && !world.won) break;
    if (world.won) break;
  }
  settle(world);
}

export function stageShot(shot, setWorld) {
  if (shot === 'start') {
    const world = createWorld(0);
    world.started = false;
    settle(world);
    setWorld(world);
    return world;
  }
  if (shot === 'play') {
    const world = createWorld(0);
    world.started = true;
    // Walk toward the first glow-spore, collecting on the way, then stop
    // beside a drifting cloud so its warning halo is in frame.
    const spore = world.spores[0];
    const path = findSafePath(world, world.player, spore);
    walkPath(world, path.slice(0, Math.max(1, path.length - 1)));
    // Park a cloud one cell ahead of the explorer, halo visible.
    const ahead = { x: world.player.x + 1, y: world.player.y };
    if (world.grid[ahead.y] && world.grid[ahead.y][ahead.x] === 1 && world.clouds[0]) {
      world.clouds[0].x = ahead.x;
      world.clouds[0].y = ahead.y;
    }
    world.reversedMs = 0;
    world.elapsedMs = 83000;
    world.message = 'A spore cloud drifts ahead — its halo warns you. Step around it!';
    world.messageUntilMs = 999999;
    settle(world);
    setWorld(world);
    return world;
  }
  if (shot === 'map') {
    const world = createWorld(2);
    world.started = true;
    // Wander the real rules through much of level 3: visit the first
    // two spores and a glow-cap, so the minimap is well filled in.
    for (const target of [world.spores[0], world.glowcaps[0], world.spores[1]]) {
      const path = findCorridorPath(world.grid, world.player, target);
      walkPath(world, path);
      if (world.won) break;
    }
    applyHint(world);
    world.elapsedMs = 187000;
    world.message = `Level 3 — the live map has filled to ${mapPercent(world)}% as you explored.`;
    world.messageUntilMs = 999999;
    settle(world);
    setWorld(world);
    return world;
  }
  if (shot === 'win') {
    const world = createWorld(0);
    world.started = true;
    // Solve level 1 for real: nearest spore first, then the exit.
    let guard = 0;
    while (!world.won && guard < 8) {
      guard += 1;
      const remaining = world.spores.filter((s) => !s.taken);
      const target = remaining[0] || world.exit;
      const path = findSafePath(world, world.player, target);
      if (path.length === 0) break;
      walkPath(world, path);
    }
    world.elapsedMs = 101000;
    settle(world);
    setWorld(world);
    return world;
  }
  return null;
}

export function shotNames() {
  return ['start', 'play', 'map', 'win'];
}
