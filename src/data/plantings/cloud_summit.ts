/**
 * The Cloud Summit, planted (2027-01-02; docs/FLORA_OUTER.md): the last land there is under the sky, and everything on it falls upward: "I am falling into the sky!" What grows is what grows on the highest mountains of the
 * earth, cushions and felt, and its hair, its tassels and its catkins hang into the sky. It stands in drifts along the slopes with the snow between, about the feet of the crags, and in crowds about the rings that were danced
 * clear. Over it the land's masses: broken ridges whose tops have come loose, ships of cloud, cairns, ice. Data only.
 */

import type { Group, Grown, Planting } from '../plantings';

// Cushions of three hands, each in beds of its own: a mat is highest in its middle, and goes out through low ones that sink into the ground, with snow over the last of them.
const cushion = (share: number, high = 0.32, thick = 0.8): Grown => ({ form: 'cushion', share, tall: [0.03, high], thick });
const moss = (share: number, high = 0.2, thick = 0.85): Grown => ({ form: 'moss', share, tall: [0.03, high], thick });
const rosettes = (share: number, high = 0.36, thick = 0.75): Grown => ({ form: 'rosettes', share, tall: [0.04, high], thick });
const drifted = (share: number, high = 0.24, thick = 0.42): Grown => ({ form: 'drifted', share, tall: [0.03, high], thick });
const grass = (share: number, low = 0.3, high = 0.72, thick = 0.9): Grown => ({ form: 'grass', share, tall: [low, high], thick });
const silver = (share: number, low = 0.3, high = 0.6, thick = 0.8): Grown => ({ form: 'silver', share, tall: [low, high], thick });
const lotus = (share: number, low = 0.45, high = 0.8, thick = 0.8): Grown => ({ form: 'lotus', share, tall: [low, high], thick });
const catkins = (share: number, low = 0.9, high = 1.7, thick = 0.8): Grown => ({ form: 'catkins', share, tall: [low, high], thick });
const tassel = (share: number, low = 0.55, high = 1.6, thick = 0.75): Grown => ({ form: 'tassel', share, tall: [low, high], thick });
const felts = (share: number, low = 0.3, high = 0.6, thick = 0.75): Grown => ({ form: 'felts', share, tall: [low, high], thick });
const spikes = (share: number, low = 0.25, high = 0.8, thick = 0.7): Grown => ({ form: 'spikes', share, tall: [low, high], thick });
const snow = (share: number): Grown => ({ form: '', share });

const GROUNDSEL: Group = { form: 'groundsel', share: 1, tall: [2.2, 4.6], many: [3, 3, 5, 7], spread: 1.9 };
const STREAMERS: Group = { form: 'catkins', share: 1, tall: [1.7, 2.6], many: [3, 5], spread: 1.3 };
const FLAMES: Group = { form: 'tassel', share: 1, tall: [1.6, 2.3], many: [3, 5, 7], spread: 0.9 };

export const CLOUD_SUMMIT: Planting = {
  region: 'cloud_summit',
  way: 'rising',
  bands: { floor: 17, drift: 23, rise: 0.5 },
  places: [
    { // the open snow: cushions in it as stones lie in a stream, and the gold grass in long drifts, drawn up
      id: 'snow', weight: 0.5, likes: {},
      floor: [snow(0.28), drifted(0.07), moss(0.13), cushion(0.09), snow(0.2), grass(0.14, 0.14, 0.34, 0.8), drifted(0.05), felts(0.04, 0.14, 0.3)],
      drifts: [snow(0.26), grass(0.24), tassel(0.14), snow(0.1), silver(0.12), lotus(0.1), catkins(0.1)],
      tall: { share: 0.34, of: [{ ...GROUNDSEL, share: 0.46 }, { ...STREAMERS, share: 0.3 }, { ...FLAMES, share: 0.24 }] },
    },
    { // a slope: all of it grass, and the flames in it
      id: 'slope', weight: 0.9, likes: { slope: [0.16, 0.34] },
      floor: [snow(0.26), grass(0.28, 0.16, 0.4, 0.9), rosettes(0.13), drifted(0.07), snow(0.2), moss(0.06)],
      drifts: [grass(0.4, 0.4, 0.9), snow(0.14), tassel(0.24), catkins(0.12), snow(0.1)],
      tall: { share: 0.3, of: [{ ...FLAMES, share: 0.4 }, { ...GROUNDSEL, share: 0.6 }] },
    },
    { // in the lee of what stands: the cushions close up, and ice comes up between them
      id: 'foot', weight: 1.3, likes: { wall: [0.1, 0.5] },
      floor: [snow(0.24), drifted(0.07), rosettes(0.15, 0.42, 0.9), felts(0.14, 0.2, 0.4), snow(0.2), spikes(0.12, 0.12, 0.4), cushion(0.08, 0.4, 0.9)],
      drifts: [spikes(0.24, 0.5, 1.4, 0.7), lotus(0.26), silver(0.2), catkins(0.3)],
      tall: { share: 0.4, of: [{ ...GROUNDSEL, share: 0.5 }, { ...STREAMERS, share: 0.5 }] },
    },
    { // the road: cushions for its kerb, and behind them the tassels on both sides, as people stand with torches
      id: 'verge', weight: 1.5, likes: { road: [-1, 0, 5.5, 8] },
      floor: [snow(0.26), moss(0.12), cushion(0.1, 0.26), drifted(0.06), snow(0.2), felts(0.12, 0.14, 0.3), grass(0.14, 0.12, 0.26)],
      by: { of: 'road', from: 0.5, to: 7 },
      runs: [
        [snow(0.18), silver(0.26, 0.24, 0.5), tassel(0.36, 0.8, 1.6, 1), grass(0.2)],
        [snow(0.18), lotus(0.34, 0.4, 0.75, 0.9), catkins(0.3, 1, 1.9), snow(0.18)],
        [snow(0.24), grass(0.4, 0.3, 0.8, 1), tassel(0.36, 1, 1.7, 1)],
      ],
      tall: { share: 0.3, of: [{ ...GROUNDSEL, share: 0.7, tall: [2, 3.6] }, { ...FLAMES, share: 0.3 }] },
    },
  ],
  glades: { // where they danced: trodden clear, a lotus or two that came up after, and the crowd that stands about it
    every: 64, share: 0.8, tries: 6, radius: [6.5, 10], slope: 0.16, deep: 4,
    floor: [snow(1)],
    rings: [
      { wide: 0.16, floor: [drifted(0.5, 0.2, 0.6), moss(0.5, 0.2, 0.7)] },
      { wide: 0.56, floor: [snow(1)] },
      { wide: 0.1, floor: [drifted(0.4, 0.24, 0.8), cushion(0.6, 0.26, 0.9)] },
      { wide: 0.18, floor: [rosettes(0.5, 0.34, 0.9), snow(0.2), cushion(0.3, 0.3, 0.9)], stand: [silver(0.5, 0.3, 0.55, 1), lotus(0.5, 0.4, 0.7, 1)] },
    ],
    rim: [tassel(0.5, 1.1, 1.9, 1), catkins(0.5, 1.2, 2.1, 1)],
    hearts: [{ form: 'lotus', share: 1, tall: [0.7, 1], many: [3, 5], spread: 0.6 }],
  },
  masses: [
    { form: 'needles', per: 0, size: [0.66, 1.1], apart: 26, road: { every: 44, off: [8, 22] } },
    { form: 'cairns', per: 60, size: [0.9, 1.6], apart: 15, road: { every: 34, off: [3.2, 5.5] } },
    { form: 'ship', per: 34, size: [0.95, 1.4], apart: 30, road: { every: 170, off: [10, 19] }, likes: { slope: [0.3, 0.12] } },
    { form: 'stair', per: 26, size: [0.85, 1.25], apart: 30, road: { every: 190, off: [7, 17] } },
    { form: 'ridge', per: 90, size: [0.85, 1.5], apart: 32 },
    { form: 'needles', per: 90, size: [0.8, 1.4], apart: 24 },
    { form: 'ices', per: 120, size: [0.7, 1.35], apart: 14 },
  ],
  solids: [{ form: 'sky_lobelia', per: 185, many: [1, 1, 3], tall: [2, 3.6], likes: { slope: [0.5, 0.2] } }],
  climbs: {
    up: [
      { on: 'pillar', form: 'beard', share: 0.8, tall: [1, 4] }, { on: 'ruin', form: 'beard', share: 0.8, tall: [0.8, 2.6] },
      { on: 'monolith', form: 'beard', share: 0.7, tall: [0.8, 3] }, { on: 'rock', form: 'beard', share: 0.45, tall: [0.6, 1.6] },
    ],
    down: [],
  },
  sheds: { form: 'tassel', colours: [[0.95, 0.92, 0.82], [0.9, 0.8, 0.56], [0.86, 0.9, 0.94]], rate: 0.35, up: 0.6 },
};
