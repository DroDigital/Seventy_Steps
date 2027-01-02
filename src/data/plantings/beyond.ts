/**
 * Beyond the Gate, planted (2027-01-02; docs/FLORA_OUTER.md): a crowd. "The Ancient Shapes, on their pedestals", cloaked and cowled; and what has grown about them is cowled too. It stands along both sides of
 * the road, lower before and higher behind, as people do to see one pass; by twos and threes on every rise, against the light; close at the foot of every stone; and here and there one alone. All of it has
 * turned to look (data/plantWays.ts `turning`). Under it the ground is folded as a brain is, and pale threads go from foot to foot. Data only.
 */

import type { Group, Grown, Planting } from '../plantings';
import { archAt, type Work, type WorkPiece } from '../works';

const g = (form: string, lo: number, hi: number, thin = 1) => (share: number, thick = thin): Grown => ({ form, share, tall: [lo, hi], thick });
const open = (share: number): Grown => ({ form: '', share });
const lap = g('lap', 0.14, 0.34);
const scales = g('scales', 0.1, 0.24, 0.8);
const nerves = g('nerves', 0.22, 0.42, 0.5);
const lobes = g('lobes', 0.12, 0.34, 0.6);
const mounds = g('mound', 0.3, 0.6, 0.4);
const crest = g('crest', 0.34, 0.82, 0.55);
const cups = g('cups', 0.16, 0.36, 0.5);
const child = g('child', 0.72, 1.15, 0.2);
const hood = g('hood', 1.25, 1.95, 0.16);
const spathe = g('spathe', 0.55, 1.25, 0.24);

const PAIR: Group = { form: 'hood', share: 1, tall: [1.5, 2.15], many: [2, 3, 3], spread: 0.85 };
const ALONE: Group = { form: 'hood', share: 1, tall: [1.85, 2.3], many: [1], spread: 1 };
const BACKS: Group = { form: 'bract', share: 1, tall: [1.35, 2], many: [1, 2, 3], spread: 1 };
const SPATHES: Group = { form: 'spathe', share: 1, tall: [0.9, 1.7], many: [3, 5], spread: 0.7 };
const HUSKS: Group = { form: 'husk', share: 1, tall: [1.3, 1.9], many: [1, 2], spread: 1.1 };
const COMPANY: Group = { form: 'hood', share: 1, tall: [1.45, 2.25], many: [5, 7, 9], spread: 0.95 };
const COWLED: Group = { form: 'leaf_cowl', share: 1, tall: [0.9, 1.15], many: [1], spread: 1 }; // (the sculpt: over a man's height, one among the others)
const CHILDREN: Group = { form: 'child', share: 1, tall: [0.75, 1.15], many: [3, 5, 5], spread: 0.6 };

/** A crescent of pedestals about what is before it, highest in the middle, a Shape on most. */
const thrones = (many: number, r: number, span: number): WorkPiece[] => Array.from({ length: many }, (_, k) => {
  const a = (k / (many - 1) - 0.5) * span;
  const up = Math.cos(a * 0.75);
  return { kind: 'pillar', form: k % 5 === 1 ? 'pedestal' : 'seated', at: [Math.sin(a) * r, -Math.cos(a) * r + r * 0.5], turn: -a, size: [0.86 + 0.3 * up, 0, 1.9 + 2.7 * up ** 2 + (k % 2) * 0.5] } as const;
});
const WORKS: readonly Work[] = [
  { id: 'thrones', per: 26, apart: 30, along: { every: 78, off: [11, 17] }, scale: [0.95, 1.25], least: 0.6, pieces: thrones(7, 8.4, 3.5) },
  { id: 'gate', per: 22, apart: 28, along: { every: 74, off: [12, 22] }, scale: [0.85, 1.3], least: 0.5, pieces: [ // an arch that leads nowhere, and what has come down of it
    ...archAt(9.4, 0, 0, 0, true),
    { kind: 'rock', form: 'fallen', at: [2.4, 4.6], size: [1.5, 0, 1.15] }, { kind: 'rock', form: 'fallen', at: [-5.6, -3.4], size: [1.1, 0, 0.9] },
    { kind: 'pillar', form: 'pedestal', at: [-7.4, 3.2], size: [0.9, 0, 3.2] }, { kind: 'pillar', form: 'seated', at: [7.6, 3], turn: -0.5, size: [0.95, 0, 2.6] },
  ] },
  { id: 'way', per: 9, apart: 40, along: { every: 150, off: [20, 26] }, mirrored: false, least: 0.62, pieces: [ // a way between the seated, and an arch at the end of it, and another behind that
    ...archAt(8.6, 0, -12, 0, true), ...archAt(6.2, 0.9, -19, 0.12),
    ...[0, 1, 2, 3].flatMap((k): WorkPiece[] => [-1, 1].map((s) => ({ kind: 'pillar', form: (k + (s > 0 ? 1 : 0)) % 4 === 3 ? 'pedestal' : 'seated', at: [s * 4.5, 9 - k * 5.4], turn: -s * 1.35, size: [0.84, 0, 1.9 + 0.55 * k] }) as const)),
  ] },
  { id: 'council', per: 34, apart: 22, along: { every: 62, off: [9, 20] }, scale: [0.85, 1.2], least: 0.7, pieces: [ // standing stones with their heads together
    { kind: 'monolith', form: 'stele', at: [0, 0], turn: 0.2, size: [1.25, 0.34, 7.6], must: true }, { kind: 'monolith', form: 'stele', at: [-3.3, 0.9], turn: 0.7, size: [1, 0.3, 5.6] },
    { kind: 'monolith', form: 'stele', at: [3, 1.5], turn: -0.6, size: [0.9, 0.28, 4.7] }, { kind: 'monolith', form: 'stele', at: [-5.3, 3.4], turn: 1.1, size: [0.7, 0.24, 3.2] }, { kind: 'rock', form: 'fallen', at: [1.4, 3.9], size: [0.9, 0, 0.7] },
  ] },
  { id: 'throne', per: 44, apart: 13, along: { every: 40, off: [7, 12] }, least: 0.6, scale: [0.9, 1.3], pieces: [ // one, and two that wait on it
    { kind: 'pillar', form: 'seated', at: [0, 0], size: [1.2, 0, 4.1], must: true }, { kind: 'pillar', form: 'pedestal', at: [-3.6, 1.5], size: [0.72, 0, 2.3] }, { kind: 'pillar', form: 'seated', at: [3.4, 1.9], turn: -0.5, size: [0.7, 0, 1.6] },
  ] },
];

export const BEYOND: Planting = {
  region: 'beyond',
  way: 'turning',
  bands: { floor: 27, drift: 33, rise: 0.34 },
  lamp: { hue: [0.62, 0.76], share: 0.72 }, // (slate has no green to lose by a lantern: it warms, as the sand beside it does)
  works: WORKS,
  places: [
    {
      id: 'plain', weight: 0.5, likes: {},
      floor: [open(0.2), lap(0.2), nerves(0.12), open(0.1), lobes(0.12), scales(0.2), nerves(0.06)],
      drifts: [open(0.42), crest(0.14), open(0.08), child(0.1), open(0.1), spathe(0.16)],
      tall: { share: 0.36, of: [{ ...PAIR, share: 0.42 }, { ...ALONE, share: 0.12 }, { ...SPATHES, share: 0.18 }, { ...BACKS, share: 0.14 }, { ...HUSKS, share: 0.08 }, { ...COWLED, share: 0.06 }] },
    },
    { // on every rise, a company of them against the light
      id: 'rise', weight: 1, likes: { hollow: [-0.25, -0.9] },
      floor: [nerves(0.24), scales(0.3), open(0.16), lap(0.3)],
      drifts: [open(0.5), hood(0.26), open(0.1), child(0.14)],
      tall: { share: 0.72, of: [{ ...COMPANY, share: 0.5 }, { ...PAIR, share: 0.3 }, { ...COWLED, share: 0.08 }, { ...BACKS, share: 0.12 }] },
    },
    { // in the dales the ground thinks
      id: 'dale', weight: 0.95, likes: { hollow: [0.2, 0.8] },
      floor: [lobes(0.4, 0.8), nerves(0.14), lobes(0.24, 0.7), open(0.1), lap(0.12)],
      drifts: [crest(0.4, 0.7), mounds(0.3), open(0.2), cups(0.1)],
      tall: { share: 0.2, of: [{ ...SPATHES, share: 0.5 }, { ...HUSKS, share: 0.5 }] },
    },
    { // along the road: children before, and behind them the rest, to see
      id: 'road', weight: 1.35, likes: { road: [0, 0.1, 7.5, 9.5] },
      floor: [lap(0.24), nerves(0.14), scales(0.26), open(0.26), lobes(0.1)],
      by: { of: 'road', from: 1.6, to: 9 },
      runs: [
        [cups(0.12, 0.5), open(0.06), child(0.2, 0.34), hood(0.34, 0.3), open(0.28)],
        [lap(0.14), child(0.26, 0.2), hood(0.3, 0.4), open(0.3)],
        [cups(0.12, 0.4), crest(0.22), open(0.14), hood(0.34, 0.26), open(0.18)],
        [open(0.3), spathe(0.2, 0.4), hood(0.3, 0.3), open(0.2)],
      ],
      tall: { share: 0.2, of: [{ ...COWLED, share: 0.3 }, { ...BACKS, share: 0.7 }] },
    },
    { // at the foot of every stone they stand close, the small ones foremost
      id: 'foot', weight: 1.25, likes: { wall: [0.1, 0.45] },
      floor: [lap(0.3), lobes(0.24), nerves(0.16), scales(0.3)],
      by: { of: 'wall', from: 1, to: 0.1 },
      runs: [
        [cups(0.2, 0.7), crest(0.3, 0.6), open(0.5)],
        [child(0.34, 0.5), cups(0.16), open(0.5)],
        [spathe(0.36, 0.5), open(0.2), child(0.2, 0.3), open(0.24)],
      ],
      tall: { share: 0.3, of: [{ ...PAIR, share: 0.5 }, { ...CHILDREN, share: 0.5 }] },
    },
  ],
  glades: { // a ring of them about one: nobody has ever heard what it says
    every: 46, share: 0.55, tries: 3, radius: [4.2, 6.4], slope: 0.16, deep: 2,
    floor: [nerves(0.4, 0.6), open(0.6)],
    rings: [
      { wide: 0.34, floor: [nerves(0.5, 0.7), open(0.5)] },
      { wide: 0.4, floor: [open(0.55), scales(0.45)] },
      { wide: 0.26, floor: [lap(0.6), lobes(0.4)], stand: [g('child', 0.8, 1.15)(0.4, 0.42), open(0.14), cups(0.3, 0.7), open(0.16)] },
    ],
    ways: 1,
    rim: [hood(0.5, 0.46), open(0.1), g('hood', 1.5, 2.15)(0.3, 0.5), spathe(0.1)],
    hearts: [{ ...COWLED, share: 0.6, tall: [1, 1.2] }, { ...BACKS, share: 0.25, many: [1], tall: [1.9, 2.2] }, { ...ALONE, share: 0.15 }],
  },
  solids: [
    { form: 'vegetable_brain', per: 190, many: [1, 1, 2, 3], tall: [0.7, 1.7] },
  ],
  sheds: { form: 'hood', colours: [[0.86, 0.85, 0.8], [0.66, 0.7, 0.78], [0.5, 0.54, 0.64]], rate: 0.5, up: 0.25 },
};
