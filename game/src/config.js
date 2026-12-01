// Ember Harvest — every tunable number lives here, so a balance change
// is one edit and never a hunt through the game logic.

export const ARENA = {
  width: 1280,
  height: 720,
  margin: 28,
};

export const SHIP = {
  radius: 16,
  accel: 1500,
  maxSpeed: 430,
  drag: 0.92,
  turnRate: 9.0,
  invulnerableSeconds: 2.0,
  blinkPeriod: 0.12,
};

export const EMBER = {
  radius: 11,
  basePoints: 10,
  pickupRadius: 30,
  driftSpeed: 26,
  spawnPerWave: 6,
  maxOnField: 9,
  // A pickup chained within this many seconds of the last one raises the combo.
  comboWindowSeconds: 3.0,
  comboStep: 0.5,
  comboCap: 4.0,
};

export const MINE = {
  radius: 17,
  // A mine grazed inside this distance (without touching) pays a near-miss bonus.
  nearMissRadius: 58,
  nearMissPoints: 25,
  baseDrift: 34,
  driftPerWave: 7,
  spinSpeed: 1.6,
  countPerWave: 3,
  firstWaveCount: 4,
};

export const WAVE = {
  clearBonusBase: 100,
  clearBonusPerWave: 50,
  // Seconds of calm between the last ember of a wave and the next wave's spawn.
  betweenWavesSeconds: 1.6,
  maxWave: 99,
};

export const GAME = {
  startLives: 3,
  // How long the "HIT BY A VOID MINE" cause text stays on screen after a death.
  deathCauseSeconds: 2.4,
  // How long the wave banner ("WAVE 2") stays up.
  bannerSeconds: 1.8,
};

export const COLORS = {
  background: '#050510',
  arenaEdge: '#1c2a55',
  scoreText: '#ffd75e',
  hudText: '#e8ecff',
  hudDim: '#8b93b8',
  emberCore: '#fff3b0',
  emberGlow: '#ffb52e',
  emberRing: '#ff7a1a',
  mineBody: '#2a2140',
  mineSpike: '#c9d2ff',
  mineCore: '#ff4d6d',
  shipHull: '#7fe7ff',
  shipTrim: '#ffd75e',
  shipFlame: '#ff9a3d',
  nearMissText: '#7dffb0',
  comboBar: '#ff9a3d',
  titleEmber: '#ffb52e',
  dangerText: '#ff5d73',
};

export const AUDIO = {
  pickupBaseHz: 660,
  pickupStepHz: 44,
  nearMissHz: 1180,
  deathHz: 130,
  waveHz: 880,
  clickHz: 520,
};
