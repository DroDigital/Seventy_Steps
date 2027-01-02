/**
 * How far each hearing of a recorded effect is drawn from the last (2026-12-31, asked: "identical actions do not sound repetitive"). A set has
 * several takes and never plays one of the last two; on top of that every play draws its own pitch, how open its top is, how loud it is
 * and how late it starts, and what is heard over and over (a step, a rustle, a pebble) may have a second take laid under the first, so that two
 * takes make many. What is struck in tune (a bell, a chord, a gong) keeps nearly to its pitch and is never doubled: it would beat against
 * itself. What gives warning starts on its frame. Data only.
 */

import { EFFECT_SETS, type EffectId } from './effectSets';

export interface EffectLife {
  pitch: number; // a share either side
  open: readonly [number, number]; // Hz its top is let through to, drawn between
  level: number; // dB either side
  late: number; // seconds, at most
  second?: { chance: number; gain: number; delay: readonly [number, number]; pitch: number }; // another take beneath: how often, how loud, how long after, at what rate
}

const MATTER: EffectLife = { pitch: 0.06, open: [6500, 17000], level: 1.2, late: 0.006 };
const LIVES: Readonly<Record<string, EffectLife>> = {
  // what the hand and the body do, over and over
  ui: { pitch: 0.05, open: [5000, 14000], level: 1, late: 0 },
  hands: { ...MATTER, second: { chance: 0.25, gain: 0.35, delay: [0.03, 0.09], pitch: 0.93 } },
  act: { ...MATTER, pitch: 0.08, second: { chance: 0.35, gain: 0.4, delay: [0.04, 0.14], pitch: 0.94 } },
  foot: { pitch: 0.09, open: [3200, 9500], level: 2, late: 0.012, second: { chance: 0.6, gain: 0.45, delay: [0.03, 0.075], pitch: 1.07 } },
  gear: { pitch: 0.1, open: [3000, 9000], level: 2, late: 0.03, second: { chance: 0.5, gain: 0.5, delay: [0.05, 0.16], pitch: 0.92 } },
  body: { pitch: 0.05, open: [5000, 12000], level: 1.5, late: 0.02 }, // (a breath: one throat, never two)
  him: { pitch: 0.04, open: [7000, 17000], level: 1, late: 0 },
  arms: { pitch: 0.05, open: [8000, 17000], level: 1, late: 0 },
  loot: { ...MATTER, second: { chance: 0.4, gain: 0.35, delay: [0.03, 0.1], pitch: 1.08 } },
  // what ails him, and what has hold of him (2027-01-02)
  ail: { pitch: 0.05, open: [5000, 13000], level: 1, late: 0 },
  hold: { pitch: 0.06, open: [6000, 15000], level: 1, late: 0 },
  // the lantern, and what is wrong with the mind
  lamp: { pitch: 0.06, open: [6000, 14000], level: 1, late: 0 },
  mind: { pitch: 0.07, open: [3500, 9000], level: 1.5, late: 0.02 },
  mist: { pitch: 0.06, open: [4000, 10000], level: 1, late: 0 },
  // the places
  door: { pitch: 0.05, open: [6000, 14000], level: 1, late: 0 },
  room: { pitch: 0.12, open: [3500, 13000], level: 2.5, late: 0.05, second: { chance: 0.45, gain: 0.45, delay: [0.08, 0.4], pitch: 0.88 } },
  far: { pitch: 0.035, open: [2500, 7000], level: 2, late: 0.1 },
  lurk: { ...MATTER, late: 0, second: { chance: 0.5, gain: 0.4, delay: [0.02, 0.07], pitch: 0.9 } },
  way: { ...MATTER, late: 0, second: { chance: 0.6, gain: 0.5, delay: [0.015, 0.06], pitch: 0.86 } },
  mount: { pitch: 0.07, open: [3000, 8500], level: 1.5, late: 0.006, second: { chance: 0.4, gain: 0.4, delay: [0.012, 0.04], pitch: 0.92 } },
  voice: { pitch: 0.07, open: [6000, 15000], level: 1.5, late: 0.05 },
  trap: { pitch: 0.05, open: [9000, 17000], level: 0.6, late: 0 },
  storm: { pitch: 0.06, open: [8000, 17000], level: 1, late: 0 },
  cue: { pitch: 0.018, open: [9000, 17000], level: 0.6, late: 0 }, // (made of tones)
};

/** Those of a group that are not as the rest of it are. */
const OWN: Readonly<Partial<Record<EffectId, EffectLife>>> = {
  'him/heartbeat': { pitch: 0.025, open: [900, 1600], level: 0.6, late: 0 },
  'him/ring': { pitch: 0.05, open: [7000, 12000], level: 1, late: 0 },
  'mind/ring': { pitch: 0.03, open: [7000, 12000], level: 0.6, late: 0 },
  'ail/bleed_beat': { pitch: 0.1, open: [2500, 7000], level: 2, late: 0.03 }, // (twice a second, for as long as it lasts)
  'ail/poison_beat': { pitch: 0.1, open: [2500, 7000], level: 2, late: 0.03 },
  'ail/burn_beat': { pitch: 0.1, open: [2500, 7000], level: 2, late: 0.03 },
  'ail/delirium': { pitch: 0.025, open: [3000, 7000], level: 0.6, late: 0 }, // (a hum: two of them would beat)
  'ail/delirium_end': { pitch: 0.025, open: [3000, 7000], level: 0.6, late: 0 },
  'hold/wrench': { pitch: 0.06, open: [5000, 12000], level: 1.5, late: 0, second: { chance: 0.35, gain: 0.4, delay: [0.03, 0.09], pitch: 0.93 } }, // (as fast as he can press)
  'loot/rare': { pitch: 0.012, open: [9000, 15000], level: 0.5, late: 0 },
  'ship/telegraph': { pitch: 0.01, open: [7000, 12000], level: 1, late: 0 },
  'mount/whisper': { pitch: 0.12, open: [3500, 8000], level: 2, late: 0.05 },
  'cue/splash': { ...MATTER, late: 0 },
  'cue/erupted': { ...MATTER, late: 0 },
  'cue/quaked': { ...MATTER, late: 0 },
  'cue/swept': { ...MATTER, late: 0 },
  'cue/vanish': { ...MATTER, late: 0 },
  'cue/plunge': { ...MATTER, late: 0 },
  'cue/seized': { ...MATTER, late: 0 },
  'cue/release': { ...MATTER, late: 0 },
  'cue/echoes': { pitch: 0.04, open: [7000, 14000], level: 1, late: 0 },
};

export const lifeOf = (id: EffectId): EffectLife => OWN[id] ?? LIVES[id.split('/')[0]!] ?? MATTER;

/** What is heard however many sounds are playing: a warning, and what tells the player that he struck, was struck, is ailing, is held or cannot. */
export const mustBeHeard = (id: EffectId): boolean => /^(trap\/|storm\/|him\/|lurk\/spring|ail\/(bleed|poison|burn|frost|delirium)$|hold\/(clamp|arms|coil|maw)$|cue\/(sight|death|unmade|phase))/.test(id);

export type EffectGroup = 'ui' | 'hands' | 'act' | 'foot' | 'gear' | 'body' | 'him' | 'lamp' | 'mind' | 'loot' | 'arms' | 'ail' | 'hold' | 'cue' | 'mist' | 'tome' | 'vial' | 'paper' | 'gate' | 'lurk' | 'door' | 'trap' | 'room' | 'way' | 'mount' | 'ship' | 'storm' | 'voice' | 'far' | 'bed' | 'drone';

/** In what order the recordings are fetched when the game begins: what the first minute needs, then the rest, a group at a time. The far voices of a place, and every held sound, are fetched when the place is come to (render/audio/effects.ts, held.ts). */
export const EFFECTS_FIRST: readonly EffectGroup[] = ['ui', 'him', 'foot', 'gear', 'arms', 'ail', 'hold', 'hands', 'body', 'lamp', 'act', 'cue', 'loot', 'door', 'mist', 'mount', 'trap', 'lurk', 'room', 'way', 'gate', 'storm', 'mind', 'voice', 'tome', 'vial', 'paper', 'ship'];

export const effectIds = Object.keys(EFFECT_SETS) as EffectId[];
export const effectsIn = (group: EffectGroup): EffectId[] => effectIds.filter((id) => id.startsWith(`${group}/`));
/** Its files, under public/audio, without their extension. */
export const effectFiles = (id: EffectId): string[] => Array.from({ length: EFFECT_SETS[id].takes }, (_, k) => `made/${id}${k + 1}`);
