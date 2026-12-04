// Helios Drift — the hand-in program (Node 22, standard library only).
// It copies this repository's game/ and screenshots/ to /output and writes
// /output/dossier.json with buildDossier from vendor/makefun-game.ts, the
// summary the judge reads. Outside the grader, MAKEFUN_OUTPUT_DIR stands
// in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, lstatSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const repo = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps for this competition: the dossier text cap shapes
// the bytes; the rest refuse an entry the scorer would refuse.
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyTree(src, dst) {
  mkdirSync(dst, { recursive: true });
  for (const entry of readdirSync(src, { withFileTypes: true })) {
    const from = join(src, entry.name);
    const to = join(dst, entry.name);
    if (entry.isDirectory()) copyTree(from, to);
    else if (entry.isFile()) cpSync(from, to);
    else throw new Error(`main.ts: ${from} is not a plain file or directory`);
  }
}

function countTree(dir) {
  let entries = 0, bytes = 0;
  const walk = (d) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      entries++;
      const p = join(d, e.name);
      if (e.isDirectory()) walk(p);
      else if (e.isFile()) bytes += lstatSync(p).size;
    }
  };
  walk(dir);
  return { entries, bytes };
}

// A short, human-readable list of why buildDossier would refuse this entry.
// buildDossier itself stops at the first refusal, so this runs first and
// reports everything at once.
function listProblems() {
  const problems = [];
  const gameDir = join(out, 'game');
  const shotsDir = join(out, 'screenshots');
  if (!existsSync(join(gameDir, 'index.html'))) problems.push('game/index.html is missing');
  else if (lstatSync(join(gameDir, 'index.html')).size > 1024 * 1024) problems.push('game/index.html is over 1 MiB');
  const game = countTree(gameDir);
  if (game.entries > CAPS.game_max_files) problems.push(`game/ holds ${game.entries} entries (max ${CAPS.game_max_files})`);
  if (game.bytes > CAPS.game_max_bytes) problems.push(`game/ is ${game.bytes} bytes (max ${CAPS.game_max_bytes})`);
  if (!existsSync(shotsDir)) problems.push('screenshots/ is missing');
  else {
    const shots = readdirSync(shotsDir).filter((n) => !n.startsWith('.')).sort();
    if (shots.length === 0) problems.push('screenshots/ holds no image');
    if (shots.length > CAPS.screenshots.max) problems.push(`screenshots/ holds ${shots.length} files (max ${CAPS.screenshots.max})`);
    for (const name of shots) {
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) problems.push(`screenshots/${name}: bad name`);
      const bytes = lstatSync(join(shotsDir, name)).size;
      if (bytes > CAPS.screenshots.max_bytes) problems.push(`screenshots/${name} is ${bytes} bytes (max ${CAPS.screenshots.max_bytes})`);
      const head = readFileSync(join(shotsDir, name)).subarray(0, 3);
      const isPng = head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e;
      const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!isPng && !isJpeg) problems.push(`screenshots/${name} is neither PNG nor JPEG`);
    }
  }
  return problems;
}

mkdirSync(out, { recursive: true });
copyTree(join(repo, 'game'), join(out, 'game'));
if (existsSync(join(repo, 'screenshots'))) copyTree(join(repo, 'screenshots'), join(out, 'screenshots'));

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, CAPS));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  const problems = listProblems();
  console.error('main.ts: no dossier.json written: buildDossier refuses this entry.');
  for (const p of problems) console.error(`  ${p}`);
  console.error(`  (buildDossier stopped at: ${err.message})`);
  process.exitCode = 1;
}
