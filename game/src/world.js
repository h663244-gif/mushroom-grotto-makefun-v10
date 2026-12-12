// Grotto rules for Mushroom Grotto. One job: the world state and what a
// step does — glow-spores, glow-caps, bounce-shrooms, drifting spore
// clouds, reversed controls, the sealed exit, hints and winning.
import {
  CLOUD_SECONDS_COST,
  CLOUD_STEP_MS,
  EXPLORE_RADIUS,
  GLOW_REVEAL_RADIUS,
  HINT_SECONDS_COST,
  LEVELS,
  REVERSED_MS,
} from './config.js';
import { farthestOpenCell, findCorridorPath, generateCavern, openNeighbours } from './maze.js';
import { makeRng, shuffleInPlace } from './rng.js';

function keyOf(x, y) {
  return `${x},${y}`;
}

function cellsWithin(grid, centre, radius) {
  const out = [];
  for (let y = Math.max(0, centre.y - radius); y <= Math.min(grid.length - 1, centre.y + radius); y += 1) {
    for (let x = Math.max(0, centre.x - radius); x <= Math.min(grid[0].length - 1, centre.x + radius); x += 1) {
      if (Math.abs(x - centre.x) + Math.abs(y - centre.y) <= radius) out.push({ x, y });
    }
  }
  return out;
}

export function createWorld(levelIndex, seedOverride) {
  const level = LEVELS[levelIndex];
  const seed = seedOverride ?? level.seed;
  const grid = generateCavern(level.cols, level.rows, seed);
  const rng = makeRng(seed + 77);
  const start = { x: 1, y: 1 };
  const exit = farthestOpenCell(grid, start);
  const dist = [];
  // All open cells sorted by corridor distance from the entrance, so
  // pickups sit deep in the grotto instead of beside the entrance.
  const allOpen = [];
  for (let y = 1; y < level.rows - 1; y += 1) {
    for (let x = 1; x < level.cols - 1; x += 1) {
      if (grid[y][x] === 1) allOpen.push({ x, y });
    }
  }
  shuffleInPlace(allOpen, rng);
  const taken = new Set([keyOf(start.x, start.y), keyOf(exit.x, exit.y)]);
  function claimFar(minSteps) {
    for (const cell of allOpen) {
      if (taken.has(keyOf(cell.x, cell.y))) continue;
      const path = findCorridorPath(grid, start, cell);
      if (path.length >= minSteps) {
        taken.add(keyOf(cell.x, cell.y));
        return cell;
      }
    }
    for (const cell of allOpen) {
      if (!taken.has(keyOf(cell.x, cell.y))) {
        taken.add(keyOf(cell.x, cell.y));
        return cell;
      }
    }
    return { ...start };
  }

  const spores = [];
  for (let i = 0; i < level.spores; i += 1) {
    const cell = claimFar(8 + i * 3);
    spores.push({ ...cell, taken: false, id: i });
  }
  const glowcaps = [];
  for (let i = 0; i < level.glowcaps; i += 1) {
    const cell = claimFar(5 + i * 3);
    glowcaps.push({ ...cell, lit: false, id: i });
  }
  const bounceShrooms = [];
  for (let i = 0; i < level.bounce; i += 1) {
    const cell = claimFar(4 + i * 4);
    bounceShrooms.push({ ...cell, id: i });
  }
  const clouds = [];
  for (let i = 0; i < level.clouds; i += 1) {
    const cell = claimFar(6 + i * 4);
    clouds.push({ ...cell, id: i, phase: rng() * Math.PI * 2 });
  }

  const world = {
    levelIndex,
    level,
    grid,
    cols: level.cols,
    rows: level.rows,
    start: { ...start },
    exit: { ...exit },
    player: { ...start },
    renderX: start.x,
    renderY: start.y,
    spores,
    glowcaps,
    bounceShrooms,
    clouds,
    explored: new Set(),
    litCells: new Set(),
    moves: 0,
    elapsedMs: 0,
    penaltyMs: 0,
    started: false,
    paused: false,
    won: false,
    lost: false,
    vitality: level.vitality,
    maxVitality: level.vitality,
    reversedMs: 0,
    cloudTimerMs: 0,
    hintPath: [],
    hintUntilMs: 0,
    message: 'Light a glow-cap, gather every glow-spore, then reach the EXIT.',
    messageUntilMs: 0,
    bounced: false,
    bumped: false,
    deadEndAnnounced: false,
    nowMs: 0,
    seed,
  };
  revealAround(world, start, EXPLORE_RADIUS + 1);
  return world;
}

export function revealAround(world, centre, radius) {
  for (const cell of cellsWithin(world.grid, centre, radius)) {
    if (world.grid[cell.y][cell.x] === 1) world.explored.add(keyOf(cell.x, cell.y));
  }
}

export function mapPercent(world) {
  let open = 0;
  let seen = 0;
  for (let y = 0; y < world.rows; y += 1) {
    for (let x = 0; x < world.cols; x += 1) {
      if (world.grid[y][x] !== 1) continue;
      open += 1;
      if (world.explored.has(keyOf(x, y))) seen += 1;
    }
  }
  return open === 0 ? 0 : Math.round((seen / open) * 100);
}

export function sporesCollected(world) {
  return world.spores.filter((s) => s.taken).length;
}

export function sporesRemaining(world) {
  return world.spores.length - sporesCollected(world);
}

export function exitSealed(world) {
  return sporesRemaining(world) > 0;
}

export function isReversed(world) {
  return world.reversedMs > 0;
}

function cloudAt(world, x, y) {
  return world.clouds.find((c) => c.x === x && c.y === y) || null;
}

function glowcapAt(world, x, y) {
  return world.glowcaps.find((g) => g.x === x && g.y === y) || null;
}

function bounceAt(world, x, y) {
  return world.bounceShrooms.find((b) => b.x === x && b.y === y) || null;
}

function sporeAt(world, x, y) {
  return world.spores.find((s) => !s.taken && s.x === x && s.y === y) || null;
}

// One attempted step. Returns a short event name for sound/feedback:
// 'moved', 'blocked', 'spore', 'glowcap', 'bounce', 'cloud', 'sealed',
// 'won', 'lost'. Reversed controls flip the direction before this runs.
export function stepPlayer(world, dx, dy) {
  if (world.won || world.lost || world.paused) return 'blocked';
  if (dx === 0 && dy === 0) return 'blocked';
  const nx = world.player.x + dx;
  const ny = world.player.y + dy;
  if (nx < 0 || ny < 0 || nx >= world.cols || ny >= world.rows || world.grid[ny][nx] !== 1) {
    world.bumped = true;
    return 'blocked';
  }
  if (!world.started) world.started = true;
  world.player.x = nx;
  world.player.y = ny;
  world.moves += 1;
  world.bumped = false;
  world.bounced = false;
  revealAround(world, world.player, EXPLORE_RADIUS);

  const events = [];
  const spore = sporeAt(world, nx, ny);
  if (spore) {
    spore.taken = true;
    events.push('spore');
    world.message = `Glow-spore gathered! ${sporesRemaining(world)} to go before the exit opens.`;
    world.messageUntilMs = world.nowMs + 2600;
  }
  const cap = glowcapAt(world, nx, ny);
  if (cap && !cap.lit) {
    cap.lit = true;
    revealAround(world, cap, GLOW_REVEAL_RADIUS);
    for (const cell of cellsWithin(world.grid, cap, GLOW_REVEAL_RADIUS)) {
      world.litCells.add(keyOf(cell.x, cell.y));
    }
    events.push('glowcap');
    world.message = 'Glow-cap lit! That patch of the map stays revealed forever.';
    world.messageUntilMs = world.nowMs + 2600;
  }
  // Bounce-shroom: spring two tiles onward in the same direction when
  // the landing cell is open; otherwise just enjoy the bounce.
  const pad = bounceAt(world, nx, ny);
  if (pad) {
    const lx = nx + dx;
    const ly = ny + dy;
    if (lx >= 0 && ly >= 0 && lx < world.cols && ly < world.rows && world.grid[ly][lx] === 1) {
      world.player.x = lx;
      world.player.y = ly;
      world.bounced = true;
      revealAround(world, world.player, EXPLORE_RADIUS);
      const landedSpore = sporeAt(world, lx, ly);
      if (landedSpore) {
        landedSpore.taken = true;
        events.push('spore');
      }
      const landedCap = glowcapAt(world, lx, ly);
      if (landedCap && !landedCap.lit) {
        landedCap.lit = true;
        revealAround(world, landedCap, GLOW_REVEAL_RADIUS);
        events.push('glowcap');
      }
    }
    events.push('bounce');
  }
  // Spore cloud: walking through one reverses your controls and costs
  // time and vitality. The cloud puffs away to a neighbouring cell.
  const cloud = cloudAt(world, world.player.x, world.player.y);
  if (cloud) {
    world.reversedMs = REVERSED_MS;
    world.penaltyMs += CLOUD_SECONDS_COST * 1000;
    world.vitality -= 1;
    events.push('cloud');
    world.message = 'Spore cloud! Your controls are REVERSED — watch the halo next time.';
    world.messageUntilMs = world.nowMs + 3200;
    driftCloud(world, cloud, true);
    if (world.vitality <= 0) {
      world.vitality = 0;
      world.lost = true;
      world.message = 'The spores overwhelmed you. The grotto resets.';
      return 'lost';
    }
  }
  // Dead-end feedback: a corridor cell with only the way back.
  const neighbours = openNeighbours(world.grid, world.player.x, world.player.y);
  if (neighbours.length === 1 && !(world.player.x === world.exit.x && world.player.y === world.exit.y)) {
    if (!world.deadEndAnnounced) {
      world.message = 'Dead end — the glow shows the way back.';
      world.messageUntilMs = world.nowMs + 2200;
      world.deadEndAnnounced = true;
    }
  } else {
    world.deadEndAnnounced = false;
  }
  // Exit: sealed until every glow-spore is gathered.
  if (world.player.x === world.exit.x && world.player.y === world.exit.y) {
    if (exitSealed(world)) {
      world.message = `The grotto exit is sealed — ${sporesRemaining(world)} glow-spore(s) still glow in the dark.`;
      world.messageUntilMs = world.nowMs + 3000;
      return 'sealed';
    }
    world.won = true;
    world.message = 'You escaped the Mushroom Grotto!';
    return 'won';
  }
  if (events.length > 0) return events[events.length - 1];
  return 'moved';
}

function driftCloud(world, cloud, scatter) {
  const options = openNeighbours(world.grid, cloud.x, cloud.y).filter(
    (c) => !(c.x === world.player.x && c.y === world.player.y) && !cloudAt(world, c.x, c.y),
  );
  if (options.length === 0) return;
  const rng = makeRng((world.seed + cloud.id * 31 + Math.floor(world.nowMs / 100)) >>> 0);
  const next = options[Math.floor(rng() * options.length)];
  cloud.x = next.x;
  cloud.y = next.y;
  if (scatter) cloud.phase = Math.random() * Math.PI * 2;
}

// Time-based updates: clock, reversed countdown, cloud drift, hint fade.
export function updateWorld(world, dtMs) {
  world.nowMs += dtMs;
  if (world.paused) return;
  if (world.started && !world.won && !world.lost) {
    world.elapsedMs += dtMs;
  }
  if (world.reversedMs > 0) world.reversedMs = Math.max(0, world.reversedMs - dtMs);
  if (world.won || world.lost) return;
  world.cloudTimerMs += dtMs;
  if (world.cloudTimerMs >= CLOUD_STEP_MS) {
    world.cloudTimerMs = 0;
    for (const cloud of world.clouds) driftCloud(world, cloud, false);
  }
  if (world.hintPath.length > 0 && world.nowMs > world.hintUntilMs) world.hintPath = [];
  // Smooth the drawn player toward its cell.
  const speed = Math.min(1, dtMs / 70);
  world.renderX += (world.player.x - world.renderX) * speed;
  world.renderY += (world.player.y - world.renderY) * speed;
  if (Math.abs(world.player.x - world.renderX) < 0.02) world.renderX = world.player.x;
  if (Math.abs(world.player.y - world.renderY) < 0.02) world.renderY = world.player.y;
}

export function applyHint(world) {
  if (world.won || world.lost) return false;
  const target = exitSealed(world) ? nearestSpore(world) : world.exit;
  if (!target) return false;
  const path = findCorridorPath(world.grid, world.player, target);
  if (path.length === 0) return false;
  world.hintPath = path;
  world.hintUntilMs = world.nowMs + 2600;
  world.penaltyMs += HINT_SECONDS_COST * 1000;
  world.message = 'The fireflies trace the shortest route (+5 seconds).';
  world.messageUntilMs = world.nowMs + 2600;
  return true;
}

function nearestSpore(world) {
  let best = null;
  let bestLen = Infinity;
  for (const spore of world.spores) {
    if (spore.taken) continue;
    const path = findCorridorPath(world.grid, world.player, spore);
    if (path.length > 0 && path.length < bestLen) {
      bestLen = path.length;
      best = spore;
    }
  }
  return best;
}

export function totalSeconds(world) {
  return Math.floor((world.elapsedMs + world.penaltyMs) / 1000);
}

export function formatTime(world) {
  const total = totalSeconds(world);
  const mm = String(Math.floor(total / 60)).padStart(2, '0');
  const ss = String(total % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

// Path that avoids spore-cloud cells (used by click-to-walk and tests).
export function findSafePath(world, from, to) {
  const blocked = new Set(world.clouds.map((c) => keyOf(c.x, c.y)));
  const prev = new Map();
  const startKey = keyOf(from.x, from.y);
  prev.set(startKey, null);
  const queue = [{ ...from }];
  let head = 0;
  while (head < queue.length) {
    const cell = queue[head];
    head += 1;
    if (cell.x === to.x && cell.y === to.y) break;
    for (const next of openNeighbours(world.grid, cell.x, cell.y)) {
      const k = keyOf(next.x, next.y);
      if (blocked.has(k) && !(next.x === to.x && next.y === to.y)) continue;
      if (!prev.has(k)) {
        prev.set(k, cell);
        queue.push(next);
      }
    }
  }
  const endKey = keyOf(to.x, to.y);
  if (!prev.has(endKey)) return findCorridorPath(world.grid, from, to);
  const path = [];
  let cursor = { ...to };
  while (!(cursor.x === from.x && cursor.y === from.y)) {
    path.unshift(cursor);
    cursor = prev.get(keyOf(cursor.x, cursor.y));
  }
  return path;
}
