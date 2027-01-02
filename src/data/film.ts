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

/** Where the lens is, and what of it, so many seconds into a shot that goes through several places. */
export interface FilmPlace {
  t: number;
  eye: V3;
  at: V3;
  fov: number;
  roll: number;
  sharp: number; // metres from the lens to what is sharp
}

/** One shot: the lens goes from `eye` to `eyeTo` looking from `at` to `atTo`, in the set's own metres, for `dur` seconds; by way of `eyeBy` and `atBy`, where they are said. A cut comes after it. */
export interface FilmShot {
  dur: number;
  eye: V3;
  eyeBy?: V3;
  eyeTo?: V3;
  at: V3;
  atBy?: V3;
  atTo?: V3;
  fov: number; // degrees, up and down
  fovTo?: number;
  roll?: number; // degrees the lens leans...
  rollTo?: number;
  ease?: 'even' | 'settle' | 'gather' | 'glide' | 'rise'; // at one pace (the default), coming to rest, setting off slowly, or both; `rise`: under way from the first and faster to the last
  sway?: number; // how much of a hand's unrest is in it (1 by default, 0 on rails)
  set?: SetId; // seen in another set than the scene's own
  sharp?: number; // metres from the lens to what is sharp (as far as what it looks at, by default)...
  sharpTo?: number;
  pull?: readonly [from: number, to: number]; // ...and between which seconds of the shot it goes from the one to the other (all through it, by default)
  open?: number; // how open the lens is: 1 by default, 0 for a picture sharp all through
  /** One take through several places (2027-01-02), in place of all of these but `open`, `sway` and `light`: it sets off slowly from the first, goes through the others without a stop, and is under way at the last. */
  through?: readonly FilmPlace[];
  light?: number; // the exposure: 1 by default
}

/** Something that happens at `at` seconds into a scene. */
export interface FilmBeat {
  at: number;
  fade: FilmTint;
  secs: number;
}

/** A light in the picture that grows until there is nothing else (2027-01-02): what is brightest and nearest to it burns out first, the darkest last, and over its last tenth all is one white. It is light, and is
 *  laid on what the lens gathers, before the print (render/film/filmFinish.ts); a set may have it run over what it shines on. */
export interface FilmSwell {
  to: V3; // the way to it from the lens
  at: number; // seconds into the scene
  secs: number;
}

/** From `at` seconds into a scene, the title's theme, which has played on from the title, goes to `level` (1: as loud as there) over `secs`, dulled above `tone` hertz. */
export interface FilmScore {
  at: number;
  level: number;
  tone: number;
  secs: number;
}

/** Words on the screen: sentences `from` up to `to` of the scene's text, for `hold` seconds. */
export interface FilmWords {
  at: number;
  hold: number;
  from?: number;
  to?: number;
  on?: readonly (readonly [after: ',' | ':' | '...', secs: number])[]; // what follows the next such mark in them comes only so long after `at`, as he says it: nobody reads of what is yet to be seen
}

/** How a scene comes in over the end of the one before it (2026-12-26, asked for: "make the scene transitions way better"): both run on meanwhile (render/shaders/filmJoin.ts). */
export interface FilmJoin {
  secs: number;
  blur?: number; // how far both go out of focus on the way: a share of the picture's height
  push?: number; // how much nearer the lens goes into the one that ends...
  back?: number; // ...and how much nearer it still is as the other begins
  at?: readonly [x: number, y: number]; // what it goes into there, in the picture (0..1, from its lower left)...
  to?: readonly [x: number, y: number]; // ...and what of the other lies on that, and is where it was when the lens is back
  glow?: readonly [red: number, green: number, blue: number]; // a light there, in which both burn out
  round?: number; // the dark closes round it, to so much of the picture's height, and opens again
  first?: 'dark' | 'bright'; // what of the one that ends gives way first
  through?: readonly [V3, V3, V3, V3]; // the corners of a pane in the set that ends, round it, all of them before the lens: the next is seen in that, and round it only once the lens has all but gone through
  fades?: number; // over how much of the picture's height it is lost toward the side from the third of them to the fourth: no frame ends it there, but somebody who sits before it
}

export interface FilmScene {
  id: string;
  set: SetId;
  into?: FilmJoin; // (a scene with none begins once the last is over)
  date?: string; // where and when, over the picture's corner
  say?: string; // the narrator's line as he performs it (data/speech.ts), begun `voice` seconds in
  voice?: number;
  hush?: readonly [from: number, to: number]; // ...without these seconds of his recording: a silence in it that is too long for what is seen
  text?: string; // the words where nobody reads them
  words: readonly FilmWords[];
  shots: readonly FilmShot[];
  /** What happens in the set, each from one second to another of the scene: a set asks how far a mark has gone (0 before it, 1 after). */
  marks?: Readonly<Record<string, readonly [from: number, to: number]>>;
  beats?: readonly FilmBeat[];
  swell?: FilmSwell;
  /** What the title's theme does under it (2026-12-26); where a film says nothing of it, it is left as it is. What else is heard is one recording to a scene (render/audio/filmTrack.ts). */
  score?: readonly FilmScore[];
}

export interface Film {
  id: string;
  scenes: readonly FilmScene[];
}

export const lengthOf = (s: FilmScene): number => s.shots.reduce((sum, shot) => sum + shot.dur, 0);
/** When each of a film's scenes begins: before the last one has ended, where it comes in over it. */
export function startsOf(f: Film): number[] {
  const out: number[] = [];
  f.scenes.forEach((s, i) => out.push(i ? out[i - 1] + lengthOf(f.scenes[i - 1]) - (s.into?.secs ?? 0) : 0));
  return out;
}
/** A scene's own clock at `t` seconds of it, for breath and flames and dust, which nobody sees begin: the same moment always has the same, however a film came to it, so what is seen is what
 *  was looked at in the making, and cloth that was laid ahead of time (render/film/clothTrack.ts) lies on the body it was laid on. */
export const clockAt = (t: number): number => 10 + t;

export const filmLength = (f: Film): number => startsOf(f).at(-1)! + lengthOf(f.scenes.at(-1)!);

/** What a film shows `t` seconds in: a scene and how far into it that is, and, while it still comes in, the one it comes in over. */
export function filmAt(f: Film, t: number): { scene: FilmScene; t: number; ending: { scene: FilmScene; t: number; k: number; join: FilmJoin } | null } {
  const starts = startsOf(f);
  const i = Math.max(0, starts.filter((from) => t >= from).length - 1);
  const [scene, since] = [f.scenes[i], t - starts[i]];
  const join = scene.into;
  return { scene, t: since, ending: join && i && since < join.secs ? { scene: f.scenes[i - 1], t: t - starts[i - 1], k: since / join.secs, join } : null };
}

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
  glide: (k) => k * k * k * (k * (k * 6 - 15) + 10),
  rise: (k) => k * (0.3 + 0.7 * k),
};

/** A focus pulled by hand: slow to leave and slow to come, and by the ring's own measure, on which a far thing is next to one further off still. */
const pulled = (from: number, to: number, k: number): number => 1 / (1 / from + (1 / to - 1 / from) * smooth(Math.min(1, Math.max(0, k))));

/** A number that goes through others, each at its own second, with no corner at any, and never past one and back: it leaves the first slowly, and the last is passed and not come to. */
function through(at: readonly number[], of: readonly number[], t: number): number {
  const i = Math.max(0, Math.min(at.length - 2, at.filter((a) => a <= t).length - 1));
  const pace = (k: number): number => (of[k + 1] - of[k]) / (at[k + 1] - at[k]);
  const along = (k: number): number => { // how fast it goes by there: each side's pace, the nearer one's for the most part
    if (k === 0) return 0;
    if (k === at.length - 1) return pace(k - 1);
    const [before, after] = [at[k] - at[k - 1], at[k + 1] - at[k]];
    const [came, goes] = [pace(k - 1), pace(k)];
    if (came * goes <= 0) return 0;
    return Math.sign(came) * Math.min(Math.abs(came * after + goes * before) / (before + after), 3 * Math.abs(came), 3 * Math.abs(goes));
  };
  const long = at[i + 1] - at[i];
  const k = Math.min(1, Math.max(0, (t - at[i]) / long));
  const [k2, k3] = [k * k, k * k * k];
  return (2 * k3 - 3 * k2 + 1) * of[i] + (k3 - 2 * k2 + k) * long * along(i) + (3 * k2 - 2 * k3) * of[i + 1] + (k3 - k2) * long * along(i + 1);
}

const HEFT = 0.35; // seconds
/** The same of a thing that has weight, as what a lens is borne on has: the mean of where that would be from so long before until so long after, so that its pace never changes at once (and at either end it is there). */
function borne(at: readonly number[], of: readonly number[], t: number): number {
  const long = Math.min(HEFT, t - at[0], at[at.length - 1] - t);
  if (long <= 0) return through(at, of, t);
  let sum = 0;
  for (let i = -4; i <= 4; i++) sum += (5 - Math.abs(i)) * through(at, of, t + (i / 5) * long);
  return sum / 25;
}

const BREATHES = 0.02; // the share of what a lens sees that it loses for each step nearer its focus is pulled, in the ring's own measure (one over metres)

export interface Lens {
  eye: [number, number, number];
  at: [number, number, number];
  fov: number;
  roll: number;
  focus: number; // metres to what is sharp
  open: number;
  light: number;
}

/** A number between -1 and 1 that wanders smoothly with `x`, another way for each `n`, and never the same way twice. */
function wandering(x: number, n: number): number {
  const at = (i: number): number => {
    const h = Math.sin(i * 127.1 + n * 311.7) * 43758.5453;
    return 2 * (h - Math.floor(h)) - 1;
  };
  const i = Math.floor(x);
  return at(i) + (at(i + 1) - at(i)) * smooth(x - i);
}

/** How a camera on a shoulder is never still: it drifts, it breathes, and least of all it trembles. */
const HAND = [[0.23, 1], [0.61, 0.52], [1.47, 0.17], [4.3, 0.022]] as const; // [times a second, how far]
const handAt = (t: number, n: number): number => HAND.reduce((sum, [often, far], i) => sum + far * wandering(t * often + n * 7.3, n * 5 + i), 0);

/** Where the lens is, `t` seconds into a scene. `unrest`: the share of the hand's sway that is let in, and of how far a take through several places is turned over (0 for reduced motion). */
export function lensOf(s: FilmScene, t: number, unrest = 1): Lens {
  const { index, k, since } = shotAt(s, t);
  const shot = s.shots[index];
  const e = EASES[shot.ease ?? 'even'](k);
  const mix = (a: number, b: number): number => a + (b - a) * e;
  const path = (from: V3, by: V3 | undefined, to: V3): number[] =>
    ([0, 1, 2] as const).map((i) => mix(from[i], to[i]) + (by ? 4 * e * (1 - e) * (by[i] - (from[i] + to[i]) / 2) : 0)); // (it is at `by` halfway)
  const times = shot.through?.map((p) => p.t);
  const places = (of: (p: FilmPlace) => number): number | undefined => times && borne(times, shot.through!.map(of), since);
  const point = (of: (p: FilmPlace) => V3): number[] | undefined => times && [0, 1, 2].map((i) => places((p) => of(p)[i])!);
  const eye = point((p) => p.eye) ?? path(shot.eye, shot.eyeBy, shot.eyeTo ?? shot.eye);
  const at = point((p) => p.at) ?? path(shot.at, shot.atBy, shot.atTo ?? shot.at);
  const far = Math.hypot(...at.map((x, i) => x - eye[i]));
  const hand = (shot.sway ?? 1) * unrest;
  const own = index * 31 + s.shots.length; // (each shot is another take)
  const [turn, step] = [0.0052 * hand * Math.min(far, 6), 0.0065 * hand];
  const [near, away] = [shot.sharp ?? far, shot.sharpTo ?? shot.sharp ?? far];
  const focus = (times && through(times, shot.through!.map((p) => p.sharp), since)) ?? (shot.pull ? pulled(near, away, (since - shot.pull[0]) / (shot.pull[1] - shot.pull[0])) : mix(near, away));
  return {
    eye: eye.map((x, i) => x + step * handAt(t, own + i + 3)) as Lens['eye'],
    at: at.map((x, i) => x + turn * handAt(t, own + i)) as Lens['at'],
    fov: (places((p) => p.fov) ?? mix(shot.fov, shot.fovTo ?? shot.fov)) * (shot.pull ? 1 - BREATHES * (1 / focus - 1 / near) : 1),
    roll: (places((p) => p.roll * Math.min(1, unrest)) ?? mix(shot.roll ?? 0, shot.rollTo ?? shot.roll ?? 0)) + 0.22 * hand * handAt(t, own + 6),
    focus,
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

/** How far the light a scene ends in has swollen at `t`, 0 to 1. */
export const swellAt = ({ swell }: FilmScene, t: number): number => (swell ? Math.min(1, Math.max(0, (t - swell.at) / swell.secs)) : 0);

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

const MARKS = { ',': /,/u, ':': /:/u, '...': /\.{3}|…/u } as const;
/** Words cut where they wait for the voice (`FilmWords.on`): each part, and how long after the first it comes. A mark that a text does not have cuts nothing. */
export function partsOf(text: string, on: FilmWords['on'] = []): { text: string; at: number }[] {
  const parts = [{ text, at: 0 }];
  for (const [mark, at] of on) {
    const last = parts[parts.length - 1];
    const found = MARKS[mark].exec(last.text);
    if (!found) continue;
    const end = found.index + found[0].length;
    const rest = last.text.slice(end).trim();
    last.text = last.text.slice(0, end);
    parts.push({ text: rest, at });
  }
  return parts;
}
