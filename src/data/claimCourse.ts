/**
 * The course of what is seen in the night sky (docs/OUTSIDENESS.md 4), second by second: what its body does (render/claimBody.ts), how it is lit, and what it
 * does to the night about it. The scene plays it, render/claimSky.ts draws it, and a photograph asks for any second it likes. Pure data and arithmetic.
 */
import { CLAIM, course, type Key } from './claimScene';
import { HUSH, NOTES, STOPS, type Note } from './claimSong';
import { look, type Look } from './looks';

type Rgb = readonly [number, number, number];

/** A note that has been sung, as its light goes: how far from the point that has come, which of the lines sing it (0..5), how bright it is, and how bright their stars are. */
export type Sung = readonly [far: number, voice: number, light: number, stars: number];

/** Everything it is drawn by at one moment. Shares go from 0 to 1, colours are display values. */
export interface ClaimNow {
  bearing: number; // where in the sky its point stands
  elevation: number;
  clock: number; // its own seconds: whatever moves of itself moves by these
  shown: number; // how much of it there is at all
  hush: number; // how far the sky's own stars have gone for it
  front: number; // how far from the point, along its own body, it begins to be there (the stars' light runs in along it)...
  spark: number; // ...how bright that front is...
  fine: number; // ...and how fine the finest of its lines are that are there: 0, its great limbs alone; 3, every hair
  taut: number; // 1: every curl is drawn out of it, and its lines stand like hair on end
  open: number; // how far its curls have opened
  near: number; // how much of the way between it and him it has come
  close: number; // how far its limbs have bent toward him
  swell: number; // how thick it is, × its own
  solid: number; // how much of a body it is where it is thick: 0, and all of it is light
  roll: number; // radians it has turned about its point, and the smoke about it with it
  drag: number; // how far its limbs are bent because they come after
  lines: number; // how bright its lines are...
  hides: number; // ...how much of the sky they hide, a body...
  thread: number; // ...and a hair...
  veil: number; // ...how strong the glow about them is...
  tips: number; // ...and the stars at their ends
  few: number; // how many of those are there, 0..1
  drift: number; // how far the smoke about its great ones has drifted
  sung: readonly Sung[]; // the last five notes
  heart: number; // where the heart is in its beats, and how hard it beats
  beating: number;
  far: Rgb; // the light of its lines near the point...
  out: Rgb; // ...and at their farther reaches...
  zone: number; // ...and how far along them that begins (the body's own measure; what is between lies within forty of it)
  rim: Rgb;
  vein: Rgb;
  glow: Rgb;
  star: Rgb;
  point: Rgb; // the light of the point, and how wide it glows (pixels of a picture 360 high)
  wide: number;
  about: number; // how much of that glow lies close about it: next to none while the light behind it is red, for its limbs pass before it there and would cut it into petals
  behind: Rgb; // what is left of the sky's own colour behind it
  change: number; // how far the change has crept in, from the rim of the sky to the point: what follows in pairs is so before it, and so after
  air: readonly [Rgb, Rgb]; // the light of the air about the point, and farther out; how quickly the first fails (per radian), and how torn both are
  wider: readonly [Rgb, Rgb];
  low: Rgb; // what comes up over the edge of the land with it
  fails: number;
  torn: number;
  shafts: number; // how much of that light comes in shafts between its limbs
  still: number; // how still the stars stand
  clears: number; // how far the clouds have gone for it
  lies: number; // how far the mist has lain down before it, and opened overhead
  mist: number; // how bright the mist is that is left, × its own
  other: number; // how far over the sky, from the point on, the stars of the night inside its limbs have turned to him
  gaze: number; // how bright those are
  night: Rgb; // what the night one sees inside its limbs has over the sky's own...
  river: Rgb; // ...and the light of its river of suns
  cloud: readonly [Rgb, Rgb]; // what it gives the clouds
  turns: number; // how far the light that falls on the land has gone over from the moon to it, and every shadow with that
  lights: number; // and how bright that light is, × the moon's own
  looks: readonly number[]; // how far the picture's own look has gone over to each of CLAIM_LOOKS, one after another, and last of all back to the land's
}

/** What the whole picture is graded to while it is there, one after another: gold, gold and carmine in one sky, carmine, indigo. (At full, as every land's look is: the night takes of these what it takes of them, render/realmLook.ts `darkened`.) */
export const CLAIM_LOOKS: readonly Look[] = [
  look({
    grade: ['#090a18', '#2a2340', '#a8824c', '#ffe9b0'], native: 0.74, accents: ['#8a5a2c', '#4a3c70'], mist: '#403b4b',
    sky: ['#9687e0', '#1e1b44'], ambient: ['#5c5878', 0.5], moon: ['#ffd890', 1], far: '#100e1c',
    tones: ['#0a0808', '#110d0e', '#161113', '#1c1618', '#211b1c', '#251f22', '#2a2529', '#2f2a2f', '#31221e', '#353036', '#3d2b24', '#3f3a38', '#493429', '#583b2c', '#5c4635', '#6e4832', '#7a573a', '#8d6843', '#a27a49', '#b98c53', '#d4a45f', '#e6bd7a', '#f3d9a0', '#fff2cf'],
  }),
  look({ // (the tones of both, for a colour that is half of each is neither)
    grade: ['#0c0710', '#33182c', '#a4583e', '#ffd8a2'], native: 0.9, accents: ['#8a5a2c', '#b02434'], mist: '#452d37',
    sky: ['#a64a70', '#210f21'], ambient: ['#634454', 0.5], moon: ['#ffb074', 1], far: '#120a12',
    tones: ['#161113', '#251f22', '#31221e', '#3d2b24', '#583b2c', '#6e4832', '#8d6843', '#a27a49', '#b98c53', '#d4a45f', '#e6bd7a', '#f3d9a0', '#140d19', '#241c40', '#230e0f', '#3f0e12', '#521016', '#641218', '#770f1a', '#8a0f1b', '#9e1420', '#b21a26', '#c42e36', '#612e29'],
  }),
  look({
    grade: ['#0e0408', '#3c0e1a', '#a03430', '#ffc896'], native: 0.74, accents: ['#b02434', '#5a1a2c'], mist: '#471b25',
    sky: ['#962133', '#1e090f'], ambient: ['#6a3040', 0.5], moon: ['#ff8a5c', 1], far: '#14060a',
    tones: ['#140607', '#230e0f', '#301014', '#3f0e12', '#521016', '#641218', '#770f1a', '#8a0f1b', '#9e1420', '#b21a26', '#c42e36', '#b94239', '#d17555', '#8a4236', '#9e6350', '#612e29', '#412424', '#301818', '#140d19', '#251d2d', '#241c40', '#392648', '#787088', '#b9abc9'],
  }),
  look({
    grade: ['#06081a', '#1a2050', '#6468ac', '#ffe2c8'], native: 0.74, accents: ['#3c3c90', '#7a3a5a'], mist: '#343a68',
    sky: ['#5864cc', '#11143c'], ambient: ['#50589a', 0.5], moon: ['#b0b8ff', 1], far: '#0a0c1e',
    tones: ['#09070d', '#0d0c17', '#0e102b', '#14131a', '#16182a', '#1c1a1f', '#141842', '#1d1e34', '#262021', '#22222c', '#282a3a', '#1f2460', '#2c3278', '#34406a', '#312a2b', '#36343c', '#4a423c', '#414370', '#665251', '#5c5e99', '#847682', '#9e94b1', '#bdb8d4', '#e0dcea'],
  }),
];

const mix = (a: Rgb, b: Rgb, k: number): Rgb => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

/** A colour led through its keys. */
function tint(keys: readonly (readonly [number, Rgb])[], t: number): Rgb {
  if (t <= keys[0]![0]) return keys[0]![1];
  for (let i = 1; i < keys.length; i++) {
    const [t1, c1] = keys[i]!;
    if (t < t1) {
      const [t0, c0] = keys[i - 1]!;
      const k = (t - t0) / (t1 - t0);
      return mix(c0, c1, k * k * (3 - 2 * k));
    }
  }
  return keys[keys.length - 1]![1];
}

const lit = (c: Rgb, k: number): Rgb => [c[0] * k, c[1] * k, c[2] * k];

const GOLD: Rgb = [1.0, 0.78, 0.4];
const PALE: Rgb = [0.86, 0.87, 0.85];
const CARMINE: Rgb = [0.69, 0.141, 0.204];
const EMBER: Rgb = [0.95, 0.4, 0.2];
const NONE: Rgb = [0, 0, 0];

type Led = 'heave' | 'shown' | 'hush' | 'front' | 'spark' | 'taut' | 'fine' | 'gaze' | 'open' | 'near' | 'close' | 'swell' | 'solid' | 'lines' | 'hides' | 'thread' | 'veil' | 'tips' | 'few' | 'beating' | 'wide' | 'about' | 'fails' | 'torn' | 'shafts' | 'still' | 'clears' | 'lies' | 'mist' | 'other' | 'zone' | 'change' | 'turns' | 'lights' | 'gold' | 'both' | 'carmine' | 'indigo' | 'back';
const COURSE: Readonly<Record<Led, readonly Key[]>> = {
  shown: [[1, 0], [6, 1], [70, 1], [75, 0]],
  hush: [[2, 0], [7, 0.9], [60, 1], [61, 0.4], [66, 0.2], [75, 0]],
  // it turns over, as a sleeper does: to one side, and far over to the other; and the third time they stop, and it stands where it is (the sound of it: docs/SOUND.md)
  heave: [[43.6, 0], [46.3, -0.15], [47.9, -0.15], [51.2, 0.27], [52.1, 0.27], [56.4, -0.3]],
  front: [[5.5, 190], [8, 122], [13.8, -14], [59.4, -14], [59.5, 340]],
  fine: [[10, 1], [14, 1.1], [24, 3.2], [57, 3.2], [59.2, -1.3]],
  taut: [[13, 1], [28, 0], [55.1, 0], [58.3, 1]],
  spark: [[7, 1], [13.5, 1], [20, 0]],
  open: [[6, 0.5], [18, 0.44], [26, 0.58], [34, 0.86], [42, 1]],
  near: [[10, 0], [24, 0.04], [34, 0.1], [42, 0.18], [54, 0.28]],
  close: [[16, 0], [34, 0.35], [44, 0.8], [54, 1], [55.2, 1], [58.4, 0.55]],
  swell: [[8, 0.35], [24, 0.55], [36, 0.85], [46, 1.15], [54, 1.25], [55.1, 1.25], [56.7, 0.55], [58.2, 0.2]],
  solid: [[22, 0], [36, 1]],
  lines: [[5, 0.6], [14, 0.9], [30, 1], [55, 1], [57.6, 0.8], [59.2, 0]],
  hides: [[6, 0], [16, 0.7], [30, 1]],
  thread: [[38, 0.25], [47, 0.8]],
  veil: [[10, 0], [24, 0.35], [38, 0.7], [55.1, 0.7], [58.2, 0.25], [60.5, 0]],
  tips: [[0, 1], [57, 1], [59.2, 0], [59.5, 0], [59.6, 1.4], [75, 1]],
  few: [[3, 0.3], [9, 1], [66.5, 1], [74.6, 0]],
  beating: [[42, 0], [46, 1], [53.8, 1], [54.2, 0]],
  about: [[42, 1], [46.5, 0.16], [57.6, 0.16], [59.5, 1]],
  wide: [[9, 1], [16, 9], [34, 20], [46, 30], [55, 26], [57.4, 2], [58.2, 2], [60, 12], [68, 9], [75, 3]],
  fails: [[10, 3.2], [34, 1.7], [46, 1.15], [54, 1.0], [60, 0.7]],
  zone: [[16, 90], [40, 110], [42.5, 190], [49, -40]],
  torn: [[10, 1], [40, 1], [48, 0.9], [57, 0.8], [60.9, 0.04]],
  shafts: [[26, 0], [40, 0.7], [48, 1], [55, 1], [57.4, 0.3]],
  still: [[10, 0], [14, 1], [67, 1], [75, 0]],
  clears: [[56, 0], [59.2, 1], [71, 1], [75, 0]],
  lies: [[4, 0], [12, 1], [67, 1], [75, 0]],
  // (when they have stopped it is dark on the land too, but for its own lamps; and only then do the shadows go back to where they were)
  mist: [[5, 1], [12, 0.62], [24, 0.7], [40, 0.9], [47, 0.82], [55.1, 0.82], [58.2, 0.05], [60.2, 0.05], [62.5, 0.5], [67, 0.55], [75, 1]],
  other: [[59.6, 0], [61.4, 1]],
  gaze: [[59.6, 1.5], [62, 1.25], [66, 1], [75, 0.9]],
  change: [[42, 0], [44.3, 0.42], [48.4, 0.74], [50.4, 1]],
  // his shadow turns a little before there is anything to be seen; then all of them, as the gold comes up; and while it is dark they are back where they were
  turns: [[1, 0], [6, 0.07], [9, 0.1], [22, 1], [58.4, 1], [59.3, 0]],
  lights: [[2, 1], [8, 0.7], [14, 0.66], [24, 0.86], [38, 1.25], [46, 1.1], [54, 1.1], [55.1, 1.05], [58.3, 0.03], [60, 0.04], [62, 0.3], [67, 0.3], [70, 0.4], [75, 1]],
  gold: [[7, 0], [20, 1]],
  both: [[40.5, 0], [42.5, 1]],
  carmine: [[48.5, 0], [51, 1]],
  indigo: [[64.5, 0], [68, 1]],
  back: [[71.5, 0], [75, 1]],
};

/** How quickly it all stands still when they stop, and how long its limbs take to come after what carries them (seconds). */
const HALT = 0.22;
const LATE = 1.1;

/** How long a note's light is on its way from the stars to the point (seconds), and from how far off it starts. */
const WAY = 3.4;
const FROM = 300;

/** The last five of `notes` at `t`: each is kindled in the stars that sing it, runs in along the lines, and is gone soon after it has come to the point. */
export function sungAt(t: number, notes: readonly Pick<Note, 'at' | 'held' | 'overtone'>[] = NOTES): Sung[] {
  const last = notes.filter((n) => n.at <= t).slice(-5).map((n): Sung => {
    const ago = t - n.at;
    const stays = 1 - Math.min(1, Math.max(0, (ago - WAY) / 0.6));
    const rings = Math.min(1, ago / 0.18) * (1 - Math.min(1, Math.max(0, (ago - n.held * 0.7) / 0.9)));
    return [FROM * (1 - ago / WAY), n.overtone - 8, Math.min(1, ago / 0.18) * stays, rings];
  });
  while (last.length < 5) last.push([FROM, 9, 0, 0]);
  return last;
}

// (A red with much blue in it is an anomaly's magenta to the picture's grade, which makes those vivid, the more so where an anomaly is near: shaders/post.ts
// `isolate`. So blue stands above green in these by no more than an eighth of what red does.)
/** It at `t` seconds of its scene. */
export function claimNow(t: number, still = false): ClaimNow {
  const at = (k: Led): number => course(COURSE[k], t);
  const pace = still ? CLAIM.still : 1;
  const runs = t < STOPS ? t : STOPS + HALT * (1 - Math.exp((STOPS - t) / HALT)); // everything stands still, within a quarter of a second...
  const moves = runs + course([[HUSH, 0], [62, 0.5], [75, 6]], t); // ...and goes on
  const heave = (at: number): number => course(COURSE.heave, at);
  const clock = moves * pace;
  const sung = sungAt(t);
  const arrives = sung.reduce((sum, [far, , light]) => sum + light * Math.exp(-Math.abs(far) / 30), 0);
  return {
    bearing: CLAIM.bearing, elevation: CLAIM.elevation, clock,
    shown: at('shown'), hush: at('hush'), front: at('front'), fine: at('fine'), gaze: at('gaze'), spark: at('spark'), taut: at('taut'), open: at('open'), near: at('near'), close: at('close'), swell: at('swell'), solid: at('solid'), roll: still ? 0 : 0.004 * clock + heave(runs),
    drag: still ? 0 : (heave(runs + 0.05) - heave(runs - 0.05)) * 10 * LATE * 2,
    lines: at('lines'), hides: at('hides'), thread: at('thread'), veil: at('veil'), tips: at('tips'), few: at('few'),
    drift: clock * 0.085, sung, heart: clock * 1.05, beating: at('beating'), wide: at('wide'), about: at('about'), fails: at('fails'), torn: at('torn'), shafts: at('shafts'), still: at('still'), clears: at('clears'), lies: at('lies'), mist: at('mist'), other: at('other'),
    night: tint([[30, [0.02, 0.024, 0.07]], [44, [0.008, 0.022, 0.07]], [57, [0.007, 0.017, 0.056]], [61, [0.016, 0.0035, 0.005]], [64.5, [0.012, 0.0035, 0.007]], [69, [0.011, 0.017, 0.056]], [75, [0.008, 0.011, 0.034]]], t),
    river: tint([[44, [0.05, 0.055, 0.075]], [57, [0.05, 0.055, 0.075]], [61, [0.09, 0.034, 0.03]], [64.5, [0.06, 0.03, 0.034]], [69, [0.075, 0.074, 0.09]], [75, [0.04, 0.04, 0.045]]], t),
    far: tint([[6, PALE], [13, GOLD], [45, GOLD], [49, EMBER], [56, CARMINE]], t),
    out: tint([[6, PALE], [14, [0.74, 0.62, 0.56]], [34, [0.66, 0.5, 0.56]], [42.5, [0.66, 0.5, 0.5]], [44.5, EMBER], [49, [0.42, 0.07, 0.1]], [57, [0.3, 0.05, 0.08]]], t),
    zone: at('zone'),
    rim: tint([[30, GOLD], [42, [1, 0.72, 0.36]], [48, EMBER], [54, [0.85, 0.3, 0.2]]], t),
    vein: tint([[30, [0.85, 0.5, 0.3]], [44, [0.85, 0.3, 0.1]]], t),
    glow: tint([[14, [0.26, 0.2, 0.28]], [34, [0.34, 0.22, 0.36]], [46, [0.5, 0.12, 0.17]], [54, [0.42, 0.08, 0.12]]], t),
    star: tint([[59, PALE], [61, [1, 0.72, 0.5]], [68, [0.95, 0.6, 0.5]], [71, [0.66, 0.68, 1]], [75, PALE]], t),
    point: lit(tint([[8.5, NONE], [13, [1, 0.86, 0.5]], [42, [1.1, 0.9, 0.55]], [50, [1.1, 0.5, 0.26]], [55, [1, 0.4, 0.22]], [57, NONE], [58.4, NONE], [60, [0.9, 0.5, 0.3]], [68, [0.8, 0.5, 0.34]], [74, NONE]], t), 1 + 0.4 * arrives),
    behind: tint([[5, [1, 1, 1]], [14, [0.6, 0.58, 0.66]], [34, [0.45, 0.4, 0.5]], [46, [0.7, 0.3, 0.34]], [60, [0.6, 0.22, 0.26]], [65.5, [0.3, 0.14, 0.18]], [69, [0.5, 0.56, 0.9]], [75, [1, 1, 1]]], t),
    change: at('change'),
    air: [
      tint([[9, NONE], [16, [0.2, 0.14, 0.07]], [26, [0.5, 0.34, 0.15]], [36, [0.72, 0.48, 0.2]], [41, [0.72, 0.48, 0.2]], [48, [0.5, 0.3, 0.1]]], t),
      tint([[49, [0.42, 0.055, 0.088]], [53.4, [0.56, 0.063, 0.107]], [55.1, [0.55, 0.062, 0.105]], [57.2, [0.14, 0.018, 0.028]], [58.8, [0.014, 0.002, 0.004]], [59.7, [0.014, 0.002, 0.004]], [61.6, [0.07, 0.01, 0.016]], [65.5, [0.02, 0.0035, 0.005]], [66.5, [0.01, 0.01, 0.03]], [70, [0.018, 0.024, 0.066]], [75, NONE]], t),
    ],
    wider: [
      tint([[9, NONE], [18, [0.06, 0.05, 0.13]], [34, [0.12, 0.085, 0.22]], [40, [0.13, 0.085, 0.22]], [44, [0.05, 0.034, 0.075]]], t),
      tint([[42, [0.18, 0.018, 0.032]], [48, [0.23, 0.022, 0.041]], [55.1, [0.22, 0.018, 0.037]], [57.2, [0.07, 0.008, 0.014]], [58.8, [0.012, 0.002, 0.004]], [59.7, [0.012, 0.002, 0.004]], [61.6, [0.05, 0.007, 0.011]], [65.5, [0.02, 0.0035, 0.005]], [66.5, [0.01, 0.01, 0.03]], [70, [0.012, 0.016, 0.046]], [75, NONE]], t),
    ],
    low: tint([[42, [0.12, 0.012, 0.019]], [47, [0.19, 0.02, 0.027]], [55.1, [0.12, 0.011, 0.018]], [57.2, [0.04, 0.004, 0.007]], [58.8, NONE], [59.7, NONE], [61.6, [0.05, 0.006, 0.009]], [65.5, NONE]], t),
    cloud: [
      tint([[9, NONE], [18, [0.5, 0.38, 0.16]], [34, [0.9, 0.64, 0.3]], [41, [0.9, 0.64, 0.3]], [48, [0.6, 0.4, 0.16]]], t),
      tint([[42, [0.5, 0.08, 0.12]], [48, [0.6, 0.1, 0.15]], [55.1, [0.52, 0.06, 0.1]], [57.2, [0.1, 0.02, 0.02]], [59.5, NONE], [61, [0.3, 0.05, 0.05]], [66, NONE], [75, NONE]], t),
    ],
    turns: still ? 0 : at('turns'), lights: at('lights'),
    looks: [at('gold'), at('both'), at('carmine'), at('indigo'), at('back')],
  };
}
