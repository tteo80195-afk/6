// Sutransliuoja grynąją TypeScript dalį (src/core) komandinės eilutės įrankiams – tas pats kodas kaip sąsajoje.
import { build } from 'esbuild';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
export async function load(entry) {
  const dir = mkdtempSync(join(tmpdir(), 'sk-'));
  await build({ entryPoints: [join(root, entry)], outfile: join(dir, 'm.mjs'), bundle: true, platform: 'node', format: 'esm', logLevel: 'error' });
  const m = await import(pathToFileURL(join(dir, 'm.mjs')));
  rmSync(dir, { recursive: true, force: true });
  return m;
}
