/**
 * What is sung in the night sky (docs/OUTSIDENESS.md 4). A star sings a watcher to sleep in *Polaris*: "soothing me to traitorous somnolence with a damnable rhythmical promise
 * which it repeated over and over". These are its words, and this is the tune: the picture and the sound are both made from it, so that light and voice are one. Data only.
 *
 * Every note is an overtone of one tone so low that it is hardly heard (`TONE`), and that is not heard at all before the thing stirs: all those voices are the one voice. The call
 * is twelve to ten, the falling third with which a child is called in. Eleven lies between two keys of a piano, and thirteen does: they do not belong. Every couplet but the last
 * ends on nine, and wants to go on; only the last comes home to eight, and it is piped at the Court and nowhere else.
 */

/** The one tone, in hertz. */
export const TONE = 36.708;

/** The rhyme, by couplets, in the tale's own spelling. */
export const RHYME: readonly (readonly [string, string])[] = [
  ['Slumber, watcher, till the spheres', 'Six and twenty thousand years'],
  ['Have revolv’d, and I return', 'To the spot where now I burn.'],
  ['Other stars anon shall rise', 'To the axis of the skies;'],
  ['Stars that soothe and stars that bless', 'With a sweet forgetfulness:'],
  ['Only when my round is o’er', 'Shall the past disturb thy door.'],
];

/** Seven notes to a line, as overtones of `TONE`: a couplet's first line, its second, and the second of the last couplet. */
export const TUNE = {
  first: [12, 10, 12, 10, 9, 10, 8],
  second: [12, 13, 12, 11, 10, 11, 9],
  last: [12, 13, 12, 11, 10, 9, 8],
} as const;

/** How long each of the seven is held, in beats: long and short by turns, as one rocks. */
export const HELD: readonly number[] = [2, 1, 2, 1, 2, 1, 3];

/** What is sung in the scene: which line (0..9), when it begins (seconds), how long its beat is. The fifth breaks off before its last note. */
export const SUNG: readonly { line: number; at: number; beat: number }[] = [
  { line: 0, at: 18, beat: 0.66 },
  { line: 1, at: 25.95, beat: 0.66 },
  { line: 2, at: 34, beat: 0.6 },
  { line: 3, at: 41.3, beat: 0.6 },
  { line: 4, at: 48.85, beat: 0.572 },
];

/** When they stop, when they all draw breath, and when they turn and hush him. */
export const STOPS = 54;
export const BREATH = 59;
export const HUSH = 59.6;

export interface Note {
  at: number; // seconds
  held: number;
  overtone: number;
  line: number;
  syllable: number; // 0..6
}

/** Every note of the scene, in order. */
export const NOTES: readonly Note[] = SUNG.flatMap(({ line, at, beat }) => {
  const tune = line % 2 === 0 ? TUNE.first : line === 9 ? TUNE.last : TUNE.second;
  let from = at;
  return tune.map((overtone, syllable) => {
    const note = { at: from, held: HELD[syllable]! * beat, overtone, line, syllable };
    from += note.held;
    return note;
  });
}).filter((note) => note.at < STOPS - 0.1);
