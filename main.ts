// Hand-in program for HearthLedger.
// Copies the app/ and screenshots/ folders that sit beside this file into the output
// directory, then writes dossier.json next to them.
//
//   MAKEFUN_OUTPUT_DIR=./out node main.ts
//
// Uses only the Node standard library plus the vendored dossier builder.

import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { buildDossier } from './vendor/makefun-frontend.ts';

const here = import.meta.dirname;
const outDir = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');

// Fresh copy of one folder into the output directory; a missing folder is a hard error.
function copyFolder(name: string): void {
  const from = join(here, name);
  const to = join(outDir, name);
  if (!existsSync(from)) throw new Error(`cannot find the ${name} folder next to main.ts (${from})`);
  rmSync(to, { recursive: true, force: true });
  cpSync(from, to, { recursive: true });
}

mkdirSync(outDir, { recursive: true });
copyFolder('app');
copyFolder('screenshots');

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
});
writeFileSync(join(outDir, 'dossier.json'), dossier);

console.log(`HearthLedger hand-in written to ${outDir} (dossier.json, ${dossier.byteLength} bytes)`);
