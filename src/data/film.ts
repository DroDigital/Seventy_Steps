/**
 * A film (2026-12-25): the opening and what comes after each ending, played in sets of their own (render/film) through the game's own
 * picture. A film is scenes one after another; a scene is a set, the shots it is seen in, the words heard over it, the marks its
 * players move by, and what sounds and fades as it goes. Data only: where the lens is at a moment is worked out in `lensOf`, and the
 * sets, the light and the figures are render/film's.
 */

export type V3 = readonly [number, number, number];
/** The sets (render/film/sets.ts builds each once). */
export type SetId = 'train' | 'ward' | 'stair' | 'key' | 'reading' | 'desk' | 'gate' | 'court' | 'lecture';
export type FilmTint = 'black' | 'white' | 'clear';

/** One shot: the lens goes from `eye` to `eyeTo` looking from `at` to `atTo`, in the set's own metres, for `dur` seconds. A cut comes after it. */
export interface FilmShot {
  dur: number;
  eye: V3;
  eyeTo?: V3;
  at: V3;
  atTo?: V3;
  fov: number; // degrees, up and down
  fovTo?: number;
  roll?: number; // degrees the lens leans...
  rollTo?: number;
  ease?: 'even' | 'settle' | 'gather'; // at one pace (the default), coming to rest, or setting off slowly
  sway?: number; // how much of a hand's unrest is in it (1 by default, 0 on rails)
  set?: SetId; // seen in another set than the scene's own
  sharp?: number; // metres from the lens to what is sharp (as far as what it looks at, by default)...
  sharpTo?: number;
  pull?: readonly [from: number, to: number]; // ...and between which seconds of the shot it goes from the one to the other (all through it, by default)
  open?: number; // how open the lens is: 1 by default, 0 for a picture sharp all through
  light?: number; // the exposure: 1 by default
}

/** Something that happens at `at` seconds into a scene. */
export type FilmBeat =
  | { at: number; sound: string; gain?: number; pitch?: number } // a set of recordings (data/samples.ts)
  | { at: number; bed: string | null; gain?: number; secs?: number } // a loop under the scene from here on (public/audio/amb), or none
  | { at: number; fade: FilmTint; secs: number };

/** Words on the screen: sentences `from` up to `to` of the scene's text, or `text` itself, for `hold` seconds. */
export interface FilmWords {
  at: number;
  hold: number;
  from?: number;
  to?: number;
}

export interface FilmScene {
  id: string;
  set: SetId;
  date?: string; // where and when, over the picture's corner
  say?: string; // the narrator's line as he performs it (data/speech.ts), begun `voice` seconds in
  voice?: number;
  text?: string; // the words where nobody reads them
  words: readonly FilmWords[];
  shots: readonly FilmShot[];
  /** What happens in the set, each from one second to another of the scene: a set asks how far a mark has gone (0 before it, 1 after). */
  marks?: Readonly<Record<string, readonly [from: number, to: number]>>;
  beats?: readonly FilmBeat[];
}

export interface Film {
  id: string;
  scenes: readonly FilmScene[];
}

export const lengthOf = (s: FilmScene): number => s.shots.reduce((sum, shot) => sum + shot.dur, 0);
export const filmLength = (f: Film): number => f.scenes.reduce((sum, s) => sum + lengthOf(s), 0);

/** Which shot a scene is in at `t`, and how far through it (0..1). */
export function shotAt(s: FilmScene, t: number): { index: number; k: number; since: number } {
  let from = 0;
  for (const [index, shot] of s.shots.entries()) {
    if (t < from + shot.dur || index === s.shots.length - 1) return { index, k: Math.min(1, Math.max(0, (t - from) / shot.dur)), since: t - from };
    from += shot.dur;
  }
  return { index: 0, k: 0, since: 0 };
}

const smooth = (k: number): number => k * k * (3 - 2 * k);
const EASES: Readonly<Record<NonNullable<FilmShot['ease']>, (k: number) => number>> = {
  even: (k) => k + 0.06 * Math.sin(2 * Math.PI * k) * -1, // (at one pace but for a breath at either end: a move that starts and stops dead reads as a machine's)
  settle: (k) => 1 - (1 - k) ** 2.4,
  gather: (k) => k ** 2.2,
};

/** A focus pulled by hand: slow to leave and slow to come, and by the ring's own measure, on which a far thing is next to one further off still. */
const pulled = (from: number, to: number, k: number): number => 1 / (1 / from + (1 / to - 1 / from) * smooth(Math.min(1, Math.max(0, k))));

export interface Lens {
  eye: [number, number, number];
  at: [number, number, number];
  fov: number;
  roll: number;
  focus: number; // metres to what is sharp
  open: number;
  light: number;
}

/** Where the lens is, `t` seconds into a scene. `unrest`: the share of the hand's sway that is let in (0 for reduced motion). */
export function lensOf(s: FilmScene, t: number, unrest = 1): Lens {
  const { index, k, since } = shotAt(s, t);
  const shot = s.shots[index];
  const e = EASES[shot.ease ?? 'even'](k);
  const mix = (a: number, b: number): number => a + (b - a) * e;
  const [eyeTo, atTo] = [shot.eyeTo ?? shot.eye, shot.atTo ?? shot.at];
  const far = Math.hypot(...([0, 1, 2] as const).map((i) => mix(shot.at[i], atTo[i]) - mix(shot.eye[i], eyeTo[i])));
  const hand = 0.0042 * (shot.sway ?? 1) * unrest * Math.min(far, 6);
  const wander = (n: number): number => hand * (Math.sin(t * 0.83 + n * 2.1) + 0.6 * Math.sin(t * 1.37 + n * 4.7) + 0.25 * Math.sin(t * 2.9 + n));
  return {
    eye: [0, 1, 2].map((i) => mix(shot.eye[i], eyeTo[i]) + 0.3 * wander(i + 3)) as Lens['eye'],
    at: [0, 1, 2].map((i) => mix(shot.at[i], atTo[i]) + wander(i)) as Lens['at'],
    fov: mix(shot.fov, shot.fovTo ?? shot.fov),
    roll: mix(shot.roll ?? 0, shot.rollTo ?? shot.roll ?? 0),
    focus: shot.sharp === undefined ? far : shot.pull ? pulled(shot.sharp, shot.sharpTo ?? shot.sharp, (since - shot.pull[0]) / (shot.pull[1] - shot.pull[0])) : mix(shot.sharp, shot.sharpTo ?? shot.sharp),
    open: shot.open ?? 1,
    light: shot.light ?? 1,
  };
}

/** How far mark `name` of a scene has gone at `t`: 0 until it begins, 1 once it is done, eased between; 0 where the scene has no such mark. */
export function markAt(s: FilmScene, name: string, t: number): number {
  const m = s.marks?.[name];
  if (!m) return 0;
  return m[1] <= m[0] ? (t >= m[0] ? 1 : 0) : smooth(Math.min(1, Math.max(0, (t - m[0]) / (m[1] - m[0]))));
}

const ENDS = /(?:[^.!?…]|\.{2,3}|…|[.!?](?=\S))+(?:[.!?]+["'”’»)]*|$)/gu;
const SHORTENED = /(?:^|\s)(?:St|Ste|Dr|Mr|Mrs|Sta|Sto)\.$/u;
/** A text's sentences, by the marks that end them (in every language the game is in): an ellipsis within one ends none, nor does a shortened title. */
export function sentencesOf(text: string): string[] {
  const out: string[] = [];
  for (const piece of (text.match(ENDS) ?? [text]).map((s) => s.trim()).filter(Boolean)) {
    const last = out[out.length - 1];
    if (last !== undefined && SHORTENED.test(last)) out[out.length - 1] = `${last} ${piece}`;
    else out.push(piece);
  }
  return out;
}
