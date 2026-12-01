// main.ts — program penyerahan entri Becak Malam (Node 22, standard library saja).
//
// Menyalin game/ dan screenshots/ dari samping file ini ke /output
// (atau MAKEFUN_OUTPUT_DIR di luar grader), lalu menulis
// /output/dossier.json dengan buildDossier dari vendor/makefun-game.ts.
// Program harus deterministik: dua kali jalan menulis byte yang sama.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function handIn(): void {
  mkdirSync(outDir, { recursive: true });
  cpSync(join(here, 'game'), join(outDir, 'game'), { recursive: true });
  mkdirSync(join(outDir, 'screenshots'), { recursive: true });
  if (existsSync(join(here, 'screenshots'))) {
    cpSync(join(here, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
  }
  try {
    const dossier = buildDossier(outDir, caps);
    writeFileSync(join(outDir, 'dossier.json'), dossier);
    const shotCount = readdirSync(join(outDir, 'screenshots')).filter((n) => !n.startsWith('.')).length;
    console.log(`main.ts: dossier ditulis (${dossier.length} byte, ${shotCount} screenshot) ke ${join(outDir, 'dossier.json')}`);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`main.ts: dossier ditolak: ${err.message}`);
      process.exitCode = 1;
      return;
    }
    throw err;
  }
}

handIn();
