// All sound is synthesized with WebAudio: short oscillator bleeps, no audio
// files, no network. The context is created lazily on the first user gesture
// (browsers block audio before one), and every call is guarded so the game
// never breaks when audio is unavailable.

import { AUDIO } from './config.js';

export function createAudio() {
  let context = null;
  let master = null;
  let muted = false;

  function ensureContext() {
    if (context !== null) return context;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return null;
    try {
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.16;
      master.connect(context.destination);
    } catch (err) {
      context = null;
    }
    return context;
  }

  // Called from a key or click handler so the context is allowed to start.
  function unlock() {
    const ctx = ensureContext();
    if (ctx !== null && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  }

  function blip(freq, duration, type, slideTo) {
    if (muted) return;
    const ctx = ensureContext();
    if (ctx === null || master === null) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo !== undefined) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
      }
      gain.gain.setValueAtTime(0.9, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(master);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch (err) {
      // A failed blip must never stop the game.
    }
  }

  return {
    unlock,
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    // Pickup pitch climbs with the combo, so a hot streak sounds hotter.
    pickup(combo) {
      const step = Math.min(combo, 8);
      blip(AUDIO.pickupBaseHz + step * AUDIO.pickupStepHz, 0.12, 'sine');
    },
    nearMiss() {
      blip(AUDIO.nearMissHz, 0.09, 'triangle', AUDIO.nearMissHz * 1.6);
    },
    death() {
      blip(AUDIO.deathHz, 0.5, 'sawtooth', 40);
    },
    waveClear() {
      blip(AUDIO.waveHz, 0.14, 'sine');
      blip(AUDIO.waveHz * 1.5, 0.18, 'sine');
    },
    click() {
      blip(AUDIO.clickHz, 0.06, 'square');
    },
    gameOver() {
      blip(392, 0.25, 'triangle', 196);
      blip(262, 0.4, 'triangle', 131);
    },
  };
}
