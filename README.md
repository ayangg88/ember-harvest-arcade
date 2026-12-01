# Ember Harvest

[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/ayangg88/ember-harvest-arcade/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

Pilot a solar skiff through a starfield, harvest the star-embers, and dodge the void mines — one rule learned in ten seconds, a hundred waves to master.

Built for make.fun — referral code `ye9vf8mj`.

## How to play

- **Collect embers** — each one is worth 10 points. Chain pickups quickly to raise your combo multiplier (up to x4).
- **Dodge the void mines** — one touch costs a life. Graze a mine without touching it for a **+25 near-miss bonus**.
- **Clear the wave** — harvest every ember to bank a wave-clear bonus that grows with each wave. Every new wave adds more mines and faster drift.
- **3 lives.** When they are gone, the game-over screen shows your final score, the wave you reached, and your best score.

## Controls

| Input | Action |
| --- | --- |
| WASD / Arrow keys | Steer the skiff (answers the same frame) |
| Mouse | The skiff chases the pointer |
| R | Instant restart, from anywhere |
| Enter / Space / Click | Launch from the title screen, restart from game over |
| M | Mute / unmute the synth sound |

## Run it

Serve `game/` from any static HTTP server and open `index.html` in desktop Chrome — pure canvas JavaScript, no libraries, no network requests, all sound synthesized with WebAudio. For local testing:

```sh
node serve.ts
# open http://localhost:8080
```

Screenshot states (deterministic renders of the game's own code):

- `?shot=start` — title screen
- `?shot=play` — mid-play, wave 2
- `?shot=late` — wave 5, dense action
- `?shot=over` — game over with the final score

## Layout

- `game/index.html` — the page and canvas
- `game/src/config.js` — every tunable number (speeds, scores, colours)
- `game/src/random.js` — seeded RNG for deterministic waves and shots
- `game/src/input.js` — keyboard + mouse, same-frame steering
- `game/src/audio.js` — WebAudio synth bleeps, no audio files
- `game/src/world.js` — entities, waves, collisions, scoring
- `game/src/render.js` — canvas drawing, HUD, title and game-over screens
- `game/src/shots.js` — deterministic screenshot states
- `game/src/main.js` — the frame loop and mode wiring
- `main.ts` — the make.fun entry program (copies `game/` + `screenshots/`, writes `dossier.json`)
