// Canvas drawing: the starfield, the skiff, the embers and mines, the HUD
// (score big at top-centre, lives as ship icons top-left, wave top-right,
// combo meter under the score), the title screen and the game-over screen.
// Everything is drawn with canvas paths — no image assets, no fonts fetched.

import { ARENA, SHIP, EMBER, MINE, COLORS } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStarfield(ctx, world) {
  ctx.fillStyle = COLORS.background;
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  for (const star of world.stars) {
    const alpha = 0.25 + 0.55 * Math.abs(Math.sin(star.twinkle));
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#cdd7ff';
    ctx.fillRect(star.x, star.y, star.size, star.size);
  }
  ctx.globalAlpha = 1;
  // Arena edge.
  ctx.strokeStyle = COLORS.arenaEdge;
  ctx.lineWidth = 2;
  ctx.strokeRect(ARENA.margin, ARENA.margin, ARENA.width - ARENA.margin * 2, ARENA.height - ARENA.margin * 2);
}

function drawShip(ctx, world) {
  const ship = world.ship;
  // Blink while briefly invulnerable after a death (a long invulnerability
  // is a staged screenshot state, where the ship must stay visible).
  if (ship.invulnerable > 0 && ship.invulnerable < 5 && world.state === 'playing') {
    const blink = Math.floor(world.time / SHIP.blinkPeriod) % 2 === 0;
    if (blink) return;
  }
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  // Engine flame while thrusting.
  if (ship.thrust > 0.15) {
    const flameLen = 14 + ship.thrust * 16 + Math.sin(world.time * 40) * 4;
    ctx.fillStyle = COLORS.shipFlame;
    ctx.beginPath();
    ctx.moveTo(-SHIP.radius + 2, -6);
    ctx.lineTo(-SHIP.radius - flameLen, 0);
    ctx.lineTo(-SHIP.radius + 2, 6);
    ctx.closePath();
    ctx.fill();
  }
  // Solar skiff hull: a swept dart with a glowing sail.
  ctx.fillStyle = COLORS.shipHull;
  ctx.beginPath();
  ctx.moveTo(SHIP.radius + 6, 0);
  ctx.lineTo(-SHIP.radius, -11);
  ctx.lineTo(-SHIP.radius + 7, 0);
  ctx.lineTo(-SHIP.radius, 11);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = COLORS.shipTrim;
  ctx.beginPath();
  ctx.moveTo(SHIP.radius + 6, 0);
  ctx.lineTo(-2, -5);
  ctx.lineTo(-2, 5);
  ctx.closePath();
  ctx.fill();
  // Cockpit.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(4, 0, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawEmber(ctx, world, ember) {
  const pulse = 1 + 0.18 * Math.sin(ember.phase);
  const r = EMBER.radius * pulse;
  const glow = ctx.createRadialGradient(ember.x, ember.y, 1, ember.x, ember.y, r * 2.6);
  glow.addColorStop(0, 'rgba(255, 181, 46, 0.55)');
  glow.addColorStop(1, 'rgba(255, 122, 26, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(ember.x, ember.y, r * 2.6, 0, Math.PI * 2);
  ctx.fill();
  // Eight-point star ember.
  ctx.fillStyle = COLORS.emberCore;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + ember.phase * 0.4;
    const rr = i % 2 === 0 ? r : r * 0.45;
    const px = ember.x + Math.cos(a) * rr;
    const py = ember.y + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = COLORS.emberRing;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(ember.x, ember.y, r + 3, 0, Math.PI * 2);
  ctx.stroke();
}

function drawMine(ctx, world, mine) {
  const pulse = 1 + 0.08 * Math.sin(mine.pulse);
  const r = MINE.radius * pulse;
  ctx.save();
  ctx.translate(mine.x, mine.y);
  ctx.rotate(mine.angle);
  // Spikes.
  ctx.strokeStyle = COLORS.mineSpike;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 0.7, Math.sin(a) * r * 0.7);
    ctx.lineTo(Math.cos(a) * (r + 9), Math.sin(a) * (r + 9));
    ctx.stroke();
  }
  // Body.
  ctx.fillStyle = COLORS.mineBody;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#5a4a8a';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Hot core: the eye on the nearest threat.
  const coreGlow = ctx.createRadialGradient(0, 0, 1, 0, 0, r * 0.7);
  coreGlow.addColorStop(0, COLORS.mineCore);
  coreGlow.addColorStop(1, 'rgba(255, 77, 109, 0)');
  ctx.fillStyle = coreGlow;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ff8ba0';
  ctx.beginPath();
  ctx.arc(0, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawFloaters(ctx, world) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const f of world.floaters) {
    ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
    ctx.font = 'bold 20px "Segoe UI", Arial, sans-serif';
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

function drawShipIcon(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = COLORS.shipHull;
  ctx.beginPath();
  ctx.moveTo(SHIP.radius + 6, 0);
  ctx.lineTo(-SHIP.radius, -11);
  ctx.lineTo(-SHIP.radius + 7, 0);
  ctx.lineTo(-SHIP.radius, 11);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawHud(ctx, world) {
  const top = 14;
  // SCORE — big, top-centre.
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.font = 'bold 15px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText('SCORE', ARENA.width / 2, top);
  ctx.font = 'bold 44px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = COLORS.scoreText;
  ctx.shadowColor = 'rgba(255, 183, 46, 0.55)';
  ctx.shadowBlur = 14;
  ctx.fillText(String(world.score), ARENA.width / 2, top + 16);
  ctx.shadowBlur = 0;

  // Combo meter under the score.
  if (world.combo > 1) {
    const mult = 1 + Math.min(world.combo, 6) * 0.5;
    const barW = 150;
    const frac = Math.max(0, world.comboTimer / 3.0);
    ctx.textAlign = 'center';
    ctx.font = 'bold 15px "Segoe UI", Arial, sans-serif';
    ctx.fillStyle = COLORS.comboBar;
    ctx.fillText(`COMBO x${mult.toFixed(1)}  (${world.combo} chained)`, ARENA.width / 2, top + 66);
    ctx.fillStyle = 'rgba(255, 154, 61, 0.25)';
    roundRect(ctx, ARENA.width / 2 - barW / 2, top + 86, barW, 6, 3);
    ctx.fill();
    ctx.fillStyle = COLORS.comboBar;
    roundRect(ctx, ARENA.width / 2 - barW / 2, top + 86, barW * frac, 6, 3);
    ctx.fill();
  }

  // LIVES — ship icons, top-left.
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.font = 'bold 15px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText('LIVES', 44, top);
  for (let i = 0; i < Math.max(0, world.lives); i++) {
    drawShipIcon(ctx, 62 + i * 34, top + 34, 0.85);
  }
  if (world.lives <= 0) {
    ctx.fillStyle = COLORS.dangerText;
    ctx.fillText('—', 62, top + 22);
  }

  // WAVE — top-right.
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText('WAVE', ARENA.width - 44, top);
  ctx.font = 'bold 44px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = COLORS.hudText;
  ctx.fillText(String(world.wave), ARENA.width - 44, top + 16);
  ctx.textAlign = 'left';
  ctx.font = 'bold 13px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText(`BEST ${world.best}`, ARENA.width - 130, top + 66);
}

function drawBanner(ctx, world) {
  if (world.bannerTimer <= 0 || !world.bannerText) return;
  const alpha = Math.min(1, world.bannerTimer / 0.5);
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 58px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = COLORS.scoreText;
  ctx.shadowColor = 'rgba(255, 183, 46, 0.6)';
  ctx.shadowBlur = 22;
  ctx.fillText(world.bannerText, ARENA.width / 2, ARENA.height / 2 - 130);
  ctx.shadowBlur = 0;
  ctx.globalAlpha = 1;
}

function drawDeathCause(ctx, world) {
  if (world.deathTimer <= 0 || !world.deathCause) return;
  const alpha = Math.min(1, world.deathTimer / 0.6);
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 34px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = COLORS.dangerText;
  ctx.shadowColor = 'rgba(255, 93, 115, 0.7)';
  ctx.shadowBlur = 16;
  ctx.fillText(world.deathCause, ARENA.width / 2, ARENA.height - 120);
  ctx.shadowBlur = 0;
  ctx.globalAlpha = 1;
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(5, 5, 16, 0.55)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 84px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = COLORS.titleEmber;
  ctx.shadowColor = 'rgba(255, 181, 46, 0.7)';
  ctx.shadowBlur = 30;
  ctx.fillText('EMBER HARVEST', ARENA.width / 2, 210);
  ctx.shadowBlur = 0;
  ctx.font = 'bold 26px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = COLORS.hudText;
  ctx.fillText('Pilot a solar skiff. Harvest the star-embers. Dodge the void mines.', ARENA.width / 2, 292);
  ctx.font = '20px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText('Embers are worth 10 points — chain them fast to raise your combo multiplier.', ARENA.width / 2, 336);
  ctx.fillText('Graze a mine without touching it for a +25 near-miss bonus. Clear a wave for a bonus.', ARENA.width / 2, 366);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 22px "Segoe UI", Arial, sans-serif';
  ctx.fillText('Move: WASD / Arrow keys, or steer with the mouse', ARENA.width / 2, 428);
  ctx.fillText('R — restart instantly      M — mute      3 lives', ARENA.width / 2, 462);
  const pulse = 0.65 + 0.35 * Math.sin(world.time * 4);
  ctx.globalAlpha = pulse;
  ctx.font = 'bold 28px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = COLORS.scoreText;
  ctx.fillText('PRESS ENTER OR CLICK TO LAUNCH', ARENA.width / 2, 540);
  ctx.globalAlpha = 1;
  ctx.font = '16px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText('An original arcade game — no two runs play the same.', ARENA.width / 2, 620);
}

function drawGameOver(ctx, world) {
  ctx.fillStyle = 'rgba(5, 5, 16, 0.62)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 72px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = COLORS.dangerText;
  ctx.shadowColor = 'rgba(255, 93, 115, 0.6)';
  ctx.shadowBlur = 24;
  ctx.fillText('GAME OVER', ARENA.width / 2, 180);
  ctx.shadowBlur = 0;
  ctx.font = 'bold 20px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText('FINAL SCORE', ARENA.width / 2, 268);
  ctx.font = 'bold 96px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = COLORS.scoreText;
  ctx.shadowColor = 'rgba(255, 183, 46, 0.55)';
  ctx.shadowBlur = 20;
  ctx.fillText(String(world.score), ARENA.width / 2, 340);
  ctx.shadowBlur = 0;
  ctx.font = 'bold 24px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = COLORS.hudText;
  ctx.fillText(`Wave reached: ${world.wave}      Embers harvested: ${world.embersCollected}      Near misses: ${world.nearMisses}`, ARENA.width / 2, 430);
  ctx.fillText(`Best combo: x${(1 + Math.min(world.comboBest, 6) * 0.5).toFixed(1)} (${world.comboBest} chained)`, ARENA.width / 2, 466);
  ctx.font = 'bold 22px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = world.score >= world.best && world.score > 0 ? COLORS.scoreText : COLORS.hudDim;
  ctx.fillText(world.score >= world.best && world.score > 0 ? `NEW BEST SCORE!  ${world.best}` : `Best score: ${world.best}`, ARENA.width / 2, 510);
  const pulse = 0.65 + 0.35 * Math.sin(world.time * 4);
  ctx.globalAlpha = pulse;
  ctx.font = 'bold 28px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = COLORS.scoreText;
  ctx.fillText('PRESS R TO PLAY AGAIN', ARENA.width / 2, 580);
  ctx.globalAlpha = 1;
}

export function drawWorld(ctx, world) {
  drawStarfield(ctx, world);
  for (const ember of world.embers) drawEmber(ctx, world, ember);
  for (const mine of world.mines) drawMine(ctx, world, mine);
  if (world.state !== 'title') drawShip(ctx, world);
  drawParticles(ctx, world);
  drawFloaters(ctx, world);
  drawHud(ctx, world);
  drawBanner(ctx, world);
  drawDeathCause(ctx, world);
  // Death flash: a red wash the frame a mine kills you.
  if (world.flashTimer > 0) {
    ctx.globalAlpha = Math.min(0.45, world.flashTimer);
    ctx.fillStyle = '#ff2e4d';
    ctx.fillRect(0, 0, ARENA.width, ARENA.height);
    ctx.globalAlpha = 1;
  }
  if (world.state === 'title') drawTitle(ctx, world);
  if (world.state === 'gameover') drawGameOver(ctx, world);
}
