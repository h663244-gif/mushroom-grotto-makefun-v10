// Cavern generation for Mushroom Grotto: recursive backtracker, then
// braiding. One job: a grid where 0 is solid rock and 1 is open cavern.
import { makeRng, shuffleInPlace } from './rng.js';

export const ROCK = 0;
export const OPEN = 1;

function cellKey(x, y) {
  return `${x},${y}`;
}

export function generateCavern(cols, rows, seed) {
  const rng = makeRng(seed);
  const grid = [];
  for (let y = 0; y < rows; y += 1) grid.push(new Array(cols).fill(ROCK));
  const stack = [{ x: 1, y: 1 }];
  grid[1][1] = OPEN;
  const seen = new Set([cellKey(1, 1)]);
  const directions = [
    { dx: 0, dy: -2 },
    { dx: 0, dy: 2 },
    { dx: -2, dy: 0 },
    { dx: 2, dy: 0 },
  ];
  while (stack.length > 0) {
    const current = stack[stack.length - 1];
    const options = [];
    for (const dir of directions) {
      const nx = current.x + dir.dx;
      const ny = current.y + dir.dy;
      if (nx > 0 && nx < cols - 1 && ny > 0 && ny < rows - 1 && !seen.has(cellKey(nx, ny))) options.push(dir);
    }
    if (options.length === 0) {
      stack.pop();
      continue;
    }
    shuffleInPlace(options, rng);
    const dir = options[0];
    grid[current.y + dir.dy / 2][current.x + dir.dx / 2] = OPEN;
    grid[current.y + dir.dy][current.x + dir.dx] = OPEN;
    seen.add(cellKey(current.x + dir.dx, current.y + dir.dy));
    stack.push({ x: current.x + dir.dx, y: current.y + dir.dy });
  }
  braidDeadEnds(grid, cols, rows, rng);
  return grid;
}

// Open one extra rock wall at some dead ends, so the grotto has loops:
// a wrong turn becomes a scenic detour, not always a forced backtrack.
function braidDeadEnds(grid, cols, rows, rng) {
  for (let y = 1; y < rows - 1; y += 1) {
    for (let x = 1; x < cols - 1; x += 1) {
      if (grid[y][x] !== OPEN) continue;
      if (openNeighbours(grid, x, y).length !== 1) continue;
      if (rng() > 0.5) continue;
      const walls = [];
      if (grid[y - 1][x] === ROCK && y - 1 > 0) walls.push({ x, y: y - 1 });
      if (grid[y + 1][x] === ROCK && y + 1 < rows - 1) walls.push({ x, y: y + 1 });
      if (grid[y][x - 1] === ROCK && x - 1 > 0) walls.push({ x: x - 1, y });
      if (grid[y][x + 1] === ROCK && x + 1 < cols - 1) walls.push({ x: x + 1, y });
      if (walls.length === 0) continue;
      const wall = walls[Math.floor(rng() * walls.length)];
      grid[wall.y][wall.x] = OPEN;
    }
  }
}

export function openNeighbours(grid, x, y) {
  const out = [];
  const steps = [
    { dx: 0, dy: -1 },
    { dx: 0, dy: 1 },
    { dx: -1, dy: 0 },
    { dx: 1, dy: 0 },
  ];
  for (const step of steps) {
    const nx = x + step.dx;
    const ny = y + step.dy;
    if (ny >= 0 && ny < grid.length && nx >= 0 && nx < grid[0].length && grid[ny][nx] === OPEN) {
      out.push({ x: nx, y: ny });
    }
  }
  return out;
}

export function distanceField(grid, start) {
  const rows = grid.length;
  const cols = grid[0].length;
  const dist = Array.from({ length: rows }, () => new Array(cols).fill(-1));
  dist[start.y][start.x] = 0;
  const queue = [start];
  let head = 0;
  while (head < queue.length) {
    const cell = queue[head];
    head += 1;
    for (const next of openNeighbours(grid, cell.x, cell.y)) {
      if (dist[next.y][next.x] === -1) {
        dist[next.y][next.x] = dist[cell.y][cell.x] + 1;
        queue.push(next);
      }
    }
  }
  return dist;
}

// The grotto exit is the open cell farthest (by corridor length) from the entrance.
export function farthestOpenCell(grid, start) {
  const dist = distanceField(grid, start);
  let best = { ...start };
  let bestDist = -1;
  for (let y = 0; y < grid.length; y += 1) {
    for (let x = 0; x < grid[0].length; x += 1) {
      if (grid[y][x] === OPEN && dist[y][x] > bestDist) {
        bestDist = dist[y][x];
        best = { x, y };
      }
    }
  }
  return best;
}

// Shortest corridor route between two cells (breadth-first), ignoring
// clouds, glow-caps and bounce-shrooms. Returns cells after `from`.
export function findCorridorPath(grid, from, to) {
  if (from.x === to.x && from.y === to.y) return [];
  const prev = new Map();
  const startKey = cellKey(from.x, from.y);
  prev.set(startKey, null);
  const queue = [{ ...from }];
  let head = 0;
  while (head < queue.length) {
    const cell = queue[head];
    head += 1;
    if (cell.x === to.x && cell.y === to.y) break;
    for (const next of openNeighbours(grid, cell.x, cell.y)) {
      const key = cellKey(next.x, next.y);
      if (!prev.has(key)) {
        prev.set(key, cell);
        queue.push(next);
      }
    }
  }
  const endKey = cellKey(to.x, to.y);
  if (!prev.has(endKey)) return [];
  const path = [];
  let cursor = { ...to };
  while (!(cursor.x === from.x && cursor.y === from.y)) {
    path.unshift(cursor);
    cursor = prev.get(cellKey(cursor.x, cursor.y));
  }
  return path;
}
