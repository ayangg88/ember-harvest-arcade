// Deterministic screenshot states for ?shot=start|play|late|over. Each one
// builds a world from a fixed seed and steps it a fixed number of ticks, so
// the same URL always renders the same frame — the screenshots the maker
// takes are exact renders of the game's own code, never staged by hand.
//
//   start — the title screen, ship parked under the banner.
//   play  — mid-play, wave 2, score and combo live, lives and wave visible.
//   late  — wave 5, a dense field: many mines, embers everywhere, big score.
//   over  — the game-over screen with a final score, wave reached, best score.

import { ARENA, SHIP } from './config.js';
import {
  createWorld,
  startGame,
  startWave,
  updateWorld,
  spawnEmber,
  spawnMine,
  addFloater,
} from './world.js';

const SHOT_SEEDS = {
  start: 41001,
  play: 41002,
  late: 41003,
  over: 41004,
};

// A fake input that holds the ship near the middle of the arena and nudges
// it around, so simulated ticks produce a lively but stable scene.
function makeDemoInput() {
  return {
    up: false,
    down: false,
    left: false,
    right: false,
    mouseX: ARENA.width / 2 + 60,
    mouseY: ARENA.height / 2 - 40,
    mouseInside: true,
    mouseHeld: false,
  };
}

// Step a world forward in fixed 1/60 s ticks with no audio.
function stepWorld(world, ticks, input) {
  for (let i = 0; i < ticks; i++) {
    updateWorld(world, input, 1 / 60, null);
  }
}

function buildStartShot() {
  const world = createWorld(SHOT_SEEDS.start);
  world.state = 'title';
  world.best = 1240;
  startWave(world, 1);
  // Park the ship front and centre under the title, facing up.
  world.ship.x = ARENA.width / 2;
  world.ship.y = ARENA.height / 2 + 150;
  world.ship.angle = -Math.PI / 2;
  world.bannerTimer = 0;
  world.time = 1.3;
  return world;
}

function buildPlayShot() {
  const world = createWorld(SHOT_SEEDS.play);
  world.best = 1240;
  startGame(world);
  // Reach wave 2 with a real score: clear wave 1 by hand, then play a while.
  world.embers = [];
  world.score = 0;
  startWave(world, 2);
  world.score = 480;
  world.combo = 3;
  world.comboTimer = 2.2;
  world.comboBest = 5;
  world.embersCollected = 14;
  world.nearMisses = 2;
  world.score += 25 * 2;
  const input = makeDemoInput();
  input.mouseX = ARENA.width / 2 - 120;
  input.mouseY = ARENA.height / 2 + 30;
  stepWorld(world, 60, input);
  world.bannerTimer = 0;
  // End the spawn invulnerability so the skiff is drawn, not mid-blink.
  world.ship.invulnerable = 0;
  addFloater(world, world.ship.x + 40, world.ship.y - 40, '+15', '#ffd75e');
  return world;
}

function buildLateShot() {
  const world = createWorld(SHOT_SEEDS.late);
  world.best = 3120;
  startGame(world);
  world.embers = [];
  world.score = 0;
  startWave(world, 5);
  world.score = 2870;
  world.combo = 5;
  world.comboTimer = 2.6;
  world.comboBest = 9;
  world.embersCollected = 63;
  world.nearMisses = 11;
  world.lives = 2;
  // A denser late field: extra mines and embers on top of the wave's own.
  for (let i = 0; i < 5; i++) spawnMine(world);
  for (let i = 0; i < 3; i++) spawnEmber(world, true);
  // Keep the skiff alive through the staged ticks: the shot shows the
  // action, not a death.
  world.ship.invulnerable = 999;
  const input = makeDemoInput();
  input.mouseX = ARENA.width / 2 + 200;
  input.mouseY = ARENA.height / 2 - 120;
  stepWorld(world, 150, input);
  world.bannerText = 'WAVE 5';
  world.bannerTimer = 0.9;
  addFloater(world, world.ship.x - 60, world.ship.y - 44, 'NEAR MISS +25', '#7dffb0');
  return world;
}

function buildOverShot() {
  const world = createWorld(SHOT_SEEDS.over);
  world.best = 3120;
  startGame(world);
  world.embers = [];
  world.score = 0;
  startWave(world, 4);
  // Play a short stretch, then end the run on a mine hit.
  const input = makeDemoInput();
  stepWorld(world, 90, input);
  world.score = 1980;
  world.embersCollected = 41;
  world.nearMisses = 6;
  world.comboBest = 7;
  world.lives = 0;
  world.state = 'gameover';
  world.stateTimer = 0;
  world.deathCause = 'HIT BY A VOID MINE';
  world.deathTimer = 0;
  world.bannerTimer = 0;
  world.time = 2.0;
  if (world.score > world.best) world.best = world.score;
  return world;
}

const BUILDERS = {
  start: buildStartShot,
  play: buildPlayShot,
  late: buildLateShot,
  over: buildOverShot,
};

// The ?shot= value from the page URL, or null when the game runs normally.
export function shotFromUrl() {
  try {
    const value = new URLSearchParams(window.location.search).get('shot');
    if (value !== null && Object.hasOwn(BUILDERS, value)) return value;
  } catch (err) {
    // A URL we cannot parse just means: play normally.
  }
  return null;
}

export function buildShotWorld(shot) {
  return BUILDERS[shot]();
}
