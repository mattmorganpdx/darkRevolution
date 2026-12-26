// Serves the built game to headless Chrome. Software rendering only, never the graphics card.
import { chromium } from 'playwright-core';
import { preview } from 'vite';

/** Twice the picture's size, so that every pixel of it is two by two. */
export const SCREEN = { width: 960, height: 540 };

/** Runs `play` with a function that opens the game, and closes everything after it. Run `vite build` first. */
export async function withGame(play) {
  const server = await preview({ preview: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
  let browser;
  try {
    browser = await chromium.launch({ channel: 'chrome', args: ['--disable-gpu', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
    /** `query` is as in `src/core/flags.ts`. Each page has storage of its own. With `fast`, time goes on with `page.clock.runFor`. */
    const open = async (query = '', screen = SCREEN, { fast = false } = {}) => {
      const context = await browser.newContext({ viewport: screen });
      const page = await context.newPage();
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
