/**
 * The opening, filmed (2026-12-25): the five cards of data/intro.ts, each a scene in a set of its own, cut to the narrator's own
 * recordings: a scene's times are seconds from its beginning, and its words, its marks and its cuts are laid where he says them (`V`
 * is when he begins). The words themselves are the cards', in whatever language they are shown. The title's theme plays on beneath all of it from
 * wherever it has come to (`score`), and is itself again as the lens goes out over the town. Data only.
 */

import { INTRO, introText } from './intro';
import { lengthOf, type Film, type FilmScene } from './film';

/** Seconds from a scene's beginning to the narrator's. */
const V = 1.5;
/** How long each card's recording is (public/voice), by its place among them: a take made again is measured again (tests/films.test.ts). */
export const READ_SECONDS = [14.68, 18.2, 10.99, 13.32, 14.36] as const;

const card = (i: number): Pick<FilmScene, 'date' | 'say' | 'text' | 'voice'> => ({ date: INTRO[i].heading, say: INTRO[i].say, text: introText(INTRO[i]), voice: V });

const TRAIN: FilmScene = {
  id: 'train', set: 'train', ...card(0),
  words: [{ at: V, hold: 1.3, from: 0, to: 1 }, { at: V + 1.95, hold: 4.4, from: 1, to: 2 }, { at: V + 7, hold: 2.6, from: 2, to: 3 }, { at: V + 10.3, hold: 0.9, from: 3, to: 4 }, { at: V + 12.05, hold: 0.35, from: 4, to: 5 }], // (the name that stands under the telegram is said, and gone from the screen, before anybody is in the glass: nobody takes it for his)
  hush: [12, 13.12], // (...and for that the narrator waits a second less before it)
  marks: {
    glass: [1.1, 2.9], // what is in the window is looked at, and no longer what is beyond it
    fold: [V + 7.15, V + 8], press: [V + 8.1, V + 8.65], away: [V + 8.7, V + 9.35], slip: [V + 9.25, V + 9.6], rest: [V + 9.6, V + 10.05], // the telegram: one half over on the other, a thumb down the crease, to his coat and into it; and his hand lies there
    look: [V + 10.2, V + 11.3],
    tunnel: [V + 11.9, V + 12],
  },
  shots: [
    { dur: 3.3, eye: [0.44, 1.2, 0.62], eyeTo: [0.32, 1.19, 0.5], at: [-1, 1.31, -0.2], atTo: [-1, 1.27, -0.26], fov: 36, fovTo: 33, sharp: 180, sharpTo: 2.5, pull: [1.1, 2.9] },
    { dur: 4.9, eye: [-0.368, 1.212, -0.462], eyeTo: [-0.402, 1.151, -0.421], at: [-0.42, 0.843, -0.214], atTo: [-0.42, 0.835, -0.236], fov: 47, fovTo: 40, roll: -3, rollTo: 0 }, // (under the brim of his hat, and clear of it)
    { dur: 4.6, eye: [0.85, 1.1, 0.55], eyeTo: [0.36, 1.24, 0.14], at: [-0.9, 0.99, 0.11], atTo: [-0.58, 1.125, -0.45], fov: 52, fovTo: 38, ease: 'settle' }, // from the seat opposite him, on which nobody is, in to what he does
    { dur: 7.1, eye: [0.85, 1.438, -0.415], eyeBy: [0.75, 1.43, -0.68], eyeTo: [0.41, 1.44, -0.715], at: [-1, 1.22, 0.12], atBy: [-0.95, 1.235, 0.26], atTo: [-0.9, 1.285, 0.31], fov: 44, fovTo: 38, sharp: 3, sharpTo: 2.58, pull: [1.7, 3], ease: 'settle' }, // round behind his shoulder, until the glass has the seat opposite as the room has it, with nobody on it; and on from there, slowly and straight in, past the brim of his hat, on whoever the glass has there then
  ],
  beats: [{ at: 0.1, fade: 'clear', secs: 2.2 }],
  score: [{ at: 0, level: 0.62, tone: 5000, secs: 1.4 }, { at: V - 0.5, level: 0.3, tone: 2200, secs: 1.6 }, { at: V + 11.7, level: 0.15, tone: 700, secs: 0.6 }, { at: V + 14.4, level: 0.25, tone: 480, secs: 1.6 }],
};

const WARD: FilmScene = {
  id: 'ward', set: 'ward', ...card(1),
  into: { secs: 1.6, push: 1.9, at: [0.57, 0.52], blur: 0.01, first: 'bright', through: [[-1.045, 0.93, 0.66], [-1.045, 1.82, 0.66], [-1.045, 1.82, -0.35], [-1.045, 0.93, -0.35]], fades: 0.22 }, // (into the black of the window, and the ward lies beyond it, by its moonlight; what hangs and sits round it goes by on either side)
  words: [{ at: V, hold: 3.5, from: 0, to: 1 }, { at: V + 4.6, hold: 3.5, from: 1, to: 2 }, { at: V + 9.1, hold: 8.6, from: 2, to: 3, on: [[':', 2.65], ['...', 4.8], ['...', 6.15]] }],
  marks: { lids: [V + 4.2, V + 8.6], stair: [V + 11.7, V + 13.9], key: [V + 13.9, V + 15.25], there: [V + 15.1, V + 15.15], falls: [V + 15.2, V + 15.8], turn: [V + 15.4, V + 16.2], says: [V + 7.9, V + 8.7], say: [V + 9.6, V + 10.4], shifts: [V + 17.1, V + 18.7], near: [V + 17.0, V + 19.3] },
  shots: [
    { dur: V + 2.2, eye: [1.1, 2.05, 6.2], eyeTo: [0.25, 2.1, 4.6], at: [-1.7, 1.25, -4], atTo: [2.35, 0.75, -2.3], fov: 46, fovTo: 37, sharp: 7, sharpTo: 5.6, open: 0.6, ease: 'glide' }, // (along the light, from the windows that it comes in at to who lies in it)
    { dur: 2.05, eye: [2.45, 1.45, -3.35], eyeTo: [2.56, 1.395, -3.42], at: [3.55, 0.73, -4.3], atTo: [3.59, 0.74, -4.28], fov: 24, fovTo: 23, sharp: 1.73, sharpTo: 1.6, open: 0.6 }, // (one of the two, by what sits up for them)
    { dur: 4.45, eye: [-3.16, 1.5, 1.42], eyeTo: [-3.29, 1.23, 1.17], at: [-3.47, 0.74, 0.98], atTo: [-3.565, 0.785, 1.0], fov: 32, fovTo: 27, ease: 'settle' },
    { dur: 3.0, eye: [2.84, 1.2, -5.72], eyeTo: [2.93, 1.19, -5.66], at: [3.31, 0.885, -1.7], fov: 8.5, sharp: 4.05, sharpTo: 6.7, pull: [1.5, 2.3] }, // (from one of them to the next, and they say the same)
    { dur: 2.2, set: 'stair', eye: [-1.3, 2.52, -0.78], eyeBy: [-0.98, 1.3, -0.4], eyeTo: [0.1, -2.9, 0.05], at: [-0.75, 0.78, 0.86], atBy: [-0.66, -2.0, 0.66], atTo: [-0.05, -14, 0.1], fov: 54, fovTo: 70, roll: -4, rollTo: 26, sharp: 3.7, sharpTo: 9, pull: [0.6, 1.9], open: 0.35 },
    { dur: 1.35, set: 'key', eye: [0.02, 0.008, 0.435], eyeTo: [0.004, -0.002, 0.385], at: [0.008, 0.004, 0], fov: 36, ease: 'glide' },
    { dur: 1.15, eye: [2.93, 1.19, -5.66], eyeTo: [2.95, 1.19, -5.64], at: [3.31, 0.87, -1.7], fov: 8.5, sharp: 4.6, open: 0.35 }, // (as they lay before the stair; they know who it is before he is seen)
    { dur: 3.45, eye: [0.21, 1.22, -2.1], eyeBy: [0.13, 1.27, -4.18], eyeTo: [0.05, 1.42, -8.25], at: [0, 1.34, -11], atTo: [0.05, 1.51, -11.75], fov: 33, fovTo: 29, ease: 'gather' }, // (on into the black of his coat, out of which the next lamp comes up)
  ],
  score: [{ at: 0, level: 0.25, tone: 1100, secs: 2 }, { at: V + 9, level: 0.3, tone: 1500, secs: 2.5 }, { at: V + 11.7, level: 0.53, tone: 2600, secs: 0.25 }, { at: V + 13.85, level: 0.06, tone: 3000, secs: 0.12 }, { at: V + 15.25, level: 0.33, tone: 700, secs: 1.2 }, { at: V + 17.6, level: 0.53, tone: 1300, secs: 2 }],
};

const LIBRARY: FilmScene = {
  id: 'library', set: 'reading', ...card(2),
  into: { secs: 1.5, push: 4, at: [0.5, 0.45], blur: 0.01, first: 'bright' }, // (on into the dark of the tall man's coat, until there is nothing else, and a lamp comes up in it)
  words: [{ at: V, hold: 7.9, from: 0, to: 1 }, { at: V + 9.25, hold: 2, from: 1, to: 2 }],
  marks: { flick: [V + 4.3, V + 4.75], gone: [V + 5.98, V + 5.98], look: [V + 9, V + 10.25] }, // (between the two there is only the moon; then the lamps burn again, and there is no floor)
  shots: [
    { dur: V + 3.9, eye: [-1.5, 1.95, -2.2], eyeBy: [-2.35, 1.5, -3.35], eyeTo: [-2.92, 1.06, -4.5], at: [-3.4, 0.9, -5.0], atBy: [-3.54, 0.9, -5.08], atTo: [-3.54, 0.9, -5.15], fov: 40, fovTo: 31.5 }, // (down past the lamp to the cheek on the sleeve)
    { dur: 4.85, eye: [-3.8, 2.5, -6.55], eyeTo: [-3.9, 7.4, -7.1], at: [-3.62, 0.78, -4.75], atTo: [-3.65, 0.0, -4.7], fov: 44, fovTo: 58, roll: 3, rollTo: -16, ease: 'gather', sharp: 1.95, sharpTo: 9, open: 0.6 }, // (from behind him and over him, as he would see it: the sign on the open page stands upright over his head. The lamps fail, they burn again and the floor has gone, and it goes up from him, all without a cut)
    { dur: 1.5, eye: [-0.1, 1.42, -2.45], eyeTo: [-0.2, 1.44, -2.62], at: [-1.55, 1.42, -5.0], atTo: [-1.5, 1.44, -4.95], fov: 36, sharp: 2, sharpTo: 3.72, pull: [0.05, 0.7] }, // (from the back of the one who is meant to the one who asks it of him...)
    { dur: 2.05, eye: [-0.55, 1.55, -3.42], eyeTo: [-0.66, 1.56, -3.54], at: [-2.24, 1.57, -5.42], atTo: [-2.24, 1.58, -5.44], fov: 19.5, fovTo: 18.5 }, // (...and over his shoulder into that one's face, which is at the sleeper still and then at him: one half of it in the light of the table, the other before the window)
  ],
  score: [{ at: 0, level: 0.25, tone: 1400, secs: 1.4 }, { at: V + 4.35, level: 0.14, tone: 700, secs: 0.4 }, { at: V + 5.95, level: 0.53, tone: 2200, secs: 0.3 }, { at: V + 8.75, level: 0.11, tone: 900, secs: 0.12 }, { at: V + 10, level: 0.25, tone: 1500, secs: 2.4 }],
};

const DESK: FilmScene = {
  id: 'desk', set: 'desk', ...card(3),
  into: { secs: 1.3, blur: 0.012, push: 0.9, back: 0.3, at: [0.29, 0.27], to: [0.36, 0.3] }, // (into the hand that he holds out, and it is the one that draws)
  words: [{ at: V, hold: 6.8, from: 0, to: 1 }, { at: V + 7.85, hold: 1.7, from: 1, to: 2 }, { at: V + 10.8, hold: 2.3, from: 2, to: 3 }],
  marks: { draw: [0.9, 6.3], glow: [6.05, 7.5], fades: [7.9, 10], give: [8, 17.3] }, // (what the hands do from these seconds on is told in setDesk.ts)
  shots: [
    { dur: V + 6.4, eye: [0.26, 1.36, 0.5], eyeTo: [0.07, 1.2, 0.16], at: [-0.03, 0.84, -0.31], atTo: [-0.012, 0.775, -0.122], fov: 36, fovTo: 33, roll: 3, rollTo: 0 }, // (from before him: the elbow of the hand that draws goes out to his right, and the sign stands upright, all of it, as it begins to shine)
    { dur: 4.2, eye: [-0.74, 1.27, 1.34], eyeTo: [-0.5, 1.06, 1.2], at: [0.16, 1.185, -0.35], atTo: [0.17, 1.122, -0.08], fov: 42, fovTo: 37.5, ease: 'glide' }, // (he brings the lamp, and the lens goes in on it and on the hand that turns it up, and on the face that it lights)
    { dur: 1.25, eye: [-0.1, 1.245, 0.97], eyeTo: [-0.09, 1.255, 0.93], at: [0.095, 1.34, -0.056], fov: 34.5, ease: 'glide' }, // he looks up from it at the one who will go: a little from his right and from below, both his eyes to be seen, and half of his face in the dark
    { dur: 1.25, eye: [-0.44, 1.14, 0.24], eyeTo: [-0.41, 1.12, 0.27], at: [0.413, 1.303, 0.515], atTo: [0.416, 1.358, 0.509], fov: 29, fovTo: 28.8, ease: 'glide' }, // who does not ask: down at the flame, and the lens comes up with their eyes
    { dur: 2.7, eye: [-1.12, 1.15, 1.46], eyeTo: [-1.0, 1.13, 1.34], at: [0.18, 1.24, 0.16], atTo: [0.17, 1.235, 0.17], fov: 33, ease: 'glide' }, // from one hand into the other
  ],
  score: [{ at: 0, level: 0.25, tone: 1500, secs: 1.4 }, { at: V + 4.6, level: 0.38, tone: 3000, secs: 1.6 }, { at: V + 7.9, level: 0.25, tone: 1600, secs: 1.6 }, { at: V + 14, level: 0.4, tone: 2400, secs: 2.2 }],
};

const BENCH: FilmScene = {
  id: 'bench', set: 'reading', ...card(4),
  into: { secs: 1.5, at: [0.5, 0.314], to: [0.36, 0.31], push: 1.1, back: 0.9, round: 0.14, blur: 0.006 }, // (the dark closes round the lantern's flame, and opens round it where it stands by the bench; the flame goes on a little in the last picture of the one before, and this is where it is as the dark shuts, 16.1 to 16.6 s of it)
  words: [{ at: V, hold: 5.7, from: 0, to: 1 }, { at: V + 6.95, hold: 6.9, from: 1, to: 2, on: [[',', 1.9], ['...', 3.7]] }],
  // the lamps go out first, and his eyes come open on that; then his own goes, and they turn to what is beyond the window; then he stands there
  marks: {
    dark: [V + 5.35, V + 7.1], open: [V + 7.4, V + 8.0], own: [V + 8.0, V + 8.7], turn: [V + 8.15, V + 9.0], dream: [V + 8.8, V + 8.8],
    past: [V + 13.5, V + 15.9], look: [V + 12.4, V + 15.4], wake: [V + 12.0, V + 17.2], grip: [V + 12.9, V + 14.9], stir: [V + 13.6, V + 17.0],
  },
  shots: [
    { dur: V + 2.7, eye: [3.1, 1.9, 5.6], eyeTo: [2.1, 1.6, 4.3], at: [-0.1, 0.9, -1.4], atTo: [-0.1, 0.9, -1.4], fov: 46, fovTo: 43, sharp: 6.2, sharpTo: 4.7, open: 0.6 },
    { dur: 2.6, eye: [1.66, 1.4, -6.2], eyeTo: [1.83, 1.62, -7.1], at: [2.14, 1.45, -8.6], atTo: [2.15, 1.72, -8.6], fov: 31, fovTo: 24, ease: 'glide' }, // it strikes at 5.75
    { dur: 1.9, eye: [-1.4, 0.97, 3.05], eyeTo: [-1.24, 0.91, 2.72], at: [-0.27, 0.53, -1.5], atTo: [-0.3, 0.52, -1.5], fov: 46, sharp: 3.1, sharpTo: 2.8, open: 0.4 }, // from beside the lantern, over him, down the room: the dark closes in on him
    { dur: 1.6, eye: [-0.37, 1.21, 0.37], eyeTo: [-0.41, 1.19, 0.33], at: [-0.775, 0.765, 0.08], atTo: [-0.775, 0.765, 0.075], fov: 21, fovTo: 19, ease: 'glide' }, // over his breast, in under the brim: both his eyes
    { dur: 10.4, eye: [-0.8, 0.78, 0.05], at: [0.05, 3.9, -9], fov: 36, open: 0.4, through: [ // what he sees from there; and the lens gets up, and goes to the window where he stands already, and out past him
      { t: 0, eye: [-0.8, 0.78, 0.05], at: [0.05, 3.9, -9], fov: 36, roll: -84, sharp: 1.5 },
      { t: 0.7, eye: [-0.8, 0.78, 0.05], at: [0.055, 3.87, -9], fov: 36, roll: -81.4, sharp: 9.5 },
      { t: 1.8, eye: [-0.79, 0.84, -0.15], at: [0.07, 3.6, -9], fov: 36.5, roll: -61.5, sharp: 9.2 },
      { t: 3.1, eye: [-0.72, 1.08, -1.35], at: [0.1, 2.8, -9], fov: 40, roll: -27.5, sharp: 7.6 },
      { t: 4.4, eye: [-0.62, 1.26, -3.35], at: [0.1, 2.15, -9], fov: 44, roll: -2.6, sharp: 5.2 },
      { t: 5.6, eye: [-0.48, 1.45, -5.57], at: [0.12, 1.86, -10.4], fov: 46.3, roll: 0, sharp: 3.3 },
      { t: 6.15, eye: [-0.41, 1.55, -6.58], at: [0.145, 1.82, -12], fov: 47.3, roll: 0, sharp: 2.4 }, // (on his hand, as its fingers tighten; and from there to the town)
      { t: 6.8, eye: [-0.3, 1.74, -7.77], at: [0.18, 1.8, -14], fov: 48.5, roll: 0, sharp: 190 },
      { t: 8, eye: [-0.1, 2.12, -9.87], at: [0.3, 2.35, -17], fov: 50, roll: 0, sharp: 200 },
      { t: 10.4, eye: [0.2, 3, -13.9], at: [0.55, 4.75, -22.9], fov: 52, roll: 0, sharp: 210 },
    ] },
  ],
  swell: { to: [0.05, 0.27, -1], at: 19.0, secs: 1.6 }, // (the way to the dream's moon: render/film/dreamWindow.ts)
  beats: [{ at: 20.47, fade: 'white', secs: 0.2 }],
  score: [{ at: 0, level: 0.3, tone: 1800, secs: 1.4 }, { at: V + 2.7, level: 0.16, tone: 900, secs: 0.4 }, { at: V + 8.4, level: 0.07, tone: 600, secs: 1.4 }, { at: V + 10.6, level: 0.43, tone: 3600, secs: 2.4 }, { at: V + 14.5, level: 0.95, tone: 20000, secs: 3.6 }],
};

export const INTRO_FILM: Film = { id: 'intro', scenes: [TRAIN, WARD, LIBRARY, DESK, BENCH] };
/** For the tests: that each scene outlasts its reading. */
export const introRoom = (): number[] => INTRO_FILM.scenes.map((s, i) => lengthOf(s) - V - READ_SECONDS[i]);
