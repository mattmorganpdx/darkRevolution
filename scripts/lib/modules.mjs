// The game's own modules in Node, bundled into one file: far quicker to run than module by module.
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'vite';

/** Bundles a file, given from the root of the repository, and imports it. */
export async function loadModule(path) {
  const root = fileURLToPath(new URL('../..', import.meta.url));
  const { output } = await build({ root, configFile: false, logLevel: 'error', build: { ssr: join(root, path), write: false, minify: false, copyPublicDir: false } });
  const dir = mkdtempSync(join(tmpdir(), 'dark-revolution-'));
  try {
    const file = join(dir, 'module.mjs');
    writeFileSync(file, output[0].code);
    return await import(pathToFileURL(file).href);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
