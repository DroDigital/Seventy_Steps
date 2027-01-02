/**
 * The Stairs of Slumber ("The Dream-Quest of Unknown Kadath"; 2026-12-12), beside what rounds 104 to 123 built of them (world/abyssStair.ts,
 * render/stairNewels.ts, setShapesDream.ts, data/slumberTuning.ts: none of it is touched here). Carter "descended the seventy steps to the
 * cavern of flame and talked of this design to the bearded priests Nasht and Kaman-Thah", who wear the pshent; then "the seven hundred
 * steps to the Gate of Deeper Slumber", which opens on "the enchanted wood" with its "phosphorescent fungi" and "great gnarled trunks".
 * So the head of the stair, the priests' temple, has the winged disc over the way down, and its censers; the cavern has the priests' censers swinging on their chains; and at the last reach the wood comes up
 * through: roots over the parapets and in across the stone, and the fungi glowing pale about the gate. (2027-01-02, docs/SLUMBER.md: their effigies, their lamps and the censers are sculptures now, and the last
 * hall has neither walls nor vault.) Render only.
 */

import { bracket } from '../growths';
import type { CenserDef } from '../../data/slumberTuning';
import { SLUMBER } from '../../data/tuning';
import type { RoomOwnFn, RoomCtx } from '../roomOwn';
import type { Rgb } from '../palette';
import { scaleRgb } from '../palette';
import { cube, cyl, frame, limb, rnd, type Frame, type G } from './deepKit';
import { clearOfWays } from './deepSkyline';

const ROOT: Rgb = [0.3, 0.24, 0.2];
const FUNGUS: Rgb = [0.27, 0.4, 0.47]; // the wood's cold phosphor, that only shines "dim" (no anomaly hue); white, it was the brightest thing on the stair

/** The winged disc of the priests' temple over the way on, cut in low relief on the far wall above its lintel. */
function wingedDisc(f: Frame): void {
  const z = f.half - 0.56;
  const parts: G[] = [cyl(0.42, 0.42, 0.08, 0, 0, 0, [0.96, 0.78, 0.42], 18).rotateX(Math.PI / 2).translate(0, 4.6, z)];
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) parts.push(cube(2.6 - i * 0.32, 0.13, 0.05, s * (0.55 + (2.6 - i * 0.32) / 2), 4.78 - i * 0.15, z - 0.005 * i, i % 2 ? [0.72, 0.6, 0.4] : [0.42, 0.52, 0.66])); // its feathers in rows
    parts.push(limb([s * 0.4, 4.36, z], [s * 0.2, 4.0, z], 0.07, 0.05, [0.6, 0.5, 0.3], 5)); // the uraei hanging from it
  }
  f.put('trim', parts);
}

/** The fire of one of the priests' censers, a child asleep curled about the coals of it: it swings, and its light with it (the censer and its chain: render/gulf/statuesPlan.ts). */
function censer(x: RoomCtx, c: CenserDef, lights: boolean): void {
  const at = c.y + SLUMBER.censers.coals * c.size;
  x.hang({ metal: [], glass: [], wax: [], wicks: [[0, 0, 0]], flame: (lights ? 1.1 : 0.8) * c.size, power: lights ? 1 : 0 }, [c.u, at, c.v], { pivot: [c.u, c.from, c.v], axis: [1, 0, 0], swing: c.swing, rate: c.rate, phase: c.phase }, 0, lights ? { kind: 'fire' } : {});
}

/** The enchanted wood come up under the gate and over its parapets: roots creeping in across the stone from all sides to the two oaks, and the pale fungi on them. */
function wood(x: RoomCtx, f: Frame): void {
  const h = f.half - 0.5;
  for (let i = 0; i < 22; i++) {
    const k = 300 + i;
    const side = i % 3, t = (rnd(k, 1) * 2 - 1) * (h - 1);
    const [u, v, nu, nv] = side === 0 ? [t, h + 0.4, 0, -1] : side === 1 ? [-h - 0.4, t, 1, 0] : [h + 0.4, t, -1, 0];
    if (!clearOfWays(x, u, v, 2.4)) continue;
    const r = 0.14 + rnd(k, 2) * 0.2;
    const long = 1.6 + rnd(k, 3) * 3.4;
    const parts: G[] = [];
    // up from under, over the parapet, and along the floor, thinning
    const rail = 1.12;
    const pts: [number, number, number][] = [[u - nu * 0.9, -3.4, v - nv * 0.9], [u - nu * 0.7, -0.8, v - nv * 0.7], [u - nu * 0.25, rail + r * 0.5, v - nv * 0.25], [u + nu * 0.35, rail * 0.62, v + nv * 0.35], [u + nu * 0.7, r * 0.3, v + nv * 0.7]];
    for (let j = 1; j <= 4; j++) {
      const w = (rnd(k, 40 + j) - 0.5) * 0.9 * j * 0.6;
      pts.push([u + nu * (0.7 + (long * j) / 4) + (nv ? w : 0), r * (0.25 - 0.12 * j), v + nv * (0.7 + (long * j) / 4) + (nu ? w : 0)]);
    }
    for (let j = 1; j < pts.length; j++) parts.push(limb(pts[j - 1]!, pts[j]!, r * (1 - (j - 1) * 0.095), r * (1 - j * 0.095), scaleRgb(ROOT, 0.85 + rnd(k, 9) * 0.3), 7));
    f.put('wood', parts);
    for (let j = 0; j < 4; j++) if (rnd(k, 20 + j) < 0.75) { // the fungi: shelves of it on the parapet's face and by the root's side
      const off = (rnd(k, 26 + j) - 0.5) * 1.2;
      const at = [u + nu * 0.35 + (nv ? off : 0), 0.25 + rnd(k, 23 + j) * 0.7, v + nv * 0.35 + (nu ? off : 0)] as const;
      f.put('glow', bracket(0.15 + rnd(k, 29 + j) * 0.14, scaleRgb(FUNGUS, 0.6 + rnd(k, 32 + j) * 0.3), k * 3 + j).translate(...at));
    }
  }
}

export const SLUMBER_ROOMS: Readonly<Record<string, RoomOwnFn>> = {
  'slumber/threshold': (x) => {
    const f = frame(x);
    wingedDisc(f);
    for (const c of SLUMBER.censers.threshold) censer(x, c, true);
  },
  'slumber/cavern': (x) => {
    for (const c of SLUMBER.censers.cavern) censer(x, c, false); // (the cavern has fire enough to see by)
  },
  'slumber/deeper': (x) => wood(x, frame(x)),
};
