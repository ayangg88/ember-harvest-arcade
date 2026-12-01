// Ember Harvest — entrypoint for the make.fun best-arcade-game bounty.
//
// What this program does, in order:
//   1. Works out where it lives (the repository root) from its own file URL.
//   2. Empties the output directory's CONTENTS — never the directory itself.
//   3. Copies game/ and screenshots/ from the repository into the output directory.
//   4. Writes dossier.json there, built from the copied tree.
//
// The grader hands us the output directory as an empty mount owned by root:
// we may fill it and clear it, but we must never remove, rename, recreate or
// chmod the directory itself, or the run dies with EACCES. Re-running the
// program over a filled output directory produces the same dossier bytes,
// because the entries are cleared first and the dossier build is deterministic.
// Node 22 standard library only; nothing here touches the network.

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

// The repository root: the directory holding this file.
const repoRoot = dirname(fileURLToPath(import.meta.url));

// Where the finished entry goes. The grader sets MAKEFUN_OUTPUT_DIR to its
// /output mount; without it, the entry goes to /output by default.
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Make sure the directory exists (a no-op when it already does), then clear
// only what is inside it, one entry at a time. The directory itself stays put.
mkdirSync(outputDir, { recursive: true });
for (const entry of readdirSync(outputDir)) {
  rmSync(join(outputDir, entry), { recursive: true, force: true });
}

// Copy the game and its screenshots into the output directory.
for (const name of ['game', 'screenshots']) {
  const source = join(repoRoot, name);
  if (existsSync(source)) cpSync(source, join(outputDir, name), { recursive: true });
}

// Build the dossier from the finished output tree and write it alongside.
writeFileSync(
  join(outputDir, 'dossier.json'),
  buildDossier(outputDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
  }),
);
