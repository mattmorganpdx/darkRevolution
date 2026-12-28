// Serves the built game to headless Chrome. Software rendering only, never the graphics card.
import { chromium } from 'playwright-core';
import { preview } from 'vite';

/** Twice the picture's size, so that every pixel of it is two by two. */
export const SCREEN = { width: 960, height: 540 };

const phone = (width, height, density, safe = {}) => ({ width, height, density, safe: { left: 0, top: 0, right: 0, bottom: 0, ...safe } });
const NOTCH = { left: 47, right: 47, bottom: 21 };
/** Windows as phones and tablets have them, on their side unless they say otherwise, with what the notch and the home bar take. */
export const PHONES = {
  /** An iPhone SE, from the home screen, and in the browser under its bars. */
  small: phone(667, 375, 2),
  'small-browser': phone(667, 331, 2),
  /** A plain Android of some years ago. */
  android: phone(640, 360, 2),
  /** A Pixel, whole screen. */
  pixel: phone(915, 412, 2.625, { left: 40 }),
  /** An iPhone 14, from the home screen, and in the browser. */
  notch: phone(844, 390, 3, NOTCH),
  'notch-browser': phone(844, 340, 3, NOTCH),
  large: phone(932, 430, 3, { left: 59, right: 59, bottom: 21 }),
  tablet: phone(1024, 768, 2),
  'tablet-wide': phone(1180, 820, 2, { bottom: 20 }),
  upright: phone(390, 844, 3, { top: 47, bottom: 34 }),
};

/** Fingers on a page that was opened on a phone. Places are in the page's own pixels. */
export async function fingersOn(page) {
  const session = await page.context().newCDPSession(page);
  const down = new Map();
  const send = (type, points = down) => session.send('Input.dispatchTouchEvent', { type, touchPoints: [...points].map(([id, { x, y }]) => ({ id, x, y })) });
  return {
    async down(id, { x, y }) {
      down.set(id, { x, y });
      await send('touchStart');
    },
    async move(id, { x, y }) {
      down.set(id, { x, y });
      await send('touchMove');
    },
    async up(id) {
      const last = down.get(id);
      if (!last) return;
      down.delete(id);
      // The points of a `touchEnd` are those that are lifted. The others stay.
      await send('touchEnd', [[id, last]]);
    },
  };
}

/** Runs `play` with a function that opens the game, and closes everything after it. Run `vite build` first. */
export async function withGame(play) {
  const server = await preview({ preview: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
  let browser;
  try {
    browser = await chromium.launch({ channel: 'chrome', args: ['--disable-gpu', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
    /** `query` is as in `src/core/flags.ts`. Each page has storage of its own. With `fast`, time goes on with `page.clock.runFor`. `phone` is one of `PHONES`, and has fingers. */
    const open = async (query = '', screen = SCREEN, { fast = false, phone } = {}) => {
      const held = phone && PHONES[phone];
      if (phone && !held) throw new Error(`No phone "${phone}". There are: ${Object.keys(PHONES).join(', ')}`);
      const context = await browser.newContext(held ? { viewport: { width: held.width, height: held.height }, deviceScaleFactor: held.density, isMobile: true, hasTouch: true } : { viewport: screen });
      const page = await context.newPage();
      if (held) await (await context.newCDPSession(page)).send('Emulation.setSafeAreaInsetsOverride', { insets: held.safe });
      const errors = [];
      if (fast) await page.clock.install();
      page.on('pageerror', (e) => errors.push(`page error: ${e.stack ?? e}`));
      page.on('console', (m) => m.type() === 'error' && errors.push(`console: ${m.text()}`));
      await page.goto(`${server.resolvedUrls.local[0]}?probe&${query}`);
      try {
        await page.waitForFunction(() => 'darkRevolution' in window, undefined, { timeout: 15_000 });
      } catch (e) {
        throw new Error(`The game did not start with "${query}": ${errors.join('\n') || e}`);
      }
      return { page, errors, look: () => page.evaluate(() => window.darkRevolution()) };
    };
    await play(open);
  } finally {
    await browser?.close();
    await server.close();
  }
}
