// How long a frame takes in the largest fights, in headless Chrome with software rendering: the worst case for a laptop.
//   pnpm speed [--seconds 20] [--slow 4] [--phone notch] [--scene speed-mill,speed-king]
// `--slow` makes the processor so many times slower. A frame has 16.7 ms at sixty a second. The first two seconds, when
// everything is painted for the first time, are counted by themselves. `cpu ms` is what the page's own thread worked for each
// frame, without what it waited for: compare it without `--slow`, on a machine that is busy with other things.
import { parseArgs } from 'node:util';
import { withGame } from './lib/game.mjs';

const { values } = parseArgs({ options: { seconds: { type: 'string', default: '20' }, slow: { type: 'string', default: '1' }, scene: { type: 'string' }, phone: { type: 'string' } } });
const [seconds, slow] = [values.seconds, values.slow].map(Number);
const KEYS = ['KeyF', 'KeyK', 'KeyG', 'KeyL', 'KeyR', 'KeyI', 'KeyT', 'KeyO'];

const at = (list, share) => list.toSorted((a, b) => a - b)[Math.min(list.length - 1, Math.floor(list.length * share))];

await withGame(async (open) => {
  console.log(`processor ${slow} times slower\n${'scene'.padEnd(14)}${['frames/s', 'median ms', '95th', '99th', 'longest', 'in the first 2 s', 'cpu ms', 'fighters'].map((h) => h.padStart(18)).join('')}`);
  for (const scene of values.scene?.split(',') ?? ['speed-mill', 'speed-gate', 'speed-moor', 'speed-wood', 'speed-shore', 'skarn-speed', 'speed-mountain', 'speed-king', 'speed-oak', 'speed-spells']) {
    const { page } = await open(`scene=${scene}&live`, undefined, { phone: values.phone });
    await page.evaluate(() => {
      window.took = [];
      const real = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = (then) =>
        real((now) => {
          const from = performance.now();
          then(now);
          window.took.push([from, performance.now() - from]);
        });
    });
    const session = await page.context().newCDPSession(page);
    await session.send('Emulation.setCPUThrottlingRate', { rate: slow });
    await session.send('Performance.enable', { timeDomain: 'threadTicks' });
    const worked = async () => [(await session.send('Performance.getMetrics')).metrics.find((m) => m.name === 'TaskDuration').value, await page.evaluate(() => window.took.length)];
    const from = await worked();
    let most = 0;
    for (const end = Date.now() + seconds * 1000; Date.now() < end; ) {
      for (const key of KEYS) await page.keyboard.press(key, { delay: 25 });
      most = Math.max(most, await page.evaluate(() => window.darkRevolution().state.fighters.length));
    }
    const to = await worked();
    const cpu = ((to[0] - from[0]) * 1000) / (to[1] - from[1]);
    const took = await page.evaluate(() => window.took);
    const begun = took[0][0] + 2000;
    const [early, later] = [took.filter(([t]) => t < begun), took.filter(([t]) => t >= begun)];
    const ms = later.map(([, t]) => t);
    const rate = (later.length - 1) / ((later.at(-1)[0] - later[0][0]) / 1000);
    console.log(`${scene.padEnd(14)}${[rate, at(ms, 0.5), at(ms, 0.95), at(ms, 0.99), Math.max(...ms), Math.max(...early.map(([, t]) => t)), cpu, most].map((v) => v.toFixed(1).padStart(18)).join('')}`);
    await page.context().close();
  }
});
