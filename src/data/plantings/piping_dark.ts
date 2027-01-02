/**
 * The Piping Dark, planted (2027-01-02; docs/FLORA_OUTER.md, "The Piping Dark: what breathes"): "a reed-bed, where no reed should live. The reeds are as tall as a man, cut for flutes, and the cut ends are
 * all bleeding the same dark." Everything that stands in it is hollow. The stone grew so too, by itself, into ranks of pipes as an organ has them; the reed-beds lie between those, in beds with bare clinker
 * for channels; and a breath goes through the lot of it in time. All of it is turned to where that breath comes from. Forms: render/planting/forms/piping_dark.ts. Data only.
 */

import type { Group, Grown, Planting } from '../plantings';

const reed = (share: number, low = 1.5, high = 2.5, thick = 1): Grown => ({ form: 'reed', share, tall: [low, high], thick });
const rush = (share: number, low = 0.34, high = 0.75, thick = 1): Grown => ({ form: 'rush', share, tall: [low, high], thick });
const stubble = (share: number, low = 0.1, high = 0.26): Grown => ({ form: 'stubble', share, tall: [low, high] });
const litter = (share: number): Grown => ({ form: 'litter', share, tall: [0.06, 0.1], thick: 0.8 });
const bladders = (share: number, high = 0.24): Grown => ({ form: 'bladders', share, tall: [0.12, high], thick: 0.7 });
const horn = (share: number, low = 0.7, high = 1.5, thick = 0.8): Grown => ({ form: 'horn', share, tall: [low, high], thick });
const gourd = (share: number, high = 0.6, thick = 0.5): Grown => ({ form: 'gourd', share, tall: [0.3, high], thick });
const open = (share: number): Grown => ({ form: '', share });

const PIPES: Group = { form: 'pipes', share: 1, tall: [2.4, 4.6], many: [3, 5, 5], spread: 0.95 };
const HORNS: Group = { form: 'horn', share: 1, tall: [1.5, 2.7], many: [3, 5, 7], spread: 1.05 };
const REEDS: Group = { form: 'reed', share: 1, tall: [2.6, 3.4], many: [5, 7, 9], spread: 0.8 };

export const PIPING_DARK: Planting = {
  region: 'piping_dark',
  way: 'breathed',
  combed: { to: 0.5, wander: 0.35 },
  bands: { floor: 19, drift: 19, rise: 0.5, one: true },
  places: [
    { // the beds, each of reeds of its own length, and the clinker bare between one and the next
      id: 'bed', weight: 0.5, likes: {},
      floor: [rush(0.26, 0.3, 0.6), stubble(0.16), open(0.14), litter(0.14), rush(0.2, 0.34, 0.7), bladders(0.1)],
      drifts: [reed(0.44), open(0.18), horn(0.14), open(0.24)],
      runs: [
        [reed(0.5, 1.9, 2.9), open(0.2), horn(0.1), open(0.2)],
        [open(0.3), horn(0.26, 0.8, 1.7), open(0.18), reed(0.26, 1.1, 1.7)],
        [reed(0.5, 1.4, 2.1), open(0.26), gourd(0.1), open(0.14)],
      ],
      tall: { share: 0.36, of: [{ ...REEDS, share: 0.4 }, { ...PIPES, share: 0.34 }, { ...HORNS, share: 0.26 }] },
    },
    { // what stands on a slope has been cut, and bleeds
      id: 'cut', weight: 0.9, likes: { slope: [0.14, 0.3] },
      floor: [stubble(0.5, 0.14, 0.34), open(0.16), litter(0.2), bladders(0.14)],
      drifts: [open(0.36), reed(0.26, 0.9, 1.5), open(0.2), gourd(0.18)],
      tall: { share: 0.22, of: [{ ...PIPES, share: 0.7 }, { ...REEDS, share: 0.3 }] },
    },
    { // along the ridges, against the light
      id: 'crest', weight: 1.1, likes: { high: [6, 9] },
      floor: [rush(0.4, 0.3, 0.6), open(0.2), stubble(0.4)],
      drifts: [reed(0.36, 1.6, 2.6), open(0.3), horn(0.34, 1, 2)],
      tall: { share: 0.42, of: [{ ...PIPES, share: 0.6 }, { ...HORNS, share: 0.4 }] },
    },
    { // at the foot of the stone that pipes: horn flowers, as if they listened, and bladders
      id: 'wall', weight: 1.35, likes: { wall: [0.2, 0.55] },
      floor: [bladders(0.34, 0.3), rush(0.4, 0.34, 0.7), litter(0.26)],
      by: { of: 'wall', from: 1, to: 0.2 },
      runs: [
        [gourd(0.5, 0.75, 0.7), open(0.5)],
        [horn(0.7, 0.8, 1.6, 1), open(0.3)],
        [open(0.4), reed(0.6, 1.4, 2.2)],
      ],
      tall: { share: 0.3, of: [{ ...HORNS, share: 0.6 }, { ...PIPES, share: 0.4 }] },
    },
    { // the way: what was cut for flutes lies along it, and behind that they stand in rows by their length
      id: 'verge', weight: 1.5, likes: { road: [-1, 0, 5.4, 8] },
      floor: [litter(0.34), stubble(0.44, 0.1, 0.22), bladders(0.22, 0.2)],
      by: { of: 'road', from: 0.6, to: 7.6 },
      runs: [
        [open(0.5), gourd(0.24, 0.45), open(0.26)],
        [rush(0.5, 0.4, 0.8), open(0.14), horn(0.08, 0.7, 1.1), rush(0.16, 0.3, 0.6), open(0.12)], // (what stands this near to him is low and soft: a horn's mouth wants room before it)
        [horn(0.24, 0.9, 1.6), rush(0.1, 0.5, 0.9), reed(0.5, 1, 1.6), open(0.16)],
        [reed(0.8, 1.4, 2.2), open(0.2)],
      ],
      tall: { share: 0.34, of: [{ ...HORNS, share: 0.5 }, { ...PIPES, share: 0.5 }] },
    },
  ],
  glades: { // where they were cut: a round of stubs, and what was not wanted about it
    every: 46, share: 0.7, tries: 6, radius: [5, 8.5], slope: 0.2, deep: 1.5,
    floor: [stubble(0.5, 0.12, 0.3), litter(0.3), open(0.2)],
    rim: [reed(0.62, 1.6, 2.6), horn(0.2, 1, 1.8), open(0.18)],
    hearts: [{ ...PIPES, share: 0.6, tall: [3.4, 4.8], many: [3, 5] }, { ...HORNS, share: 0.4, tall: [1.9, 2.7] }],
  },
  companies: [
    { kind: 'monolith', form: 'organ', by: { about: 4, off: [21, 36] }, many: [1, 2], set: 'bow', step: 9, tall: [8, 14], wide: 0.46, deep: 0.13, within: [3, 5.4], faces: 'road' },
    { kind: 'pillar', form: 'pipe', by: { about: 5, off: [12, 24] }, many: [5, 7, 9], set: 'rank', step: 1.4, tall: [1.8, 6.4], wide: 0.12, within: [0.4, 0.72], faces: 'road' },
    { kind: 'monolith', form: 'organ', by: { roads: 21, off: [8, 26] }, many: [1, 1, 2], set: 'bow', step: 8.5, tall: [6.5, 13], wide: 0.46, deep: 0.13, within: [3, 5.4], faces: 'road' },
    { kind: 'pillar', form: 'pipe', by: { roads: 16, off: [7.5, 18] }, many: [5, 6, 7, 9], set: 'rank', step: 1.35, tall: [1.8, 6.4], wide: 0.12, within: [0.4, 0.72], faces: 'road' },
    { kind: 'monolith', form: 'organ', by: { per: 500 }, many: [1, 2, 3], set: 'bow', step: 9.5, tall: [8, 17], wide: 0.42, deep: 0.12, within: [3.4, 6], faces: 'road' },
    { kind: 'pillar', form: 'pipe', by: { per: 520 }, many: [5, 7, 9], set: 'rank', step: 1.45, tall: [2.2, 8], wide: 0.11, within: [0.42, 0.8], faces: 'road' },
    { kind: 'log', form: 'pipe_fallen', by: { roads: 47, off: [4, 12] }, many: [1, 2], set: 'raft', step: 2.6, tall: [0.9, 1.5], wide: 2.2, deep: 0.5 },
    { kind: 'log', form: 'pipe_fallen', by: { per: 270 }, many: [1, 2, 3], set: 'raft', step: 2.7, tall: [0.9, 1.7], wide: 2.3, deep: 0.5 },
  ],
  solids: [{ form: 'pipe_reeds', per: 260, many: [1, 3, 3], tall: [2, 3.4] }],
};
