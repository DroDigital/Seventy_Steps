/**
 * The revolver (2026-12-28; docs/IMPACT.md §6): the hammer drawn, the shot (one whole recording since 2027-01-01), the slap of the iron, the answer of the place
 * it is fired in, what the ball finds; and the reload, each thing on the frame his hands do it (tools/player/clips/reload.py). The
 * recordings: tools/revolver_sounds.py, tools/impact_sounds.py. Data only.
 */

import type { SpaceId } from './acoustics';
import type { SampleSetId } from './samples';

/** Where a shot is fired, as its tail tells it. */
export type GunPlace = 'open' | 'wood' | 'street' | 'room' | 'cellar' | 'cave';

/** The tail of each place: its recordings, and how loud under the crack. */
export const GUN_TAIL: Readonly<Record<GunPlace, { set: SampleSetId; gain: number }>> = {
  open: { set: 'gunOpen', gain: 0.6 },
  wood: { set: 'gunWood', gain: 0.62 },
  street: { set: 'gunStreet', gain: 0.65 },
  room: { set: 'gunRoom', gain: 0.65 },
  cellar: { set: 'gunCellar', gain: 0.65 },
  cave: { set: 'gunCave', gain: 0.62 },
};

/** A roofed place's tail, by the space the one-shots are heard in (data/acoustics.ts). */
export const PLACE_OF_SPACE: Partial<Record<SpaceId, GunPlace>> = { timber: 'room', library: 'room', vault: 'cellar', nave: 'cave', cave: 'cave', drowned: 'cellar', ruin: 'street' };

export const GUN_MIX = {
  cock: { frame: 2, gain: 0.9 }, // the hammer drawn, before the shot's own frame
  shot: 1,
  slap: { gain: 0.5, pitch: 0.82 }, // the iron itself, in his hand
  mate: 0.8, // a companion's
  duck: 1, // how much the bed and the music give way (impactMix.ts DUCK)
  street: { houses: 2, within: 26 }, // so many houses this near are a street
  wood: 0.3, // from so much of a stand of trees about him it is a wood's (render/audio/leafBed.ts `standAt`)
  ball: 260, // m/s the ball flies
  sound: 340, // and the sound of what it finds comes back
  strike: 0.9,
  ricochet: { chance: 0.3, gain: 0.8, delay: 0.012, near: 4 }, // off stone, now and then, and never when the wall is at his nose
};

/** Seconds from the shot until what the ball found `metres` off is heard. */
export const flightOf = (metres: number): number => metres / GUN_MIX.ball + metres / GUN_MIX.sound;

/** The reload's own frames (data/moves.ts `reload`: 80 of them; `item` 48). */
export const GUN_RELOAD = {
  out: { frame: 13, gain: 1 }, // the gate and the cylinder
  eject: { frame: 16, gain: 0.95 }, // the rod
  brass: { fall: 0.44, spread: 0.3, gain: 1, each: 0.86 }, // seconds the empties take to the ground, over how long they land, and each one's level against the last's
  round: { first: 24, every: 3.9, gain: [0.8, 1] as readonly [number, number] }, // each cartridge home
  shut: { frame: 48, gain: 1 },
};
