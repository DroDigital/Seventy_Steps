/**
 * The Court at the Centre, planted (2027-01-02; docs/FLORA_OUTER.md): what stands about "that last amorphous blight of nethermost confusion which blasphemes and bubbles at the centre of all infinity", where
 * the gigantic ultimate gods "dance slowly, awkwardly, and absurdly" to "the muffled, maddening beating of vile drums and the thin, monotonous whine of accursed flutes". All of it is laid about him: the
 * growth in arms that turn round him, bare slag between one and the next, ankle-low where he is and higher the farther off; the seats of a court on rounds, broken; ribs and drums, burnt white on the side that
 * looks to him. Nothing stands before the hole in the sky, as one sees it from a road, a gate or a sign. Forms: render/planting/forms/court_centre.ts. Data only.
 */

import type { Group, Grown, Planting } from '../plantings';

const cinder = (share: number, high = 0.1): Grown => ({ form: 'cinder', share, tall: [0.05, high], thick: 0.8 });
const ash = (share: number, high = 0.5, thick = 0.5): Grown => ({ form: 'ash', share, tall: [0.16, high], thick });
const husk = (share: number, low = 0.3, high = 0.75, thick = 0.5): Grown => ({ form: 'husk', share, tall: [low, high], thick });
const wing = (share: number, low = 0.7, high = 1.35, thick = 0.95): Grown => ({ form: 'wing', share, tall: [low, high], thick });
const drum = (share: number, low = 0.24, high = 0.62, thick = 0.7): Grown => ({ form: 'drum', share, tall: [low, high], thick });
const treader = (share: number, low = 0.6, high = 1.15, thick = 0.9): Grown => ({ form: 'treader', share, tall: [low, high], thick });
const whip = (share: number, low = 1.1, high = 2, thick = 0.9): Grown => ({ form: 'whip', share, tall: [low, high], thick });
const open = (share: number): Grown => ({ form: '', share });

const WHIPS: Group = { form: 'whip', share: 1, tall: [1.9, 3], many: [3, 5, 7], spread: 0.95 };
const WINGS: Group = { form: 'wing', share: 1, tall: [1.3, 2.1], many: [3, 3, 5], spread: 1.1 };
const FLOWERS: Group = { form: 'bat_flower', share: 1, tall: [1.3, 2.1], many: [1, 3, 3], spread: 0.95 }; // (the sculpt: data/stands.ts)
const TREADERS: Group = { form: 'treader', share: 1, tall: [1.2, 1.9], many: [3, 5, 5], spread: 1 };

export const COURT_CENTRE: Planting = {
  region: 'court_centre',
  heart: { boss: 'azathoth', uneven: 16 },
  way: 'danced',
  sight: { at: -0.178, half: 0.26, low: 0.13 },
  bands: { floor: 25, drift: 25, rise: 0, one: true, swirl: { arms: 3, apart: 27 } },
  places: [
    { // the outer court: an arm of the whirl after another, each of one kind, and slag between them
      id: 'court', weight: 0.5, likes: {}, toward: true,
      floor: [open(0.19), cinder(0.15), ash(0.26), cinder(0.13), ash(0.06, 0.24, 0.8), cinder(0.07), open(0.14)],
      drifts: [open(0.22), treader(0.15), wing(0.28), open(0.04), whip(0.14), open(0.17)],
      runs: [
        [open(0.26), drum(0.1), wing(0.3, 0.8, 1.5), open(0.04), treader(0.1), open(0.2)],
        [open(0.24), treader(0.24, 0.6, 1.2), open(0.05), whip(0.22), open(0.25)],
        [open(0.24), husk(0.07, 0.24, 0.9, 0.42), whip(0.05, 0.9, 1.7), open(0.04), wing(0.16), husk(0.03, 0.2, 0.5, 0.4), drum(0.15), open(0.26)],
      ],
      tall: { share: 0.3, of: [{ ...WHIPS, share: 0.4 }, { ...WINGS, share: 0.14 }, { ...FLOWERS, share: 0.26 }, { ...TREADERS, share: 0.2 }] },
    },
    { // nearer: lower, as if it all had been told to kneel
      id: 'near', weight: 0.95, likes: { off: [150, 118] }, toward: true,
      floor: [open(0.26), cinder(0.2), ash(0.3, 0.3), cinder(0.12), open(0.12)],
      drifts: [open(0.34), treader(0.16, 0.4, 0.7), open(0.06), drum(0.18, 0.2, 0.42), open(0.26)],
      tall: { share: 0.14, of: [{ ...TREADERS, share: 1, tall: [0.9, 1.3] }] },
    },
    { // where he is: a crust that has cracked, and little of that
      id: 'heart', weight: 1.4, likes: { off: [84, 66] }, toward: true,
      floor: [open(0.3), cinder(0.3, 0.07), ash(0.14, 0.2), open(0.26)],
      drifts: [open(0.7), drum(0.12, 0.14, 0.26), open(0.18)],
    },
    { // at the foot of a seat, a rib or a drum
      id: 'wall', weight: 1.2, likes: { wall: [0.3, 0.6] }, toward: true,
      floor: [ash(0.5), cinder(0.5)],
      by: { of: 'wall', from: 1, to: 0.25 },
      runs: [
        [husk(0.2, 0.24, 0.8, 0.5), wing(0.1, 0.5, 1), husk(0.12, 0.2, 0.5, 0.5), open(0.58)],
        [open(0.3), wing(0.44, 0.6, 1.1), open(0.26)],
        [drum(0.4, 0.2, 0.46), open(0.6)],
      ],
    },
    { // the way: it is kept by drums, low, and behind them by what bows over them
      id: 'verge', weight: 1.3, likes: { road: [-1, 0, 4.6, 7] }, toward: true,
      floor: [cinder(0.46), ash(0.26, 0.34), cinder(0.08), open(0.2)],
      by: { of: 'road', from: 0.5, to: 6.6 },
      runs: [
        [open(0.4), drum(0.34, 0.2, 0.4), open(0.26)],
        [treader(0.34, 0.5, 0.9), open(0.3), wing(0.36, 0.6, 1)],
        [wing(0.4, 0.8, 1.4), open(0.2), whip(0.4, 1.1, 1.8)],
      ],
      tall: { share: 0.3, of: [{ ...WHIPS, share: 0.6 }, { ...FLOWERS, share: 0.4 }] },
    },
  ],
  glades: { // a ring that is danced: trodden bare, and they stand about it
    every: 54, share: 0.7, tries: 6, radius: [5, 8], slope: 0.2, deep: 1.7,
    floor: [cinder(0.5), open(0.5)],
    rim: [treader(0.66, 0.9, 1.5), open(0.1), wing(0.24, 0.9, 1.4)],
    hearts: [{ ...WHIPS, share: 0.5, tall: [2.3, 3.2], many: [3, 5] }, { ...TREADERS, share: 0.5, tall: [1.5, 2.1], many: [3] }],
  },
  companies: [
    { kind: 'monolith', form: 'rib', by: { about: 6, off: [16, 34] }, many: [3, 5, 7], set: 'bow', step: 3.8, tall: [6, 13], wide: 0.085, deep: 0.1, within: [0.5, 1.1], faces: 'heart' },
    { kind: 'monolith', form: 'tier', by: { about: 4, off: [18, 34] }, many: [2, 3], set: 'bow', step: 7.4, tall: [1.4, 3.6], wide: 0.9, deep: 0.33, within: [3.2, 3.7], faces: 'heart' },
    { kind: 'monolith', form: 'tier', by: { rounds: [66, 430, 19], share: 0.4 }, many: [1], set: 'rank', step: 7.4, tall: [0.8, 5.6], wide: 0.8, deep: 0.3, within: [3.2, 4.1], faces: 'heart' },
    { kind: 'monolith', form: 'tier', by: { per: 240 }, many: [2, 3, 4], set: 'bow', step: 7.4, tall: [1.6, 4.4], wide: 0.9, deep: 0.33, within: [3.2, 3.7], faces: 'heart' },
    { kind: 'monolith', form: 'rib', by: { roads: 24, off: [7, 32] }, many: [3, 5, 5, 7], set: 'bow', step: 3.6, tall: [5, 12], wide: 0.085, deep: 0.1, within: [0.5, 1], faces: 'heart' },
    { kind: 'monolith', form: 'rib', by: { per: 430 }, many: [3, 5, 7, 9], set: 'bow', step: 4, tall: [6, 15], wide: 0.085, deep: 0.1, within: [0.55, 1.2], faces: 'heart' },
    { kind: 'rock', form: 'drum', by: { roads: 26, off: [4.5, 11] }, many: [1, 2, 3, 4], set: 'heap', step: 3.7, tall: [1.2, 2.5], wide: 0.86, within: [1.1, 2] },
    { kind: 'rock', form: 'drum', by: { per: 430 }, many: [1, 2, 3, 5], set: 'heap', step: 4, tall: [1.3, 3], wide: 0.86, within: [1.2, 2.4] },
  ],
  solids: [
    { form: 'drum_growth', per: 330, many: [1, 2, 3], tall: [0.8, 1.4], likes: { off: [70, 100] } },
  ],
};
