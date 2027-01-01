/**
 * The dungeons' traps heard (2026-11-27; systems/dungeonTraps.ts, render/audio/trapAudio.ts): each mechanism's warning, so it is heard
 * before it strikes (a plate's click, a tile's rattle, a nozzle's hiss, a slab's grinding, a far wall's rumble, the roar before a tide),
 * and its stroke (darts loosed, spikes up, a blade's pass, a jet, a slab down, a boulder breaking, a puff). Made in code, as the doors'
 * are (data/doorSounds.ts). The watcher's ring and burst are the ways' (audio/wayAudio.ts). Data only.
 */

import type { TrapForm, TrapKind } from './dungeonTraps';
import { LOOT_LANDS } from './foeLootSounds';
import type { PlateBed } from '../world/plateBeds';
import type { SampleSetId } from './samples';
import { noise, tone, type Sound } from './sounds';

export const TRAP_WARN: Readonly<Partial<Record<TrapKind, Sound>>> = {
  spikes: [noise('bandpass', 3200, 0.05, 0.5, { q: 6 }), noise('bandpass', 2800, 0.05, 0.45, { q: 6, at: 0.09 }), noise('bandpass', 3400, 0.05, 0.4, { q: 6, at: 0.18 }), noise('bandpass', 3000, 0.05, 0.35, { q: 6, at: 0.27 })], // iron rattling in its grate
  darts: [tone('square', 1700, 0.025, 0.25, { filter: { type: 'bandpass', hz: 1700, q: 4 } }), noise('lowpass', 900, 0.08, 0.5), tone('triangle', 420, 0.12, 0.25, { at: 0.12, to: 380 })], // the plate's click, and a catch released in the wall
  boulder: [noise('lowpass', 110, 1.3, 0.9, { attack: 0.5, to: 160 }), tone('sine', 38, 1.2, 0.5, { attack: 0.4 })], // the far wall rumbles
  flames: [noise('highpass', 3200, 0.8, 0.35, { attack: 0.6, to: 4200 })], // the nozzle's hiss
  crusher: [noise('lowpass', 240, 0.9, 0.6, { attack: 0.2 }), tone('sawtooth', 52, 0.9, 0.12, { filter: { type: 'lowpass', hz: 160 } })], // stone grinding on its chains, dust shed
  gas: [noise('highpass', 2400, 0.6, 0.3, { attack: 0.4 })],
  tide: [noise('lowpass', 320, 1.1, 0.85, { attack: 0.8, to: 700 })], // the roar before the wave
};

export const TRAP_SPRUNG: Readonly<Partial<Record<TrapKind, Sound>>> = {
  spikes: [noise('highpass', 2200, 0.25, 0.7, { to: 5200 }), tone('triangle', 1250, 0.3, 0.2, { to: 1180 }), noise('lowpass', 380, 0.12, 0.5)], // steel through wood: the shing
  darts: [noise('bandpass', 2400, 0.16, 0.6, { to: 700, q: 3 })], // a dart loosed: thwip
  blades: [noise('bandpass', 420, 0.45, 0.45, { to: 1300, q: 2, attack: 0.18 })], // its pass: a whoosh
  flames: [noise('lowpass', 520, 1, 0.85, { attack: 0.05, to: 900 }), noise('bandpass', 1600, 1, 0.25, { q: 1 })], // the jet's roar
  crusher: [tone('sine', 46, 0.45, 0.9, { to: 30 }), noise('lowpass', 320, 0.4, 0.9)], // the slab down
  boulder: [noise('lowpass', 420, 0.7, 0.9), tone('sine', 55, 0.5, 0.6, { to: 34 })], // breaking on the wall
  gas: [noise('lowpass', 900, 0.6, 0.55, { attack: 0.05, to: 400 })], // a puff
};

/** What goes down under a foot is heard there too, and not only at the mouth it opens (2026-12-31: since nobody sees a plate, the foot must be told): the floor's own stuff giving way, recorded, or `TRAP_TREAD` where that has not loaded. */
export const TRAP_TREAD: Sound = LOOT_LANDS.stone.sound;
export const TREAD_SETS: Readonly<Record<'flag' | 'boards' | 'earth' | 'rug', { set: SampleSetId; gain: number; pitch: number }>> = {
  flag: { set: 'stoneJoint', gain: 0.8, pitch: 0.92 },
  boards: { set: 'creak', gain: 2.2, pitch: 1.18 },
  earth: { set: 'stepMud', gain: 3.2, pitch: 0.62 },
  rug: { set: 'stepBoards', gain: 2.2, pitch: 0.66 },
};
export const treadOver = (floor: PlateBed['floor']): keyof typeof TREAD_SETS =>
  floor === 'rug' ? 'rug' : floor === 'wood' || floor === 'parquet' ? 'boards' : ['mud', 'rot', 'flesh', 'wrack', 'fungus', 'mycel', 'sand', 'dirt', 'grass'].includes(floor) ? 'earth' : 'flag';
export const TREAD = { gain: 0.75, pitch: 0.62, range: 18 } as const;

/** How each trap sounds beside the others of its kind, by what it is built of: a share of the recording's pitch (1). */
export const TRAP_PITCH: Readonly<Partial<Record<TrapForm, number>>> = {
  nails: 1.12, coral: 0.82, crystals: 1.3, stakes: 0.76, // what comes up through a floor
  panel: 1.2, loophole: 0.86, lens: 1.38, harpoon: 0.7,
  clapper: 0.76, machine: 0.9, scythe: 1.24, lead: 0.68,
  outer: 1.3, engine: 0.8, furnace: 0.92,
  press: 1.08, fivefold: 0.94, cyclopean: 0.74, portcullis: 1.2, plinth: 1.02,
  hillstone: 0.92, lengstone: 0.8, cask: 1.25,
  fissure: 0.72, jar: 1.24, fungi: 1.1, bog: 0.82,
  undertow: 0.92, snowwind: 1.25, music: 1.1,
};

/** How loud each is played, and how far it is heard. */
export const TRAP_MIX = { gain: 0.8, range: 40, blades: 0.45 } as const;
