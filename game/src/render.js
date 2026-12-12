// Main cavern drawing for Mushroom Grotto. One job: paint the maze,
// its mushrooms, clouds, exit and explorer on the canvas.
import { PALETTE } from './config.js';
import { exitSealed, isReversed, mapPercent, sporesCollected } from './world.js';

function keyOf(x, y) {
  return `${x},${y}`;
}

export function drawGrotto(canvas, world, view) {
  const ctx = canvas.getContext('2d');
  const { width, height } = canvas;
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = PALETTE.page;
  ctx.fillRect(0, 0, width, height);
  const cell = Math.min(width / world.cols, height / world.rows);
  const ox = (width - cell * world.cols) / 2;
  const oy = (height - cell * world.rows) / 2;
  const time = world.nowMs / 1000;
  view.cell = cell;
  view.ox = ox;
  view.oy = oy;

  // Cavern floor and rock, with unexplored corridors kept dim.
  for (let y = 0; y < world.rows; y += 1) {
    for (let x = 0; x < world.cols; x += 1) {
      const px = ox + x * cell;
      const py = oy + y * cell;
      if (world.grid[y][x] !== 1) {
        ctx.fillStyle = PALETTE.wall;
        ctx.fillRect(px, py, cell, cell);
        ctx.fillStyle = PALETTE.wallTop;
        ctx.fillRect(px, py + cell * 0.08, cell, cell * 0.18);
        ctx.fillStyle = PALETTE.wallEdge;
        ctx.fillRect(px, py + cell - 2, cell, 2);
        // Rock speckles and tiny wall mushrooms.
        if ((x * 7 + y * 13) % 5 === 0) {
          ctx.fillStyle = '#6d4a9e';
          ctx.beginPath();
          ctx.arc(px + cell * 0.3, py + cell * 0.6, cell * 0.07, 0, Math.PI * 2);
          ctx.fill();
        }
        if ((x * 3 + y * 11) % 9 === 0) {
          drawTinyMushroom(ctx, px + cell * 0.68, py + cell * 0.7, cell * 0.16, '#b07fe8');
        }
        continue;
      }
      const explored = world.explored.has(keyOf(x, y));
      const lit = world.litCells.has(keyOf(x, y));
      ctx.fillStyle = lit ? PALETTE.floorLit : explored ? ((x + y) % 2 === 0 ? PALETTE.floorA : PALETTE.floorB) : PALETTE.floorDim;
      ctx.fillRect(px, py, cell, cell);
      ctx.strokeStyle = PALETTE.gridLine;
      ctx.strokeRect(px + 0.5, py + 0.5, cell - 1, cell - 1);
      if (explored && (x * 5 + y * 7) % 4 === 0) {
        ctx.fillStyle = 'rgba(110,231,160,0.5)';
        ctx.beginPath();
        ctx.arc(px + cell * 0.24, py + cell * 0.3, cell * 0.05, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Hint fireflies.
  if (world.hintPath.length > 0) {
    ctx.fillStyle = 'rgba(255,233,168,0.9)';
    for (const step of world.hintPath) {
      ctx.beginPath();
      ctx.arc(ox + (step.x + 0.5) * cell, oy + (step.y + 0.5) * cell, Math.max(2, cell * 0.09), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Glow-caps: unlit caps are dim; lit caps glow and light the floor.
  for (const cap of world.glowcaps) {
    const cx = ox + (cap.x + 0.5) * cell;
    const cy = oy + (cap.y + 0.5) * cell;
    if (cap.lit) {
      const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, cell * 1.1);
      glow.addColorStop(0, 'rgba(255,210,63,0.55)');
      glow.addColorStop(1, 'rgba(255,210,63,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, cell * 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
    drawGlowCap(ctx, cx, cy, cell, cap.lit, time + cap.id);
  }

  // Bounce-shrooms: springy orange mushrooms with a coil base.
  for (const pad of world.bounceShrooms) {
    const cx = ox + (pad.x + 0.5) * cell;
    const cy = oy + (pad.y + 0.5) * cell;
    const squash = world.bounced && world.player.x === pad.x + 0 ? 1 : 1;
    ctx.strokeStyle = PALETTE.bounce;
    ctx.lineWidth = Math.max(2, cell * 0.08);
    ctx.beginPath();
    ctx.moveTo(cx - cell * 0.18, cy + cell * 0.3);
    ctx.lineTo(cx + cell * 0.18, cy + cell * 0.22);
    ctx.lineTo(cx - cell * 0.18, cy + cell * 0.14);
    ctx.lineTo(cx + cell * 0.18, cy + cell * 0.06);
    ctx.stroke();
    drawMushroomCap(ctx, cx, cy - cell * 0.12, cell * 0.34, PALETTE.bounce, '#fff3e0');
    ctx.fillStyle = '#3d2b52';
    ctx.font = `bold ${Math.max(9, cell * 0.24)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('↗2', cx, cy + cell * 0.48);
    void squash;
  }

  // Glow-spores: bright green orbs with a pulse.
  for (const spore of world.spores) {
    if (spore.taken) continue;
    const cx = ox + (spore.x + 0.5) * cell;
    const cy = oy + (spore.y + 0.5) * cell + Math.sin(time * 2.4 + spore.id) * cell * 0.06;
    const glow = ctx.createRadialGradient(cx, cy, 1, cx, cy, cell * 0.62);
    glow.addColorStop(0, PALETTE.sporeGlow);
    glow.addColorStop(1, 'rgba(168,255,110,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, cell * 0.62, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.spore;
    ctx.beginPath();
    ctx.arc(cx, cy, cell * 0.17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx - cell * 0.05, cy - cell * 0.05, cell * 0.05, 0, Math.PI * 2);
    ctx.fill();
  }

  // Spore clouds with their warning halos (one cell around the cloud).
  for (const cloud of world.clouds) {
    const cx = ox + (cloud.x + 0.5) * cell;
    const cy = oy + (cloud.y + 0.5) * cell;
    const pulse = 0.5 + 0.5 * Math.sin(time * 3 + cloud.phase);
    ctx.strokeStyle = `rgba(192,132,252,${0.35 + pulse * 0.35})`;
    ctx.lineWidth = Math.max(2, cell * 0.07);
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.arc(cx, cy, cell * 1.35, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(233,213,255,0.16)';
    ctx.beginPath();
    ctx.arc(cx, cy, cell * 1.35, 0, Math.PI * 2);
    ctx.fill();
    const wobble = Math.sin(time * 2 + cloud.phase) * cell * 0.05;
    drawCloudPuff(ctx, cx - cell * 0.16, cy + wobble, cell * 0.3, PALETTE.cloud);
    drawCloudPuff(ctx, cx + cell * 0.16, cy - wobble, cell * 0.26, PALETTE.cloudCore);
    drawCloudPuff(ctx, cx, cy - cell * 0.14, cell * 0.22, '#d8b4fe');
    ctx.fillStyle = '#2a1245';
    ctx.font = `bold ${Math.max(9, cell * 0.26)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('!', cx, cy + cell * 0.1);
  }

  // Exit: a glowing grotto archway, sealed (padlocked) or open.
  {
    const cx = ox + (world.exit.x + 0.5) * cell;
    const cy = oy + (world.exit.y + 0.5) * cell;
    const sealed = exitSealed(world);
    const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, cell * 1.15);
    glow.addColorStop(0, sealed ? 'rgba(255,210,63,0.4)' : PALETTE.exitGlow);
    glow.addColorStop(1, 'rgba(125,252,208,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, cell * 1.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = sealed ? '#3d2b52' : '#0e3a2c';
    ctx.strokeStyle = sealed ? '#ffd23f' : PALETTE.exit;
    ctx.lineWidth = Math.max(2, cell * 0.09);
    ctx.beginPath();
    ctx.arc(cx, cy, cell * 0.38, Math.PI, 0);
    ctx.lineTo(cx + cell * 0.38, cy + cell * 0.38);
    ctx.lineTo(cx - cell * 0.38, cy + cell * 0.38);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = sealed ? '#ffd23f' : PALETTE.exit;
    ctx.font = `bold ${Math.max(8, cell * 0.22)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(sealed ? '🔒 EXIT' : '✦ EXIT', cx, cy - cell * 0.48);
  }

  // Explorer: a little mushroom-capped wanderer with a lantern glow.
  {
    const cx = ox + (world.renderX + 0.5) * cell;
    const cy = oy + (world.renderY + 0.5) * cell;
    const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, cell * 0.9);
    glow.addColorStop(0, 'rgba(255,233,168,0.5)');
    glow.addColorStop(1, 'rgba(255,233,168,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, cell * 0.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.player;
    ctx.beginPath();
    ctx.arc(cx, cy + cell * 0.12, cell * 0.26, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.playerEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    drawMushroomCap(ctx, cx, cy - cell * 0.1, cell * 0.36, PALETTE.playerCap, '#ffffff');
    ctx.fillStyle = '#2a1245';
    ctx.beginPath();
    ctx.arc(cx - cell * 0.09, cy + cell * 0.08, cell * 0.045, 0, Math.PI * 2);
    ctx.arc(cx + cell * 0.09, cy + cell * 0.08, cell * 0.045, 0, Math.PI * 2);
    ctx.fill();
    if (isReversed(world)) {
      ctx.fillStyle = PALETTE.danger;
      ctx.font = `bold ${Math.max(9, cell * 0.26)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('↔ REVERSED', cx, cy - cell * 0.55);
    }
    if (world.bumped) {
      ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, cell * 0.42, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // Status ribbon at the bottom of the canvas.
  ctx.fillStyle = 'rgba(13,5,22,0.82)';
  ctx.fillRect(0, height - 30, width, 30);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '13px sans-serif';
  ctx.textAlign = 'left';
  const status = world.won
    ? 'You escaped! Press the button for the next grotto.'
    : world.message;
  ctx.fillText(status.slice(0, 110), 10, height - 11);
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.accent;
  ctx.fillText(`Spores ${sporesCollected(world)}/${world.spores.length} · Map ${mapPercent(world)}%`, width - 10, height - 11);
}

function drawMushroomCap(ctx, cx, cy, radius, colour, spotColour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = spotColour;
  ctx.beginPath();
  ctx.arc(cx - radius * 0.45, cy - radius * 0.4, radius * 0.2, 0, Math.PI * 2);
  ctx.arc(cx + radius * 0.4, cy - radius * 0.5, radius * 0.16, 0, Math.PI * 2);
  ctx.arc(cx, cy - radius * 0.15, radius * 0.13, 0, Math.PI * 2);
  ctx.fill();
}

function drawGlowCap(ctx, cx, cy, cell, lit, time) {
  const flicker = lit ? 1 + Math.sin(time * 3) * 0.08 : 1;
  const capR = cell * 0.3 * flicker;
  ctx.fillStyle = PALETTE.glowcapStem;
  ctx.fillRect(cx - cell * 0.07, cy - cell * 0.05, cell * 0.14, cell * 0.3);
  drawMushroomCap(ctx, cx, cy - cell * 0.05, capR, lit ? PALETTE.glowcap : '#8a7a5e', '#fff7d6');
  if (!lit) {
    ctx.fillStyle = '#c4aede';
    ctx.font = `${Math.max(8, cell * 0.2)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('light me', cx, cy + cell * 0.46);
  }
}

function drawTinyMushroom(ctx, x, y, size, colour) {
  ctx.fillStyle = '#f3e9d2';
  ctx.fillRect(x - size * 0.15, y, size * 0.3, size * 0.7);
  drawMushroomCap(ctx, x, y, size, colour, '#ffffff');
}

function drawCloudPuff(ctx, x, y, radius, colour) {
  ctx.fillStyle = colour;
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}
