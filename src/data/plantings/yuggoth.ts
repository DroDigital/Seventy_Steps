/**
 * Yuggoth, planted (2027-01-01; docs/FLORA.md, "Yuggoth's planting plan"): "that dark world of fungoid gardens and windowless cities". It is all garden, laid out by minds that have no eyes: every bed lies
 * between two runnels of pitch and rises from its kerb to its middle, along the hills each bed is a step of a terrace, and on the level stand gardens in rings about one great growth. Nothing here has a
 * leaf. Data only.
 */

import type { Grown, Planting } from '../plantings';

const g = (form: string, share: number, tall?: readonly [number, number], thick?: number): Grown => ({ form, share, ...(tall ? { tall } : {}), ...(thick === undefined ? {} : { thick }) });
const bare = (share: number): Grown => ({ form: '', share });
/** Puffballs, a brood here and there and not a row of them: on the rest of their places is what is written after them. */
const puffs = (share: number, low: number, high: number): Grown => ({ form: 'puffs', share, tall: [low, high], few: 0.46 });

/** A bed from its runnel to its middle, ten shares in all: the pitch, the kerb of pale beads, and what closes the rest of it. */
const bed = (...rest: readonly Grown[]): readonly Grown[] => [g('pitch', 1.3, [0.022, 0.036], 1), puffs(0.7, 0.07, 0.2), ...rest];

export const YUGGOTH: Planting = {
  region: 'yuggoth',
  bands: { floor: 25, drift: 25, rise: 0.5, one: true },
  lamp: { hue: [0.5, 0.86], share: 0.84 }, // (nothing here is green, to lose by a flame: what is pale takes its orange whole. 2027-01-02)
  places: [
    { // each bed of one kind, a low rank before it, and never the same as the next: gold, black, bone, low, ochre
      id: 'beds', weight: 0.6, likes: {},
      floor: bed(g('crust', 8, [0.05, 0.1])),
      beds: [
        { floor: bed(g('crust', 8, [0.05, 0.1])), stand: [bare(2.2), g('urns', 1.5, [0.32, 0.5], 0.75), g('coral', 6.3, [0.42, 0.85], 0.9)] },
        { floor: bed(g('crust', 1.4, [0.05, 0.09]), g('pins', 6.6, [0.18, 0.36])), stand: [bare(3.2), g('rods', 6.8, [0.45, 1.05], 0.72)] },
        { floor: bed(g('crust', 6, [0.05, 0.1]), g('folds', 2, [0.14, 0.24])), stand: [bare(2.4), g('urns', 1, [0.3, 0.42], 0.6), g('parasols', 6.6, [0.6, 1.7], 0.56)] },
        { floor: bed(g('pins', 3.4, [0.14, 0.26]), g('crust', 4.6, [0.06, 0.11])), stand: [bare(5.4), g('urns', 4.6, [0.38, 0.72], 0.6)] },
        { floor: bed(g('crust', 8, [0.05, 0.1])), stand: [bare(2.2), g('rods', 1.6, [0.3, 0.5], 0.7), g('fans', 6.2, [0.55, 1.15], 0.78)] },
      ],
      tall: { share: 0.72, of: [ // (fifteen and thirty metres off, one or another of them on every side: what the eye has to hold on to in the mist)
        { form: 'terraces', share: 4.6, tall: [2.8, 6.4], many: [2, 3, 4, 5], spread: 1.8 },
        { form: 'pipes', share: 2.4, tall: [1.5, 2.8], many: [2, 3, 4], spread: 1.3 },
        { form: 'fungus_rods', share: 1.6, tall: [1.3, 2.1], many: [1, 2, 3], spread: 1.5 },
        { form: 'nets', share: 1.5, tall: [0.7, 1.6], many: [2, 3, 5], spread: 1.1 },
      ] },
    },
    { // at the foot of whatever was built or has fallen
      id: 'stones', weight: 1.1, likes: { wall: [0.3, 0.62] },
      floor: [g('folds', 1.2, [0.14, 0.27]), puffs(0.8, 0.08, 0.24), g('crust', 3, [0.06, 0.12]), g('pins', 1.6, [0.2, 0.34])],
      drifts: [g('parasols', 2, [0.35, 0.85], 0.7), bare(1), g('coral', 1.6, [0.34, 0.7], 0.8), bare(1), g('urns', 1.2, [0.3, 0.6], 0.7)],
      tall: { share: 0.34, of: [{ form: 'pipes', share: 1, tall: [1.3, 2.6], many: [2, 3], spread: 1.1 }, { form: 'terraces', share: 1.2, tall: [1.9, 4.2], many: [1, 3], spread: 1.3 }, { form: 'nets', share: 1.3, tall: [0.7, 1.5], many: [1, 3], spread: 0.9 }] },
    },
    { // along a way: a kerb of bone beads, a rank of goblets, and the fans behind them
      id: 'verge', weight: 1.5, likes: { road: [-0.5, 0.2, 3, 4.2] },
      floor: [g('crust', 2, [0.05, 0.09]), puffs(1.4, 0.07, 0.22), g('crust', 1, [0.05, 0.09]), g('pins', 1, [0.12, 0.26])],
      by: { of: 'road', from: 0.5, to: 4 },
      runs: [
        [bare(0.5), g('urns', 1, [0.3, 0.5]), bare(0.4), g('fans', 1.4, [0.5, 1])],
        [bare(0.5), g('rods', 1, [0.3, 0.55]), bare(0.3), g('parasols', 1.5, [0.5, 1], 0.8)],
        [bare(0.5), g('coral', 1, [0.3, 0.5]), bare(0.3), g('rods', 1.5, [0.5, 0.95])],
      ],
    },
    { // on the heads of the hills, against the sky
      id: 'heads', weight: 0.95, likes: { high: [12, 14.5] },
      floor: [g('pitch', 1, [0.022, 0.036], 0.9), g('crust', 3, [0.05, 0.1]), g('pins', 5, [0.2, 0.38]), g('folds', 1, [0.16, 0.3])],
      drifts: [bare(1.6), g('rods', 4, [0.5, 1.05], 0.85), g('fans', 2, [0.6, 1.2], 0.8), g('rods', 2.4, [0.6, 1.1], 0.8)],
      tall: { share: 0.5, of: [
        { form: 'pipes', share: 3, tall: [1.7, 3], many: [2, 3, 4], spread: 1.5 },
        { form: 'terraces', share: 2, tall: [2.4, 4.4], many: [1, 3], spread: 1.6 },
      ] },
    },
  ],
  glades: {
    every: 42, share: 0.9, tries: 7, radius: [6.5, 10.5], slope: 0.13, deep: 1.6,
    floor: [g('pitch', 1, [0.035, 0.045])],
    ways: 3,
    rings: [ // the one growth in the midst; then a belt of coral and a belt of goblets, a runnel round each and a string of beads along it
      { wide: 0.2, floor: [g('folds', 1, [0.16, 0.3])] },
      { wide: 0.12, floor: [g('pitch', 1, [0.035, 0.045])] },
      { wide: 0.05, floor: [g('puffs', 1, [0.09, 0.24])] },
      { wide: 0.21, floor: [g('crust', 1, [0.06, 0.1])], stand: [g('coral', 1, [0.6, 0.95]), g('fans', 1, [0.65, 1])] },
      { wide: 0.12, floor: [g('pitch', 1, [0.035, 0.045])] },
      { wide: 0.05, floor: [g('puffs', 1, [0.09, 0.24])] },
      { wide: 0.25, floor: [g('pins', 1, [0.14, 0.24])], stand: [g('urns', 1, [0.34, 0.55])] },
    ],
    rim: [g('rods', 1, [0.35, 0.6], 0.85)],
    hearts: [
      { form: 'terraces', share: 3, tall: [3, 4.8], many: [3, 4], spread: 0.9 },
      { form: 'pipes', share: 2, tall: [2.2, 3.4], many: [3], spread: 0.8 },
      { form: 'fungus_rods', share: 2, tall: [2, 2.6], many: [1, 3], spread: 1 },
    ],
  },
  groves: {
    groves: 230, lone: 300, radius: [8, 15], apart: 3.3,
    kinds: [{ kind: 'tree', form: 'fungal', weight: 1, tall: [5, 11.5] }],
  },
  climbs: {
    up: [
      { on: 'pillar', form: 'shelves', share: 0.7, tall: [1.2, 3.4] }, { on: 'ruin', form: 'shelves', share: 0.6, tall: [1, 2.6] },
      { on: 'wall', form: 'shelves', share: 0.5, tall: [0.8, 2] }, { on: 'tree', form: 'shelves', share: 0.5, tall: [1, 2.6] }, { on: 'rock', form: 'shelves', share: 0.4, tall: [0.6, 1.8] },
      { on: 'monolith', form: 'shelves', share: 0.4, tall: [0.8, 2.4] },
    ],
    down: [],
  },
};
