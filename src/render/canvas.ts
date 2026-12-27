import type { ScreenShape } from '../core/touch';
import { VIEW } from '../data/tuning';
import type { Ctx } from './types';
import { fitHeld, fitScreen } from './view';

/** Dots of the controls are about this large in the page's own pixels: as large as the picture's on a phone. */
const DOT = 4 / 3;
/** After a phone is turned, some browsers tell the new size late. */
const LATE = [100, 400];

export interface Screens {
  /** The picture. */
  ctx: Ctx;
  /** Over the whole window, and clear: the controls for touch are drawn here, beside the picture as well as on it. */
  over: Ctx;
  /** The size of a dot of `over`, in the page's own pixels. */
  readonly dot: number;
  readonly shape: ScreenShape;
}

/** What the page's style says the notch and the home bar take away (`index.html`). */
function safeEdges(): ScreenShape['safe'] {
  const style = getComputedStyle(document.documentElement);
  const [top, right, bottom, left] = ['top', 'right', 'bottom', 'left'].map((side) => parseFloat(style.getPropertyValue(`padding-${side}`)) || 0);
  return { top, right, bottom, left };
}

/** Makes the canvas the size of the picture and keeps it as large as the window has room for. `held` is for a phone or a tablet. */
export function setUpCanvas(canvas: HTMLCanvasElement, controls: HTMLCanvasElement, { held, fitted }: { held: boolean; fitted: (shape: ScreenShape) => void }): Screens {
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  const ctx = canvas.getContext('2d', { alpha: false })!;
  ctx.imageSmoothingEnabled = false;
  const over = controls.getContext('2d')!;
  let dot = DOT;
  let shape!: ScreenShape;
  const fit = () => {
    const [width, height, density] = [innerWidth, innerHeight, devicePixelRatio || 1];
    const safe = safeEdges();
    const at = held ? fitHeld(width, height, density, safe) : fitScreen(width, height, density);
    for (const side of ['left', 'top', 'width', 'height'] as const) canvas.style[side] = `${at[side]}px`;
    dot = Math.max(1, Math.round(DOT * density)) / density;
    [controls.width, controls.height] = [Math.ceil(width / dot), Math.ceil(height / dot)];
    controls.style.width = `${controls.width * dot}px`;
    controls.style.height = `${controls.height * dot}px`;
    shape = { width, height, safe, picture: at };
    fitted(shape);
  };
  fit();
  addEventListener('resize', fit);
  if (held) {
    addEventListener('orientationchange', () => LATE.forEach((ms) => setTimeout(fit, ms)));
    window.visualViewport?.addEventListener('resize', fit);
  }
  return {
    ctx,
    over,
    get dot() {
      return dot;
    },
    get shape() {
      return shape;
    },
  };
}
