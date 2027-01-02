/**
 * What comes after each ending, filmed (2026-12-25): the closing words of data/endings.ts, each shown while it happens, between the
 * Court's own scene (data/cutscenesEndings.ts, which goes to black) and the card. Nobody reads these aloud: the words are under the
 * picture. A scene's times are seconds from its beginning. Not in the demo. Data only.
 */

import { ENDINGS, type EndingId } from './endings';
import type { Film, FilmScene } from './film';

const line = (id: EndingId, i: number): string => ENDINGS[id].lines[i];
const CLEAR = { at: 0, fade: 'clear', secs: 2 } as const;
const BLACK = (at: number, secs = 0.7) => ({ at, fade: 'black', secs }) as const;

const DAWN = (): FilmScene => ({
  id: 'dawn', set: 'reading', text: line('seal', 0),
  words: [{ at: 1.4, hold: 4.2, from: 0, to: 1 }, { at: 7.6, hold: 4.8, from: 1, to: 2 }],
  marks: { open: [3.2, 4.4], rise: [5.8, 5.8], hand: [6.2, 7.5], ash: [8.6, 12.6] },
  shots: [
    { dur: 3.0, eye: [2.6, 1.0, 4.4], eyeTo: [1.7, 1.35, 3.1], at: [-0.1, 2.4, -7], atTo: [-0.2, 1.0, -3], fov: 48, fovTo: 44, sharp: 5.2, sharpTo: 3.8, open: 0.5 },
    { dur: 2.8, eye: [-0.62, 0.86, 1.02], eyeTo: [-0.72, 0.83, 0.92], at: [-0.84, 0.72, 0], atTo: [-0.85, 0.725, 0], fov: 27, fovTo: 24 },
    { dur: 3.0, eye: [1.25, 1.02, 1.95], eyeTo: [1.0, 1.08, 1.7], at: [0.06, 0.95, 0.3], atTo: [0.06, 0.93, 0.34], fov: 38, fovTo: 35, ease: 'glide' },
    { dur: 4.0, eye: [-0.3, 1.12, 1.22], eyeTo: [-0.2, 1.0, 1.18], at: [0.115, 0.695, 0.66], atTo: [0.105, 0.665, 0.68], fov: 17, fovTo: 16, ease: 'settle' },
  ],
  beats: [CLEAR],
});
const WOKEN = (): FilmScene => ({
  id: 'woken', set: 'ward', text: line('seal', 1),
  into: { secs: 1.5, glow: [0.8, 0.62, 0.36], at: [0.5, 0.7], to: [0.3, 0.62], back: 0.5, blur: 0.012 }, // (one window's morning is another's)
  words: [{ at: 0.9, hold: 5.6, from: 0, to: 1 }],
  marks: { lids: [0.4, 1.4], up7: [0.5, 3.4], up9: [1.2, 4.0], up1: [1.7, 4.7], up10: [2.2, 5.0], up8: [2.9, 5.8], shades: [5.4, 6.8], up2: [3.6, 6.5], up3: [4.3, 7.2] },
  shots: [
    { dur: 4.2, eye: [-1.2, 1.72, 8.2], eyeTo: [-0.75, 1.5, 6.5], at: [0.75, 0.95, -1], atTo: [1.05, 0.95, -1.4], fov: 46, fovTo: 43, ease: 'glide', sharp: 6, sharpTo: 5, open: 0.5 },
    { dur: 3.2, eye: [3.86, 1.4, 0.46], eyeTo: [3.84, 1.46, 0.56], at: [0, 1.62, 1.45], atTo: [0, 1.6, 1.6], fov: 44, fovTo: 41, sharp: 5.5, sharpTo: 0.9, pull: [0.5, 1.6], open: 0.6 }, // (he comes up out of the dark before the lens, between it and the sun)
  ],
});
const LECTURE = (): FilmScene => ({
  id: 'lecture', set: 'lecture', text: line('seal', 1),
  into: { secs: 1.2, blur: 0.03, push: 0.1 },
  words: [{ at: 0.9, hold: 6.4, from: 1, to: 2 }],
  marks: { reach: [2.2, 3.4], draw: [3.4, 10.1] },
  shots: [
    { dur: 4.6, eye: [2.3, 1.36, 6.5], eyeTo: [1.05, 1.5, 4.9], at: [0.0, 1.75, -3], atTo: [0.75, 1.72, -3], fov: 40, fovTo: 36, ease: 'glide', sharp: 9.2, sharpTo: 7.4, open: 0.7 },
    { dur: 4.4, eye: [-0.32, 1.62, -2.2], eyeTo: [0.02, 1.5, -2.28], at: [1.05, 1.86, -2.72], atTo: [1.42, 1.7, -2.74], fov: 38, fovTo: 34, sharp: 1.1, sharpTo: 1.75, pull: [1.2, 2.4], open: 0.8 },
    { dur: 4.2, eye: [0.62, 1.8, 0.05], eyeTo: [1.12, 1.66, -0.72], at: [1.12, 1.74, -3], atTo: [1.5, 1.62, -3], fov: 42, fovTo: 38, ease: 'glide', open: 0.6 },
  ],
  beats: [BLACK(12.1)],
});

const GATE = (): FilmScene => ({
  id: 'gate', set: 'gate', text: line('silver_key', 0),
  words: [{ at: 1.4, hold: 5.4, from: 0, to: 1 }],
  marks: { light: [6.2, 10.4] },
  shots: [
    { dur: 5.0, eye: [-2.35, 0.75, -7.4], eyeTo: [-1.75, 1.5, -9.6], at: [0.1, 1.75, -2.2], atTo: [0.35, 1.5, -5.6], fov: 44, fovTo: 38, ease: 'glide', sharp: 5.6, sharpTo: 6.6, open: 0.6 },
    { dur: 5.4, eye: [1.5, 1.5, 2.0], eyeBy: [1.2, 3.1, 4.6], eyeTo: [0.35, 5.6, 8.4], at: [-0.1, 1.9, -8], atBy: [0, 2.6, -14], atTo: [0, 4.6, -24], fov: 42, fovTo: 52, ease: 'glide', sharp: 5.4, sharpTo: 26, open: 0.35 },
  ],
  beats: [CLEAR],
});
const VIGIL = (): FilmScene => ({
  id: 'vigil', set: 'reading', text: line('silver_key', 1),
  into: { secs: 1.8, glow: [0.9, 0.7, 0.42], at: [0.5, 0.58], to: [0.46, 0.78], push: 0.3, back: 0.4 }, // (the sun in the Gate is the sun in the window)
  words: [{ at: 1.0, hold: 5.6, from: 0, to: 1 }, { at: 9.4, hold: 5.6, from: 1, to: 2 }],
  marks: { days: [0.4, 8.2] },
  shots: [
    { dur: 4.6, eye: [3.2, 1.75, 4.7], eyeTo: [2.7, 1.6, 4.0], at: [0.1, 0.95, -1.6], atTo: [0.1, 0.95, -1.6], fov: 46 },
    { dur: 3.8, eye: [-0.85, 1.25, 1.9], eyeTo: [-0.6, 1.2, 1.6], at: [0.9, 1.0, -0.9], atTo: [1.0, 1.02, -0.95], fov: 38 },
    { dur: 7.6, eye: [1.5, 1.45, 1.0], eyeTo: [-0.5, 1.75, 3.6], at: [1.15, 1.05, -1.0], atTo: [-0.35, 0.8, -0.4], fov: 38, fovTo: 46 },
  ],
  beats: [BLACK(15.2)],
});

const COURT = (): FilmScene => ({
  id: 'court', set: 'court', text: line('herald', 0),
  words: [{ at: 1.2, hold: 2.4, from: 0, to: 1 }, { at: 4.4, hold: 5.6, from: 1, to: 2 }],
  marks: { reach: [3.0, 4.6], takes: [4.4, 5.4], up: [5.6, 8.0], open: [7.6, 11.6] },
  shots: [
    { dur: 4.2, eye: [5.4, 0.62, 1.7], eyeTo: [3.7, 0.86, 1.15], at: [-0.3, 1.5, -0.2], atTo: [-0.1, 1.18, -0.1], fov: 42, fovTo: 38, ease: 'glide', open: 0.3 },
    { dur: 3.4, eye: [1.18, 1.1, 0.02], eyeTo: [1.02, 1.36, 0.16], at: [0.08, 1.0, -0.03], atTo: [0.05, 1.24, 0.02], fov: 40, ease: 'glide' },
    { dur: 4.6, eye: [1.6, 1.44, 0.95], eyeBy: [1.9, 1.22, 1.5], eyeTo: [2.3, 0.92, 2.15], at: [-0.05, 1.7, -0.55], atBy: [-0.05, 1.75, -0.6], atTo: [-0.1, 1.95, -0.7], fov: 40, fovTo: 50, ease: 'glide' },
  ],
  beats: [CLEAR],
});
const RESTED = (): FilmScene => ({
  id: 'rested', set: 'reading', text: line('herald', 1),
  into: { secs: 1.6, blur: 0.02, at: [0.46, 0.77], to: [0.55, 0.8], push: 0.3, back: 0.5 }, // (the red light behind the two is the last to go, and lies where the window is)
  words: [{ at: 1.0, hold: 3.6, from: 0, to: 1 }, { at: 5.6, hold: 4.2, from: 1, to: 2 }, { at: 10.6, hold: 4.4, from: 2, to: 3 }],
  marks: { look: [1.2, 3.0], glance: [7.8, 9.6], shadow: [10.4, 13.4] },
  shots: [
    { dur: 4.9, eye: [1.3, 1.3, 2.7], eyeTo: [0.95, 1.24, 2.15], at: [-0.22, 1.08, 0], atTo: [-0.16, 1.14, 0], fov: 36, fovTo: 32, ease: 'glide' },
    { dur: 5.1, eye: [0.85, 1.46, 1.35], eyeTo: [0.7, 1.46, 1.0], at: [-0.72, 1.32, -6], atTo: [-0.62, 1.34, -6], fov: 34, fovTo: 31, sharp: 1.3, sharpTo: 7.7, pull: [1.0, 2.6], open: 0.8 },
    { dur: 6.4, eye: [1.5, 1.66, 4.9], eyeTo: [1.95, 1.52, 3.7], at: [-0.35, 1.45, 9], atTo: [-0.2, 1.4, 9], fov: 38, fovTo: 39, sharp: 2.9, sharpTo: 5.4, ease: 'settle' },
  ],
  beats: [BLACK(15.6)],
});

/** Made when asked for: the demo, which reaches no ending, never asks, and none of this is in it. */
export const endingFilms = (): Readonly<Record<EndingId, Film>> => ({
  seal: { id: 'seal', scenes: [DAWN(), WOKEN(), LECTURE()] },
  silver_key: { id: 'silver_key', scenes: [GATE(), VIGIL()] },
  herald: { id: 'herald', scenes: [COURT(), RESTED()] },
});
