// What a phone or a tablet needs of the browser: the whole screen, and no wake of its own ideas about fingers.

/** Whether it is played on something held in the hands, whose first pointer is a finger. */
export const isHeld = (): boolean => matchMedia('(pointer: coarse)').matches && navigator.maxTouchPoints > 0;

/**
 * Asks for the whole screen, on its side, when a finger is first lifted: browsers allow it at no other time. If it is lost on
 * the road, say by a swipe from the edge, `lost` is told, and the next touch asks again. An iPhone has no such thing: there the
 * game is put on the home screen.
 */
export function fillScreen({ onRoad, lost }: { onRoad: () => boolean; lost: () => void }): void {
  const page = document.documentElement;
  let wanted = !!page.requestFullscreen && !matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches;
  addEventListener('touchend', () => {
    if (!wanted || document.fullscreenElement) return;
    wanted = false;
    page.requestFullscreen({ navigationUI: 'hide' })
      // Not every browser can, and not every one says so.
      .then(() => (screen.orientation as { lock?: (way: string) => Promise<void> }).lock?.('landscape'))
      .catch(() => {});
  });
  document.addEventListener('fullscreenchange', () => {
    if (document.fullscreenElement || !onRoad()) return;
    wanted = true;
    lost();
  });
}
