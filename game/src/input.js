// Keyboard and mouse input for Mushroom Grotto. One job: turn keys and
// clicks into steps, honouring reversed controls while a spore cloud's
// effect lasts.
import { isReversed } from './world.js';

const KEY_DIRS = {
  ArrowUp: { dx: 0, dy: -1 },
  ArrowDown: { dx: 0, dy: 1 },
  ArrowLeft: { dx: -1, dy: 0 },
  ArrowRight: { dx: 1, dy: 0 },
  w: { dx: 0, dy: -1 },
  W: { dx: 0, dy: -1 },
  s: { dx: 0, dy: 1 },
  S: { dx: 0, dy: 1 },
  a: { dx: -1, dy: 0 },
  A: { dx: -1, dy: 0 },
  d: { dx: 1, dy: 0 },
  D: { dx: 1, dy: 0 },
};

export function bindInput(hooks) {
  const { getWorld, onStep, onAction, canvas, cellFromEvent } = hooks;

  document.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const world = getWorld();
    const key = event.key;
    if (key === 'p' || key === 'P') {
      onAction('pause');
      return;
    }
    if (key === 'r' || key === 'R') {
      onAction('restart');
      return;
    }
    if (key === 'n' || key === 'N') {
      onAction('new');
      return;
    }
    if (key === 'h' || key === 'H') {
      onAction('hint');
      return;
    }
    if (key === 'm' || key === 'M') {
      onAction('sound');
      return;
    }
    const dir = KEY_DIRS[key];
    if (!dir) return;
    if (world.won || world.lost) return;
    event.preventDefault();
    let { dx, dy } = dir;
    if (isReversed(world)) {
      dx = -dx;
      dy = -dy;
    }
    onStep(dx, dy);
  });

  canvas.addEventListener('click', (event) => {
    const world = getWorld();
    if (world.won || world.lost || world.paused) return;
    const cell = cellFromEvent(event);
    if (!cell) return;
    if (cell.x === world.player.x && cell.y === world.player.y) return;
    onAction('walkTo', cell);
  });

  canvas.addEventListener('mousemove', (event) => {
    const cell = cellFromEvent(event);
    if (!cell) return;
    canvas.style.cursor = 'pointer';
  });
}

export function directionForKey(key, reversed) {
  const dir = KEY_DIRS[key];
  if (!dir) return null;
  if (reversed) return { dx: -dir.dx, dy: -dir.dy };
  return { ...dir };
}
