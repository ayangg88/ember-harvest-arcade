// A small seeded random-number generator (mulberry32) so a screenshot or a
// replayed wave always lays out the same way for the same seed. The live
// game seeds it from the clock; the screenshot states seed it from fixed
// numbers, so every render is deterministic.

export function makeSeededRandom(seed) {
  let state = seed >>> 0;
  if (state === 0) state = 0x9e3779b9;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A random value in [min, max).
export function randomRange(rng, min, max) {
  return min + rng() * (max - min);
}

// A random integer in [min, max] inclusive.
export function randomInt(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

// A random angle in radians.
export function randomAngle(rng) {
  return rng() * Math.PI * 2;
}

// Pick one element of an array at random.
export function randomPick(rng, items) {
  return items[Math.floor(rng() * items.length)];
}
