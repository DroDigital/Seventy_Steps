/**
 * A creature's baked hurt shape (the author's order of 2026-12-07: "the hitboxes should only be exactly where the body is"): each
 * part's capsules as its model's clips pose them, in the body's own frame (metres of the model at its own size: +z ahead at yaw 0,
 * y up from its feet), written by tools/creatures/hurt_bake.mjs from the `.s7m` and read here with no file and no Three.js, so the
 * simulation strikes the same body in the browser and in a test, whether the sprite or the model is drawn.
 *
 * Stored: `size` whole numbers (steps of `q` metres; read into int16), packed as text by data/hurt/pack.ts. A clip's block is, for each
 * capsule in order, its count of keys, their times (the clip's own frames, 60 Hz, in halves), then six numbers a key: its two ends.
 * Keys are only where a straight line between them would leave the true pose by more than the bake's bound; between keys the ends are
 * read along that line.
 */

import { unpackValues } from './pack';

/** The bake's version: raised when what it writes changes, so every shape must be baked again (tests/hurtShapes.test.ts). */
export const HURT_BAKE = 3;

/** Metres from a child bone's joint (in the rest pose, for a body up to two metres; in proportion for a taller one) a capsule's far end may stand to follow that joint. */
export const JOINED = 0.01;

/**
 * The bone that poses each capsule's far end (2026-12-13): its own, or a child whose joint it ends on in the rest pose, so a limb drawn
 * out by its bones' moves (the Dunwich Horror's trunks and legs) is struck along all its length, not at capsules with gaps between
 * them. Unstretched, the two are the same point. `caps`: bone, two ends, a radius, as a model's parts hold them.
 */
export function farBones(bones: readonly { parent: number; at: readonly number[] }[], caps: readonly (readonly number[])[], height: number): number[] {
  const near = JOINED * Math.max(1, height / 2);
  return caps.map((c) => {
    const j = bones.findIndex((b, k) => k !== c[0] && b.parent === c[0] && Math.hypot(b.at[0] - c[4], b.at[1] - c[5], b.at[2] - c[6]) <= near);
    return j >= 0 ? j : c[0];
  });
}

/**
 * An end of a capsule that goes as the skin about it goes: the bones that carry it, each by its share and with the place at rest it carries (the middle of what it carries of that
 * skin, so that the end stays amid it however the bones turn against one another), and how far each morph at its full weight moves it.
 */
export type CarriedEnd = readonly [
  bones: readonly (readonly [bone: number, share: number, x: number, y: number, z: number])[],
  morphs?: readonly (readonly [morph: number, x: number, y: number, z: number])[],
];

/**
 * What the bake made of a great adversary's own capsules (2027-01-02; tools/creatures/body_fit.mjs, docs/BOSS_SOLID.md), so that they are where its skin is as far up as the
 * investigator can meet it. Its shape's `caps` are its model's, less those that are gone, and then those filled in; render/models/bodyCapsules.ts poses them.
 */
export interface HurtBody {
  slim: Readonly<Record<number, number>>; // those of its model's that stood out into the air, by their place in it: the radius each has instead, 0 for one that is gone
  fit: readonly (readonly [part: number, named: number, radius: number, near: CarriedEnd, far: CarriedEnd])[]; // those filled in where its skin had none: of which part's skin, and as which part each is struck
  limbs: readonly string[]; // the names, after the model's own parts', of limbs that its maker cut in one with another part
}

export interface HurtData {
  id: string;
  v: number; // the bake's own version
  hash: string; // of the `.s7m` it was made from
  height: number; // the model's height, metres: the body is scaled to its creature's as the picture scales it
  q: number; // metres a step
  sub: number; // a key's time is in this many parts of a frame
  tol: number; // metres the stored shape may stand from the model's pose at any half frame of a clip (the bake's bound)
  gait: readonly [walk: number, run: number]; // metres a second over which it is its walking shape, and its running one (the picture's own thresholds)
  reach: number; // no capsule's skin is ever further than this from the body's axis foot (metres, at the model's size)
  inside: number; // metres its own capsule keeps a blade from it: standing, the furthest (of the places round it where the investigator may stand against it) to its nearest part within two metres of the ground
  parts: readonly string[];
  caps: readonly (readonly [part: number, radius: number])[];
  borrows: Readonly<Record<string, string>>;
  clips: Readonly<Record<string, readonly [frames: number, hit0: number, hit1: number, at: number]>>; // hit0/hit1: its strike markers, -1 for none
  body?: HurtBody; // a great adversary's: what was made of its model's capsules
  size: number; // how many numbers `data` holds
  data: string;
  keep?: string; // it keeps the capsule, and why (data/hurt/policy.ts): nothing else is baked
  swap?: number; // (2026-12-13) a model with clips for a later phase: the frame of its `phase` act at which they take over (its `swap` marker); till then it is struck in the phase before
  swaps?: Readonly<Record<number, number>>; // (2026-12-23) a model that changes at more than one act of its own (Hastur): that frame of each, by the phase it opens
}

export interface HurtClip { frames: number; hit0: number; hit1: number; at: Int32Array } // `at`: where each capsule's keys begin

export interface HurtShape {
  id: string;
  hash: string;
  height: number;
  q: number;
  sub: number;
  gait: readonly [number, number];
  reach: number;
  inside: number;
  parts: readonly string[];
  part: Uint8Array; // each capsule's part
  radius: Float32Array; // each capsule's radius, metres at the model's size
  borrows: Readonly<Record<string, string>>;
  clips: ReadonlyMap<string, HurtClip>;
  values: Int16Array;
  swap?: number; // as HurtData's
  swaps?: Readonly<Record<number, number>>;
}

/** Reads a baked shape: its numbers, and where each capsule's keys lie in each clip. */
export function readShape(d: HurtData): HurtShape {
  const values = unpackValues(d.data, d.size);
  const clips = new Map<string, HurtClip>();
  for (const [name, [frames, hit0, hit1, start]] of Object.entries(d.clips)) {
    const at = new Int32Array(d.caps.length);
    let o = start;
    for (let c = 0; c < d.caps.length; c++) {
      at[c] = o;
      o += 1 + (values[o] > 0 ? values[o] * 7 : values[o] * -8); // (below nought: so many keys with the radius as the seventh number of each)
    }
    clips.set(name, { frames, hit0, hit1, at });
  }
  return {
    id: d.id, hash: d.hash, height: d.height, q: d.q, sub: d.sub, gait: d.gait, reach: d.reach, inside: d.inside, parts: d.parts, borrows: d.borrows, clips, values, swap: d.swap, swaps: d.swaps,
    part: Uint8Array.from(d.caps, (c) => c[0]), radius: Float32Array.from(d.caps, (c) => c[1]),
  };
}

/**
 * Every capsule of `clip` at `frame` (the clip's own frames, held at its ends), written into `out` seven floats each: its two ends
 * and its radius, metres at the model's size, in the body's frame.
 */
export function capsulesAt(s: HurtShape, clip: HurtClip, frame: number, out: Float32Array): void {
  const v = s.values;
  const f = Math.min(Math.max(frame, 0), clip.frames) * s.sub;
  for (let c = 0; c < clip.at.length; c++) {
    const o = clip.at[c];
    const own = v[o] < 0; // its bone swells in this clip, and it with it
    const n = Math.abs(v[o]);
    const wide = own ? 7 : 6;
    let lo = 0;
    let hi = n - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (v[o + 1 + mid] <= f) lo = mid;
      else hi = mid;
    }
    const span = v[o + 1 + hi] - v[o + 1 + lo];
    const k = span > 0 ? Math.min(Math.max((f - v[o + 1 + lo]) / span, 0), 1) : 0;
    const a = o + 1 + n + lo * wide;
    const b = o + 1 + n + hi * wide;
    const w = c * 7;
    for (let i = 0; i < 6; i++) out[w + i] = (v[a + i] + (v[b + i] - v[a + i]) * k) * s.q;
    out[w + 6] = own ? (v[a + 6] + (v[b + 6] - v[a + 6]) * k) * s.q : s.radius[c];
  }
}

/** A move's frame as its clip's: straight through the strike markers where the clip and the move both have them (render/models/modelPlayer.ts `clipFrame`: the picture's own rule). */
export function hurtFrame(clip: HurtClip, frame: number, frames: number, window?: readonly [number, number]): number {
  const [h0, h1] = [clip.hit0, clip.hit1];
  if (window && h0 >= 0 && h1 >= 0 && window[0] > 0 && window[1] > window[0] && frames > window[1]) {
    if (frame <= window[0]) return (frame / window[0]) * h0;
    if (frame <= window[1]) return h0 + ((frame - window[0]) / (window[1] - window[0])) * (h1 - h0);
    return h1 + ((frame - window[1]) / (frames - window[1])) * (clip.frames - h1);
  }
  return (frame / Math.max(1, frames)) * clip.frames;
}
