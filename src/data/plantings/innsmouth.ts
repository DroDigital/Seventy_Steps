/**
 * Innsmouth, planted (2027-01-01; docs/FLORA.md, "Innsmouth's planting plan"): the "wide salt marshes, desolate and unpeopled" of The Shadow over Innsmouth, its "tidal creeks that wound far inland", its
 * "sand, sedge-grass, and stunted shrubbery", the "islets of higher and dryer scrub-grown land", the "dead stumps", the "barren gardens" and "weed-grown doorsteps" of the town. One family: what the tides have
 * laid, what the wind off the sea has combed, and the rags they leave. Their forms: render/planting/forms/innsmouth.ts. Data only.
 */

import type { Group, Grown, Planting } from '../plantings';

const hay = (share: number, low = 0.14, high = 0.27): Grown => ({ form: 'salthay', share, tall: [low, high] });
const rush = (share: number, high = 0.42): Grown => ({ form: 'blackrush', share, tall: [0.24, high] });
const glass = (share: number): Grown => ({ form: 'glasswort', share, tall: [0.105, 0.18] });
const wrack = (share: number, high = 0.16): Grown => ({ form: 'wrack', share, tall: [0.095, high] });
const statice = (share: number, thick = 0.5): Grown => ({ form: 'statice', share, tall: [0.28, 0.48], thick });
const wormwood = (share: number): Grown => ({ form: 'wormwood', share, tall: [0.18, 0.36] });
const cord = (share: number, high = 1.1): Grown => ({ form: 'cordgrass', share, tall: [0.6, high] });
const reed = (share: number, high = 2.4, thick = 0.62): Grown => ({ form: 'reed', share, tall: [1.3, high], thick });
const marram = (share: number, high = 1.05): Grown => ({ form: 'marram', share, tall: [0.42, high], thick: 0.86 });
const open = (share: number): Grown => ({ form: '', share });

const BAYBERRIES: Group = { form: 'bayberry', share: 1, tall: [1, 2.1], many: [3, 5, 7], spread: 1.45 };
const PLUMS: Group = { form: 'beachplum', share: 1, tall: [1.3, 2.7], many: [3, 5, 1], spread: 1.7 };
const DROWNED: Group = { form: 'drowned', share: 1, tall: [2.3, 4.6], many: [1, 3, 2], spread: 2.3 };
const REEDS: Group = { form: 'reed', share: 1, tall: [2, 3.4], many: [7, 9, 11], spread: 1.25 };
const DOCKS: Group = { form: 'dock', share: 1, tall: [0.75, 1.2], many: [3, 5], spread: 0.6 };
const HEAPS: Group = { form: 'bindheap', share: 1, tall: [0.4, 0.8], many: [1, 3], spread: 1.3 };

export const INNSMOUTH: Planting = {
  region: 'innsmouth',
  bands: { floor: 30, drift: 40, rise: 0.3 },
  combed: { to: 1.25, wander: 1.1 }, // (the wind is off the sea, always: data/fogs.ts)
  places: [
    { // the level marsh: blond hay in its whorls, with dark swards of rush in it and red pans
      id: 'marsh', weight: 0.5, likes: {},
      floor: [hay(0.5), rush(0.2), hay(0.12, 0.12, 0.2), glass(0.18)],
      drifts: [open(0.26), statice(0.2, 0.42), open(0.24), cord(0.1, 0.9), reed(0.12, 3, 0.66), open(0.08)],
      tall: { share: 0.3, gathered: 48, of: [{ ...REEDS, share: 0.5 }, { ...DROWNED, share: 0.38 }, { ...DOCKS, share: 0.12 }] },
    },
    { // "islets of higher and dryer scrub-grown land"
      id: 'islet', weight: 1.05, likes: { hollow: [0.1, -0.2] },
      floor: [hay(0.34, 0.16, 0.3), wormwood(0.26), hay(0.4, 0.14, 0.24)],
      drifts: [marram(0.44), open(0.2), marram(0.2, 0.8), open(0.16)],
      tall: { share: 0.74, of: [{ ...BAYBERRIES, share: 0.52 }, { ...PLUMS, share: 0.38 }, { ...DROWNED, share: 0.1 }] },
    },
    { // the sand that has blown in, and what holds it
      id: 'dune', weight: 1.2, likes: { high: [5.9, 6.7] },
      floor: [open(0.22), wormwood(0.3), hay(0.3, 0.14, 0.22), open(0.18)],
      drifts: [marram(0.6), open(0.14), marram(0.2, 0.8), open(0.06)],
      tall: { share: 0.56, of: [{ ...BAYBERRIES, share: 0.56 }, { ...PLUMS, share: 0.44 }] },
    },
    { // where the water stands longest: nothing but glasswort, and the mud
      id: 'pan', weight: 1.1, likes: { hollow: [0.14, 0.34] },
      floor: [glass(0.56), open(0.2), glass(0.24)],
      drifts: [open(0.7), statice(0.3, 0.3)],
    },
    { // the lines the tides have left, one over another
      id: 'tideline', weight: 1.34, likes: { high: [4.32, 4.35, 4.39, 4.42] },
      floor: [wrack(1)],
    },
    { id: 'springtide', weight: 1.34, likes: { high: [5, 5.03, 5.07, 5.1] }, floor: [wrack(1, 0.18)] },
    { // "tidal creeks that wound far inland": the mud of one, and what stands along it
      id: 'creek', weight: 1.55, likes: { creek: [10.5, 8] },
      floor: [glass(0.3), hay(0.4, 0.14, 0.24), rush(0.3)],
      by: { of: 'creek', from: 2.2, to: 9.5 },
      runs: [
        [cord(0.24, 1), reed(0.62, 2.6), cord(0.14, 0.9)],
        [cord(0.5, 0.95), open(0.5)],
        [cord(0.2, 0.9), open(0.08), reed(0.5, 2.3), open(0.22)],
        [open(0.36), statice(0.4, 0.5), open(0.24)],
      ],
    },
    { id: 'bed', weight: 2.1, likes: { creek: [2.7, 2] }, floor: [open(0.72), wrack(0.1, 0.1), open(0.18)] },
    { // "weed-grown doorsteps", "barren gardens"
      id: 'wall', weight: 1.7, likes: { wall: [0.3, 0.62] },
      floor: [hay(0.3, 0.14, 0.26), rush(0.18, 0.36), wrack(0.14), wormwood(0.18), glass(0.2)],
      by: { of: 'wall', from: 1, to: 0.2 },
      runs: [
        [{ form: 'bindheap', share: 0.5, tall: [0.3, 0.62], thick: 0.5 }, open(0.5)],
        [{ form: 'dock', share: 0.5, tall: [0.6, 1.05], thick: 0.5 }, open(0.5)],
        [open(0.3), marram(0.7, 0.8)],
      ],
    },
    { // along a road the weed is thrown out by the spring tides, and the reed comes up to it
      id: 'verge', weight: 1.9, likes: { road: [-1, 0, 4.6, 6.6] },
      floor: [hay(0.34, 0.12, 0.22), rush(0.2, 0.34), wrack(0.16), glass(0.18), hay(0.12)],
      by: { of: 'road', from: 0.6, to: 6.4 },
      runs: [
        [open(0.3), statice(0.3), cord(0.4, 0.95)],
        [open(0.36), marram(0.64, 0.9)],
        [open(0.34), reed(0.66, 2.6, 0.8)],
        [open(0.2), { form: 'bindheap', share: 0.4, tall: [0.3, 0.55], thick: 0.5 }, { form: 'dock', share: 0.4, tall: [0.6, 1], thick: 0.5 }],
      ],
      tall: { share: 0.3, gathered: 30, of: [{ ...BAYBERRIES, share: 0.56 }, { ...HEAPS, share: 0.26 }, { ...DOCKS, share: 0.18 }] },
    },
  ],
  glades: { // a pan that the salt has killed, and the one tree it killed there
    every: 50, share: 0.7, radius: [4.5, 7.5], slope: 0.25,
    floor: [glass(0.5), open(0.3), wrack(0.2, 0.1)],
    rim: [rush(0.3, 0.46), statice(0.3, 0.8), cord(0.4, 1)],
    deep: 2.8,
    hearts: [{ ...DROWNED, share: 0.7 }, { ...PLUMS, share: 0.3, many: [1] }],
  },
  groves: [
    { groves: 0, lone: 0, radius: [1, 1], apart: 5, avenue: { off: 4.4, every: 12 }, kinds: [{ kind: 'tree', form: 'dead', weight: 1, tall: [5, 8.5], stout: 1.1 }] }, // set along the causeways once, to hold them, and dead there
    { // the cedars that stood here before the salt came in: dead on their feet, close as they grew
      groves: 170, lone: 190, radius: [9, 19], apart: 3.3,
      kinds: [{ kind: 'pine', form: 'snag', weight: 0.8, tall: [4.5, 10], stout: 0.8 }, { kind: 'tree', form: 'dead', weight: 0.2, tall: [4, 7.5] }],
    },
    { groves: 60, lone: 70, radius: [7, 13], apart: 3.8, kinds: [{ kind: 'pine', form: 'windswept', weight: 1, tall: [4.5, 8.5] }] }, // and what the wind has bent and not killed
  ],
  solids: [{ form: 'wrack_cedar', per: 90, tall: [1.7, 2.9], likes: { slope: [-1, 0, 0.3, 0.5] } }],
  climbs: {
    up: [
      { on: 'rock', form: 'rockweed', share: 0.7, tall: [0.4, 1.3] },
      { on: 'ruin', form: 'rockweed', share: 0.7, tall: [0.6, 1.5] },
      { on: 'pillar', form: 'rockweed', share: 0.7, tall: [0.8, 1.8] },
      { on: 'wall', form: 'bindweed', share: 0.6, tall: [0.5, 1.2] },
      { on: 'house', form: 'bindweed', share: 0.55, tall: [1.4, 4] },
      { on: 'tree', form: 'rockweed', share: 0.5, tall: [0.6, 1.4] },
    ],
    down: [{ form: 'rags', share: 0.6, many: 7, long: [0.4, 1.3] }],
  },
};
