/**
 * Every surface that is worn somewhere in the world, and the seeds it is worn with (2026-12-28): what is painted ahead, off the page's own thread, from
 * the moment the game is opened (render/madeAhead.ts). One that is not named here is painted where it is first wanted, and that frame waits a tenth of
 * a second or two for it: tests/wornSurfaces.test.ts raises some of the world and holds this list to it. The seeds are those of the materials: 1 where
 * none is named (the land's own grounds, and an arena's), 8 the dungeons' (render/siteMaterials.ts), 3 to 6, 9 and 11 what stands on the land
 * (render/propMeshes.ts). Pure: no Three.js.
 */

import type { TextureKind } from './textures';

export const WORN: readonly (readonly [surface: TextureKind, ...seeds: number[]])[] = [
  // The bodies, whose models are read before all else (4, 7 and 11: what grows, and what reaches out of the ground at the end).
  ['flesh', 1, 4, 7, 11],
  // The land's grounds, and its roads.
  ['grass', 1, 9], ['dirt', 1], ['mud', 1, 8], ['rot', 1], ['sand', 1], ['snow', 1], ['gravel', 1], ['leaves', 1], ['flag', 1], ['setts', 1], ['crag', 1],
  ['cyclops', 1, 6, 8], ['lattice', 1], ['lava', 1], ['fungus', 1, 8], ['sinew', 1], ['mere', 1],
  // What is built, and what grows.
  ['stone', 1, 5, 6, 8], ['hewn', 1, 5, 6, 8, 11], ['wood', 1, 6, 8], ['bark', 1, 6], ['rock', 1, 4, 8, 23], ['slab', 1, 5, 8], ['brick', 1, 3, 8], ['cobble', 1, 5, 8], ['rubble', 6, 8],
  ['clapboard', 3, 8], ['shingle', 1, 3, 8], ['plaster', 8], ['panel', 8], ['paper', 8], ['parquet', 1, 8], ['boards', 1, 8], ['joinery', 1], ['tomette', 8], ['encaustic', 8], ['mosaic', 1, 8],
  ['cloth', 1, 2, 8], ['libraryRunner', 8], ['libraryCrest', 8], ['bone', 11],
  // What was not built by men.
  ['basalt', 1, 6, 8], ['elder', 1, 6, 8], ['rosette', 1, 8], ['frieze', 1, 6, 8], ['octa', 1, 8], ['keyed', 8], ['onyx', 1, 6, 8], ['drowned', 1, 8], ['wrack', 8],
  ['obsidian', 1, 6, 8], ['mycel', 1, 8], ['marble', 1, 6, 8], ['starstone', 1, 5],
  // What is carried and used: a hide's binding, what is in a flask.
  ['hide', 1, 11], ['water', 1],
];
