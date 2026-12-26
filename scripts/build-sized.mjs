// Builds the game into dist/, prints how large its JavaScript is, and fails if it is over budget (GDD §9).
import { gzipSync } from 'node:zlib';
import { build } from 'vite';

const BUDGET = 900_000;

const { output } = await build({ logLevel: 'warn' });
const chunks = output.filter((file) => file.type === 'chunk');
const kB = (bytes) => `${(bytes / 1000).toFixed(1)} kB`;
const size = chunks.reduce((sum, c) => sum + Buffer.byteLength(c.code), 0);
const small = chunks.reduce((sum, c) => sum + gzipSync(c.code).length, 0);

console.log(`JavaScript: ${kB(size)} (${kB(small)} gzip) of ${kB(BUDGET)}`);
if (size > BUDGET) {
  console.error(`Over budget by ${kB(size - BUDGET)}`);
  process.exitCode = 1;
}
