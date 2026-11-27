// Hand-in program (Node 22+, stdlib only): copies app/ and screenshots/ into the output dir and writes dossier.json.
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const here = dirname(fileURLToPath(import.meta.url));
const out = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');

mkdirSync(out, { recursive: true });
for (const name of ['app', 'screenshots']) {
  rmSync(join(out, name), { recursive: true, force: true });
  cpSync(join(here, name), join(out, name), { recursive: true });
}

const bytes = buildDossier(out, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
});
// buildDossier returns a Uint8Array: write it as-is, never JSON.stringify it.
writeFileSync(join(out, 'dossier.json'), bytes);
console.log(`HearthLedger dossier: ${bytes.length} bytes written to ${join(out, 'dossier.json')}`);
