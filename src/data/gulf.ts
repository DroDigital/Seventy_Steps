/**
 * The gulf of sleep about the Stairs of Slumber (2027-01-02, asked: "include the seventy steps of light and deeper slumber, and cavern of flames area into the whole plan"; docs/SLUMBER.md). What lies about a
 * sleeper on the way down is told in `Celephaïs`: the village that is "eaten away at the edge like the moon" and the precipice where "all the village and all the world fell abruptly into the unechoing emptiness
 * of infinity"; then "dark, shapeless, undreamed dreams, faintly glowing spheres that may have been partly dreamed dreams, and laughing winged things that seemed to mock the dreamers of all the worlds"; then
 * "a rift seemed to open in the darkness before him". In that order, going down. Nothing here lights the stair. Shares are of the whole descent, 0 at its head, 1 at the gate. Data only.
 */

import type { Vec3 } from './tuning';

/** From nothing to whole between the first two shares of the descent, and back to nothing between the other two. */
export type Stretch = readonly [from: number, whole: number, going: number, gone: number];

export interface HalfDream {
  name: string;
  /** What stands behind, over and under it: the far sky's colour, the light low in it, and its own dark things'. */
  sky: Vec3; low: Vec3; dark: Vec3;
  /** Its few lights, or the glint on its water. */
  light: Vec3;
}

export const GULF = {
  /** The emptiness itself: what is over the eye, level with it and under it, and how much of a slow billowing there is in it. */
  dark: { over: [0.04, 0.042, 0.07] as Vec3, level: [0.092, 0.095, 0.142] as Vec3, under: [0.022, 0.022, 0.042] as Vec3, billow: 0.75 },
  /** What opens about one as the walls go: dust that is lit from nowhere, cold in one breath and warm in the next, a river of it from side to side; and the stars that look on. How much of it is seen by the share
   *  of the descent: a little through the first stones that are gone, all of it where nothing is left but the steps, and less again where the wood shuts it out. */
  cosmos: {
    seen: [[0, 0.4], [0.1, 0.5], [0.2, 0.7], [0.32, 1], [0.42, 1.12], [0.66, 1.12], [0.84, 0.7], [1, 0.42]] as readonly (readonly [number, number])[],
    cold: [0.17, 0.36, 0.56] as Vec3, warm: [0.72, 0.41, 0.2] as Vec3, pearl: [0.84, 0.86, 0.82] as Vec3, star: [1, 1, 0.95] as Vec3,
  },
  /** The wheel: all that anyone is dreaming, each dream a lamp too far off to be made out, going about in the dark ahead. Where its hub is from the far turn of the stair (x, up, on), how far its rim is from that,
   *  the way it is tilted, how long it takes to go round (seconds), and by what share of the descent it is seen. */
  wheel: { at: [26, -34, 420] as const, size: 400, tilt: [0.3, 0.74, -0.6] as Vec3, round: 1500, hub: [1, 0.79, 0.5] as Vec3, arms: [0.5, 0.64, 0.86] as Vec3, shown: [0.17, 0.33, 0.9, 1.05] as Stretch },
  /** What of it lies on the stair from every side: as much as one sees a step by, and no more. Shares of the descent, and the light there. */
  sheds: [[0, [0.06, 0.061, 0.08]], [0.16, [0.048, 0.05, 0.07]], [0.34, [0.062, 0.071, 0.1]], [0.7, [0.066, 0.075, 0.104]], [1, [0.08, 0.08, 0.086]]] as readonly (readonly [number, Vec3])[],
  /** And the one light that comes from a side, which falls on all there is alike, on the steps, on the sculptures, on the foes and on who goes down (it is the world's own moonlight, set anew: render/gulf/light.ts): the
   *  moon's at the head, the cold dust's overhead as the walls go, the wheel's from ahead, and at last the rift's. Each one's colour; how far it is lifted from where it comes from, for the steps to have some of it; and
   *  the share of it that reaches the sides turned away. */
  light: {
    moon: [0.46, 0.47, 0.49] as Vec3, dust: [0.2, 0.3, 0.44] as Vec3, wheel: [0.5, 0.42, 0.33] as Vec3, rift: [0.62, 0.53, 0.4] as Vec3,
    from: [0.34, 0.83, 0.44] as Vec3, lifted: 0.85, fill: 0.3, eases: 1.4,
  },
  /** Nothing of the stair's is nearer to what hangs in the gulf than this, metres (but for what is built onto it). */
  clear: 11,
  dreams: {
    of: 16, out: [62, 170] as const, size: [13, 40] as const, rise: [-165, 34] as const,
    turn: 0.05, // how fast they change their shape
    thought: 19, // seconds between two glimmers in one of them, as of a thought that does not come to anything
    shown: [0, 0.02, 0.8, 1] as Stretch,
    glow: [[0.3, 0.36, 0.5], [0.5, 0.36, 0.25], [0.3, 0.42, 0.42]] as readonly Vec3[],
  },
  spheres: {
    of: 52, out: [13, 92] as const, size: [0.7, 5.2] as const, rise: [-128, -12] as const,
    bob: 1.3, shown: [0.06, 0.16, 0.72, 0.97] as Stretch,
    /** Each turns to the one who looks at it, and lights up a little as they come near: metres, and how much. */
    near: 26, wakes: 0.55,
    life: 64, // seconds from the first of a dream to its going out; another begins in its place
  },
  /** What is half dreamed in them, each of the tales' own: the picture of each is a column of public/wonders/half_dreams.png (tools/gulf/dreams.py draws them in this order). */
  halfDreams: [
    { name: 'the minarets of Ooth-Nargai under the snow of Aran', sky: [0.2, 0.33, 0.44], low: [0.74, 0.6, 0.44], dark: [0.06, 0.09, 0.13], light: [0.95, 0.85, 0.6] },
    { name: 'a galley bound for Serannian, where the sea meets the sky', sky: [0.16, 0.27, 0.4], low: [0.62, 0.55, 0.5], dark: [0.05, 0.07, 0.11], light: [0.9, 0.78, 0.55] },
    { name: 'the peaked roofs of Ulthar, and a cat on them', sky: [0.15, 0.22, 0.33], low: [0.5, 0.46, 0.4], dark: [0.05, 0.05, 0.07], light: [0.98, 0.74, 0.36] },
    { name: 'the basalt pillars of the West', sky: [0.2, 0.3, 0.33], low: [0.55, 0.62, 0.58], dark: [0.04, 0.07, 0.08], light: [0.8, 0.88, 0.85] },
    { name: 'the onyx castle on Kadath, and one pale light in its tower', sky: [0.15, 0.19, 0.27], low: [0.34, 0.4, 0.5], dark: [0.03, 0.03, 0.05], light: [0.86, 0.9, 0.95] },
    { name: 'the sunset city: its terraces and its fountains', sky: [0.34, 0.25, 0.24], low: [0.86, 0.56, 0.3], dark: [0.11, 0.07, 0.07], light: [1, 0.82, 0.5] },
    { name: 'the great stone house covered with ivy, where he was born', sky: [0.17, 0.25, 0.3], low: [0.55, 0.52, 0.38], dark: [0.05, 0.07, 0.06], light: [0.96, 0.78, 0.45] },
    { name: 'the cave in the hill they called the snake-den, and the key', sky: [0.17, 0.21, 0.24], low: [0.46, 0.46, 0.42], dark: [0.05, 0.05, 0.05], light: [0.85, 0.82, 0.72] },
  ] as readonly HalfDream[],
  wings: {
    of: 7, size: [2.7, 3.7] as const, every: [46, 88] as const, first: 9,
    /** They come up out of the dark `from` metres off, go about the one who climbs down `round` metres away, so many times, and leave as they came. */
    from: 125, round: [19, 31] as const, turns: 1.4, pace: 10.5, apart: 0.62,
    beat: 1.15, // a second: slow, and they glide between
    laughs: 3.4, // seconds between two laughs of a company
    heard: 95, // metres to which they are heard
    shown: [0.05, 0.09, 0.86, 0.95] as Stretch,
  },
  /** "the dreamers of all the worlds", whom the winged things mock: how many lie out there in their beds, between which shares of the way, how far off. */
  beds: { of: 9, along: [0.36, 0.92] as const, out: [12.5, 27] as const },
  /** The world's edge, behind and over the head of the stair: how far it goes to either side, how high the village stands over the head of the steps, how deep it is seen, and the share of the descent by which its last window has gone out. */
  edge: { wide: 118, top: 15, deep: 130, houses: 34, out: [0.015, 0.16] as const },
  /** "the crumbling moon and the peering stars": over the village, and, when the stair has turned, over the last of the way. Where it hangs from the head of the stair (x, up, back), how broad it is, how much of its
   *  light is left at the head of the stair and at the gate; and it crumbles on as one goes down, till there is a trail of stones. */
  moon: { at: [-74, 165, -240] as const, size: 33, colour: [0.72, 0.7, 0.62] as Vec3, light: [1, 0.5] as const, crumbles: 1.5 },
  /** The rock the cavern of flame is in, hanging: how far it goes beyond the cavern's walls, up and down from its floor. */
  crag: { beyond: 13, up: 27, down: 62, ember: [1, 0.36, 0.1] as Vec3 },
  /** "whose cavern-temple with its pillar of flame": how tall it stands in the middle of the cavern, how broad, how much broader what it is drawn on, and in how many steps the eye goes through it. */
  pillar: { tall: 13.5, girth: 1.55, card: 3.4, steps: 14 },
  /** The roots of the wood: how many stand about the last flights, how far off, how tall. */
  roots: { of: 15, out: [15, 52] as const, tall: [42, 95] as const, shown: [0.5, 0.66, 2, 3] as Stretch, fungi: [0.42, 0.56, 0.6] as Vec3 },
  /** The rift: metres beyond the gate, how wide it is at the last step, how far it goes down and up from the gate's floor, and when it begins to open. */
  rift: { beyond: 46, wide: 17, down: 46, up: 74, opens: [0.5, 1] as const, high: [0.13, 0.2, 0.33] as Vec3, sky: [0.47, 0.55, 0.62] as Vec3, low: [0.95, 0.8, 0.58] as Vec3, hills: [0.2, 0.3, 0.38] as Vec3 },
  /** What was sculpted for the stairs (twenty-one files, and as many pictures): how many seconds at most a journey there waits in the dark for them, and how many after one has left them the graphics card keeps them. */
  brought: { waits: 4, kept: 30 },
} as const;

/** A number told at some shares of the descent, at a share between them. */
export function along(told: readonly (readonly [at: number, much: number])[], share: number): number {
  const i = Math.min(told.length - 1, Math.max(1, told.findIndex(([at]) => at >= share)));
  const [[a, p], [b, q]] = [told[i - 1]!, told[i]!];
  return p + (q - p) * smooth(a, b, share);
}

const smooth = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / Math.max(1e-6, b - a)));
  return t * t * (3 - 2 * t);
};

/** What the gulf sheds on the stair at a share of the descent (`GULF.sheds`). */
export function shedAt(share: number): Vec3 {
  const s = GULF.sheds;
  const i = Math.max(1, s.findIndex(([at]) => at >= share));
  const [[a, low], [b, high]] = [s[i - 1]!, s[i]!];
  const t = smooth(a, b, share);
  return [0, 1, 2].map((k) => low[k]! + (high[k]! - low[k]!) * t) as unknown as Vec3;
}

/** How much of what is seen over that stretch is seen at a share of the descent. */
export const shownAt = ([from, whole, going, gone]: Stretch, share: number): number => smooth(from, whole, share) * (1 - smooth(going, gone, share));

/** How far the rift has opened at a share of the descent: a hair at first, and wider with every flight. */
export const riftOpen = (share: number): number => {
  const t = Math.min(1, Math.max(0, (share - GULF.rift.opens[0]) / (GULF.rift.opens[1] - GULF.rift.opens[0])));
  return t ** 2.2;
};
