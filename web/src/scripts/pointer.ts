// One throttled pointer feed for everything that follows the cursor: the star
// layers, the light, the cube's tilt and the droid's gaze.
import { still } from "./prefs";

export interface Point {
  x: number;
  y: number;
  /** Position as a fraction of the window, 0 to 1. */
  fx: number;
  fy: number;
}

const subs = new Set<(p: Point) => void>();
let last = 0;
/** When the pointer last moved, so idle behaviour can wait its turn. */
export let lastPointer = 0;

export function onPointer(fn: (p: Point) => void) {
  subs.add(fn);
}

window.addEventListener(
  "pointermove",
  (e) => {
    if (e.pointerType === "touch" || still()) return;
    const now = Date.now();
    if (now - last < 90) return;
    last = now;
    lastPointer = now;
    const p: Point = {
      x: e.clientX,
      y: e.clientY,
      fx: Math.max(0, Math.min(1, e.clientX / (window.innerWidth || 1))),
      fy: Math.max(0, Math.min(1, e.clientY / (window.innerHeight || 1))),
    };
    subs.forEach((fn) => fn(p));
  },
  { passive: true },
);
