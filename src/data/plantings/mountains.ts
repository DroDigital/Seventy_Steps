/**
 * The plateau beyond the Mountains of Madness, planted with what is not alive (2027-01-02; docs/FLORA.md, "The Mountains' planting plan"): sastrugi in ranks over all the white, and the white kept wide; rime
 * on whatever stands, black ice and flowers of frost in the hollows, hoods of old snow and the black "regular sections of cubes" on the steeps, fan-palms of stone; and here and there a grave. One wind has
 * made all of it, and all of it points the same way. Data only.
 */

import type { Group, Grown, Planting } from '../plantings';

const g = (form: string, share: number, tall: readonly [number, number], thick?: number): Grown => ({ form, share, tall, ...(thick === undefined ? {} : { thick }) });
const snow = (share: number): Grown => ({ form: '', share });
const ridges = (share: number, high = 0.34, thick = 0.24): Grown => g('sastruga', share, [0.12, high], thick);
const hoar = (share: number, high = 0.24, thick = 0.5): Grown => g('hoar', share, [0.07, high], thick);
const flowers = (share: number, thick = 0.7): Grown => g('frostflower', share, [0.06, 0.12], thick);
const rime = (share: number, high = 0.8, thick = 0.4): Grown => g('feathers', share, [0.28, high], thick);
const ice = (share: number, thick = 0.9): Grown => g('glaze', share, [0.03, 0.045], thick);

/** Where the wind goes to (data/fogs.ts blows the snow the same way). */
const WIND = 1.26;
/** And how what was sculpted with its ice on one side of it has to stand, for that side to look into it. */
const INTO = 2.83;

const FANGS: Group = { form: 'fang', share: 1, tall: [0.9, 2.5], many: [1, 3, 3, 5], spread: 1.1 };
/** Rimed stones as they stand by a way: a big one and the lesser about it, and then nothing but snow as far as the next. */
const RIMED: Group = { form: 'feathers', share: 1, tall: [0.42, 1.05], many: [3, 4, 5, 6], spread: 0.95 };
const PALMS: Group = { form: 'stonepalm', share: 1, tall: [1.9, 4.4], many: [1, 3, 3, 5], spread: 2.2 };

export const MOUNTAINS: Planting = {
  region: 'mountains',
  bands: { floor: 34, drift: 34, rise: 0.19, one: true },
  lamp: { hue: [0.5, 0.66], share: 0.92 }, // (frost and bare stone: what shines on the snow shines on them)
  combed: { to: WIND, wander: 0.5 },
  places: [
    { // the white, which is to stay wide: ranks of sastrugi with a fur of hoar in their lee, and between one field of them and the next the snow as it fell
      id: 'plain', weight: 0.5, likes: {},
      floor: [snow(0.34), hoar(0.18, 0.2, 0.85), snow(0.28), hoar(0.2, 0.26, 0.9)],
      drifts: [ridges(0.42, 0.42, 0.3), snow(0.12), ridges(0.34, 0.3, 0.3), snow(0.12)],
      tall: { share: 0.1, of: [{ ...FANGS, share: 0.7 }, { ...PALMS, share: 0.3 }] },
    },
    { // where no wind comes: ice that is black because it is new, and on it in the still of the night the flowers of frost
      id: 'hollows', weight: 0.98, likes: { hollow: [0.2, 0.44], slope: [0.34, 0.2] },
      floor: [ice(0.2), flowers(0.3, 0.8), ice(0.16, 0.8), flowers(0.16, 0.5), hoar(0.18, 0.3, 0.8)],
      drifts: [snow(0.5), g('slab', 0.14, [0.24, 0.5], 0.2), snow(0.2), rime(0.16, 0.5, 0.2)],
      tall: { share: 0.3, of: [PALMS] },
    },
    { // by the open water: what the cold has made over it, broken and made again
      id: 'brims', weight: 1.5, likes: { over: [0.02, 0.1, 0.7, 1.3] },
      floor: [ice(0.34), flowers(0.34, 0.8), ice(0.32)],
      drifts: [g('slab', 0.4, [0.26, 0.85], 0.42), snow(0.24), g('slab', 0.2, [0.2, 0.5], 0.3), snow(0.16)],
    },
    { // "regular sections of cubes clinging to highest peaks", and under them the black rock on edge
      id: 'steeps', weight: 1.0, likes: { slope: [0.3, 0.5] },
      floor: [snow(0.44), hoar(0.34, 0.26, 0.85), snow(0.22)],
      drifts: [g('cubes', 0.2, [0.3, 1.05], 0.15), snow(0.3), rime(0.14, 0.7, 0.3), snow(0.18), g('hood', 0.18, [0.4, 1.0], 0.55)],
      tall: { share: 0.5, of: [FANGS] },
    },
    { // the heights, which the sun of a day six months long has cut into hoods, all bowed down the wind
      id: 'heads', weight: 1.02, likes: { high: [20, 26], slope: [0.5, 0.34] },
      floor: [snow(0.5), hoar(0.3, 0.2, 0.5), snow(0.2)],
      drifts: [g('hood', 0.4, [0.5, 1.15], 0.62), snow(0.18), ridges(0.22, 0.36), snow(0.2)],
      tall: { share: 0.34, of: [FANGS] },
    },
    { // whatever stands has rime at its foot toward the wind; and toward nothing, the last that lives here: lichen, grey and ochre
      id: 'rocks', weight: 2.2, likes: { wall: [0.44, 0.74] },
      floor: [g('lichen', 0.26, [0.05, 0.08], 0.26), hoar(0.32, 0.3, 0.75), snow(0.28), g('splinters', 0.14, [0.04, 0.07], 0.1)],
      by: { of: 'wall', from: 1, to: 0.1 },
      runs: [
        [rime(0.6, 1.0, 0.56), snow(0.4)],
        [rime(0.34, 0.7, 0.5), g('cubes', 0.3, [0.24, 0.6], 0.2), snow(0.36)],
        [ridges(0.5, 0.36, 0.4), rime(0.3, 0.6, 0.3), snow(0.2)],
      ],
    },
    { // the trodden way, kept open between two banks
      id: 'verge', weight: 2.4, likes: { road: [-0.5, 0.2, 3.4, 4.8] },
      floor: [snow(0.26), hoar(0.48, 0.26, 0.9), snow(0.26)],
      by: { of: 'road', from: 0.4, to: 4.6 },
      runs: [
        [snow(0.12), ridges(0.5, 0.36, 0.5), snow(0.38)],
        [snow(0.4), ridges(0.6, 0.4, 0.4)],
        [snow(0.12), ridges(0.44, 0.34, 0.5), g('hood', 0.44, [0.4, 0.9], 0.5)],
      ],
      tall: { share: 0.46, of: [{ ...RIMED, share: 0.7 }, { ...FANGS, share: 0.3 }] },
    },
  ],
  glades: { // "their vertically inhumed dead with five-pointed inscribed mounds": five ways in, and nothing in the ring about it out of its place
    every: 70, share: 0.9, tries: 12, radius: [6, 8.4], slope: 0.17, deep: 1.7,
    floor: [snow(1)],
    ways: 5,
    rings: [
      { wide: 0.36, floor: [snow(1)] },
      { wide: 0.22, floor: [flowers(1, 0.9)] },
      { wide: 0.2, floor: [hoar(1, 0.3, 0.8)], stand: [rime(1, 0.6, 0.3)] },
      { wide: 0.22, floor: [flowers(1, 0.7)] },
    ],
    rim: [g('hood', 1, [0.5, 1.05], 0.6)],
    hearts: [{ form: 'starmound', share: 1, tall: [0.5, 0.72], many: [1], spread: 1 }],
  },
  solids: [
    { form: 'rime_crag', per: 620, many: [1, 2, 3], tall: [1.3, 3.8], likes: { slope: [0.66, 0.4] }, turn: { at: INTO, wander: 0.6 }, avenue: { off: 4.4, every: 15, left: 0.62 } },
    { form: 'rime_crag', per: 340, many: [4, 5, 7], tall: [3.4, 8.5], likes: { slope: [0.62, 0.36] }, turn: { at: INTO, wander: 0.6 } }, // "vast silent pinnacles whose ranks shot up like a wall"
  ],
  climbs: {
    up: [
      { on: 'pillar', form: 'rimecoat', share: 0.9, tall: [1, 4] }, { on: 'ruin', form: 'rimecoat', share: 0.8, tall: [0.8, 3] }, { on: 'wall', form: 'rimecoat', share: 0.7, tall: [0.6, 2.2] },
      { on: 'rock', form: 'rimecoat', share: 0.46, tall: [0.5, 2] }, { on: 'monolith', form: 'rimecoat', share: 0.66, tall: [0.9, 3.4] }, { on: 'obelisk', form: 'rimecoat', share: 0.8, tall: [1, 4] },
      { on: 'rock', form: 'lichencoat', share: 0.3, tall: [0.5, 1.5] }, { on: 'monolith', form: 'lichencoat', share: 0.34, tall: [0.8, 2.4] }, { on: 'ruin', form: 'lichencoat', share: 0.3, tall: [0.6, 1.8] },
    ],
    down: [],
  },
};
