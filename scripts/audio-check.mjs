// Renders the game's sound in headless Chrome and measures it.
//   pnpm audio-check                      everything, as a table, and fails if anything is wrong
//   pnpm audio-check --only swish         those with this in their names
//   pnpm audio-check --wav DIR            writes each one there too, to listen to
// Each is rendered as a player first hears it, and again with every volume at full and the ceiling taken off.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

const { values } = parseArgs({ options: { only: { type: 'string', default: '' }, wav: { type: 'string' } } });

/**
 * In dBFS. `loud` is the loudest 0.4 s, `quick` the loudest 0.1 s, and `small` that as a laptop's or a phone's speaker
 * plays it. Blows are short, so `quick` is how they are held against the music.
 */
const LIMITS = {
  /** The most anything may come to at full volumes with no ceiling over it. */
  open: -0.1,
  /** Of a sound alone, at the first volumes. */
  quick: [-42, -8],
  /** Of footsteps, which are only just to be heard. */
  faint: -56,
  small: -56,
  music: [-50, -24],
  /** How far an ordinary cut of the sword stands over the loudest moment of the music. */
  over: { menu: 12, quiet: 12, 'cinder-road': 8, 'barrow-moor': 8, thornwood: 8, 'scorched-shore': 8, 'inside-the-mountain': 8, boss: 6, rider: 6, skarn: 6, 'marrow-king': 6, harrowroot: 6, shore: 12 },
  /** In the great fight: how far the effects are over the music, whole against whole. */
  fight: 6,
  /** How much more there is above 3 kHz in a hit of the right kind. */
  brighter: 3,
};
const [MUSIC, FIGHT] = [44, 24];

const server = await createServer({ server: { port: 0, watch: null }, logLevel: 'error' });
const failures = [];
let browser;
try {
  await server.listen();
  browser = await chromium.launch({ channel: 'chrome', args: ['--disable-gpu', '--mute-audio', '--autoplay-policy=user-gesture-required'] });
  const page = await browser.newPage();
  page.on('pageerror', (e) => failures.push(`page error: ${e.stack ?? e}`));
  // Any page of the server will do. The game itself is not started.
  await page.route('**/blank', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>audio</title>' }));
  await page.goto(`${server.resolvedUrls.local[0]}blank`);
  const names = await page.evaluate(prepare, { MUSIC, FIGHT });
  const wanted = names.filter((name) => name.includes(values.only));

  const results = new Map();
  const queue = [...wanted];
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (let name = queue.shift(); name !== undefined; name = queue.shift()) results.set(name, await page.evaluate((n) => window.measure(n), name));
  }));
  console.log(`${'dBFS'.padEnd(30)}${['peak', 'open', 'whole', 'loud', 'quick', 'small', '>3 kHz'].map((h) => h.padStart(8)).join('')}`);
  for (const name of wanted) {
    const r = results.get(name);
    console.log(`${name.padEnd(30)}${[r.peak, r.open, r.whole, r.loud, r.quick, r.small, r.bright].map((v) => (v < -150 ? '-' : v.toFixed(1)).padStart(8)).join('')}`);
    const fail = (why) => failures.push(`${name}: ${why}`);
    if (r.bad) fail(`${r.bad} samples are not numbers`);
    if (r.peak >= -0.1) fail('clips');
    if (r.open > LIMITS.open) fail(`comes to ${r.open.toFixed(1)} with no ceiling`);
    const [least, most] = name.startsWith('music') ? LIMITS.music : [name.startsWith('footfall') ? LIMITS.faint : LIMITS.quick[0], LIMITS.quick[1]];
    const loud = name.startsWith('music') ? r.whole : r.quick;
    if (name.startsWith('fight')) continue;
    if (loud < least) fail('all but silent');
    if (loud > most) fail('too loud');
    if (r.small < LIMITS.small) fail('all but silent on a small speaker');
  }

  if (!values.only) {
    const cut = results.get('impact cut bone plain').quick;
    for (const [track, over] of Object.entries(LIMITS.over)) {
      for (const name of names.filter((n) => n.startsWith(`music ${track}`))) {
        const gap = cut - results.get(name).quick;
        console.log(`A cut of the sword is ${gap.toFixed(1)} dB over ${name}`);
        if (gap < over) failures.push(`${name}: a cut of the sword is only ${gap.toFixed(1)} dB over it, and ${over} is wanted`);
      }
    }
    const gap = results.get('fight, effects only').whole - results.get('fight, music only').whole;
    console.log(`In the great fight the effects are ${gap.toFixed(1)} dB over the music`);
    if (gap < LIMITS.fight) failures.push(`the great fight: effects are only ${gap.toFixed(1)} dB over the music`);
    for (const name of names.filter((n) => n.startsWith('impact') && n.endsWith('plain'))) {
      const more = results.get(name.replace('plain', 'right')).bright - results.get(name).bright;
      if (more < LIMITS.brighter) failures.push(`${name}: the right kind is only ${more.toFixed(1)} dB brighter`);
    }
    await checkLive(page);
  }

  if (values.wav) {
    mkdirSync(values.wav, { recursive: true });
    for (const name of wanted) writeFileSync(join(values.wav, `${name.replace(/\W+/g, '-')}.wav`), Buffer.from(await page.evaluate((n) => window.wav(n), name), 'base64'));
  }
} finally {
  await browser?.close();
  await server.close();
}
if (failures.length) {
  console.error(`\n${failures.length} wrong:\n${failures.map((f) => `  ${f}`).join('\n')}`);
  process.exitCode = 1;
} else console.log('\nAll is well.');

/** The real engine: nothing before a key, running after one, asleep while hidden. */
async function checkLive(page) {
  await page.evaluate(async () => {
    window.made = [];
    const Real = window.AudioContext;
    window.AudioContext = class extends Real {
      constructor(...args) {
        super(...args);
        window.made.push(this);
      }
    };
    const { createAudio } = await import('/src/audio/engine.ts');
    const { createBus } = await import('/src/core/bus.ts');
    const { defaultOptions } = await import('/src/core/options.ts');
    const bus = createBus();
    const audio = createAudio(bus, defaultOptions, () => null);
    window.live = { bus, audio };
    addEventListener('keydown', () => audio.start());
    bus.emit({ type: 'menuMoved' });
    audio.look(null, 'title');
  });
  const states = () => page.evaluate(() => window.made.map((c) => c.state).join());
  const expect = async (what, wanted) => {
    for (let i = 0; i < 40 && (await states()) !== wanted; i++) await page.waitForTimeout(50);
    const is = await states();
    if (is !== wanted) failures.push(`the live engine ${what} is "${is}", not "${wanted}"`);
  };
  await expect('before a key', '');
  await page.keyboard.press('KeyF');
  await expect('after a key', 'running');
  await page.evaluate(() => {
    window.live.bus.emit({ type: 'menuChosen' });
    window.live.audio.look(null, 'title');
    window.live.audio.applyOptions();
    window.live.audio.hide(true);
  });
  await expect('while hidden', 'suspended');
  await page.evaluate(() => window.live.audio.hide(false));
  await expect('seen again', 'running');
}

/** Runs in the page. Gives back the names of all there is to measure. */
async function prepare({ MUSIC, FIGHT }) {
  const { createMixer } = await import('/src/audio/mixer.ts');
  const { createSoundtrack } = await import('/src/audio/soundtrack.ts');
  const { lengthOf } = await import('/src/audio/notes.ts');
  const { TRACKS } = await import('/src/audio/music.ts');
  const { samples, mayhem } = await import('/src/audio/samples.ts');
  const { defaultOptions } = await import('/src/core/options.ts');
  const { rngOf } = await import('/src/core/rng.ts');
  const RATE = 44100;
  const first = defaultOptions().volume;
  const full = { master: 1, effects: 1, music: 1 };
  const context = (seconds) => new OfflineAudioContext(2, Math.ceil(seconds * RATE), RATE);

  const makes = new Map();
  for (const { name, sound } of samples()) {
    makes.set(name, (volume, open) => {
      const ctx = context(lengthOf(sound) + 0.6);
      const mixer = createMixer(ctx, volume, { open });
      mixer.play(sound.notes, 0.05, sound.phrase ? mixer.phrases : mixer.effects);
      return ctx;
    });
  }
  for (const [id, track] of Object.entries(TRACKS)) {
    for (const step of ['boss', 'skarn'].includes(id) ? [1, 2] : id === 'marrow-king' ? [1, 2, 3] : [1]) {
      makes.set(`music ${id}${['', ', second phase', ', third phase'][step - 1]}`, (volume, open) => {
        const ctx = context(MUSIC);
        const mixer = createMixer(ctx, volume, { open });
        const channel = mixer.channel();
        const luck = rngOf({ rng: 4 }).float;
        for (let bar = 0, t = 0.1; t < MUSIC; bar++) {
          const { notes, seconds } = track.write(bar, step, luck);
          mixer.play(notes, t, channel);
          t += seconds;
        }
        return ctx;
      });
    }
  }
  const fight = (change) => (volume, open) => {
    const ctx = context(FIGHT + 1);
    const heard = createSoundtrack(ctx, { ...volume, ...change }, { luck: rngOf({ rng: 9 }).float, open });
    for (const { t, state, events } of mayhem(FIGHT)) {
      for (const event of events) heard.hear(event, state, t);
      heard.look(state, 'stage', t);
    }
    return ctx;
  };
  makes.set('fight, twelve and all music', fight({}));
  makes.set('fight, effects only', fight({ music: 0 }));
  makes.set('fight, music only', fight({ effects: 0 }));

  const db = (x) => (x > 0 ? 20 * Math.log10(x) : -200);
  const levels = (buffer) => {
    const size = Math.round(0.05 * RATE);
    const blocks = [];
    for (let from = 0; from < buffer.length; from += size) {
      let sum = 0;
      for (const side of [0, 1]) for (const v of buffer.getChannelData(side).subarray(from, from + size)) sum += v * v;
      blocks.push(sum / (2 * size));
    }
    const loudest = (count) => db(Math.sqrt(Math.max(...blocks.map((_, i) => blocks.slice(i, i + count).reduce((a, b) => a + b, 0) / count))));
    return { whole: db(Math.sqrt(blocks.reduce((a, b) => a + b, 0) / blocks.length)), loud: loudest(8), quick: loudest(2) };
  };
  const above = async (buffer, hz) => {
    const ctx = new OfflineAudioContext(2, buffer.length, RATE);
    const source = new AudioBufferSourceNode(ctx, { buffer });
    source.connect(new BiquadFilterNode(ctx, { type: 'highpass', frequency: hz })).connect(new BiquadFilterNode(ctx, { type: 'highpass', frequency: hz })).connect(ctx.destination);
    source.start();
    return levels(await ctx.startRendering()).quick;
  };
  const peakOf = (buffer) => {
    let [peak, bad] = [0, 0];
    for (const side of [0, 1]) for (const v of buffer.getChannelData(side)) Number.isFinite(v) ? (peak = Math.max(peak, Math.abs(v))) : bad++;
    return { peak: db(peak), bad };
  };
  window.measure = async (name) => {
    const buffer = await makes.get(name)(first, false).startRendering();
    const open = peakOf(await makes.get(name)(full, true).startRendering());
    const { peak, bad } = peakOf(buffer);
    return { peak, bad: bad + open.bad, open: open.peak, ...levels(buffer), small: await above(buffer, 320), bright: await above(buffer, 3000) };
  };
  window.wav = async (name) => {
    const buffer = await makes.get(name)(first, false).startRendering();
    const view = new DataView(new ArrayBuffer(44 + buffer.length * 4));
    const text = (at, s) => [...s].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
    text(0, 'RIFF');
    view.setUint32(4, 36 + buffer.length * 4, true);
    text(8, 'WAVEfmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 2, true);
    view.setUint32(24, RATE, true);
    view.setUint32(28, RATE * 4, true);
    view.setUint16(32, 4, true);
    view.setUint16(34, 16, true);
    text(36, 'data');
    view.setUint32(40, buffer.length * 4, true);
    for (const side of [0, 1]) buffer.getChannelData(side).forEach((v, i) => view.setInt16(44 + i * 4 + side * 2, Math.max(-1, Math.min(1, v)) * 32767, true));
    let out = '';
    const bytes = new Uint8Array(view.buffer);
    for (let i = 0; i < bytes.length; i += 32768) out += String.fromCharCode(...bytes.subarray(i, i + 32768));
    return btoa(out);
  };
  return [...makes.keys()];
}
