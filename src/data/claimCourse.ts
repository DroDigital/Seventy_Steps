/**
 * The course of what is seen in the night sky (docs/OUTSIDENESS.md 4), second by second: what its body does (render/claimBody.ts), how it is lit, and what it
 * does to the night about it. The scene plays it, render/claimSky.ts draws it, and a photograph asks for any second it likes. Pure data and arithmetic.
 */
import { course, type Key } from './claimScene';

type Rgb = readonly [number, number, number];

/** Everything it is drawn by at one moment. Shares go from 0 to 1, colours are display values. */
export interface ClaimNow {
  clock: number; // its own seconds: whatever moves of itself moves by these
  shown: number; // how much of it there is at all
  hush: number; // how far the sky's own stars have gone for it
  turned: number; // 1: every line looks at whoever looks, and is a star; 0: none does
  open: number; // how far its curls have opened
  near: number; // how much of the way between it and him it has come
  roll: number; // radians it has turned about its point
  lines: number; // how bright its lines are...
  hides: number; // ...how much of the sky they hide...
  veil: number; // ...how strong the glow about them is...
  tips: number; // ...and the stars at their ends
  run: number; // where the current is that runs out along them, in its own rounds, and how strong it is
  running: number;
  heart: number; // where the heart is in its beats, and how hard it beats
  beating: number;
  far: Rgb;
  rim: Rgb;
  vein: Rgb;
  glow: Rgb;
  star: Rgb;
  point: Rgb; // the light of the point, and how wide it glows (pixels of a picture 360 high)
  wide: number;
  behind: Rgb; // what is left of the sky's own colour behind it
  cloud: Rgb; // what it gives the clouds
}

const mix = (a: Rgb, b: Rgb, k: number): Rgb => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

/** A colour led through its keys. */
function tint(keys: readonly (readonly [number, Rgb])[], t: number): Rgb {
  if (t <= keys[0]![0]) return keys[0]![1];
  for (let i = 1; i < keys.length; i++) {
    const [t1, c1] = keys[i]!;
    if (t < t1) {
      const [t0, c0] = keys[i - 1]!;
      const k = (t - t0) / (t1 - t0);
      return mix(c0, c1, k * k * (3 - 2 * k));
    }
  }
  return keys[keys.length - 1]![1];
}

const GOLD: Rgb = [1.0, 0.8, 0.42];
const PALE: Rgb = [0.86, 0.85, 0.8];
const CARMINE: Rgb = [0.69, 0.141, 0.204];
const EMBER: Rgb = [0.9, 0.34, 0.16];
const INDIGO: Rgb = [0.3, 0.32, 0.72];
const DUSK: Rgb = [0.34, 0.2, 0.4];

const COURSE: Readonly<Record<'shown' | 'hush' | 'turned' | 'open' | 'near' | 'lines' | 'hides' | 'veil' | 'tips' | 'running' | 'beating' | 'wide', readonly Key[]>> = {
  shown: [[1, 0], [6, 1], [70, 1], [75, 0]],
  hush: [[2, 0], [7, 0.9], [60, 1], [68, 0.9], [75, 0]],
  turned: [[5.5, 1], [9, 0.72], [14, 0.1], [17, 0], [59.9, 0], [60.9, 1]],
  open: [[6, 0.02], [14, 0.1], [24, 0.5], [34, 0.86], [42, 1]],
  near: [[10, 0], [24, 0.07], [34, 0.2], [42, 0.4], [50, 0.56], [56, 0.64]],
  lines: [[5, 0], [14, 0.75], [30, 1], [54, 1], [60, 0.85]],
  hides: [[6, 0], [16, 0.8], [30, 1]],
  veil: [[10, 0], [24, 0.55], [38, 1], [54, 1], [58, 0.5], [60.5, 0]],
  tips: [[0, 1], [60, 1], [62, 1.35], [75, 1]],
  running: [[9, 0], [18, 1], [52, 1], [54.6, 0]],
  beating: [[42, 0], [46, 1], [53.6, 1], [54.6, 0]],
  wide: [[9, 1], [16, 7], [34, 15], [46, 26], [54, 22], [56.4, 2], [57.6, 2], [60, 9], [68, 8], [75, 3]],
};

/** It at `t` seconds of its scene. */
export function claimNow(t: number, still = false): ClaimNow {
  const at = (k: keyof typeof COURSE): number => course(COURSE[k], t);
  const pace = still ? 1 / 3 : 1;
  const moves = t < 54 ? t : 54 + course([[54, 0], [56, 0.8], [60, 0.9], [62, 1.4], [75, 7]], t); // everything stops, and goes on
  const clock = moves * pace;
  return {
    clock,
    shown: at('shown'), hush: at('hush'), turned: at('turned'), open: at('open'), near: at('near'), roll: still ? 0 : 0.006 * clock,
    lines: at('lines'), hides: at('hides'), veil: at('veil'), tips: at('tips'),
    run: clock * 0.11, running: at('running'), heart: clock * 1.05, beating: at('beating'), wide: at('wide'),
    far: tint([[6, PALE], [13, GOLD], [42, GOLD], [49, EMBER], [56, CARMINE]], t),
    rim: tint([[30, GOLD], [42, [1, 0.72, 0.36]], [48, EMBER], [54, [0.78, 0.2, 0.18]]], t),
    vein: tint([[30, [0.85, 0.5, 0.3]], [44, CARMINE]], t),
    glow: tint([[14, [0.3, 0.24, 0.3]], [34, DUSK], [46, [0.5, 0.12, 0.17]], [54, [0.42, 0.08, 0.12]]], t),
    star: tint([[59, PALE], [61, [1, 0.72, 0.5]], [68, [0.95, 0.6, 0.5]], [71, [0.66, 0.68, 1]], [75, PALE]], t),
    point: tint([[8.5, [0, 0, 0]], [13, [1, 0.86, 0.5]], [42, [1.1, 0.9, 0.55]], [50, [1.1, 0.5, 0.26]], [54, [1, 0.4, 0.22]], [55.6, [0, 0, 0]], [57.8, [0, 0, 0]], [60, [0.9, 0.5, 0.3]], [68, [0.8, 0.5, 0.34]], [74, [0, 0, 0]]], t),
    behind: tint([[5, [1, 1, 1]], [14, [0.5, 0.5, 0.56]], [34, [0.34, 0.3, 0.4]], [46, [0.9, 0.3, 0.34]], [60, [0.8, 0.22, 0.26]], [68, [0.6, 0.3, 0.5]], [75, [1, 1, 1]]], t),
    cloud: tint([[9, [0, 0, 0]], [18, [0.5, 0.38, 0.16]], [34, [0.8, 0.58, 0.26]], [48, [0.8, 0.18, 0.16]], [54, [0.7, 0.13, 0.15]], [56, [0.08, 0.02, 0.02]], [61, [0.34, 0.08, 0.08]], [68, [0.25, 0.1, 0.2]], [75, [0, 0, 0]]], t),
  };
}

export const INDIGO_OF_THE_TALE = INDIGO;
