/**
 * K'n-yan, planted (2027-01-01; docs/FLORA.md, "K'n-yan's planting plan"): The Mound's "grassy level" with its "unidentifiable bluish flowers growing irregularly over the whole area", the shrines "each in its
 * embowering grove according to the custom of K'n-yan", the plain "covered like a chess board with planted trees", "the gorse-grown plain of Nith", "briers above a moss-crusted tessellated walk", "vine-draped
 * pylons". Nothing here has known a sun or a wind: all of it stands plumb, and is the same on every side. Data only.
 */

import type { Group, Grown, Planting } from '../plantings';

const sward = (share: number, low = 0.16, high = 0.34): Grown => ({ form: 'sward', share, tall: [low, high] });
const moss = (share: number): Grown => ({ form: 'moss', share, tall: [0.06, 0.13], thick: 0.7 });
const bluets = (share: number, high = 0.32): Grown => ({ form: 'bluets', share, tall: [0.2, high] });
const dials = (share: number, low = 0.55, high = 1, thick = 0.8): Grown => ({ form: 'dials', share, tall: [low, high], thick });
const tails = (share: number, low = 0.5, high = 1.05, thick = 0.85): Grown => ({ form: 'tails', share, tall: [low, high], thick });
const gorse = (share: number, high = 1.15, thick = 0.75): Grown => ({ form: 'gorse', share, tall: [0.55, high], thick });
const briers = (share: number, high = 0.95, thick = 0.7): Grown => ({ form: 'briers', share, tall: [0.5, high], thick });
const open = (share: number): Grown => ({ form: '', share });

const SPIRES: Group = { form: 'spires', share: 1, tall: [2.2, 4.4], many: [3, 5, 7], spread: 1.25 };
const CYCADS: Group = { form: 'cycads', share: 1, tall: [1.6, 3.3], many: [1, 3, 3], spread: 2.3 };
const GORSE: Group = { form: 'gorse', share: 1, tall: [1.1, 1.7], many: [3, 5], spread: 1.2 };

export const KN_YAN: Planting = {
  region: 'kn_yan',
  bands: { floor: 30, drift: 30, rise: 0.42, one: true },
  lamp: { hue: [0.66, 0.94], share: 0.94 }, // (a blue petal by a flame: it stayed as cold as the far ones beside stones that were warm)
  trodden: 0.2, // "briers above a moss-crusted tessellated walk"
  places: [
    { // "on every side the grassy level extended": pale and low, and through it the blue flower runs as a river does, with dark rushes along its one bank
      id: 'level', weight: 0.5, likes: {},
      floor: [moss(0.08), sward(0.28), sward(0.12, 0.12, 0.22), bluets(0.3), moss(0.06), sward(0.16)],
      drifts: [open(0.26), tails(0.22), dials(0.28, 0.5, 0.95, 0.9), open(0.1), gorse(0.14)],
      runs: [
        [open(0.26), tails(0.22), dials(0.28, 0.5, 0.95, 0.9), open(0.1), gorse(0.14)],
        [open(0.4), dials(0.34, 0.45, 0.85, 0.9), open(0.26)],
        [tails(0.26), open(0.22), dials(0.3, 0.55, 1.05, 0.9), open(0.22)],
      ],
      tall: { share: 0.44, of: [{ ...SPIRES, share: 0.6 }, { ...CYCADS, share: 0.3 }, { ...GORSE, share: 0.1 }] },
    },
    { // the gorse of Nith, in steps along every slope
      id: 'slope', weight: 0.95, likes: { slope: [0.12, 0.26] },
      floor: [moss(0.3), sward(0.4, 0.14, 0.28), moss(0.1), sward(0.2)],
      drifts: [open(0.22), gorse(0.4), open(0.14), tails(0.24, 0.5, 1.0)],
      tall: { share: 0.38, of: [{ ...CYCADS, share: 0.4 }, { ...SPIRES, share: 0.4 }, { ...GORSE, share: 0.2 }] },
    },
    { // the long crest west of Tsath: short grass, the blue flower lying across it, and what stands against the light
      id: 'heads', weight: 1.1, likes: { high: [9.5, 12] },
      floor: [sward(0.44, 0.14, 0.24), bluets(0.26, 0.28), moss(0.3)],
      drifts: [open(0.44), dials(0.2, 0.4, 0.75, 0.9), open(0.08), tails(0.28, 0.6, 1.1)],
      tall: { share: 0.44, of: [{ ...SPIRES, share: 0.75 }, { ...CYCADS, share: 0.25 }] },
    },
    { // "the green-blue twilight of the grove": moss, and briers where nobody has walked since
      id: 'grove', weight: 1.25, likes: { shade: [0.1, 0.34] },
      floor: [moss(0.62), sward(0.2, 0.12, 0.22), moss(0.1), bluets(0.08, 0.26)],
      drifts: [open(0.34), briers(0.3, 0.9, 0.6), open(0.2), tails(0.16, 0.4, 0.75)],
      tall: { share: 0.36, of: [{ ...CYCADS, share: 1 }] },
    },
    { // at the foot of what was built
      id: 'wall', weight: 1.35, likes: { wall: [0.25, 0.6] },
      floor: [moss(0.5), sward(0.3, 0.14, 0.26), bluets(0.2, 0.3)],
      by: { of: 'wall', from: 1, to: 0.2 },
      runs: [
        [briers(0.55, 1), open(0.45)],
        [tails(0.5, 0.5, 0.95), open(0.5)],
        [dials(0.5, 0.5, 0.85), open(0.5)],
        [open(0.4), gorse(0.6, 1)],
      ],
      tall: { share: 0.14, of: [{ ...SPIRES, share: 0.5 }, { ...CYCADS, share: 0.5 }] },
    },
    { // the ancient road: moss on its kerb, and the flower standing in ranks behind, as it was set
      id: 'verge', weight: 1.5, likes: { road: [-1, 0, 4.2, 6] },
      floor: [moss(0.4), sward(0.42, 0.12, 0.24), bluets(0.18, 0.28)],
      by: { of: 'road', from: 0.4, to: 5.6 },
      runs: [
        [open(0.3), dials(0.44, 0.5, 0.95, 1), open(0.26)],
        [open(0.3), tails(0.3, 0.45, 0.8, 1), dials(0.4, 0.6, 1, 1)],
        [open(0.4), gorse(0.6, 1)],
      ],
      tall: { share: 0.4, of: [{ ...SPIRES, share: 1 }] },
    },
  ],
  glades: { // the wheel: a court of beds about a shrine's middle, six ways in
    every: 58, share: 0.75, tries: 6, radius: [6.5, 9.5], slope: 0.12, deep: 1.6,
    floor: [moss(1)],
    ways: 6,
    rings: [
      { wide: 0.2, floor: [moss(1)] },
      { wide: 0.16, floor: [bluets(1, 0.3)] },
      { wide: 0.14, floor: [moss(1)] },
      { wide: 0.2, floor: [bluets(1, 0.26)], stand: [dials(1, 0.6, 0.95, 1)] },
      { wide: 0.1, floor: [moss(1)] },
      { wide: 0.2, floor: [sward(1, 0.14, 0.24)], stand: [tails(1, 0.7, 1.15, 1)] },
    ],
    rim: [briers(0.5, 0.7), open(0.5)],
    hearts: [{ ...SPIRES, share: 0.6, tall: [2.8, 3.8], many: [5] }, { ...CYCADS, share: 0.4, tall: [2.2, 3], many: [1] }],
  },
  groves: [
    { groves: 0, lone: 0, radius: [17, 24], apart: 5.6, rows: true, about: ['pyramid', 'altar'], kinds: [{ kind: 'tree', form: 'candelabra', weight: 1, tall: [9, 13] }] },
    { groves: 165, lone: 0, radius: [13, 24], apart: 6, rows: true, kinds: [{ kind: 'tree', form: 'candelabra', weight: 1, tall: [8, 12.5] }] },
    { groves: 0, lone: 0, radius: [1, 1], apart: 6, avenue: { off: 3.7, every: 7 }, kinds: [{ kind: 'tree', form: 'candelabra', weight: 1, tall: [9, 12] }] }, // "lined with huge trees"
    { groves: 0, lone: 230, radius: [8, 12], apart: 7, kinds: [{ kind: 'tree', form: 'candelabra', weight: 1, tall: [8, 14] }] },
  ],
  solids: [{ form: 'cave_grove', per: 190, many: [1, 3, 3, 5], tall: [6, 12], likes: { slope: [0.5, 0.2] } }],
  climbs: {
    up: [
      { on: 'pillar', form: 'vine', share: 0.8, tall: [1.4, 5] }, { on: 'ruin', form: 'vine', share: 0.8, tall: [0.9, 3] },
      { on: 'wall', form: 'vine', share: 0.55, tall: [0.6, 1.6] }, { on: 'rock', form: 'vine', share: 0.3, tall: [0.6, 1.8] },
      { on: 'monolith', form: 'vine', share: 0.6, tall: [0.9, 3.4] }, // "low monolithic pillars"
    ],
    down: [{ form: 'threads', share: 0.7, many: 9, long: [0.6, 2.4] }],
  },
};
