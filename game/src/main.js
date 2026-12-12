// Boot, frame loop and screen wiring for Mushroom Grotto. One job:
// own the world, the HUD, the overlays and the click-to-walk queue.
import { GAME_NAME, HINT_FLASH_MS, LEVELS, STEP_MS } from './config.js';
import { bindInput } from './input.js';
import { drawGrotto } from './render.js';
import { drawMinimap } from './minimap.js';
import { isSoundOn, playSoundFor, setSoundOn } from './audio.js';
import { stageShot } from './shots.js';
import {
  applyHint,
  createWorld,
  exitSealed,
  findSafePath,
  formatTime,
  isReversed,
  mapPercent,
  sporesCollected,
  sporesRemaining,
  stepPlayer,
  totalSeconds,
  updateWorld,
} from './world.js';

const canvas = document.getElementById('maze-canvas');
const minimapCanvas = document.getElementById('minimap-canvas');
const view = { cell: 32, ox: 0, oy: 0 };

let world = createWorld(0);
let seedCounter = 0;
let walkQueue = [];
let walkTimerMs = 0;
let overlayMode = null;

const hudLevel = document.getElementById('hud-level');
const hudTime = document.getElementById('hud-time');
const hudMoves = document.getElementById('hud-moves');
const hudSpores = document.getElementById('hud-spores');
const hudMap = document.getElementById('hud-map');
const hudVitality = document.getElementById('hud-vitality');
const hudStatus = document.getElementById('hud-status');
const levelNote = document.getElementById('level-note');
const sporeLegend = document.getElementById('spore-legend');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayBody = document.getElementById('overlay-body');
const overlayButton = document.getElementById('overlay-button');
const startScreen = document.getElementById('start-screen');
const pauseBadge = document.getElementById('pause-badge');

function getWorld() {
  return world;
}

function setWorld(next) {
  world = next;
  walkQueue = [];
  walkTimerMs = 0;
  overlayMode = null;
  overlay.style.display = 'none';
  refreshHud();
}

function refreshHud() {
  hudLevel.textContent = `LEVEL ${world.levelIndex + 1} / ${LEVELS.length}`;
  hudTime.textContent = formatTime(world);
  hudMoves.textContent = String(world.moves);
  hudSpores.textContent = `${sporesCollected(world)}/${world.spores.length}`;
  hudMap.textContent = `${mapPercent(world)}%`;
  hudVitality.textContent = '●'.repeat(world.vitality) + '○'.repeat(Math.max(0, world.maxVitality - world.vitality));
  hudStatus.textContent = isReversed(world)
    ? `REVERSED ${Math.ceil(world.reversedMs / 1000)}s`
    : exitSealed(world)
      ? `EXIT SEALED · ${sporesRemaining(world)} LEFT`
      : 'EXIT OPEN';
  hudStatus.parentElement.classList.toggle('hot', isReversed(world));
  levelNote.textContent = `Level ${world.levelIndex + 1}: ${world.level.note}`;
  sporeLegend.textContent = world.won
    ? 'Grotto cleared!'
    : exitSealed(world)
      ? `Glow-spores needed to open the exit: ${sporesRemaining(world)}`
      : 'The exit is open — follow the glow!';
  pauseBadge.style.display = world.paused ? 'block' : 'none';
}

function showOverlay(mode, title, body, buttonText) {
  overlayMode = mode;
  overlayTitle.textContent = title;
  overlayBody.textContent = body;
  overlayButton.textContent = buttonText;
  overlay.style.display = 'flex';
}

function hideOverlay() {
  overlayMode = null;
  overlay.style.display = 'none';
}

function handleStepResult(eventName) {
  playSoundFor(eventName);
  if (eventName === 'won') {
    showOverlay(
      'win',
      'GROTTO ESCAPED!',
      `You gathered ${sporesCollected(world)} glow-spores in ${formatTime(world)} and ${world.moves} moves, with ${mapPercent(world)}% of the map revealed.`,
      world.levelIndex + 1 < LEVELS.length ? 'NEXT GROTTO →' : 'PLAY AGAIN ↺',
    );
  } else if (eventName === 'lost') {
    showOverlay(
      'lost',
      'OVERWHELMED BY SPORES',
      'The drifting clouds cost your last vitality. The grotto resets — watch for the warning halos.',
      'TRY THIS GROTTO AGAIN ↺',
    );
  }
  refreshHud();
}

function doStep(dx, dy) {
  if (world.paused) return;
  walkQueue = [];
  const eventName = stepPlayer(world, dx, dy);
  handleStepResult(eventName);
}

function cellFromEvent(event) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  const px = (event.clientX - rect.left) * scaleX;
  const py = (event.clientY - rect.top) * scaleY;
  const x = Math.floor((px - view.ox) / view.cell);
  const y = Math.floor((py - view.oy) / view.cell);
  if (x < 0 || y < 0 || x >= world.cols || y >= world.rows) return null;
  if (world.grid[y][x] !== 1) return null;
  return { x, y };
}

function handleAction(action, arg) {
  if (action === 'pause') {
    if (world.won || world.lost) return;
    world.paused = !world.paused;
    refreshHud();
    return;
  }
  if (action === 'restart') {
    setWorld(createWorld(world.levelIndex, world.seed));
    hideOverlay();
    return;
  }
  if (action === 'new') {
    seedCounter += 1;
    const nextSeed = world.seed + 1000 + seedCounter * 37;
    setWorld(createWorld(world.levelIndex, nextSeed));
    hideOverlay();
    return;
  }
  if (action === 'hint') {
    if (applyHint(world)) {
      playSoundFor('glowcap');
      setTimeout(refreshHud, HINT_FLASH_MS);
    }
    refreshHud();
    return;
  }
  if (action === 'sound') {
    setSoundOn(!isSoundOn());
    document.getElementById('btn-sound').textContent = isSoundOn() ? 'SOUND: ON' : 'SOUND: OFF';
    return;
  }
  if (action === 'walkTo') {
    const target = arg;
    const path = findSafePath(world, world.player, target);
    if (path.length === 0) {
      world.message = 'No safe route there — a cloud blocks the way.';
      world.messageUntilMs = world.nowMs + 2000;
      return;
    }
    walkQueue = path;
    walkTimerMs = 0;
  }
}

bindInput({ getWorld, onStep: doStep, onAction: handleAction, canvas, cellFromEvent });

document.getElementById('btn-new').addEventListener('click', () => handleAction('new'));
document.getElementById('btn-hint').addEventListener('click', () => handleAction('hint'));
document.getElementById('btn-restart').addEventListener('click', () => handleAction('restart'));
document.getElementById('btn-pause').addEventListener('click', () => handleAction('pause'));
document.getElementById('btn-sound').addEventListener('click', () => handleAction('sound'));
document.getElementById('btn-start2').addEventListener('click', () => {
  startScreen.style.display = 'none';
});
overlayButton.addEventListener('click', () => {
  if (overlayMode === 'win' && world.levelIndex + 1 < LEVELS.length) {
    setWorld(createWorld(world.levelIndex + 1));
  } else {
    setWorld(createWorld(world.levelIndex, world.seed));
  }
  hideOverlay();
});

// Fit the canvas to its stage while keeping the internal resolution.
function fitCanvas() {
  const stage = document.getElementById('stage');
  const rect = stage.getBoundingClientRect();
  const w = Math.max(320, Math.floor(rect.width));
  const h = Math.max(300, Math.floor(rect.height));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
}

let lastFrame = performance.now();
function frame(now) {
  const dt = Math.min(100, now - lastFrame);
  lastFrame = now;
  fitCanvas();
  updateWorld(world, dt);
  // Click-to-walk: one step per STEP_MS, honouring reversal live.
  if (walkQueue.length > 0 && !world.paused && !world.won && !world.lost) {
    walkTimerMs += dt;
    if (walkTimerMs >= STEP_MS) {
      walkTimerMs = 0;
      const next = walkQueue.shift();
      let dx = Math.sign(next.x - world.player.x);
      let dy = Math.sign(next.y - world.player.y);
      if (isReversed(world)) {
        dx = -dx;
        dy = -dy;
      }
      const eventName = stepPlayer(world, dx, dy);
      // A reversed step may land elsewhere; re-plan the rest of the walk.
      if (isReversed(world) && walkQueue.length > 0) {
        const dest = walkQueue[walkQueue.length - 1];
        walkQueue = findSafePath(world, world.player, dest);
      }
      handleStepResult(eventName);
      if (world.won || world.lost) walkQueue = [];
    }
  }
  drawGrotto(canvas, world, view);
  drawMinimap(minimapCanvas, world);
  refreshHud();
  requestAnimationFrame(frame);
}

// Deterministic screenshot scenes: hide the start screen and stage the
// world before the first frame, exactly as the shots module stages it.
const shotParam = new URLSearchParams(window.location.search).get('shot');
if (shotParam) {
  startScreen.style.display = 'none';
  const staged = stageShot(shotParam, setWorld);
  if (staged) {
    if (shotParam === 'win' && staged.won) {
      showOverlay(
        'win',
        'GROTTO ESCAPED!',
        `You gathered ${sporesCollected(staged)} glow-spores in ${formatTime(staged)} and ${staged.moves} moves, with ${mapPercent(staged)}% of the map revealed.`,
        'NEXT GROTTO →',
      );
    }
  }
}

document.title = `${GAME_NAME} — ${world.level ? '' : ''}light the glow-caps, find the exit`;
refreshHud();
requestAnimationFrame(frame);

// Test and capture hooks: the game's own functions, nothing else.
window.MUSHROOM_GROTTO = {
  getWorld,
  setWorld,
  createWorld,
  stepPlayer,
  findPath: (from, to) => findSafePath(getWorld(), from, to),
  findSafePath: (from, to) => findSafePath(getWorld(), from, to),
  formatTime,
  mapPercent,
  totalSeconds,
};
