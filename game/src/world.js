// The world: the skiff, the star-embers, the void mines, the waves, and the
// score. One rule: collect embers, dodge mines. Risk pays: a chained pickup
// raises the combo multiplier, a graze past a mine pays a near-miss bonus,
// and clearing a wave pays a bonus that grows with the wave number.

import { ARENA, SHIP, EMBER, MINE, WAVE, GAME } from './config.js';
import { makeSeededRandom, randomRange, randomAngle } from './random.js';

export function distance(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return Math.sqrt(dx * dx + dy * dy);
}

function clampToArena(entity, radius) {
  const left = ARENA.margin + radius;
  const right = ARENA.width - ARENA.margin - radius;
  const top = ARENA.margin + radius;
  const bottom = ARENA.height - ARENA.margin - radius;
  if (entity.x < left) { entity.x = left; entity.vx = Math.abs(entity.vx) * 0.5; }
  if (entity.x > right) { entity.x = right; entity.vx = -Math.abs(entity.vx) * 0.5; }
  if (entity.y < top) { entity.y = top; entity.vy = Math.abs(entity.vy) * 0.5; }
  if (entity.y > bottom) { entity.y = bottom; entity.vy = -Math.abs(entity.vy) * 0.5; }
}

function spawnPointAwayFrom(rng, x, y, minDistance) {
  for (let attempt = 0; attempt < 24; attempt++) {
    const px = randomRange(rng, ARENA.margin + 40, ARENA.width - ARENA.margin - 40);
    const py = randomRange(rng, ARENA.margin + 70, ARENA.height - ARENA.margin - 40);
    if (distance(px, py, x, y) >= minDistance) return { x: px, y: py };
  }
  return {
    x: randomRange(rng, ARENA.margin + 40, ARENA.width - ARENA.margin - 40),
    y: randomRange(rng, ARENA.margin + 70, ARENA.height - ARENA.margin - 40),
  };
}

export function createWorld(seed) {
  const rng = makeSeededRandom(seed);
  const world = {
    seed,
    rng,
    time: 0,
    score: 0,
    best: 0,
    lives: GAME.startLives,
    wave: 1,
    combo: 0,
    comboTimer: 0,
    comboBest: 0,
    embersCollected: 0,
    nearMisses: 0,
    minesDodged: 0,
    state: 'title', // title | playing | dying | waveclear | gameover
    stateTimer: 0,
    bannerText: '',
    bannerTimer: 0,
    deathCause: '',
    deathTimer: 0,
    flashTimer: 0,
    waveSpawned: 0,
    waveTotal: 0,
    betweenWaveTimer: 0,
    ship: {
      x: ARENA.width / 2,
      y: ARENA.height / 2 + 80,
      vx: 0,
      vy: 0,
      angle: -Math.PI / 2,
      invulnerable: 0,
      thrust: 0,
    },
    embers: [],
    mines: [],
    particles: [],
    floaters: [],
    stars: [],
  };

  for (let i = 0; i < 90; i++) {
    world.stars.push({
      x: rng() * ARENA.width,
      y: rng() * ARENA.height,
      size: 0.6 + rng() * 1.8,
      twinkle: rng() * Math.PI * 2,
      speed: 0.4 + rng() * 1.4,
    });
  }
  return world;
}

export function spawnEmber(world, nearShip) {
  const p = spawnPointAwayFrom(world.rng, world.ship.x, world.ship.y, nearShip ? 90 : 170);
  const angle = randomAngle(world.rng);
  const speed = randomRange(world.rng, EMBER.driftSpeed * 0.5, EMBER.driftSpeed);
  world.embers.push({
    x: p.x,
    y: p.y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    phase: world.rng() * Math.PI * 2,
    pulse: 0.8 + world.rng() * 0.5,
    born: world.time,
  });
}

export function spawnMine(world) {
  const p = spawnPointAwayFrom(world.rng, world.ship.x, world.ship.y, 220);
  const angle = randomAngle(world.rng);
  const speed = MINE.baseDrift + (world.wave - 1) * MINE.driftPerWave;
  const drift = randomRange(world.rng, speed * 0.6, speed * 1.2);
  world.mines.push({
    x: p.x,
    y: p.y,
    vx: Math.cos(angle) * drift,
    vy: Math.sin(angle) * drift,
    spin: randomRange(world.rng, -MINE.spinSpeed, MINE.spinSpeed),
    angle: randomAngle(world.rng),
    grazed: false,
    pulse: world.rng() * Math.PI * 2,
  });
}

export function startWave(world, waveNumber) {
  world.wave = waveNumber;
  world.embers = [];
  world.mines = [];
  const emberCount = Math.min(EMBER.spawnPerWave + waveNumber, EMBER.maxOnField);
  for (let i = 0; i < emberCount; i++) spawnEmber(world, false);
  const mineCount = MINE.firstWaveCount + (waveNumber - 1) * MINE.countPerWave;
  for (let i = 0; i < mineCount; i++) spawnMine(world);
  world.waveTotal = emberCount;
  world.waveSpawned = emberCount;
  world.bannerText = `WAVE ${waveNumber}`;
  world.bannerTimer = GAME.bannerSeconds;
}

export function startGame(world) {
  world.score = 0;
  world.lives = GAME.startLives;
  world.combo = 0;
  world.comboTimer = 0;
  world.comboBest = 0;
  world.embersCollected = 0;
  world.nearMisses = 0;
  world.minesDodged = 0;
  world.deathCause = '';
  world.deathTimer = 0;
  world.flashTimer = 0;
  world.particles = [];
  world.floaters = [];
  world.ship.x = ARENA.width / 2;
  world.ship.y = ARENA.height / 2 + 80;
  world.ship.vx = 0;
  world.ship.vy = 0;
  world.ship.angle = -Math.PI / 2;
  world.ship.invulnerable = SHIP.invulnerableSeconds;
  world.state = 'playing';
  world.stateTimer = 0;
  startWave(world, 1);
}

export function addFloater(world, x, y, text, color) {
  world.floaters.push({ x, y, text, color, life: 1.1, maxLife: 1.1 });
}

export function burstParticles(world, x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const angle = randomAngle(world.rng);
    const v = randomRange(world.rng, speed * 0.3, speed);
    world.particles.push({
      x, y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v,
      life: randomRange(world.rng, 0.35, 0.8),
      maxLife: 0.8,
      size: randomRange(world.rng, 2, 5),
      color,
    });
  }
}

function comboMultiplier(world) {
  return 1 + Math.min(world.combo, 6) * EMBER.comboStep;
}

function collectEmber(world, ember, audio) {
  const multiplier = comboMultiplier(world);
  const points = Math.round(EMBER.basePoints * multiplier);
  world.score += points;
  world.embersCollected += 1;
  world.combo += 1;
  world.comboTimer = EMBER.comboWindowSeconds;
  if (world.combo > world.comboBest) world.comboBest = world.combo;
  addFloater(world, ember.x, ember.y - 14, `+${points}`, '#ffd75e');
  burstParticles(world, ember.x, ember.y, '#ffb52e', 10, 130);
  if (audio) audio.pickup(world.combo);
  world.embers.splice(world.embers.indexOf(ember), 1);
  if (world.embers.length < EMBER.maxOnField && world.waveSpawned < world.waveTotal + 2) {
    spawnEmber(world, true);
    world.waveSpawned += 1;
  }
}

function hitMine(world, mine, audio) {
  world.lives -= 1;
  world.combo = 0;
  world.comboTimer = 0;
  world.deathCause = 'HIT BY A VOID MINE';
  world.deathTimer = GAME.deathCauseSeconds;
  world.flashTimer = 0.35;
  burstParticles(world, world.ship.x, world.ship.y, '#7fe7ff', 26, 260);
  burstParticles(world, world.ship.x, world.ship.y, '#ff4d6d', 18, 200);
  if (audio) audio.death();
  world.mines.splice(world.mines.indexOf(mine), 1);
  if (world.lives <= 0) {
    world.state = 'gameover';
    world.stateTimer = 0;
    if (world.score > world.best) world.best = world.score;
    if (audio) audio.gameOver();
  } else {
    world.state = 'dying';
    world.stateTimer = 0;
    world.ship.x = ARENA.width / 2;
    world.ship.y = ARENA.height / 2 + 80;
    world.ship.vx = 0;
    world.ship.vy = 0;
    world.ship.invulnerable = SHIP.invulnerableSeconds;
  }
}

function steerShip(world, input, dt) {
  const ship = world.ship;
  let ax = 0;
  let ay = 0;
  if (input.up) ay -= 1;
  if (input.down) ay += 1;
  if (input.left) ax -= 1;
  if (input.right) ax += 1;
  if (ax !== 0 || ay !== 0) {
    const len = Math.sqrt(ax * ax + ay * ay);
    ax /= len;
    ay /= len;
    ship.vx += ax * SHIP.accel * dt;
    ship.vy += ay * SHIP.accel * dt;
    ship.angle = Math.atan2(ay, ax);
    ship.thrust = 1;
  } else if (input.mouseInside && input.mouseX !== null && input.mouseY !== null) {
    // Mouse steering: the skiff chases the pointer, easing in as it closes.
    const dx = input.mouseX - ship.x;
    const dy = input.mouseY - ship.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist > 6) {
      const pull = Math.min(1, dist / 160);
      ship.vx += (dx / dist) * SHIP.accel * 0.9 * pull * dt;
      ship.vy += (dy / dist) * SHIP.accel * 0.9 * pull * dt;
      ship.angle = Math.atan2(dy, dx);
      ship.thrust = pull;
    } else {
      ship.thrust = 0;
    }
  } else {
    ship.thrust = 0;
  }
  const speed = Math.sqrt(ship.vx * ship.vx + ship.vy * ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
  ship.vx *= Math.pow(SHIP.drag, dt * 60);
  ship.vy *= Math.pow(SHIP.drag, dt * 60);
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  clampToArena(ship, SHIP.radius);
  if (ship.invulnerable > 0) ship.invulnerable -= dt;
}

function updateEntities(world, dt) {
  for (const ember of world.embers) {
    ember.x += ember.vx * dt;
    ember.y += ember.vy * dt;
    ember.phase += dt * 3;
    clampToArena(ember, EMBER.radius);
  }
  for (const mine of world.mines) {
    mine.x += mine.vx * dt;
    mine.y += mine.vy * dt;
    mine.angle += mine.spin * dt;
    mine.pulse += dt * 2;
    clampToArena(mine, MINE.radius);
  }
  for (const star of world.stars) {
    star.twinkle += dt * star.speed;
  }
}

function updateParticles(world, dt) {
  for (let i = world.particles.length - 1; i >= 0; i--) {
    const p = world.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.96;
    p.vy *= 0.96;
    p.life -= dt;
    if (p.life <= 0) world.particles.splice(i, 1);
  }
  for (let i = world.floaters.length - 1; i >= 0; i--) {
    const f = world.floaters[i];
    f.y -= 34 * dt;
    f.life -= dt;
    if (f.life <= 0) world.floaters.splice(i, 1);
  }
}

function checkCollisions(world, audio) {
  const ship = world.ship;
  for (let i = world.embers.length - 1; i >= 0; i--) {
    const ember = world.embers[i];
    if (distance(ship.x, ship.y, ember.x, ember.y) < SHIP.radius + EMBER.pickupRadius) {
      collectEmber(world, ember, audio);
    }
  }
  if (ship.invulnerable > 0) return;
  for (let i = world.mines.length - 1; i >= 0; i--) {
    const mine = world.mines[i];
    const d = distance(ship.x, ship.y, mine.x, mine.y);
    if (d < SHIP.radius + MINE.radius) {
      hitMine(world, mine, audio);
      return;
    }
    if (!mine.grazed && d < SHIP.radius + MINE.nearMissRadius) {
      mine.grazed = true;
      world.nearMisses += 1;
      world.score += MINE.nearMissPoints;
      addFloater(world, ship.x, ship.y - 24, `NEAR MISS +${MINE.nearMissPoints}`, '#7dffb0');
      if (audio) audio.nearMiss();
    }
  }
}

export function updateWorld(world, input, dt, audio) {
  world.time += dt;
  if (world.bannerTimer > 0) world.bannerTimer -= dt;
  if (world.deathTimer > 0) world.deathTimer -= dt;
  if (world.flashTimer > 0) world.flashTimer -= dt;
  if (world.comboTimer > 0) {
    world.comboTimer -= dt;
    if (world.comboTimer <= 0) world.combo = 0;
  }
  updateParticles(world, dt);

  if (world.state === 'title') {
    updateEntities(world, dt);
    return;
  }
  if (world.state === 'gameover') {
    updateEntities(world, dt);
    return;
  }
  if (world.state === 'dying') {
    world.stateTimer += dt;
    updateEntities(world, dt);
    if (world.stateTimer > 1.1) {
      world.state = 'playing';
      world.stateTimer = 0;
    }
    return;
  }
  if (world.state === 'waveclear') {
    world.stateTimer += dt;
    updateEntities(world, dt);
    if (world.stateTimer > WAVE.betweenWavesSeconds) {
      startWave(world, world.wave + 1);
      world.state = 'playing';
      world.stateTimer = 0;
    }
    return;
  }

  // Playing.
  steerShip(world, input, dt);
  updateEntities(world, dt);
  checkCollisions(world, audio);
  if (world.state !== 'playing') return;

  // A wave is cleared when every ember of it is harvested.
  if (world.embers.length === 0) {
    const bonus = WAVE.clearBonusBase + (world.wave - 1) * WAVE.clearBonusPerWave;
    world.score += bonus;
    addFloater(world, ARENA.width / 2, ARENA.height / 2 - 60, `WAVE ${world.wave} CLEAR  +${bonus}`, '#7dffb0');
    if (audio) audio.waveClear();
    world.state = 'waveclear';
    world.stateTimer = 0;
  }
}
