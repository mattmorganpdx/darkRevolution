// Draws the icons for a phone's home screen into public/, from the game's own picture of the elf. Run it when that changes.
import { writeFileSync } from 'node:fs';
import { crc32, deflateSync } from 'node:zlib';
import { loadModule } from './lib/modules.mjs';

const { drawFace, FACE_SIZE } = await loadModule('src/ui/icons.ts');

/** Dots along each side. Phones cut the corners off, so the face stays well inside. */
const SIDE = 30;
const SKY = ['#1d1430', '#2a1c3d', '#43233f', '#6b2f45', '#9a4540', '#c9623c', '#e8783c'];

const dots = Array.from({ length: SIDE * SIDE }, () => [11, 9, 13]);
/** As much of a canvas as the game's small pictures ask for. */
const ctx = {
  fillStyle: '#000000',
  fillRect(x, y, width, height) {
    const colour = [1, 3, 5].map((at) => parseInt(this.fillStyle.slice(at, at + 2), 16));
    for (let dy = y; dy < y + height; dy++) for (let dx = x; dx < x + width; dx++) if (dx >= 0 && dy >= 0 && dx < SIDE && dy < SIDE) dots[dy * SIDE + dx] = colour;
  },
};
SKY.forEach((colour, i) => {
  ctx.fillStyle = colour;
  ctx.fillRect(0, i * 4, SIDE, 4);
});
ctx.fillStyle = '#0b090d';
ctx.fillRect(0, 26, SIDE, 4);
drawFace(ctx, 0, (SIDE - FACE_SIZE) / 2, 6);

function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type, 'latin1'), data]);
  const [length, sum] = [Buffer.alloc(4), Buffer.alloc(4)];
  length.writeUInt32BE(data.length);
  sum.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, sum]);
}

for (const size of [180, 192, 512]) {
  const rows = Array.from({ length: size }, (_, y) =>
    Buffer.from([0, ...Array.from({ length: size }, (_, x) => dots[Math.floor((y * SIDE) / size) * SIDE + Math.floor((x * SIDE) / size)]).flat()]));
  const head = Buffer.alloc(13);
  head.writeUInt32BE(size, 0);
  head.writeUInt32BE(size, 4);
  head.set([8, 2, 0, 0, 0], 8);
  const file = new URL(`../public/icon-${size}.png`, import.meta.url);
  writeFileSync(file, Buffer.concat([Buffer.from('\x89PNG\r\n\x1a\n', 'latin1'), chunk('IHDR', head), chunk('IDAT', deflateSync(Buffer.concat(rows), { level: 9 })), chunk('IEND', Buffer.alloc(0))]));
  console.log(file.pathname);
}
