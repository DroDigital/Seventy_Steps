/**
 * The investigator's clips (tools/player/, docs/PLAYER.md; baked into data/player/playerClips.ts): each a pose for every 60 Hz frame of a move, read here
 * as quaternions for the figure's joints and the pelvis's place. A clip is as long as the move it was made for and has its markers where the game's data puts them (the hit
 * window's ends, the frame an item takes effect, a shot or a volley leaves, a parry's window); if the data has since moved, `clipTime` carries the game's frame to the clip's
 * through those markers, so the blade is still where the blow lands. Pure but for the figure's joints it sets.
 */

import * as THREE from 'three';
import type { MoveDef } from '../data/moves';
import { PLAYER_CLIPS, type PlayerClipData, type Stowed } from '../data/player/playerClips';
import { PLAYER_JOINTS } from '../data/player/playerIndex';
import type { Figure } from './figures';
import { jointOf } from './playerFrame';

const J = PLAYER_JOINTS.length;

export interface Clip {
  id: string;
  frames: number;
  loop: boolean;
  marks: Readonly<Record<string, number>>;
  drawn: boolean;
  props: readonly string[];
  n: number; // samples
  step: number; // 60 Hz frames from one sample to the next
  stride: number; // a gait: the ground one cycle covers as it was made, metres...
  stance: number; // ...and the share of the cycle a boot is down
  both: boolean; // done as he walks on: his right arm is the clip's as well as his left
  bare: boolean; // the weapon is laid by for it
  stow?: Stowed; // the weapon out of his right hand for a part of it (weaponStow.ts)
  rounds?: readonly number[]; // the revolver loaded: the first round in his fingers, that one in its chamber, the frames from one of the six to the next
  rest: Float32Array; // every joint's rotation on the first sample (a still joint's whole track)
  tracks: (Float32Array | null)[]; // [joint]: n x 4, for those that move
  body: Float32Array | null; // n x 3 metres from the pelvis's rest place, or null when it stays there
}

/** A pose: each joint's rotation (x, y, z, w) and the pelvis's offset from its rest place. */
export interface ClipPose {
  q: Float32Array;
  body: Float32Array;
}

export const newPose = (): ClipPose => ({ q: new Float32Array(J * 4), body: new Float32Array(3) });

const cache = new Map<string, Clip | null>();

function decode(id: string, d: PlayerClipData): Clip {
  const bin = atob(d.data);
  const view = new DataView(new ArrayBuffer(bin.length));
  for (let i = 0; i < bin.length; i++) view.setUint8(i, bin.charCodeAt(i));
  const n = view.getUint16(0, true);
  const flags = view.getUint8(2);
  const moving = view.getUint8(3);
  let at = 4;
  const which = Array.from({ length: moving }, (_, i) => view.getUint8(at + i));
  at += moving;
  const i16 = (): number => {
    const v = view.getInt16(at, true);
    at += 2;
    return v;
  };
  // Quantization leaves these slightly off the unit sphere. Normalize once
  // so exact keys and interpolated samples have the same length.
  const key = new THREE.Quaternion();
  const rest = new Float32Array(J * 4);
  for (let j = 0; j < J; j++) {
    const [w, x, y, z] = [i16(), i16(), i16(), i16()]; // stored (w, x, y, z)
    key
      .set(x, y, z, w)
      .normalize()
      .toArray(rest, j * 4);
  }
  let body: Float32Array | null = null;
  if (!(flags & 2)) {
    body = new Float32Array(n * 3);
    for (let i = 0; i < n * 3; i++) body[i] = i16() / 1000;
  }
  const tracks: (Float32Array | null)[] = Array.from({ length: J }, () => null);
  for (const j of which) {
    const t = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      const [w, x, y, z] = [i16(), i16(), i16(), i16()];
      key
        .set(x, y, z, w)
        .normalize()
        .toArray(t, i * 4);
    }
    tracks[j] = t;
  }
  return { id, frames: d.frames, loop: d.loop, marks: d.marks, drawn: !!d.drawn, props: d.props ?? [], n, step: d.step ?? 1, stride: d.stride ?? 0, stance: d.stance ?? 0, both: !!d.both, bare: !!d.bare, stow: d.stow, rounds: d.rounds, rest, tracks, body };
}

/** The clip a move is played from: the one made for the weapon he has where there is one, else the move's own; but a door's bar (`unbar`) is worked as a lamp is lit. */
export function clipOf(weapon: string, move: string): Clip | undefined {
  const own = move === 'unbar' ? 'kindle' : move;
  return playerClip(`${weapon}.${own}`) ?? playerClip(own);
}

/** How much of a cartridge's time in his fingers he is on his way back from the gate with none in them. */
const EMPTY = 0.5;

/** Whether there is a round between his right thumb and finger at the clip's frame `t`: from the loops at his belt until it is home, then the next as he comes back with it, six in all. */
export function roundIn(c: Clip, t: number): boolean {
  if (!c.rounds) return false;
  const [has, home, each] = c.rounds;
  if (t < has || t >= home + 5 * each) return false;
  return t < home || ((t - home) / each) % 1 >= EMPTY;
}

/** The clip with this id, or undefined if it has not been made (then the figure is posed by hand: poses.ts). */
export function playerClip(id: string): Clip | undefined {
  let c = cache.get(id);
  if (c === undefined) {
    const d = PLAYER_CLIPS[id];
    c = d ? decode(id, d) : null;
    cache.set(id, c);
  }
  return c ?? undefined;
}

const qa = new THREE.Quaternion();
const qb = new THREE.Quaternion();

// Limit the tangent at a local extremum. This preserves holds and prevents
// a fast change of direction from overshooting a planted or drawn pose.
function tangent(a: number, b: number) {
  return a * b > 0 ? (2 * a * b) / (a + b) : 0;
}
function cubic(p: number, a: number, b: number, n: number, t: number) {
  const d = b - a;
  return a + d * t * t * (3 - 2 * t) + t * (1 - t) * ((1 - t) * tangent(a - p, d) - t * tangent(d, n - b));
}
function sign(track: Float32Array, i: number, j: number) {
  let dot = 0;
  for (let k = 0; k < 4; k++) dot += track[4 * i + k] * track[4 * j + k];
  return dot < 0 ? -1 : 1;
}

const ALL = Array.from({ length: J }, (_, j) => j);

/** The clip's pose at frame `t` (fractional; a loop wraps, anything else holds its last), written into `out`: every joint, or those of `which` alone. */
export function sampleClip(c: Clip, t: number, out: ClipPose, which: readonly number[] = ALL): ClipPose {
  t /= c.step;
  let i0: number;
  let i1: number;
  let k: number;
  if (c.loop) {
    const u = ((t % c.n) + c.n) % c.n;
    i0 = Math.floor(u);
    i1 = (i0 + 1) % c.n;
    k = u - i0;
  } else {
    const u = Math.min(Math.max(t, 0), c.n - 1);
    i0 = Math.min(Math.floor(u), c.n - 1);
    i1 = Math.min(i0 + 1, c.n - 1);
    k = u - i0;
  }
  const prev = i0 > 0 ? i0 - 1 : c.loop ? c.n - 1 : i0;
  const next = i1 + 1 < c.n ? i1 + 1 : c.loop ? 0 : i1;
  for (const j of which) {
    const tr = c.tracks[j];
    if (!tr) out.q.set(c.rest.subarray(j * 4, j * 4 + 4), j * 4);
    else if (!k || i0 === i1) out.q.set(tr.subarray(i0 * 4, i0 * 4 + 4), j * 4);
    else {
      // Unwrap antipodal keys locally, including across a looping seam.
      const sp = sign(tr, prev, i0),
        sb = sign(tr, i0, i1),
        sn = sb * sign(tr, i1, next);
      for (let d = 0; d < 4; d++)
        out.q[j * 4 + d] = cubic(sp * tr[prev * 4 + d], tr[i0 * 4 + d], sb * tr[i1 * 4 + d], sn * tr[next * 4 + d], k);
      qa.fromArray(out.q, j * 4)
        .normalize()
        .toArray(out.q, j * 4);
    }
  }
  if (c.body)
    for (let a = 0; a < 3; a++) out.body[a] = cubic(c.body[prev * 3 + a], c.body[i0 * 3 + a], c.body[i1 * 3 + a], c.body[next * 3 + a], k);
  else out.body.fill(0);
  return out;
}

/** `out` eased from `a` toward `b` by k. */
export function mixPose(a: ClipPose, b: ClipPose, k: number, out: ClipPose = a): ClipPose {
  for (let j = 0; j < J; j++) {
    qa.fromArray(a.q, j * 4);
    qb.fromArray(b.q, j * 4);
    qa.slerp(qb, k).toArray(out.q, j * 4);
  }
  for (let i = 0; i < 3; i++) out.body[i] = a.body[i] + (b.body[i] - a.body[i]) * k;
  return out;
}

/** Sets the figure's joints (and the pelvis's place) to a pose. */
export function applyPose(f: Figure, pose: ClipPose): void {
  PLAYER_JOINTS.forEach((name, j) => jointOf(f, name)?.quaternion.fromArray(pose.q, j * 4).normalize());
  f.body.position.set(pose.body[0], f.hip + pose.body[1], pose.body[2]);
}

/** The frames the game's markers are at, by name, for a move's data. */
function dataMarks(d: MoveDef): Record<string, number> {
  const m: Record<string, number> = {};
  if (d.hit) [m.hit0, m.hit1] = d.hit.window;
  if (d.item !== undefined) m.item = d.item;
  if (d.shot) m.shot = d.shot.frame;
  if (d.volley) m.volley = d.volley.frame;
  if (d.parry) [m.parry0, m.parry1] = d.parry;
  return m;
}

/**
 * The clip's frame for the game's frame of a move: straight through where the clip was made for these frames, and through the markers (the hit window, an item's frame, a
 * shot's) where the data has moved since, so what the clip draws at each of them is still what the game does then.
 */
export function clipTime(c: Clip, d: MoveDef, frame: number): number {
  const data = dataMarks(d);
  const pts: [number, number][] = [[0, 0]];
  for (const [name, at] of Object.entries(c.marks).sort((a, b) => a[1] - b[1])) if (name in data) pts.push([data[name], at]);
  pts.push([d.frames, c.frames]);
  if (pts.every(([g, k]) => Math.abs(g - k) < 0.01)) return frame;
  for (let i = 1; i < pts.length; i++) {
    const [[g0, k0], [g1, k1]] = [pts[i - 1], pts[i]];
    if (frame <= g1 || i === pts.length - 1) return k0 + ((frame - g0) / Math.max(1e-6, g1 - g0)) * (k1 - k0);
  }
  return frame;
}
