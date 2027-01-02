/**
 * The Dreamlands, planted (2027-01-01; docs/FLORA.md, "The Dreamlands' planting plan"): the "humid seas of foliage" and the narcotic flowers of What the Moon Brings, Ex Oblivione's undying roses and
 * walls green with antique vines, the perfumed jungles of Kled, the enchanted wood of the Dream-Quest. One family: every stem ends by bowing, every blossom is a star of pointed petals, and what is neither
 * is a low round dome. Their forms: render/planting/forms/dreamlands.ts. Data only.
 */

import type { Group, Grown, Planting } from '../plantings';

const silverfall = (share: number, low = 0.28, high = 0.48): Grown => ({ form: 'silverfall', share, tall: [low, high] });
const moss = (share: number): Grown => ({ form: 'moonmoss', share, tall: [0.06, 0.15] });
const hearts = (share: number, high = 0.36): Grown => ({ form: 'hearts', share, tall: [0.12, high], thick: 0.56 });
const stars = (share: number): Grown => ({ form: 'stars', share, tall: [0.12, 0.22] });
const open = (share: number): Grown => ({ form: '', share });

const LILIES: Group = { form: 'lily', share: 1, tall: [1.8, 2.6], many: [3, 5], spread: 1.1 };
const TREE_CROZIERS: Group = { form: 'treecrozier', share: 1, tall: [2.6, 4.2], many: [1, 3, 3], spread: 2.3 };
/** Ferns that were never unrolled, high as a man (the sculpt: data/stands.ts). */
const CROZIERS: Group = { form: 'croziers', share: 1, tall: [1.5, 2.1], many: [1, 3, 2], spread: 1.5 };
const ARBOUR: Group = { form: 'arbour', share: 1, tall: [1.7, 2.7], many: [1, 3], spread: 2.1 };
const BELLS: Group = { form: 'bells', share: 1, tall: [0.8, 1.2], many: [3, 5], spread: 0.55 };

export const DREAMLANDS: Planting = {
  region: 'dreamlands',
  bands: { floor: 26, drift: 38, rise: 0.22 },
  places: [
    {
      id: 'meadow', weight: 0.5, likes: {},
      floor: [silverfall(0.5), stars(0.12), silverfall(0.3, 0.3, 0.55), hearts(0.08)],
      drifts: [
        open(0.2), { form: 'sleepers', share: 0.22, tall: [0.5, 0.82] }, open(0.12), { form: 'moonfeather', share: 0.2, tall: [0.65, 1.05] },
        { form: 'asphodel', share: 0.12, tall: [0.8, 1.3] }, open(0.06), { form: 'rose', share: 0.08, tall: [0.55, 0.95] },
      ],
      tall: { share: 0.16, of: [{ ...BELLS, share: 0.62 }, { ...ARBOUR, share: 0.22 }, { ...LILIES, share: 0.16 }] },
    },
    {
      id: 'hill', weight: 0.95, likes: { slope: [0.16, 0.34] },
      floor: [silverfall(0.7, 0.3, 0.55), stars(0.1), silverfall(0.2, 0.28, 0.42)],
      drifts: [
        { form: 'moonfeather', share: 0.36, tall: [0.7, 1.2] }, open(0.1), { form: 'asphodel', share: 0.3, tall: [0.9, 1.55] }, { form: 'moonfeather', share: 0.16, tall: [0.6, 0.95] },
        { form: 'sleepers', share: 0.08, tall: [0.5, 0.75] },
      ],
      tall: { share: 0.06, of: [{ ...ARBOUR, share: 0.5 }, { ...BELLS, share: 0.5 }] },
    },
    {
      id: 'wood', weight: 1.25, likes: { shade: [0.16, 0.42] },
      floor: [moss(0.34), hearts(0.13, 0.34), moss(0.3), { form: 'domecaps', share: 0.1, tall: [0.1, 0.26] }, hearts(0.13, 0.3)],
      drifts: [{ form: 'ferns', share: 0.44, tall: [0.6, 1.3] }, open(0.2), { form: 'ferns', share: 0.24, tall: [0.45, 0.8] }, open(0.12)],
      tall: { share: 0.34, of: [{ ...TREE_CROZIERS, share: 0.5 }, { ...CROZIERS, share: 0.28 }, { ...LILIES, share: 0.22 }] },
    },
    {
      id: 'wall', weight: 1.35, likes: { wall: [0.25, 0.6] },
      floor: [hearts(0.2, 0.28), moss(0.3), stars(0.3), hearts(0.2, 0.28)],
      by: { of: 'wall', from: 1, to: 0.2 },
      runs: [
        [{ form: 'rose', share: 0.55, tall: [0.6, 1.1] }, open(0.2), { form: 'sleepers', share: 0.25, tall: [0.45, 0.65] }],
        [{ form: 'ferns', share: 0.5, tall: [0.5, 0.95] }, open(0.5)],
        [open(0.5), { form: 'rose', share: 0.5, tall: [0.5, 0.85] }],
      ],
    },
    {
      id: 'verge', weight: 1.5, likes: { road: [-1, 0, 4.5, 6.5] },
      floor: [stars(0.34), silverfall(0.46, 0.24, 0.38), hearts(0.2, 0.26)],
      by: { of: 'road', from: 0.5, to: 6 },
      runs: [
        [open(0.24), { form: 'sleepers', share: 0.34, tall: [0.45, 0.7] }, { form: 'rose', share: 0.42, tall: [0.65, 1.1] }],
        [open(0.3), { form: 'sleepers', share: 0.3, tall: [0.45, 0.75] }, { form: 'asphodel', share: 0.4, tall: [0.9, 1.4] }],
        [open(0.45), { form: 'moonfeather', share: 0.55, tall: [0.6, 1] }],
        [open(0.22), { form: 'ferns', share: 0.4, tall: [0.45, 0.9] }, { form: 'rose', share: 0.38, tall: [0.6, 1] }],
      ],
    },
    {
      id: 'water', weight: 1.7, likes: { over: [-0.9, -0.35, 0.9, 1.8] },
      floor: [{ form: 'lotosleaf', share: 0.3, tall: [0.06, 0.18] }, hearts(0.3, 0.4), moss(0.2), silverfall(0.2, 0.3, 0.5)],
      by: { of: 'over', from: -0.4, to: 1.6 },
      runs: [
        [{ form: 'reeds', share: 0.4, tall: [1, 1.8] }, open(0.2), { form: 'ferns', share: 0.4, tall: [0.6, 1.1] }],
        [open(0.5), { form: 'sleepers', share: 0.5, tall: [0.5, 0.8] }],
        [{ form: 'reeds', share: 0.55, tall: [0.9, 1.6] }, open(0.45)],
      ],
      tall: { share: 0.3, of: [{ ...BELLS, share: 0.55 }, { ...LILIES, share: 0.45 }] },
    },
  ],
  marsh: 0.56,
  glades: {
    every: 52, share: 0.5, radius: [4.5, 8], slope: 0.3,
    floor: [stars(0.7), moss(0.3)],
    rim: [{ form: 'sleepers', share: 0.45, tall: [0.55, 0.85] }, { form: 'ferns', share: 0.3, tall: [0.7, 1.3] }, { form: 'asphodel', share: 0.25, tall: [0.9, 1.4] }],
    deep: 3.4,
    hearts: [{ ...ARBOUR, share: 0.4 }, { ...LILIES, share: 0.25 }, { ...TREE_CROZIERS, share: 0.2 }, { ...CROZIERS, share: 0.15 }],
  },
  groves: {
    groves: 110, lone: 260, radius: [13, 24], apart: 5.6,
    kinds: [
      { kind: 'tree', form: 'greatoak', weight: 0.5, tall: [6, 9.5], stout: 1.9 },
      { kind: 'tree', form: 'oak', weight: 0.25, tall: [5.5, 8.5], stout: 1.3 },
      { kind: 'tree', form: 'willow', weight: 0.25, tall: [5.5, 8] },
    ],
  },
  climbs: {
    up: [
      { on: 'pillar', form: 'vine', share: 0.95, tall: [1.4, 3.6], about: true },
      { on: 'ruin', form: 'vine', share: 0.8, tall: [0.8, 2.8] },
      { on: 'wall', form: 'vine', share: 0.55, tall: [0.5, 1.2] },
      { on: 'house', form: 'vine', share: 0.5, tall: [1.5, 4.2] },
      { on: 'tree', form: 'vine', share: 0.3, tall: [0.8, 2.6] },
      { on: 'monolith', form: 'vine', share: 0.85, tall: [1.2, 3.6] },
    ],
    down: [
      { form: 'garland', share: 0.3, many: 7, long: [0.6, 1.5] },
      { form: 'greyhair', share: 0.45, many: 9, long: [0.7, 2] },
    ],
  },
  lamp: { hue: [0.64, 0.54], share: 0.86, silver: 0.62 }, // silvered leaves: the lantern goes before one through them in a pool of old gold (2027-01-02: they were as grey and cold beside the flame as away from it)
  sheds: { form: 'arbour', colours: [[0.79, 0.52, 0.53], [0.88, 0.68, 0.66], [0.93, 0.88, 0.78]], rate: 3 },
};
