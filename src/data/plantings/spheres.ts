/**
 * The Gate of Spheres, planted (2027-01-02; docs/FLORA_OUTER.md): everything in it is a globe, and everything is being counted. "A congeries of iridescent globes, yet stupendous in its malign suggestiveness":
 * spirals of them sunk in the ground, the least no larger than a fist and the last than a house; tallies, each standing on one a little smaller; and what grows, grows by one and one and one, out of black
 * water, till it bends over under the last. A light goes up all of it, a globe at a time (data/plantWays.ts `counted`). Data only.
 */

import type { Group, Grown, Planting } from '../plantings';
import type { Work, WorkPiece } from '../works';

const g = (form: string, lo: number, hi: number, thin = 1) => (share: number, thick = thin): Grown => ({ form, share, tall: [lo, hi], thick });
const open = (share: number): Grown => ({ form: '', share });
const beads = g('beads', 0.1, 0.24, 0.7);
const pads = g('pads', 0.1, 0.22, 0.34);
const tips = g('tips', 0.16, 0.4, 0.8);
const pins = g('pins', 0.5, 1.1, 0.62);
const sprig = g('sprig', 0.45, 1.15, 0.42);
const heap = g('heap', 0.26, 0.7, 0.34);
const whorl = g('whorl', 0.2, 0.52, 0.14);
const lens = g('lens', 0.7, 1.5, 0.2);

const STRINGS: Group = { form: 'string', share: 1, tall: [2.1, 3.9], many: [1, 1, 2, 3], spread: 1.5 };
const BESIDE: Group = { form: 'string', share: 1, tall: [1, 2.3], many: [2, 3, 3], spread: 1.1 }; // (as high as there is room for by a road)
const TOWER: Group = { form: 'tower', share: 1, tall: [2.9, 5.5], many: [1, 1, 2], spread: 1.8 }; // (5.5: no more than a land's open places have room for)
const COUNT: Group = { form: 'tower', share: 1, tall: [2.5, 5.5], many: [2, 3], spread: 2.3 };
const LENSES: Group = { form: 'lens', share: 1, tall: [1.3, 2.4], many: [1, 3, 3], spread: 0.9 };
const SPRIGS: Group = { form: 'sprig', share: 1, tall: [0.9, 1.5], many: [3, 5], spread: 0.8 };

/** Globes along a spiral from its middle out, each `grows` times the last and against it, sunk to their middles or a little less. */
function spiral(many: number, least: number, grows: number, tight: number): WorkPiece[] {
  const out: WorkPiece[] = [];
  let a = 0;
  for (let k = 0; k < many; k++) {
    const r = least * grows ** k;
    const d = r * tight + 1.2;
    out.push({ kind: 'rock', form: 'glass', at: [Math.sin(a) * d, Math.cos(a) * d], size: [r, 0, r * (1.1 + 0.22 * ((k * 0.618) % 1))], ...(k === many - 1 && { must: true }) });
    a += ((r + r * grows) * 1.1) / d;
  }
  return out;
}
/** Tallies on a curve, the next always a step higher. */
const rising = (many: number, from: number, to: number, r: number, span: number): WorkPiece[] => Array.from({ length: many }, (_, k) => {
  const t = k / (many - 1);
  const a = (t - 0.5) * span;
  return { kind: 'pillar', form: 'tally', at: [Math.sin(a) * r, r - Math.cos(a) * r], size: [0.4 + 0.5 * t, 0, from + (to - from) * t ** 1.3] } as const;
});
/** Small ones round a great one. */
const nest = (many: number, r: number, small: number): WorkPiece[] => [{ kind: 'rock', form: 'glass', at: [0, 0], size: [r, 0, r * 1.5], must: true }, ...Array.from({ length: many }, (_, k): WorkPiece => {
  const a = (k / many) * Math.PI * 2;
  const s = small * (0.45 + 0.9 * (k / many));
  return { kind: 'rock', form: 'glass', at: [Math.sin(a) * (r + 2.1 + s), Math.cos(a) * (r + 2.1 + s)], size: [s, 0, s * 1.3] };
})];

const WORKS: readonly Work[] = [
  { id: 'count', per: 22, apart: 32, along: { every: 76, off: [14, 22] }, scale: [0.85, 1.35], least: 0.66, pieces: spiral(12, 0.24, 1.29, 2.5) },
  { id: 'tallies', per: 26, apart: 24, along: { every: 64, off: [9, 18] }, scale: [0.9, 1.2], least: 0.6, pieces: rising(7, 1.3, 8.2, 11, 1.9) },
  { id: 'nest', per: 26, apart: 24, along: { every: 82, off: [12, 20] }, scale: [0.8, 1.3], least: 0.6, pieces: nest(9, 3.1, 0.8) },
  { id: 'two', per: 34, apart: 16, along: { every: 52, off: [6, 11] }, scale: [0.85, 1.25], least: 0.6, pieces: [ // one that stands, one that lies, and what is between them
    { kind: 'pillar', form: 'tally', at: [0, 0], size: [0.9, 0, 6.4], must: true }, { kind: 'rock', form: 'glass', at: [3.6, 1.4], size: [1.7, 0, 2.2] }, { kind: 'rock', form: 'spawn', at: [-2.8, 1.7], size: [1.3, 0, 1] },
    { kind: 'pillar', form: 'tally', at: [-4.6, -1.2], size: [0.6, 0, 3.4] },
  ] },
  { id: 'spawn', per: 110, apart: 9, along: { every: 34, off: [4, 9] }, scale: [0.7, 1.5], pieces: [{ kind: 'rock', form: 'spawn', at: [0, 0], size: [1.5, 0, 1.3], must: true }] },
];

export const SPHERES: Planting = {
  region: 'spheres',
  way: 'counted',
  bands: { floor: 19, drift: 25, rise: 0.4 },
  works: WORKS,
  places: [
    {
      id: 'flat', weight: 0.5, likes: {},
      floor: [open(0.4), beads(0.1, 0.6), tips(0.15), open(0.2), pads(0.15)],
      drifts: [open(0.3), whorl(0.1, 0.1), g('string', 1.1, 2.4, 0.12)(0.14), pins(0.14), sprig(0.14), open(0.1), heap(0.08)],
      tall: { share: 0.6, of: [{ ...STRINGS, share: 0.46 }, { ...TOWER, share: 0.26 }, { ...LENSES, share: 0.16 }, { ...SPRIGS, share: 0.12 }] },
    },
    { // black water in every hollow, and the tallest of them out of that
      id: 'water', weight: 1, likes: { hollow: [0.15, 0.7] },
      floor: [g('pool', 0.05, 0.1, 0.05)(0.5), pads(0.3, 0.6), beads(0.2)],
      drifts: [open(0.36), sprig(0.2), g('string', 1.3, 2.8, 0.2)(0.2), lens(0.1), open(0.14)],
      tall: { share: 0.84, of: [{ ...COUNT, share: 0.5 }, { ...STRINGS, share: 0.34 }, { ...LENSES, share: 0.16 }] },
    },
    { // on the crowns of the land little but beads, and spirals
      id: 'crown', weight: 0.95, likes: { hollow: [-0.3, -1] },
      floor: [open(0.34), beads(0.26, 0.9), tips(0.16), open(0.24)],
      drifts: [whorl(0.26, 0.2), open(0.34), heap(0.18), pins(0.22)],
      tall: { share: 0.5, of: [{ ...STRINGS, share: 0.5 }, { ...TOWER, share: 0.5 }] },
    },
    { // beside the road it is counted for him: each row of it a little higher than the one before
      id: 'road', weight: 1.35, likes: { road: [0, 0.1, 7.5, 9.5] },
      floor: [beads(0.13, 0.6), open(0.33), pads(0.14), tips(0.18), open(0.22)],
      by: { of: 'road', from: 0.8, to: 9 },
      runs: [
        [heap(0.12, 0.4), open(0.06), pins(0.2), sprig(0.26, 0.5), g('string', 0.9, 2.1, 0.2)(0.42)],
        [whorl(0.2, 0.22), open(0.1), sprig(0.2, 0.4), lens(0.2, 0.26), g('string', 1, 2.1, 0.2)(0.3)],
        [pins(0.24), heap(0.14, 0.4), open(0.14), g('string', 0.9, 2, 0.2)(0.46)],
      ],
      tall: { share: 0.66, of: [{ ...BESIDE, share: 0.8 }, { ...LENSES, share: 0.2 }] },
    },
    { // about the great ones the small lie thick
      id: 'foot', weight: 1.25, likes: { wall: [0.1, 0.45] },
      floor: [beads(0.36, 0.8), tips(0.26), open(0.2), pads(0.18)],
      by: { of: 'wall', from: 1, to: 0.1 },
      runs: [
        [heap(0.4, 0.6), pins(0.3), open(0.3)],
        [sprig(0.34, 0.55), heap(0.24, 0.4), open(0.42)],
        [open(0.14), pins(0.36, 0.8), sprig(0.24), open(0.26)],
      ],
      tall: { share: 0.4, of: [{ ...STRINGS, share: 0.7 }, { ...SPRIGS, share: 0.3 }] },
    },
  ],
  glades: { // black water, pads on it, and round that the strings in a ring, every one bent over it to look in
    every: 44, share: 0.6, tries: 3, radius: [4.4, 6.6], slope: 0.16, deep: 2,
    floor: [beads(1, 0.9)],
    rings: [
      { wide: 0.5, floor: [g('pool', 0.05, 0.09, 0.07)(0.6), pads(0.4, 0.5)] },
      { wide: 0.3, floor: [pads(0.5, 0.7), beads(0.5)], stand: [open(0.5), sprig(0.2, 0.5), open(0.3)] },
      { wide: 0.2, floor: [beads(1, 0.9)], stand: [pins(0.5, 0.8), heap(0.2, 0.5), sprig(0.3, 0.6)] },
    ],
    rim: [g('string', 1.4, 2.6, 0.5)(0.5), open(0.1), pins(0.2), lens(0.2, 0.4)],
    hearts: [{ ...TOWER, share: 0.55, tall: [3.4, 5.5] }, { ...LENSES, share: 0.45, tall: [1.8, 2.8], many: [3, 5] }],
  },
};
