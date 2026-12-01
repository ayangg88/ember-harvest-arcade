// The entry point: wires the canvas, the input, the audio and the world
// together and runs the frame loop. Two modes:
//   - normal play: title screen, then the game, then game over, R restarts.
//   - ?shot=start|play|late|over: one deterministic frame for a screenshot,
//     rendered once and left still.

import { ARENA } from './config.js';
import { createWorld, startGame, updateWorld } from './world.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { drawWorld } from './render.js';
import { shotFromUrl, buildShotWorld } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const audio = createAudio();
const input = createInput(canvas);

function loadBest() {
  try {
    const saved = window.localStorage.getItem('ember-harvest-best');
    const value = saved === null ? 0 : parseInt(saved, 10);
    return Number.isFinite(value) && value > 0 ? value : 0;
  } catch (err) {
    return 0;
  }
}

function saveBest(best) {
  try {
    window.localStorage.setItem('ember-harvest-best', String(best));
  } catch (err) {
    // Best score is a nicety; the game plays on without it.
  }
}

function runScreenshotMode(shot) {
  const world = buildShotWorld(shot);
  drawWorld(ctx, world);
  // Leave the frame still: the browser's --screenshot flag captures it.
  document.title = `Ember Harvest — ${shot}`;
}

function runGame() {
  const seed = (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0;
  const world = createWorld(seed);
  world.best = loadBest();

  let lastTime = performance.now();
  let running = true;

  function frame(now) {
    if (!running) return;
    const dt = Math.min(0.05, Math.max(0.0001, (now - lastTime) / 1000));
    lastTime = now;

    if (input.anyPressed) audio.unlock();

    if (world.state === 'title') {
      if (input.startPressed) {
        audio.click();
        startGame(world);
      }
    } else if (world.state === 'gameover') {
      if (input.restartPressed || input.startPressed) {
        audio.click();
        startGame(world);
      }
    } else if (input.restartPressed) {
      // Instant restart from anywhere mid-run.
      audio.click();
      startGame(world);
    }

    if (world.state === 'gameover' && world.score > world.best) {
      world.best = world.score;
      saveBest(world.best);
    }

    updateWorld(world, input, dt, audio);
    drawWorld(ctx, world);
    input.endFrame();
    requestAnimationFrame(frame);
  }

  // Mute toggle lives outside the frame loop so it answers at once.
  window.addEventListener('keydown', (event) => {
    if (event.code === 'KeyM' && !event.repeat) audio.toggleMute();
  });

  requestAnimationFrame(frame);
}

const shot = shotFromUrl();
if (shot !== null) {
  runScreenshotMode(shot);
} else {
  runGame();
}
