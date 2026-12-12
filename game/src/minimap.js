// Fog-of-war minimap for Mushroom Grotto. One job: draw only the cells
// the explorer has walked past or a lit glow-cap has revealed.
import { PALETTE } from './config.js';

function keyOf(x, y) {
  return `${x},${y}`;
}

export function drawMinimap(canvas, world) {
  const ctx = canvas.getContext('2d');
  const { width, height } = canvas;
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = '#0d0516';
  ctx.fillRect(0, 0, width, height);
  const cell = Math.min(width / world.cols, height / world.rows);
  const ox = (width - cell * world.cols) / 2;
  const oy = (height - cell * world.rows) / 2;
  for (let y = 0; y < world.rows; y += 1) {
    for (let x = 0; x < world.cols; x += 1) {
      if (world.grid[y][x] !== 1) continue;
      if (!world.explored.has(keyOf(x, y))) continue;
      ctx.fillStyle = world.litCells.has(keyOf(x, y)) ? '#8a6fc0' : '#4a3570';
      ctx.fillRect(ox + x * cell, oy + y * cell, cell, cell);
    }
  }
  // Lit glow-caps stay marked on the map.
  for (const cap of world.glowcaps) {
    if (!cap.lit) continue;
    ctx.fillStyle = PALETTE.glowcap;
    ctx.beginPath();
    ctx.arc(ox + (cap.x + 0.5) * cell, oy + (cap.y + 0.5) * cell, Math.max(2, cell * 0.3), 0, Math.PI * 2);
    ctx.fill();
  }
  // The exit glows on the map once any cell beside it is explored.
  const nearExit = world.explored.has(keyOf(world.exit.x, world.exit.y));
  if (nearExit) {
    ctx.fillStyle = PALETTE.exit;
    ctx.fillRect(ox + world.exit.x * cell, oy + world.exit.y * cell, cell, cell);
    ctx.fillStyle = '#0d0516';
    ctx.font = `bold ${Math.max(7, cell * 0.6)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('E', ox + (world.exit.x + 0.5) * cell, oy + (world.exit.y + 0.85) * cell);
  }
  // Explorer dot, always visible on the revealed map.
  ctx.fillStyle = PALETTE.player;
  ctx.strokeStyle = PALETTE.playerCap;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(ox + (world.player.x + 0.5) * cell, oy + (world.player.y + 0.5) * cell, Math.max(3, cell * 0.42), 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '11px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Dark = not yet explored', 6, height - 6);
}
