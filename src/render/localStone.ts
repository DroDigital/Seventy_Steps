/**
 * What the stone of a place is (2026-12-23, asked for: the textures of the open horrors' places and of the props of the open land). Every wall
 * from Arkham to the court at the centre was drawn with one ashlar, so R'lyeh's slabs, the Elder Things' city and the Great Race's basalt differed
 * by their tint alone. A realm that is built of something of its own has it here, and so has a horror's place, over its realm's: `wall`, what is
 * laid in courses, `block`, what is one stone (a pillar, a statue, a headstone, a stone of a field wall), and `floor`, its court's paving over the
 * ground its set names (data/arenaSets.ts, which goes on saying what it sounds like and what it prints). Render only.
 */

import { worldLayout } from '../world/placements';
import type { TextureKind } from './textures';

export interface LocalStone {
  wall: TextureKind;
  block: TextureKind;
  floor?: TextureKind;
}

const ORDINARY: LocalStone = { wall: 'stone', block: 'hewn' };

const REALM: Readonly<Record<string, Partial<LocalStone>>> = {
  mountains: { wall: 'elder' }, // the Old Ones' five-pointed city under the ice
  pnakotus: { wall: 'basalt' }, // the Great Race's
  kn_yan: { wall: 'frieze' },
  rlyeh: { wall: 'cyclops' },
  yuggoth: { wall: 'basalt' }, // "black stone" of windowless towers
  spheres: { wall: 'obsidian' },
  court_centre: { wall: 'obsidian' },
};

/** By the horror whose place it is (its arena's first). */
const PLACE: Readonly<Record<string, Partial<LocalStone>>> = {
  edward_hutchinson: { wall: 'rubble' }, // the castle at Rakus
  martins_beach_horror: { wall: 'drowned' },
  shub_niggurath: { floor: 'sinew' },
  nug: { floor: 'crag' },
  bokrug: { wall: 'marble' }, // Sarnath, that was all of polished marble, before the doom
  cthulhu: { wall: 'cyclops', floor: 'cyclops' },
  hastur: { wall: 'marble', floor: 'marble' },
  zkauba: { floor: 'crag' },
  yog_sothoth: { wall: 'obsidian', floor: 'obsidian' },
  azathoth: { wall: 'obsidian', floor: 'obsidian' },
  daemon_pipers: { wall: 'obsidian', floor: 'obsidian' },
  ancient_ones: { floor: 'lattice' },
  nyarlathotep: { wall: 'onyx', floor: 'onyx' }, // the Black Pharaoh's
};

const WALLS = 36; // metres past the ring of its fight that a horror's place may stand (world/enclosure.ts)

/** The horror whose place (x, z) stands in. */
function placeAt(x: number, z: number): string | undefined {
  return worldLayout().arenas.find((a) => Math.hypot(a.x - x, a.z - z) < a.radius + WALLS)?.bosses[0];
}

/** What stone is at (x, z) of `region`. */
export function localStone(region: string, x: number, z: number): LocalStone {
  return { ...ORDINARY, ...REALM[region], ...PLACE[placeAt(x, z) ?? ''] };
}
