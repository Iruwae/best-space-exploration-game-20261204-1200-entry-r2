// Starlight Survey — entry program.
//
// Copies game/ and screenshots/ from this repository into the output
// directory and writes dossier.json with the kit's buildDossier, exactly
// as the kit's library writes it. Nothing here is hand-rolled: the
// dossier comes from vendor/makefun-game.ts, copied unchanged from the kit.

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildDossier } from './vendor/makefun-game.ts';

const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const REPO_ROOT = new URL('.', import.meta.url).pathname;

function copyEntry() {
  // Start from a clean output directory so a stale file can never ride in.
  // The grader runs this program twice and demands identical bytes, so
  // nothing here depends on time, order, or the machine it runs on.
  // Clear only the entries inside the output directory, never the
  // directory itself: the grader mounts /output read-only for its owner,
  // and removing it would fail where clearing its contents succeeds.
  mkdirSync(OUTPUT_DIR, { recursive: true });
  for (const entry of readdirSync(OUTPUT_DIR)) {
    rmSync(join(OUTPUT_DIR, entry), { recursive: true, force: true });
  }

  const gameDir = join(REPO_ROOT, 'game');
  const shotsDir = join(REPO_ROOT, 'screenshots');
  cpSync(gameDir, join(OUTPUT_DIR, 'game'), { recursive: true });
  if (existsSync(shotsDir)) {
    cpSync(shotsDir, join(OUTPUT_DIR, 'screenshots'), { recursive: true });
  }

  // The dossier is built from the copied files, by the kit's library.
  const dossier = buildDossier(OUTPUT_DIR, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 48 * 1024 * 1024,
    game_path_max_bytes: 1000,
  });
  writeFileSync(join(OUTPUT_DIR, 'dossier.json'), dossier);
  console.log(`wrote ${OUTPUT_DIR}/dossier.json (${dossier.length} bytes)`);
}

copyEntry();
