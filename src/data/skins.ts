/**
 * What a chamber is built of (2026-12-31, docs/CHAMBERS.md §2 and docs/FINISH.md): its materials by name for each part of it, and the profiles its mason cuts.
 * A chamber names a skin; the drawing (render/chambers) reads its parts. For now a part names one of the textures the older rooms wear (data/kits.ts
 * `KitTexture`); a photographed surface is named beside it in `photo` when it is there, and the texture stays as what is drawn without it.
 *
 * There is one skin for each kit of the older rooms, by the kit's own id, so that a rebuilt place can begin as it was; the others are the proving ground's and
 * the rebuilt places' own. Data only.
 */

import { KITS, type DungeonKit, type KitId, type KitTexture } from './kits';
import type { Vec3 } from './tuning';

/** One material: what it is drawn with, its tint, and how much of the tint is taken. */
export interface Surface {
  look: KitTexture;
  tone?: Vec3;
  mix?: number;
  photo?: string; // a photographed surface's id, when it has one
}

/** The parts of a chamber that may be of different matter. A part not named is the wall's, but for the floor. */
export interface SkinParts {
  wall: Surface;
  foot?: Surface; // the wall's lowest course, its plinth
  cornice?: Surface;
  floor: Surface;
  deck?: Surface; // a gallery's boards over a stone hall's floor (the floor's unless said)
  roof?: Surface;
  jambs?: Surface; // a way's sides, its arch and its threshold
  stair?: Surface; // treads and risers (the floor's unless said)
  rail?: Surface;
  column?: Surface;
  timber?: Surface; // beams, posts, lintels, brackets
}

/** The profiles cut along the walls, by the names the mason's kit knows them by (render/chambers/kit). */
export interface Mouldings {
  foot: 'none' | 'chamfer' | 'torus' | 'step' | 'board'; // a plinth's top, a skirting board
  cornice: 'none' | 'cove' | 'ogee' | 'dentil' | 'roll' | 'beam'; // where the wall meets the roof
  jamb: 'plain' | 'chamfer' | 'orders' | 'frame' | 'raw'; // a doorway's edge: stepped orders, a joiner's frame, broken through
  footHigh?: number; // metres (0.5)
  corniceHigh?: number; // (0.3)
}

export interface Skin {
  parts: SkinParts;
  cut: Mouldings;
  trim: 'masonry' | 'timber' | 'none';
  rail: 'parapet' | 'balustrade' | 'iron' | 'timber' | 'plank' | 'rope'; // what a rail is unless the deck says
  sound: DungeonKit['sound'];
  gloom: number; // how dark it is kept (world/gloom.ts)
  kit: KitId; // the older kit it is nearest to: what still asks a room for its kit is told this one
}

/** A kit of the older rooms as a skin. */
function ofKit(id: KitId): Skin {
  const k: DungeonKit = KITS[id];
  const timber = k.trim === 'timber';
  const bare = k.trim === 'none';
  return {
    parts: {
      wall: { look: k.wall, tone: k.tone, mix: k.mix },
      floor: { look: k.floor, tone: k.tone, mix: k.mix },
      ...(timber && { roof: { look: 'wood', tone: k.tone, mix: k.mix }, timber: { look: 'wood', tone: k.tone, mix: k.mix } }),
    },
    cut: timber ? { foot: 'board', cornice: 'beam', jamb: 'frame' } : bare ? { foot: 'none', cornice: 'none', jamb: 'raw' } : { foot: 'chamfer', cornice: 'cove', jamb: 'chamfer' },
    trim: k.trim,
    rail: timber ? 'timber' : bare ? 'plank' : 'parapet',
    sound: k.sound,
    gloom: k.gloom,
    kit: id,
  };
}

const LIMESTONE: Vec3 = [0.78, 0.72, 0.62];
const CRYPT: Vec3 = [0.6, 0.63, 0.6];

/** The skins that are no older kit's. */
const OWN = {
  // The proving ground's (data/plans/proving.ts): a small castle of warm limestone, the undercroft of its chapel, and the rock under both.
  castle: {
    parts: {
      wall: { look: 'stone', tone: LIMESTONE, mix: 0.4 }, floor: { look: 'slab', tone: LIMESTONE, mix: 0.35 }, deck: { look: 'boards', tone: [0.6, 0.5, 0.4], mix: 0.4 },
      roof: { look: 'stone', tone: LIMESTONE, mix: 0.4 }, timber: { look: 'wood', tone: [0.5, 0.42, 0.34], mix: 0.45 }, rail: { look: 'stone', tone: LIMESTONE, mix: 0.3 },
    },
    cut: { foot: 'chamfer', cornice: 'cove', jamb: 'orders', footHigh: 0.6 }, trim: 'masonry', rail: 'balustrade', sound: 'house', gloom: 0.7, kit: 'church',
  },
  garret: {
    parts: {
      wall: { look: 'plaster', tone: [0.72, 0.66, 0.56], mix: 0.45 }, foot: { look: 'panel', tone: [0.5, 0.42, 0.34], mix: 0.5 }, floor: { look: 'boards', tone: [0.6, 0.52, 0.42], mix: 0.45 },
      roof: { look: 'boards', tone: [0.5, 0.44, 0.36], mix: 0.5 }, timber: { look: 'wood', tone: [0.46, 0.38, 0.3], mix: 0.5 },
    },
    cut: { foot: 'board', cornice: 'beam', jamb: 'frame', footHigh: 0.2 }, trim: 'timber', rail: 'timber', sound: 'house', gloom: 0.76, kit: 'timber',
  },
  undercroft: {
    parts: { wall: { look: 'rubble', tone: CRYPT, mix: 0.45 }, floor: { look: 'slab', tone: CRYPT, mix: 0.45 }, roof: { look: 'brick', tone: CRYPT, mix: 0.45 }, jambs: { look: 'stone', tone: CRYPT, mix: 0.4 } },
    cut: { foot: 'step', cornice: 'none', jamb: 'chamfer', footHigh: 0.35 }, trim: 'masonry', rail: 'iron', sound: 'cave', gloom: 0.9, kit: 'crypt',
  },
  rock: {
    parts: { wall: { look: 'rock', tone: [0.56, 0.58, 0.55], mix: 0.5 }, floor: { look: 'rock', tone: [0.5, 0.5, 0.46], mix: 0.5 }, stair: { look: 'hewn', tone: [0.56, 0.58, 0.55], mix: 0.5 } },
    cut: { foot: 'none', cornice: 'none', jamb: 'raw' }, trim: 'none', rail: 'rope', sound: 'cave', gloom: 0.92, kit: 'mine',
  },
} satisfies Record<string, Skin>;

const KIT_SKINS = Object.fromEntries((Object.keys(KITS) as KitId[]).map((id) => [id, ofKit(id)])) as unknown as Readonly<Record<KitId, Skin>>;

export const SKINS = { ...KIT_SKINS, ...OWN } as const;

export type SkinId = keyof typeof SKINS;

/** A skin by its id. */
export const skinOf = (id: SkinId): Skin => SKINS[id];

/** What a part of a skin is made of, its own or what stands in for it. */
export function partOf(s: Skin, part: keyof SkinParts): Surface {
  const p = s.parts;
  if (part === 'deck' || part === 'stair') return p[part] ?? p.floor;
  return p[part] ?? p.wall;
}
