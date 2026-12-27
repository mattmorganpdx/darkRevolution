// Pictures of the built game. Run `vite build` first (`pnpm shot` does). Software rendering only.
//   pnpm shot                          every scene in src/testing/scenes, into shots/
//   pnpm shot fight two                these scenes
//   pnpm shot fight --debug            with hit boxes and hurt boxes
//   pnpm shot fight --out FILE.png     one scene, there
//   pnpm shot --query 'start&stage=cinder-road&seed=3' --keys KeyD --seconds 4 --out FILE.png
//                                      the game itself, with these keys held for so long
//   --size 1366x768                    another window
//   --phone notch,tablet               on these phones, played by touch (PHONES in lib/game.mjs), or `all` of them
import { mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';
import { parseArgs } from 'node:util';
import { PHONES, SCREEN, withGame } from './lib/game.mjs';
import { loadModule } from './lib/modules.mjs';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    debug: { type: 'boolean', default: false },
    out: { type: 'string' },
    query: { type: 'string' },
    keys: { type: 'string', default: '' },
    seconds: { type: 'string', default: '1' },
    size: { type: 'string' },
    phone: { type: 'string' },
  },
});
const [width, height] = values.size?.split('x').map(Number) ?? [SCREEN.width, SCREEN.height];
const phones = values.phone === 'all' ? Object.keys(PHONES) : (values.phone?.split(',') ?? [undefined]);
const debug = values.debug ? '&debug' : '';

const { scenes } = await loadModule('src/testing/scenes/index.ts');
const wanted = values.query === undefined ? (positionals.length ? positionals : scenes.all.map((s) => s.id)) : [];
for (const id of wanted) scenes.get(id);
if (values.out && wanted.length * phones.length > 1) throw new Error('--out is for one scene');

await withGame(async (open) => {
  const take = async (query, file, play, phone) => {
    const { page, errors } = await open(query + debug, { width, height }, { phone });
    await play?.(page);
    // Two frames: one may have been drawn before all was ready.
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
    await mkdir(dirname(file), { recursive: true });
    await page.screenshot({ path: file });
    await page.context().close();
    if (errors.length) throw new Error(errors.join('\n'));
    console.log(file);
  };
  for (const phone of phones) for (const id of wanted) await take(`scene=${id}`, values.out ?? `shots/${phone ? `${phone}-` : ''}${id}.png`, undefined, phone);
  if (values.query !== undefined) {
    await take(values.query, values.out ?? 'shots/play.png', async (page) => {
      for (const key of values.keys.split(',').filter(Boolean)) await page.keyboard.down(key);
      await page.waitForTimeout(Number(values.seconds) * 1000);
    }, phones[0]);
  }
});
