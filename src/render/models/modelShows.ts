/**
 * A body never seen whole (docs/CREATURE_MODELS.md §8, "the stalker unseen but for its strike"; docs/CREATURE_REVIEWS.md, decided
 * 2026-12-06: the Unnamable "is never seen whole ... a part shows only as it strikes"). Its model's meta says so (`unseen`, written by
 * its maker: tools/creatures/build.py): the parts that are not drawn at all but when a clip shows them, and each clip's showings, a
 * part coming in and going out over frames of the clip. The rest of the body is never more opaque than the stalker's shimmer
 * (data/creatureFx.ts `UNSEEN`), whatever it does, or than its meta's own `body` (2026-12-07: the Haunter, a blur drawn whole, only
 * its eye hidden but when a clip opens it). Each part's opacity rides the row's part table, below zero (shaders/skin.ts
 * `skinGhost`), so the skin between a part shown and the body unseen thins from one to the other. Its meta's `lapses` are the frames of
 * a clip on which nothing of it is drawn at all (2026-12-23: the Flying Polyps' "temporary lapses of visibility", in their arrival; their
 * wind goes on). Pure: no Three.js.
 */

import { UNSEEN } from '../../data/creatureFx';
import { SKIN_PARTS } from '../shaders/skin';
import type { CreatureModel } from './modelFormat';

/** One showing: the part, the frames it comes in over, the frames it goes out over, and how opaque it is between. */
export type Showing = readonly [part: number, in0: number, in1: number, out0: number, out1: number, most: number];
/** One lapse: the frames it goes out of sight over, and the frames it comes back over. */
export type Lapse = readonly [out0: number, out1: number, in0: number, in1: number];
export interface Unseen {
  hidden: readonly boolean[];
  shows: ReadonlyMap<string, readonly Showing[]>;
  /** how opaque the rest of the body is */
  body: number;
  lapses?: ReadonlyMap<string, readonly Lapse[]>;
}
export interface Playing { clip: string; frame: number }

const cache = new WeakMap<CreatureModel, Unseen | null>();

/** What a model says of itself, if it is never seen whole. */
export function unseenOf(model: CreatureModel): Unseen | null {
  let u = cache.get(model);
  if (u !== undefined) return u;
  const meta = model.meta.unseen as { hidden: string[]; body?: number; shows: Record<string, [string, number, number, number, number, number][]>; lapses?: Record<string, Lapse[]> } | undefined;
  const part = (name: string): number => model.parts.findIndex((p) => p.name === name);
  u = meta ? {
    hidden: model.parts.map((p) => meta.hidden.includes(p.name)),
    shows: new Map(Object.entries(meta.shows).map(([clip, list]) => [clip, list.map(([name, ...at]): Showing => [part(name), ...at])])),
    body: meta.body ?? UNSEEN.shimmer,
    ...(meta.lapses && { lapses: new Map(Object.entries(meta.lapses)) }),
  } : null;
  cache.set(model, u);
  return u;
}

/** How opaque a showing has its part at `frame` of its clip. */
export function showingAt([, in0, in1, out0, out1, most]: Showing, frame: number): number {
  const up = in1 > in0 ? (frame - in0) / (in1 - in0) : frame >= in0 ? 1 : 0;
  const down = out1 > out0 ? (out1 - frame) / (out1 - out0) : frame < out0 ? 1 : 0;
  return most * Math.min(1, Math.max(0, Math.min(up, down)));
}

/** How far the clips `playing` have the whole body out of sight: 0, but in a lapse. */
function lapsed(u: Unseen, playing: readonly (Playing | null | undefined)[]): number {
  let gone = 0;
  for (const now of playing) for (const l of (now && u.lapses?.get(now.clip)) || []) gone = Math.max(gone, showingAt([0, ...l, 1], now!.frame));
  return gone;
}

/** How opaque the body is but for what its clips show, when the light of the oil of Ibn Ghazi has laid it `bared` (0..1) bare. */
export const bodyShown = (u: Unseen, bared = 0): number => Math.min(1, u.body + UNSEEN.bared * bared);

/**
 * Brings `shown` (each part's opacity of its own, kept by the body) toward what the clips `playing` show, by no more than UNSEEN.ease
 * a second (`dt` seconds; Infinity: at once, for a held frame), and answers how far the body itself is dithered away: `ghost` as its
 * look has it, but never less than its shimmer (`body`; `bared`: see `bodyShown`) leaves, and wholly in a lapse.
 */
export function showBody(u: Unseen, shown: Float32Array, playing: readonly (Playing | null | undefined)[], dt: number, ghost: number, bared = 0): number {
  const step = UNSEEN.ease * dt;
  const there = 1 - lapsed(u, playing);
  for (let p = 0; p < shown.length; p++) {
    let want = 0;
    for (const now of playing) for (const s of (now && u.shows.get(now.clip)) || []) if (s[0] === p) want = Math.max(want, showingAt(s, now!.frame));
    shown[p] += Math.min(step, Math.max(-step, want - shown[p]));
    if (shown[p] > there) shown[p] = there;
  }
  return Math.max(ghost, 1 - bodyShown(u, bared) * there);
}

/** Writes each part's own opacity into a row's part table (after what is cut away is written: a cut part keeps its entry): `seen`, 0..1, is how far the body is there to be seen at all. */
export function fillShown(u: Unseen, shown: Float32Array, seen: number, rows: Float32Array, o: number, bared = 0): void {
  const at = o + SKIN_PARTS.at * 4, body = bodyShown(u, bared);
  for (let p = 0; p < shown.length && p < SKIN_PARTS.most; p++) {
    if (rows[at + p] > 0.5 || !(u.hidden[p] || shown[p] > 0)) continue;
    rows[at + p] = -1 - Math.max(shown[p], u.hidden[p] ? 0 : body) * seen;
  }
}
