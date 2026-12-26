/**
 * What comes after each ending, filmed (2026-12-25): the closing words of data/endings.ts, each shown while it happens, between the
 * Court's own scene (data/cutscenesEndings.ts, which goes to black) and the card. Nobody reads these aloud: the words are under the
 * picture. A scene's times are seconds from its beginning. Not in the demo. Data only.
 */

import { ENDINGS, type EndingId } from './endings';
import type { Film, FilmScene } from './film';

const line = (id: EndingId, i: number): string => ENDINGS[id].lines[i];
const [CLEAR, BLACK] = [{ at: 0, fade: 'clear', secs: 1.4 } as const, (at: number, secs = 0.7) => ({ at, fade: 'black', secs }) as const];

const DAWN = (): FilmScene => ({
  id: 'dawn', set: 'reading', text: line('seal', 0),
  words: [{ at: 1.4, hold: 4.2, from: 0, to: 1 }, { at: 7.6, hold: 4.8, from: 1, to: 2 }],
  marks: { open: [3.2, 4.4], rise: [5.8, 5.8], hand: [5.9, 7.0], ash: [8.4, 12.4] },
  shots: [
    { dur: 3.0, eye: [2.6, 1.0, 4.4], eyeTo: [1.7, 1.35, 3.1], at: [-0.1, 2.4, -7], atTo: [-0.2, 1.0, -3], fov: 48, fovTo: 44, sharp: 5.2, sharpTo: 3.8, open: 0.5 },
    { dur: 2.8, eye: [0.02, 1.02, 0.52], eyeTo: [-0.1, 0.96, 0.42], at: [-0.86, 0.7, 0.02], fov: 32, fovTo: 27, roll: -14, rollTo: -9 },
    { dur: 7.0, eye: [0.7, 1.5, 1.5], eyeTo: [0.2, 1.5, 0.92], at: [0.04, 1.02, 0.2], atTo: [0.03, 0.86, 0.5], fov: 42, fovTo: 31, ease: 'settle' },
  ],
  beats: [{ ...CLEAR, secs: 2.2 }, { at: 0, bed: 'boughs', gain: 0.35 }, { at: 0.6, sound: 'bell', gain: 0.35, pitch: 0.8 }, { at: 8.2, sound: 'zannPaper', gain: 0.35, pitch: 0.7 }, BLACK(12.1)],
});
const WOKEN = (): FilmScene => ({
  id: 'woken', set: 'ward', text: line('seal', 1),
  words: [{ at: 0.9, hold: 5.6, from: 0, to: 1 }],
  marks: { lids: [0.4, 1.4], up8: [0.8, 2.7], up1: [1.6, 3.5], up7: [2.4, 4.2], up0: [3.2, 5.0], up10: [3.6, 5.4], up2: [4.3, 6.2], up9: [4.4, 6.2], up3: [5.0, 6.9] },
  shots: [
    { dur: 4.2, eye: [1.1, 1.75, 7.6], eyeTo: [0.7, 1.6, 5.6], at: [-0.5, 0.9, -2], atTo: [-0.4, 0.95, -3], fov: 46, sharp: 6, open: 0.5 },
    { dur: 3.2, eye: [-0.9, 1.6, 3.6], eyeTo: [-1.1, 1.52, 3.2], at: [-3.3, 0.98, 1.3], atTo: [-3.35, 1.0, 1.1], fov: 38 },
  ],
  beats: [CLEAR, { at: 0, bed: 'boughs', gain: 0.3 }, { at: 1.6, sound: 'ancientsCloth', gain: 0.35 }, BLACK(6.8, 0.5)],
});
const LECTURE = (): FilmScene => ({
  id: 'lecture', set: 'lecture', text: line('seal', 1),
  words: [{ at: 0.9, hold: 6.4, from: 1, to: 2 }],
  marks: { reach: [2.4, 3.6], draw: [3.4, 11.2], sees: [11.0, 11.9] },
  shots: [
    { dur: 5.0, eye: [1.5, 1.75, 5.2], eyeTo: [1.0, 1.65, 3.9], at: [0.2, 1.55, -3], atTo: [0.4, 1.55, -3], fov: 44, fovTo: 40 },
    { dur: 7.8, eye: [0.2, 1.8, -0.3], eyeTo: [0.75, 1.62, -0.5], at: [0.85, 1.72, -3], atTo: [1.42, 1.55, -3], fov: 42, fovTo: 40, ease: 'settle' },
  ],
  beats: [CLEAR, { at: 0, bed: 'murmur', gain: 0.25 }, { at: 3.4, sound: 'click', gain: 0.35, pitch: 1.35 }, { at: 5.6, sound: 'click', gain: 0.35, pitch: 1.35 }, { at: 7.8, sound: 'click', gain: 0.35, pitch: 1.35 }, { at: 9.8, sound: 'click', gain: 0.35, pitch: 1.35 }, { at: 11.2, sound: 'bell', gain: 0.4, pitch: 0.7 }, BLACK(12.1)],
});

const GATE = (): FilmScene => ({
  id: 'gate', set: 'gate', text: line('silver_key', 0),
  words: [{ at: 1.4, hold: 5.4, from: 0, to: 1 }],
  marks: { light: [6.2, 10.4] },
  shots: [
    { dur: 5.0, eye: [1.9, 0.75, 4.4], eyeTo: [1.5, 1.05, 1.0], at: [-0.1, 1.5, -4], atTo: [-0.1, 1.6, -9], fov: 50, fovTo: 46, sharp: 3.1, sharpTo: 4.4, open: 0.6 },
    { dur: 5.4, eye: [1.5, 3.0, 1.2], eyeTo: [0.9, 5.2, 6.4], at: [0, 1.1, -8], atTo: [0, 2.6, -24], fov: 50, fovTo: 58, sharp: 4.8, sharpTo: 15, open: 0.4 },
  ],
  beats: [{ ...CLEAR, secs: 2 }, { at: 0, bed: 'wind_ghost', gain: 0.4 }, { at: 0.8, sound: 'choral', gain: 0.6 }, { at: 6, sound: 'choral', gain: 0.6, pitch: 1.12 }, { at: 8.6, fade: 'white', secs: 1.7 }],
});
const VIGIL = (): FilmScene => ({
  id: 'vigil', set: 'reading', text: line('silver_key', 1),
  words: [{ at: 1.0, hold: 5.6, from: 0, to: 1 }, { at: 9.4, hold: 5.6, from: 1, to: 2 }],
  marks: { days: [0.4, 8.2] },
  shots: [
    { dur: 4.6, eye: [3.2, 1.75, 4.7], eyeTo: [2.7, 1.6, 4.0], at: [0.1, 0.95, -1.6], atTo: [0.1, 0.95, -1.6], fov: 46 },
    { dur: 3.8, eye: [-0.85, 1.25, 1.9], eyeTo: [-0.6, 1.2, 1.6], at: [0.9, 1.0, -0.9], atTo: [1.0, 1.02, -0.95], fov: 38 },
    { dur: 7.6, eye: [1.5, 1.45, 1.0], eyeTo: [-0.5, 1.75, 3.6], at: [1.15, 1.05, -1.0], atTo: [-0.35, 0.8, -0.4], fov: 38, fovTo: 46 },
  ],
  beats: [CLEAR, { at: 0, bed: 'wind', gain: 0.22 }, { at: 1.6, sound: 'page', gain: 0.4 }, { at: 4.8, sound: 'page', gain: 0.4 }, { at: 8.4, sound: 'bell', gain: 0.5, pitch: 0.85 }, BLACK(15.2)],
});

const COURT = (): FilmScene => ({
  id: 'court', set: 'court', text: line('herald', 0),
  words: [{ at: 1.2, hold: 2.4, from: 0, to: 1 }, { at: 4.4, hold: 5.6, from: 1, to: 2 }],
  marks: { reach: [3.0, 4.6], takes: [4.4, 5.4], up: [5.6, 8.0], open: [7.6, 11.6] },
  shots: [
    { dur: 4.2, eye: [3.4, 0.7, 1.0], eyeTo: [2.7, 0.85, 0.8], at: [0, 1.0, -0.1], atTo: [0, 1.05, -0.08], fov: 42, fovTo: 38, light: 1.9 },
    { dur: 3.4, eye: [1.18, 1.1, 0.02], eyeTo: [1.02, 1.36, 0.16], at: [0.08, 1.0, -0.03], atTo: [0.05, 1.24, 0.02], fov: 40, light: 1.45 },
    { dur: 4.6, eye: [1.3, 1.45, 1.35], eyeTo: [1.35, 1.2, 2.3], at: [-0.05, 1.72, -0.5], atTo: [0.02, 1.75, -0.6], fov: 40, fovTo: 48, light: 1.8 },
  ],
  beats: [{ ...CLEAR, secs: 2 }, { at: 0, bed: 'wind_ghost', gain: 0.45 }, { at: 3.4, sound: 'whisper', gain: 0.6, pitch: 0.8 }, { at: 7.8, sound: 'azathothFlute', gain: 0.45, pitch: 0.8 }, { at: 9, sound: 'boom', gain: 0.5, pitch: 0.5 }, BLACK(11.5)],
});
const RESTED = (): FilmScene => ({
  id: 'rested', set: 'reading', text: line('herald', 1),
  words: [{ at: 1.0, hold: 3.6, from: 0, to: 1 }, { at: 5.6, hold: 4.2, from: 1, to: 2 }, { at: 10.6, hold: 4.4, from: 2, to: 3 }],
  marks: { look: [1.2, 3.0], glance: [7.8, 9.6], shadow: [10.4, 13.4] },
  shots: [
    { dur: 4.9, eye: [0.9, 1.35, 2.7], eyeTo: [0.6, 1.3, 2.0], at: [0.1, 1.15, 0], atTo: [0.1, 1.22, 0], fov: 38, fovTo: 34 },
    { dur: 5.1, eye: [0.75, 1.5, 1.3], eyeTo: [0.6, 1.5, 0.9], at: [-1.3, 1.4, -6], atTo: [-1.35, 1.42, -6], fov: 34, fovTo: 31, sharp: 1.4, sharpTo: 7.4 },
    { dur: 6.4, eye: [1.5, 1.66, 4.9], eyeTo: [1.95, 1.52, 3.7], at: [-0.35, 1.45, 9], atTo: [-0.2, 1.4, 9], fov: 38, fovTo: 39, sharp: 2.9, sharpTo: 5.4, ease: 'settle' },
  ],
  beats: [CLEAR, { at: 0, bed: 'boughs', gain: 0.3 }, { at: 1.4, sound: 'bell', gain: 0.3, pitch: 0.8 }, { at: 10.6, bed: 'wind_ghost', gain: 0.35, secs: 2.5 }, { at: 11.4, sound: 'whisper', gain: 0.6, pitch: 0.7 }, { at: 13, sound: 'azathothFlute', gain: 0.35, pitch: 0.7 }, BLACK(15.6)],
});

/** Made when asked for: the demo, which reaches no ending, never asks, and none of this is in it. */
export const endingFilms = (): Readonly<Record<EndingId, Film>> => ({
  seal: { id: 'seal', scenes: [DAWN(), WOKEN(), LECTURE()] },
  silver_key: { id: 'silver_key', scenes: [GATE(), VIGIL()] },
  herald: { id: 'herald', scenes: [COURT(), RESTED()] },
});
