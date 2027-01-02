/**
 * The Pale Lattice, planted (2027-01-02; docs/FLORA_OUTER.md): time has stopped there, in the middle of a gust. Everything that grows is bent one way and is still; leaves that were let go hang in the air beside their tree; a bed holds
 * the same plant at every hour of its life. It grows by sixes, as the ground is laid: moss that is paving, lichen along the sides of cells; in long drifts down the gust, with the bare paving between them. Over it its
 * masses: cliffs of columns, pillars stopped in their fall, a prism that burst and has not come down. Data only.
 */

import type { Group, Grown, Planting } from '../plantings';

/** Where that gust went (a yaw): every plant leans so, and every pillar fell so. */
export const GUST = 0.9;

const moss = (share: number, low = 0.1, high = 0.26, thick = 0.5): Grown => ({ form: 'moss', share, tall: [low, high], thick });
const combs = (share: number, low = 0.22, high = 0.46, thick = 0.5): Grown => ({ form: 'combs', share, tall: [low, high], thick });
const grass = (share: number, low = 0.35, high = 0.8, thick = 0.9): Grown => ({ form: 'grass', share, tall: [low, high], thick });
const plates = (share: number, low = 0.8, high = 1.5, thick = 0.75): Grown => ({ form: 'plates', share, tall: [low, high], thick });
const clock = (share: number, low = 0.7, high = 1.5, thick = 0.75): Grown => ({ form: 'clock', share, tall: [low, high], thick });
const hours = (share: number, low = 0.55, high = 0.95, thick = 0.85): Grown => ({ form: 'hours', share, tall: [low, high], thick });
const paving = (share: number): Grown => ({ form: '', share });

const FLIGHT: Group = { form: 'flight', share: 1, tall: [2.8, 5], many: [1, 3, 3], spread: 3 };
const GREAT: Group = { form: 'clock', share: 1, tall: [2, 3.6], many: [3, 5, 7], spread: 1.5 };
const THICKET: Group = { form: 'plates', share: 1, tall: [1.7, 2.9], many: [3, 3, 5], spread: 1.4 };

export const PALE_LATTICE: Planting = {
  region: 'pale_lattice',
  way: 'stilled',
  lamp: { hue: [0.7, 0.85], share: 0.8 }, // (chalk, bone and glass: as pale as the floor they lie on, and as warm beside a flame)
  combed: { to: GUST, wander: 0.35 },
  bands: { floor: 19, drift: 26, rise: 0.5 },
  places: [
    { // the paving, and the drifts of it that are alive
      id: 'paving', weight: 0.5, likes: {},
      floor: [paving(0.44), moss(0.22, 0.12, 0.28), combs(0.12), paving(0.1), grass(0.12, 0.16, 0.34)],
      drifts: [paving(0.3), grass(0.26), hours(0.16), paving(0.08), clock(0.12), plates(0.08)],
      tall: { share: 0.44, of: [{ ...FLIGHT, share: 0.5 }, { ...GREAT, share: 0.28 }, { ...THICKET, share: 0.22 }] },
    },
    { // round the foot of what is built: combs on moss, and the plates over them
      id: 'foot', weight: 1.3, likes: { wall: [0.1, 0.5] },
      floor: [moss(0.48, 0.14, 0.34, 0.6), combs(0.34, 0.26, 0.6, 0.55), paving(0.18)],
      drifts: [plates(0.34), combs(0.22, 0.4, 0.75, 0.6), grass(0.24), clock(0.2)],
      tall: { share: 0.3, of: [{ ...THICKET, share: 0.6 }, { ...GREAT, share: 0.4 }] },
    },
    { // the road: moss for its kerb, then beds of the hours, then the clocks over them
      id: 'verge', weight: 1.5, likes: { road: [-1, 0, 5.5, 8] },
      floor: [paving(0.5), moss(0.27, 0.1, 0.22, 0.5), combs(0.23, 0.18, 0.34)],
      by: { of: 'road', from: 0.5, to: 7 },
      runs: [
        [paving(0.22), hours(0.4, 0.5, 0.9, 1), grass(0.38, 0.3, 0.6, 1)],
        [paving(0.2), clock(0.34, 0.8, 1.5, 0.9), plates(0.24, 0.9, 1.5), hours(0.22)],
        [paving(0.2), grass(0.44, 0.5, 1, 1), clock(0.36, 1, 1.9)],
      ],
      tall: { share: 0.55, of: [{ ...FLIGHT, share: 0.5, tall: [2.6, 4.4] }, { ...GREAT, share: 0.5, tall: [1.8, 3.1] }] },
    },
  ],
  glades: { // the hours: a ring of them about a bare middle, and in that one clock as tall as a house's door
    every: 60, share: 0.85, tries: 6, radius: [6, 9], slope: 0.2, deep: 3.5,
    floor: [paving(1)],
    rings: [
      { wide: 0.2, floor: [moss(1, 0.1, 0.22, 0.75)] },
      { wide: 0.34, floor: [paving(1)] },
      { wide: 0.3, floor: [moss(1, 0.08, 0.18, 0.7)], stand: [hours(1, 0.85, 1.25, 1)] },
      { wide: 0.16, floor: [combs(1, 0.3, 0.55, 1)] },
    ],
    rim: [grass(0.6, 0.6, 1, 1), plates(0.4, 1, 1.7, 1)],
    hearts: [{ form: 'clock', share: 1, tall: [2.2, 3.2], many: [1], spread: 0.3 }],
  },
  masses: [
    { form: 'cliff', per: 0, size: [0.85, 1.25], apart: 26, road: { every: 50, off: [9, 20] } },
    { form: 'burst', per: 40, size: [0.85, 1.35], apart: 24, road: { every: 88, off: [7.5, 15] } },
    { form: 'felled', per: 22, size: [0.9, 1.25], apart: 34, road: { every: 200, off: [9, 20] }, turn: { at: GUST, wander: 0.2 } },
    { form: 'gate', per: 20, size: [0.9, 1.4], apart: 30, road: { every: 210, off: [10, 22] } },
    { form: 'cliff', per: 110, size: [1, 1.8], apart: 30 },
    { form: 'steps', per: 100, size: [0.7, 1.25], apart: 20 },
  ],
  solids: [{ form: 'prism_foot', per: 190, many: [1, 1, 3], tall: [1, 2], likes: {} }],
  climbs: {
    up: [
      { on: 'pillar', form: 'lichen', share: 0.7, tall: [0.8, 3] }, { on: 'ruin', form: 'lichen', share: 0.7, tall: [0.6, 2.2] },
      { on: 'monolith', form: 'lichen', share: 0.6, tall: [0.8, 2.6] }, { on: 'rock', form: 'lichen', share: 0.4, tall: [0.5, 1.4] },
    ],
    down: [],
  },
};
