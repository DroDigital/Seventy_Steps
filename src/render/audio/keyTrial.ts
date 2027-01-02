/**
 * The silver key at the Court, tried and held back (2026-12-29; docs/OUTSIDENESS.md 9.5), heard: silver turning in nothing, hardly to be heard, and
 * where it will go no farther one short dry stop, laid on the frame on which it is seen to stop (data/finale.ts `KEY_TRIAL`). Read-only on the
 * simulation.
 */

import type { V3 } from '../../core/geom';
import { KEY_STOPS, KEY_TRIAL } from '../../data/finale';
import { noise, tone, type Sound } from '../../data/sounds';
import type { Game } from '../../systems/components';

const { reach, stop } = KEY_TRIAL;

export const KEY_STOP: Sound = [
  noise('bandpass', 1250, stop, 0.05, { at: reach, to: 2100, q: 5, attack: 0.24 }), // it turns
  noise('bandpass', 2700, 0.026, 0.42, { at: KEY_STOPS, q: 4 }), // and is stopped: metal on something that is no metal
  tone('triangle', 410, 0.05, 0.2, { at: KEY_STOPS, to: 250 }),
  tone('sine', 118, 0.12, 0.36, { at: KEY_STOPS, to: 66 }),
  noise('bandpass', 2300, 0.016, 0.1, { at: KEY_STOPS + 0.05, q: 6 }), // the ring of it against the stop, as short as it is seen
];

export function createKeyTrial(g: Game, recipe: (key: string, sound: Sound, o: { at: V3; gain: number }) => boolean): void {
  if (__DEMO__) return;
  g.events.on('KeyTried', ({ at }) => void recipe('court:key', KEY_STOP, { at, gain: 0.9 }));
}
