export const STEPS_PER_SECOND = 60;
const STEP_MS = 1000 / STEPS_PER_SECOND;
/** Steps made up for in one frame at the most. After a longer gap the game has simply been slow. */
export const MOST_STEPS = 5;
/** A frame this close to one step long is one step, so that a 60 Hz screen never shows none, then two. */
const SNAP_MS = 1.5;

/** Turns the time between frames into whole steps. */
export function createStepper() {
  let owed = 0;
  return (elapsed: number): number => {
    owed += Math.abs(elapsed - STEP_MS) < SNAP_MS ? STEP_MS : Math.max(0, elapsed);
    const steps = Math.floor(owed / STEP_MS + 1e-6);
    if (steps > MOST_STEPS) {
      owed = 0;
      return MOST_STEPS;
    }
    owed = Math.max(0, owed - steps * STEP_MS);
    return steps;
  };
}

/** Calls `update` 60 times a second and `draw` once a frame. Gives back a function that stops it. */
export function startLoop(update: () => void, draw: () => void): () => void {
  const stepsFor = createStepper();
  let last: number | null = null;
  let handle = 0;
  const frame = (now: number) => {
    handle = requestAnimationFrame(frame);
    const steps = stepsFor(last === null ? STEP_MS : now - last);
    last = now;
    for (let i = 0; i < steps; i++) update();
    draw();
  };
  handle = requestAnimationFrame(frame);
  return () => cancelAnimationFrame(handle);
}
