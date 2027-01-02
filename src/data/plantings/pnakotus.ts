/**
 * Pnakotus, planted (2027-01-02; docs/FLORA.md, "Pnakotus's planting plan"): the Great Sandy Desert over the Great Race's city, and the city's own ground plan told by what grows on it. Spinifex in the rings it
 * grows in, hay in the swales, black oaks in lone stands; and across all of that, straight, the pale flowers of paper over each buried wall ("blooming in geometrical beds"), the trunks of stone along what was a
 * street. Data only.
 */

import type { Group, Grown, Planting } from '../plantings';

const g = (form: string, share: number, tall: readonly [number, number], thick?: number): Grown => ({ form, share, tall, ...(thick === undefined ? {} : { thick }) });
const sand = (share: number): Grown => ({ form: '', share });
const wisps = (share: number, thick = 0.3): Grown => g('strawgrass', share, [0.14, 0.3], thick);
const hay = (share: number, high = 0.72, thick = 0.9): Grown => g('strawgrass', share, [0.34, high], thick);
const hummocks = (share: number, high = 0.58, thick = 0.34): Grown => g('spinifex', share, [0.26, high], thick);
const salt = (share: number, high = 0.85, thick = 0.5): Grown => g('saltbush', share, [0.34, high], thick);
const paper = (share: number, thick = 0.9): Grown => g('everlasting', share, [0.13, 0.25], thick);
const stones = (share: number, thick = 0.3): Grown => g('gibbers', share, [0.05, 0.08], thick);

const RINGS: Group = { form: 'rings', share: 1, tall: [0.42, 0.72], many: [1], spread: 1 };
const GRASSTREES: Group = { form: 'grasstree', share: 1, tall: [1.6, 3.4], many: [1, 3, 5, 6], spread: 1.6 };
const POLES: Group = { form: 'oakpole', share: 1, tall: [1.9, 4.2], many: [2, 3, 5], spread: 1.1 };
const PEAS: Group = { form: 'bloodpea', share: 1, tall: [0.28, 0.4], many: [1, 2, 3], spread: 0.7 }; // (by ones and threes: strewn as a floor it was a red ribbon round every stone)
const MULGA: Group = { form: 'mulga', share: 1, tall: [1.5, 2.9], many: [1, 1, 3], spread: 2.2 };

export const PNAKOTUS: Planting = {
  region: 'pnakotus',
  bands: { floor: 30, drift: 30, rise: 0.7, one: true },
  combed: { to: 2.2, wander: 1.1 },
  traces: { turn: 0.5, block: 33, street: 8, shown: 0.8 },
  places: [
    { // the level sand: a field of hummocks, a street of black stones where the wind has taken the sand away, and bare red sand, ribbed; a swale of hay with silver bushes down it, hummocks by themselves, and
      // sand again: each some tens of metres broad, and every third of them empty, for it is a desert (2027-01-02: all of it was one straw, and none of what lies in it could be told from the rest)
      id: 'sands', weight: 0.5, likes: {}, floor: [],
      beds: [
        {
          floor: [sand(0.34), wisps(0.4, 0.66), paper(0.04, 0.8), sand(0.22)],
          stand: [sand(0.2), hummocks(0.32, 0.62, 0.52), hay(0.28, 0.66), sand(0.2)],
        },
        {
          floor: [sand(0.1), stones(0.76, 0.44), sand(0.14)],
          stand: [sand(0.56), hummocks(0.2, 0.4, 0.34), sand(0.24)],
        },
        { floor: [sand(0.8), wisps(0.1, 0.24), sand(0.1)], stand: [sand(0.5), hummocks(0.24, 0.6, 0.3), sand(0.26)] },
        {
          floor: [sand(0.28), wisps(0.44, 0.8), paper(0.04, 0.8), sand(0.24)],
          stand: [sand(0.18), hay(0.34, 0.82), salt(0.26, 0.95, 0.6), sand(0.22)],
        },
        {
          floor: [sand(0.3), stones(0.3, 0.3), wisps(0.2, 0.4), sand(0.2)],
          stand: [sand(0.2), hummocks(0.44, 0.7, 0.54), sand(0.36)],
        },
        { floor: [sand(0.7), stones(0.16, 0.3), sand(0.14)], stand: [sand(0.9), salt(0.1, 0.6, 0.3)] },
      ],
      tall: { share: 0.86, of: [{ ...RINGS, share: 0.28 }, { ...GRASSTREES, share: 0.44 }, { ...MULGA, share: 0.13 }, { ...POLES, share: 0.15 }] },
    },
    { // the sides of the dunes: rings and crescents, one over the other, with the ribbed sand about them
      id: 'flanks', weight: 0.95, likes: { slope: [0.1, 0.2] },
      floor: [sand(0.5), wisps(0.3, 0.3), sand(0.2)],
      drifts: [sand(0.44), hummocks(0.3, 0.5, 0.26), sand(0.16), hay(0.1, 0.5, 0.6)],
      tall: { share: 0.8, of: [{ ...RINGS, share: 0.86 }, { ...MULGA, share: 0.14 }] },
    },
    { // "sand-and-rock waste": the heads of the long ridges, paved by the wind, and what stands on them black against the sky
      id: 'heads', weight: 1.05, likes: { high: [9, 11.5] },
      floor: [stones(0.4, 0.34), wisps(0.2, 0.34), stones(0.24, 0.34), sand(0.16)],
      drifts: [sand(0.3), hummocks(0.34, 0.42, 0.3), sand(0.16), salt(0.2, 0.5, 0.4)],
      tall: { share: 0.5, of: [{ ...GRASSTREES, share: 0.5 }, { ...MULGA, share: 0.3 }, { ...RINGS, share: 0.2 }] },
    },
    { // where the last rain stood
      id: 'pans', weight: 0.9, likes: { hollow: [0.14, 0.3] },
      floor: [wisps(0.34, 0.7), paper(0.12, 0.8), sand(0.16), wisps(0.38, 0.6)],
      drifts: [salt(0.34, 0.95, 0.6), sand(0.22), hay(0.28, 0.85), sand(0.16)],
      tall: { share: 0.3, of: [{ ...POLES, share: 0.6 }, { ...GRASSTREES, share: 0.4 }] },
    },
    { // the city under it all: over every buried wall the flower of paper, in a line that no dune bends
      id: 'walls_under', weight: 3.6, likes: { trace: [1.2, 0.84], slope: [0.42, 0.24] },
      floor: [paper(1, 0.95)],
      drifts: [sand(0.5), g('drums', 0.5, [0.22, 0.5], 0.08)],
    },
    { // and on both sides of it the stones that lay upon the wall, black with their own varnish, so that the line is seen from the far end of it
      id: 'margins', weight: 1.55, likes: { trace: [3.1, 2.3], slope: [0.42, 0.24] },
      floor: [stones(0.7, 0.34), sand(0.3)],
    },
    { // under the oaks: nothing but what they let fall, and a few bushes that can bear it
      id: 'oaks', weight: 1.2, likes: { shade: [0.14, 0.4] },
      floor: [wisps(0.34, 0.6), sand(0.3), wisps(0.36, 0.4)],
      drifts: [sand(0.4), salt(0.24, 0.7, 0.4), sand(0.2), hay(0.16, 0.5, 0.6)],
      tall: { share: 0.34, of: [POLES] },
    },
    { // at the foot of what stands out of the sand: what has broken off it, what the wind has rolled there, and the one red flower
      id: 'blocks', weight: 2.3, likes: { wall: [0.5, 0.78] },
      floor: [stones(0.2, 0.24), wisps(0.36, 0.5), sand(0.24), paper(0.12, 0.6)],
      by: { of: 'wall', from: 1, to: 0.2 },
      runs: [
        [g('rolypoly', 0.6, [0.4, 0.8], 0.42), sand(0.4)],
        [g('drums', 0.4, [0.25, 0.6], 0.3), salt(0.6, 0.7, 0.4)],
        [g('fernslab', 0.34, [0.24, 0.7], 0.14), hay(0.66, 0.6, 0.6)],
      ],
      tall: { share: 0.34, of: [{ ...GRASSTREES, share: 0.56, many: [1, 3] }, { ...PEAS, share: 0.44 }] },
    },
    { // "broad paths lined with curiously carven monoliths": a kerb of paper flowers, broken trunks and prints behind it, and the hay beyond
      id: 'verge', weight: 2.5, likes: { road: [-0.6, 0.1, 4.4, 5.8] },
      floor: [paper(0.34, 0.85), sand(0.22), wisps(0.44, 0.6)],
      by: { of: 'road', from: 0.5, to: 5.4 },
      runs: [
        [sand(0.3), g('drums', 0.3, [0.24, 0.55], 0.26), salt(0.4, 0.75, 0.6)],
        [sand(0.3), hummocks(0.34, 0.5, 0.4), hay(0.36, 0.7)],
        [sand(0.24), g('fernslab', 0.28, [0.24, 0.6], 0.14), salt(0.2, 0.6, 0.6), hay(0.28, 0.72)],
      ],
      tall: { share: 0.24, of: [{ ...GRASSTREES, share: 1, many: [1, 1, 3], tall: [1.5, 2.4] }] },
    },
  ],
  glades: { // a bed of the old gardens, still a round: its kerb of broken trunks, and the flower that has no colour in it as it was set
    every: 44, share: 0.85, tries: 7, radius: [6, 9], slope: 0.12, deep: 1.5,
    floor: [sand(1)],
    ways: 4,
    rings: [
      { wide: 0.2, floor: [sand(1)] },
      { wide: 0.26, floor: [paper(1, 0.95)] },
      { wide: 0.12, floor: [sand(1)], stand: [g('drums', 1, [0.3, 0.55], 0.5)] },
      { wide: 0.12, floor: [sand(1)] },
      { wide: 0.3, floor: [paper(1, 0.9)], stand: [sand(0.4), salt(0.6, 0.6, 0.5)] },
    ],
    rim: [hummocks(0.6, 0.6, 0.7), sand(0.4)],
    hearts: [
      { form: 'palefern', share: 0.34, tall: [1.1, 1.7], many: [1, 3], spread: 1 },
      { ...GRASSTREES, share: 0.4, tall: [2.2, 3.4], many: [3] },
      { ...PEAS, share: 0.26 },
    ],
  },
  groves: [
    { groves: 210, lone: 240, radius: [9, 18], apart: 4.8, kinds: [{ kind: 'tree', form: 'desertoak', weight: 1, tall: [5.5, 10.5], stout: 0.8 }] },
  ],
  solids: [
    { form: 'calamite', per: 480, many: [3, 4, 5], rows: 4.6, tall: [1.1, 5], avenue: { off: 3.9, every: 10.5, left: 0.84 }, likes: { slope: [0.34, 0.2] } },
    { form: 'cycad_stump', per: 340, many: [2, 3, 3], rows: 3.7, tall: [0.8, 1.6], likes: { slope: [0.34, 0.2] } },
  ],
  climbs: {
    up: [
      { on: 'pillar', form: 'stringvine', share: 0.6, tall: [1, 3.4] }, { on: 'ruin', form: 'stringvine', share: 0.7, tall: [0.8, 2.4] }, { on: 'wall', form: 'stringvine', share: 0.5, tall: [0.6, 1.6] },
      { on: 'rock', form: 'stringvine', share: 0.3, tall: [0.6, 1.8] }, { on: 'monolith', form: 'stringvine', share: 0.34, tall: [0.8, 2.8] },
    ],
    down: [],
  },
};
