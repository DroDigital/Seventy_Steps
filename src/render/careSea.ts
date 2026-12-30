/**
 * The picture turns to the sea (2026-12-29; docs/IN_YOUR_CARE.md 4.3): the man at the shore end has been told to take him home, and the investigator looks at the water, which is what
 * one does then. One long shot from behind, with nothing in it; what goes on behind one is only heard: a good many people, taking care about it. The sentence is his own, and nobody
 * says it. systems/careNight.ts turns him, and does behind him what is done. Render only.
 */

import { careOf } from '../data/careFolk';
import { CARE_NIGHT } from '../data/careNight';
import { shot, to, type Beat, type Scene } from '../data/cutscenes';
import type { Game } from '../systems/components';
import type { Cinema } from './cinema';

/** Those who go by behind him, one after the other and not in step: seconds, how near, how heavy. */
const STEPS: readonly (readonly [at: number, gain: number, pitch: number])[] = [
  [2.1, 0.3, 0.86], [2.75, 0.34, 0.8], [3.05, 0.26, 0.92], [3.5, 0.42, 0.82], [3.95, 0.3, 0.9], [4.2, 0.4, 0.78], [4.7, 0.36, 0.88], [5.0, 0.44, 0.82], [5.55, 0.3, 0.94],
  [6.6, 0.4, 0.74], [7.15, 0.4, 0.72], [7.7, 0.34, 0.75], [8.3, 0.24, 0.78], // (slower, and all together: they are carrying something)
];

const seaScene = (words: string): Scene => ({
  id: 'care:sea',
  sim: 'slow',
  slow: 1,
  blend: [1.8, 1.4],
  shots: [shot({ dur: CARE_NIGHT.sea - 0.6, on: 'player', yaw: to(199, 187), dist: to(1.5, CARE_NIGHT.seaLens), up: to(1.62, 1.9), look: to(0.98, 1.02), fov: to(50, 46), ease: 'inout', sway: 0.22 })],
  beats: [
    { at: 1.4, caption: words, hold: CARE_NIGHT.sea - 2.6 },
    ...STEPS.map(([at, gain, pitch]): Beat => ({ at, set: 'stepBoards', gain, pitch })),
    { at: 2.4, set: 'creak', gain: 0.25, pitch: 0.8 },
    { at: 6.9, set: 'creak', gain: 0.4, pitch: 0.7 },
  ],
});

export interface CareSea {
  update(): void;
}

export function createCareSea(g: Game, cinema: Pick<Cinema, 'play'>): CareSea | null {
  if (__DEMO__) return null;
  let looks = false;
  return {
    update() {
      const now = !!g.care?.sea;
      if (now && !looks) void cinema.play(seaScene(careOf(g.care!.id)?.reads[careOf(g.care!.id)?.gave?.seen ?? ''] ?? ''));
      looks = now;
    },
  };
}
