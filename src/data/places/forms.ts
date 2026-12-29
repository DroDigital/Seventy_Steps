/** Short forms for the places' tables (data/places/*.ts): where a thing stands, and what the shared ones are. Data only. */

import type { PlaceThing, Range, Where } from '../placeSound';

/** In a dungeon's room: `u`, `v` metres from its middle, `h` over its floor. */
export const inRoom = (room: string, u: number, v: number, h = 1): Where => ({ room, u, v, h });
/** In a horror's own hall. */
export const here = (u: number, v: number, h = 1): Where => ({ u, v, h });
/** In an open arena: `deg` round from its front, `m` metres from its heart. */
export const off = (deg: number, m: number, h = 1): Where => ({ deg, m, h });
/** At every set piece of this id. */
export const piece = (id: string, h?: number): Where => ({ piece: id, ...(h !== undefined && { h }) });

/** A lantern, a chain, a rope: the small sound each makes as it swings, now and then, from where it hangs. */
export const lantern = (at: Where | readonly Where[], every: Range = [16, 45], gain = 0.5): PlaceThing => ({ id: 'shared/lantern_creak', at, range: 13, every, gain, pitch: [0.85, 1.1] });
export const chain = (at: Where | readonly Where[], every: Range = [16, 45], gain = 0.55): PlaceThing => ({ id: 'shared/chain_creak', at, range: 16, every, gain, pitch: [0.85, 1.12] });
export const rope = (at: Where | readonly Where[], every: Range = [14, 40], gain = 0.55): PlaceThing => ({ id: 'shared/rope_creak', at, range: 15, every, gain, pitch: [0.85, 1.12] });
export const paper = (at: Where | readonly Where[], every: Range = [10, 28], gain = 0.45): PlaceThing => ({ id: 'shared/paper_flutter', at, range: 13, every, gain, pitch: [0.9, 1.1] });
export const cloth = (at: Where | readonly Where[], every: Range = [10, 28], gain = 0.5): PlaceThing => ({ id: 'shared/curtain_flap', at, range: 15, every, gain, pitch: [0.88, 1.08] });
/** The air of a well's shaft, at its mouth. */
export const well = (room: string, gain = 0.6): PlaceThing => ({ id: 'shared/well_air', at: inRoom(room, 0, 0, 0.5), range: 13, gain });
