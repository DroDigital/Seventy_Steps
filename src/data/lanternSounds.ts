/**
 * 2026-12-28, the lantern heard (numbers and recipes only; docs/LANTERN.md, docs/SOUND.md). What his hands do at it, on the frames of their clips
 * (render/audio/lanternFoley.ts): a flask touched at the belt, opened, poured, its last drops, and the shutter. And its own voice
 * (render/audio/lanternVoice.ts): how each oil catches, the quiet burning that is each one's own, the flutter as it fails, and the sigh as the last
 * of it goes. Plain oil makes no sound, as it never has (docs/ATMOSPHERE.md left a bed that is always there out), so that what is heard at his hip
 * says that an oil burns, and which. The recordings are cut by tools/lantern_sounds.py. Nothing of it rings: the author would hear no metal as he
 * walks (docs/DECISIONS.md, round 83).
 */

import type { LanternOilId } from './lanternOils';
import type { FlameSpec } from './lightSounds';
import type { SampleSetId } from './samples';
import { noise, tone, type Sound } from './sounds';

/** One hearing of a set of recordings: at `gain` of its level, `pitch` times its rate. */
export interface Heard {
  set: SampleSetId;
  gain: number;
  pitch: number;
}

/** An oil's own burning, a loop at `gain` into the ambience: a recording under public/audio, or a flame drawn in code (render/audio/hearthTexture.ts). */
export type Burning = { gain: number } & ({ loop: string } | { drawn: FlameSpec });

export interface OilSound {
  opens: Heard; // the flask's stopper, cap or lid
  catches: Heard; // the flame takes it
  burns: Burning | null; // null: it burns without a sound
}

export const OIL_SOUNDS: Readonly<Record<LanternOilId, OilSound>> = {
  olibanum: { opens: { set: 'oilCork', gain: 1, pitch: 1 }, catches: { set: 'lanternCatch', gain: 0.9, pitch: 1.08 }, burns: { loop: 'amb/lantern_olibanum', gain: 0.06 } }, // resin, ticking and spitting
  petrol: { opens: { set: 'oilCap', gain: 1, pitch: 1 }, catches: { set: 'lanternBurst', gain: 1, pitch: 1.1 }, burns: { loop: 'amb/lantern_petrol', gain: 0.075 } }, // it goes up at a rush, and burns with one
  sanctuary: { opens: { set: 'oilLid', gain: 1, pitch: 1 }, catches: { set: 'lanternCatch', gain: 0.7, pitch: 0.98 }, burns: null }, // the only one that is wholly still
  river: { opens: { set: 'oilCork', gain: 0.9, pitch: 0.84 }, catches: { set: 'lanternCatch', gain: 0.9, pitch: 0.74 }, burns: { loop: 'amb/lantern_river', gain: 0.085 } }, // a flame that laps, as water does
  ghazi: { opens: { set: 'oilLid', gain: 0.9, pitch: 0.86 }, catches: { set: 'lanternCatch', gain: 0.65, pitch: 1.24 }, burns: { drawn: { body: 0, rumble: 200, flutter: 0.2, hiss: 0.16, pops: 16, pop: 0.7, band: [3000, 7600], seed: 41 }, gain: 0.05 } }, // the powder, grain by grain
  dothur: { opens: { set: 'oilCork', gain: 1, pitch: 0.72 }, catches: { set: 'lanternBurst', gain: 0.85, pitch: 0.64 }, burns: { loop: 'amb/lantern_dothur', gain: 0.15 } }, // torches in a hall, a long way down
};

/** The frames of his two moves at the lantern (data/moves.ts `pour`, `hood`) at which each sound begins: as the picture has them (data/lanternLook.ts LANTERN_POUR, LANTERN_HOOD). */
export const LANTERN_FRAMES = {
  pour: { opens: 12, glugs: 27, lands: 41, lifts: 42, drops: [57, 59.5] }, // (`lifts`: the hood, when it is down over the flame he pours to)
  hood: { slides: 8 }, // (its tock, a third of a second on, as the drum meets the tank)
} as const;

export const LANTERN_VOICE = {
  pan: -0.35, // it hangs at his left hip
  pours: 1, // how loud the oil is leaving the flask, landing, and dripping, against its sets
  lands: 0.8,
  drips: [1, 0.6],
  flick: [0.5, 0.5], // the share of a burning that is always there, and the share that follows the flame
  ease: 0.35, // seconds: a level glides
  quick: 0.05, // seconds: the flame's flicker does
  fades: 1.8, // seconds after an oil is gone that its loop is let go
  open: 12000, // Hz: the top of it...
  hooded: { cutoff: 620, level: 0.55 }, // ...and under its shutter
  fails: { every: [1.7, 0.45], gain: [0.55, 1] }, // as the oil fails (data/lanternOils.ts `wanes`): seconds between two flutters and how loud, from the first to the last
  texture: { rate: 24000, seconds: 4, level: 0.08 }, // a flame drawn in code: at the rms of the recordings
  bared: { gain: 0.6, range: 18 },
  sears: { gain: 0.5, range: 15, every: [1.3, 2.4] }, // the light of petrol on a foe's skin: seconds between two hearings, over all of them (it bites twice a second)
} as const;

/** What the light of Ibn Ghazi's powder lays bare: "an instant's flash of grey cloud", heard as a handful of dry powder thrown. */
export const BARED: Sound = [
  noise('highpass', 3600, 0.42, 0.34, { attack: 0.012 }), noise('bandpass', 1500, 0.3, 0.42, { to: 720, q: 0.8, attack: 0.02 }), tone('sine', 118, 0.26, 0.12, { to: 64, attack: 0.02 }),
  ...[0.09, 0.14, 0.2, 0.27, 0.36, 0.47].map((at, k) => noise('highpass', 4300 + 350 * (k % 3), 0.02, 0.24 - 0.03 * k, { at, attack: 0.002 })), // grains of it falling
];
