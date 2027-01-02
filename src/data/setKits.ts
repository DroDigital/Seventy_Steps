/**
 * The pieces of an arena's set that are built, not baked (round 61; render/setShapes.ts draws them): their sizes, so the simulation
 * can give each its collider without a renderer. `w` and `d` half extents (a round one's radius is `w`), `h` its height. Data only.
 */

import { LORE_KITS } from './lore/index';
import { MASS_KITS } from './massKits';
import { SCENE_KITS } from './sceneKits';

export interface SetKit {
  w: number;
  d: number;
  h: number;
  round?: boolean;
  walk?: boolean; // flat, laid on the ground: no collider
  room?: boolean; // walked over, but no other piece of the set lies across it, nor it across them
  foot?: number; // a round one that stands on less than it spreads: its collider's radius (a banner's pole under its cloth)
}

const OLD_KITS: Readonly<Record<string, SetKit>> = {
  totem: { w: 0.7, d: 0.7, h: 4.5, round: true },
  skull_pole: { w: 0.25, d: 0.25, h: 2.4, round: true },
  horn_tree: { w: 0.55, d: 0.55, h: 8, round: true },
  pylon: { w: 1.7, d: 1.7, h: 9 },
  sphinx: { w: 1.1, d: 2.4, h: 2.8 },
  trilith: { w: 1.9, d: 0.8, h: 4.2 }, // a circle's: its posts and lintel one block to the eye (a collider of the whole breadth, so a cutscene's lens is never set among its posts)
  ziggurat: { w: 5, d: 5, h: 4.4 },
  slab: { w: 2.4, d: 0.7, h: 8 },
  hexped: { w: 1.3, d: 1.3, h: 1.4, round: true },
  idol: { w: 2.2, d: 2.2, h: 6, round: true },
  pipes: { w: 1.5, d: 1.5, h: 6, round: true },
  banner: { w: 1.1, d: 0.3, h: 5.5, round: true, foot: 0.25 }, // (2026-12-12: its collider its pole's; it was the cloth's breadth about the pole, a wall of nothing a metre out)
  meteor: { w: 1.6, d: 1.6, h: 2, round: true },
  cleft: { w: 1.4, d: 1.4, h: 0.9, round: true }, // round 122: the Cavern of Flame's rift and its flame (render/setShapesDream.ts): its lip a collider, so none walks into the fire
  priest: { w: 0.95, d: 1.25, h: 4.5 }, // round 122: an effigy of Nasht or Kaman-Thah, seated, bearded, in the pshent
  vent: { w: 0.9, d: 0.6, h: 0.35 }, // round 123: a fissure in the cavern's floor that fire breaks out of: its lips a collider
  bones_laid: { w: 0.95, d: 0.5, h: 0.3, walk: true, room: true }, // 2026-12-22: a dead man's bones as he fell (render/setShapesBones.ts)
  bookcase: { w: 0.65, d: 0.28, h: 2.5 }, // round 79: a reading room's furniture, built (render/setShapesBooks.ts)
  bookcase_low: { w: 0.65, d: 0.26, h: 1.1 },
  bookshelf: { w: 0.9, d: 0.16, h: 0.4, walk: true }, // on a wall, high: no collider
  bookpile: { w: 0.55, d: 0.45, h: 0.28, walk: true }, // (2026-12-22: as high as its books lie, four at most on one another: given 40 cm, it was sunk to the ankle and its lowest books lay under the floor)
  petrified: { w: 0.35, d: 0.35, h: 1.1, round: true }, // 2026-12-22: one of those Ghatanothoa has looked at, in the hall he did it in (render/yaddithGho/petrified.ts)
  tyog: { w: 0.4, d: 0.4, h: 1.15, round: true }, // and T'yog, the scroll still in his arms
  trapdoor: { w: 2.6, d: 1.3, h: 5 }, // the crypt's trap-door, thrown up and leaning where it fell: its carved face toward the way it faces
};

/** Every built piece's size: the older ones above, the lore pass's (2026-12-12; data/lore/kits*.ts) and the secrets' scenes' (2026-12-25; data/sceneKits.ts). */
export const SET_KITS: Readonly<Record<string, SetKit>> = { ...OLD_KITS, ...LORE_KITS, ...SCENE_KITS, ...(__DEMO__ ? {} : MASS_KITS) };
