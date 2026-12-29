/**
 * What is heard while somebody is in the investigator's care (2026-12-29; docs/IN_YOUR_CARE.md 3, 4.3; systems/careNight.ts says when). On the North Wharf: an old man's snoring, the
 * planks under feet that take care about it, somebody who goes into the water without a splash and comes up out of it, the glass of the harbour lamp, the tide. As long as he is
 * pulled at, the planks and his coat give at every pull; and that is what stops, when he is lost. Then there is a pen on paper, not near. Recorded sets where there are any, with a
 * recipe for what nobody has recorded. Read-only on the simulation.
 */

import type { V3 } from '../../core/geom';
import { DEEDS } from '../../data/deeds';
import { noise, tone, type Sound } from '../../data/sounds';
import type { Game } from '../../systems/components';
import type { GameEvents } from '../../systems/gameEvents';

type Heard = GameEvents['CareSound']['what'];
type Play = (set: string, at: V3 | null, o?: { gain?: number; pitch?: number; delay?: number }) => boolean;
type Recipe = (key: string, sound: Sound, o: { at?: V3 | null; gain?: number; pitch?: number; vary?: number; range?: number }) => boolean;

/** In through the nose, with the palate rattling in it, and out through slack lips: a man of ninety-six, on his back. */
const SNORE: Sound = [
  tone('sawtooth', 62, 1.25, 0.2, { to: 74, attack: 0.5, vibrato: [23, 190], filter: { type: 'bandpass', hz: 420, to: 640, q: 1.3 } }),
  noise('bandpass', 520, 1.25, 0.2, { to: 860, q: 1.1, attack: 0.55 }),
  tone('sine', 88, 1.1, 0.1, { to: 104, attack: 0.5, vibrato: [23, 140] }),
  noise('bandpass', 900, 1.5, 0.15, { at: 1.75, to: 380, q: 0.8, attack: 0.2 }),
  tone('sine', 132, 0.09, 0.05, { at: 1.78, to: 96 }), // (the lips give)
  tone('sine', 120, 0.07, 0.035, { at: 2.0, to: 92 }),
];

/** Under the planks, as it turns: one long breath, in and out. */
const TIDE: Sound = [
  noise('lowpass', 240, 3.2, 0.34, { to: 620, attack: 1.7 }),
  noise('bandpass', 360, 3.8, 0.2, { at: 2.5, to: 150, q: 0.7, attack: 0.9 }),
  tone('sine', 46, 5, 0.18, { to: 39, attack: 1.6 }),
];

/** The mantle of the lamp: it pops, the glass ticks as it cools. */
const LAMP: Sound = [
  noise('bandpass', 1500, 0.09, 0.34, { to: 420, q: 1.2 }),
  tone('sine', 190, 0.16, 0.2, { to: 74 }),
  ...[0.5, 0.86, 1.5].map((at, i) => tone('triangle', 2900 + i * 370, 0.035, 0.08 - i * 0.018, { at, to: 2500 + i * 300 })),
];

/** The water takes him, and there is hardly a splash. */
const TAKEN: Sound = [
  noise('lowpass', 900, 0.4, 0.3, { to: 210, attack: 0.05 }),
  tone('sine', 150, 0.3, 0.14, { to: 58, at: 0.05 }),
  noise('bandpass', 620, 1.3, 0.08, { at: 0.35, to: 240, q: 1.4, attack: 0.3 }), // (a few rings of it against the piles)
];

/** A steel nib: some words, a dip, some words. */
const strokes = (from: number, lengths: readonly number[]): Sound => {
  let at = from;
  return lengths.flatMap((dur, i) => {
    const layer = noise('bandpass', i % 2 ? 3100 : 4300, dur, 0.1 + 0.03 * (i % 3), { at, to: i % 2 ? 4500 : 3000, q: 2.2, attack: dur * 0.35 });
    at += dur + 0.028 + 0.05 * ((i * 7) % 5 === 0 ? 1 : 0);
    return [layer];
  });
};
const PEN: Sound = [...strokes(0, [0.09, 0.06, 0.12, 0.05, 0.08, 0.15, 0.06, 0.1]), ...strokes(1.35, [0.07, 0.13, 0.05, 0.09, 0.06, 0.16]), noise('highpass', 2600, 0.05, 0.08, { at: 2.35 })];

export function createCareAudio(g: Game, recipe: Recipe, recorded: Play): void {
  if (__DEMO__) return;
  const plays: Readonly<Record<Heard, (at: V3) => void>> = {
    snore: (at) => void recipe('care:snore', SNORE, { at, gain: 0.95, vary: 0.5, range: 26 }),
    boards(at) { // three steps, and then nothing: whoever it is has stopped to listen
      recorded('creak', at, { gain: 0.5, pitch: 0.8 });
      for (const [delay, gain] of [[0.25, 0.5], [0.95, 0.62], [1.7, 0.5]] as const) recorded('stepBoards', at, { gain, pitch: 0.82, delay });
    },
    splash: (at) => void recipe('care:water', TAKEN, { at, gain: 1, vary: 0.3, range: 40 }),
    climbs(at) {
      recorded('seaHands', at, { gain: 0.5, pitch: 0.95 });
      recorded('stepWater', at, { gain: 0.8, pitch: 0.8, delay: 0.35 });
      recorded('stepBoards', at, { gain: 0.7, pitch: 0.78, delay: 1.25 });
    },
    lamp: (at) => void recipe('care:lamp', LAMP, { at, gain: 0.8, vary: 0 }),
    tide: (at) => void recipe('care:tide', TIDE, { at, gain: 0.9, vary: 0, range: 60 }),
    pull(at) {
      recorded('creak', at, { gain: 0.42, pitch: 0.92 });
      recorded('ancientsCloth', at, { gain: 0.34, pitch: 1.05, delay: 0.12 });
      recorded('stepBoards', at, { gain: 0.4, pitch: 0.9, delay: 0.3 });
    },
  };
  g.events.on('CareSound', ({ what, at }) => plays[what](at));
  g.events.on('Deed', ({ id }) => { // the line that is written of whoever was lost
    if (DEEDS[id]?.lines?.near) recipe('care:pen', PEN, { gain: 1.1, vary: 0 });
  });
}
