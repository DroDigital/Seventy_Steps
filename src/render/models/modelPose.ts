/**
 * A creature model's pose (docs/CREATURE_MODELS.md): a clip sampled at a frame into each bone's rotation and offset, two poses
 * mixed, a reaction laid over another pose, and the pose turned into each bone's matrix in the world (three rows of four: what the
 * shader skins by, with the creature's place, facing and size already in it). Pure numbers on typed arrays, no Three.js, and
 * nothing is allocated a frame. Quaternions are x, y, z, w; a bone rests with the world's own axes at its `at`.
 */

import { motionOf } from '../../data/motion/bossMotion';
import type { Motion, MotionManner, MotionStroke, MotionTrail } from '../../data/motion/motionTypes';
import type { CreatureModel, ModelClip } from './modelFormat';
import { bentLess } from './modelBend';
import { writeBone } from './modelBones';
import { SKIN_BONE, SKIN_HEADER } from '../shaders/skin';
import { aroundUp, dragged, draggedOf, drawnRound, type Dragged } from './dragged';
import { laid, lyingOf, type Lying, type Turn } from './lying';
import { createDrapes, drapeBones, type DrapeState } from './modelDrape';
import { MORPHS_MOST, morphNames } from './modelMorphs';

export interface Pose {
  rot: Float32Array; // four to a bone
  pos: Float32Array; // three to a bone: metres added to its rest
  scl: Float32Array; // three to a bone: its own swell about its joint along the rest axes (1: none; tools/creatures/scales.py)
  morph: Float32Array; // a soft body's morph weights (render/models/modelMorphs.ts), MORPHS_MOST
  strikes?: boolean; // it is in the midst of a blow (its life says so): a tail that lashes in it is not held by the ground (dragged.ts)
}

export const createPose = (bones: number): Pose => {
  const rot = new Float32Array(bones * 4);
  for (let i = 3; i < rot.length; i += 4) rot[i] = 1;
  return { rot, pos: new Float32Array(bones * 3), scl: new Float32Array(bones * 3).fill(1), morph: new Float32Array(MORPHS_MOST) };
};

export function copyPose(from: Pose, to: Pose): void {
  to.rot.set(from.rot);
  to.pos.set(from.pos);
  to.scl.set(from.scl);
  to.morph.set(from.morph);
}

/** The clip at `frame` (a loop wraps; another holds its ends): bones it has no track for rest. */
export function sampleClip(clip: ModelClip, frame: number, out: Pose): void {
  const { rot, pos } = out;
  rot.fill(0);
  for (let i = 3; i < rot.length; i += 4) rot[i] = 1;
  pos.fill(0);
  out.scl.fill(1);
  out.morph.fill(0);
  const f = clip.loop ? ((frame % clip.frames) + clip.frames) % clip.frames : Math.min(Math.max(frame, 0), clip.frames);
  for (const t of clip.tracks) {
    const times = t.times;
    let hi = times.length - 1;
    let lo = 0;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (times[mid] <= f) lo = mid;
      else hi = mid;
    }
    const span = times[hi] - times[lo];
    const k = span > 0 ? Math.min(Math.max((f - times[lo]) / span, 0), 1) : 0;
    const v = t.values;
    if (t.kind === 'rot') {
      const [a, b, o] = [lo * 4, hi * 4, t.bone * 4];
      const sign = v[a] * v[b] + v[a + 1] * v[b + 1] + v[a + 2] * v[b + 2] + v[a + 3] * v[b + 3] < 0 ? -1 : 1;
      let [x, y, z, w] = [v[a] + (sign * v[b] - v[a]) * k, v[a + 1] + (sign * v[b + 1] - v[a + 1]) * k, v[a + 2] + (sign * v[b + 2] - v[a + 2]) * k, v[a + 3] + (sign * v[b + 3] - v[a + 3]) * k];
      const n = 1 / (Math.hypot(x, y, z, w) || 1);
      [x, y, z, w] = [x * n, y * n, z * n, w * n];
      rot[o] = x; rot[o + 1] = y; rot[o + 2] = z; rot[o + 3] = w;
    } else if (t.kind === 'morph') {
      if (t.bone < MORPHS_MOST) out.morph[t.bone] = (v[lo] + (v[hi] - v[lo]) * k) * (t.scale / 32767);
    } else { // an offset, or a bone's own swell (2026-12-12: read before, played by nothing)
      const [a, b, o, s] = [lo * 3, hi * 3, t.bone * 3, t.scale / 32767];
      const into = t.kind === 'pos' ? pos : out.scl;
      for (let c = 0; c < 3; c++) into[o + c] = (v[a + c] + (v[b + c] - v[a + c]) * k) * s;
    }
  }
}

/** `a` toward `b` by `t`, into `out` (which may be either). */
export function mixPose(a: Pose, b: Pose, t: number, out: Pose): void {
  if (t <= 0) return void (out !== a && copyPose(a, out));
  if (t >= 1) return void (out !== b && copyPose(b, out));
  const [ra, rb, ro] = [a.rot, b.rot, out.rot];
  for (let o = 0; o < ro.length; o += 4) {
    const sign = ra[o] * rb[o] + ra[o + 1] * rb[o + 1] + ra[o + 2] * rb[o + 2] + ra[o + 3] * rb[o + 3] < 0 ? -1 : 1;
    const [x, y, z, w] = [ra[o] + (sign * rb[o] - ra[o]) * t, ra[o + 1] + (sign * rb[o + 1] - ra[o + 1]) * t, ra[o + 2] + (sign * rb[o + 2] - ra[o + 2]) * t, ra[o + 3] + (sign * rb[o + 3] - ra[o + 3]) * t];
    const n = 1 / (Math.hypot(x, y, z, w) || 1);
    ro[o] = x * n; ro[o + 1] = y * n; ro[o + 2] = z * n; ro[o + 3] = w * n;
  }
  for (let i = 0; i < out.pos.length; i++) out.pos[i] = a.pos[i] + (b.pos[i] - a.pos[i]) * t;
  for (let i = 0; i < out.scl.length; i++) out.scl[i] = a.scl[i] + (b.scl[i] - a.scl[i]) * t;
  for (let i = 0; i < MORPHS_MOST; i++) out.morph[i] = a.morph[i] + (b.morph[i] - a.morph[i]) * t;
}

/** `a` toward `b` by `t`, into `out` (any of which may be another), of the bones named alone. */
export function mixBones(a: Pose, b: Pose, t: number, out: Pose, bones: readonly number[]): void {
  const [ra, rb, ro] = [a.rot, b.rot, out.rot];
  for (const bone of bones) {
    const o = bone * 4;
    const sign = ra[o] * rb[o] + ra[o + 1] * rb[o + 1] + ra[o + 2] * rb[o + 2] + ra[o + 3] * rb[o + 3] < 0 ? -1 : 1;
    const [x, y, z, w] = [ra[o] + (sign * rb[o] - ra[o]) * t, ra[o + 1] + (sign * rb[o + 1] - ra[o + 1]) * t, ra[o + 2] + (sign * rb[o + 2] - ra[o + 2]) * t, ra[o + 3] + (sign * rb[o + 3] - ra[o + 3]) * t];
    const n = 1 / (Math.hypot(x, y, z, w) || 1);
    ro[o] = x * n;
    ro[o + 1] = y * n;
    ro[o + 2] = z * n;
    ro[o + 3] = w * n;
    for (let i = bone * 3; i < bone * 3 + 3; i++) {
      out.pos[i] = a.pos[i] + (b.pos[i] - a.pos[i]) * t;
      out.scl[i] = a.scl[i] + (b.scl[i] - a.scl[i]) * t;
    }
  }
}

/** Lays a reaction over a pose: what `layer` has turned each bone from `from` (the pose the reaction began in), `weight` of it, onto `onto`;
 * with `only`, on those bones alone (1 for each laid on), their morphs left. */
export function layPose(onto: Pose, from: Pose, layer: Pose, weight: number, only?: Uint8Array): void {
  if (weight <= 0) return;
  const [o, f, l] = [onto.rot, from.rot, layer.rot];
  for (let i = 0; i < o.length; i += 4) {
    if (only && !only[i / 4]) continue;
    // d = conj(from) * layer, taken `weight` of the way from rest
    let dx = f[i + 3] * l[i] - f[i] * l[i + 3] - f[i + 1] * l[i + 2] + f[i + 2] * l[i + 1];
    let dy = f[i + 3] * l[i + 1] + f[i] * l[i + 2] - f[i + 1] * l[i + 3] - f[i + 2] * l[i];
    let dz = f[i + 3] * l[i + 2] - f[i] * l[i + 1] + f[i + 1] * l[i] - f[i + 2] * l[i + 3];
    let dw = f[i + 3] * l[i + 3] + f[i] * l[i] + f[i + 1] * l[i + 1] + f[i + 2] * l[i + 2];
    if (dw < 0) [dx, dy, dz, dw] = [-dx, -dy, -dz, -dw];
    if (dw > 0.999999) continue;
    dx *= weight; dy *= weight; dz *= weight; dw = 1 + (dw - 1) * weight;
    const n = 1 / (Math.hypot(dx, dy, dz, dw) || 1);
    [dx, dy, dz, dw] = [dx * n, dy * n, dz * n, dw * n];
    const [x, y, z, w] = [o[i], o[i + 1], o[i + 2], o[i + 3]];
    o[i] = w * dx + x * dw + y * dz - z * dy;
    o[i + 1] = w * dy - x * dz + y * dw + z * dx;
    o[i + 2] = w * dz + x * dy - y * dx + z * dw;
    o[i + 3] = w * dw - x * dx - y * dy - z * dz;
  }
  for (let i = 0; i < onto.pos.length; i++) {
    if (only && !only[Math.floor(i / 3)]) continue;
    onto.pos[i] += (layer.pos[i] - from.pos[i]) * weight;
    onto.scl[i] += (layer.scl[i] - from.scl[i]) * weight;
  }
  if (only) return;
  for (let i = 0; i < MORPHS_MOST; i++) onto.morph[i] += (layer.morph[i] - from.morph[i]) * weight;
}

export interface Placement { x: number; y: number; z: number; yaw: number; scale: number }

/** Scratch for one model's bones: their world rotations, joints and own swells, reused by every instance. */
export interface PoseScratch { wq: Float32Array; wp: Float32Array; ws: Float32Array }
export const createScratch = (bones: number): PoseScratch => ({ wq: new Float32Array(bones * 4), wp: new Float32Array(bones * 3), ws: new Float32Array(bones * 3).fill(1) });

/** Whether what the life lays over a clip changes any bone's own size (data/motion). */
const pinches = (does: readonly MotionStroke[]): boolean => does.some((s) => !!s.size);
const resizes = ({ swells: lobes, hurt }: MotionManner): boolean => !!lobes?.length || !!hurt?.dent || !!hurt?.shrinks?.length || !!hurt?.own?.some(({ does }) => pinches(does));

/** Whether a bone of `model` is ever swollen, by a clip (a track of kind `scale`) or by the life laid over them (data/motion): its rows then carry SKIN_BONE.swollen texels a bone. */
const swollen = new WeakMap<CreatureModel, boolean>();
export function swells(model: CreatureModel): boolean {
  let v = swollen.get(model);
  if (v === undefined) {
    const life = motionOf(model.id);
    const grows = !!life && ([life, ...(life.later ?? [])].some(resizes) || [...(life.habits ?? []), ...Object.values(life.adds ?? {}).flat()].some(({ does }) => pinches(does)));
    v = grows || [...model.clips.values()].some((c) => c.tracks.some((t) => t.kind === 'scale'));
    swollen.set(model, v);
  }
  return v;
}
/** The numbers in a row of its: its state, then its bones. */
export const rowLength = (model: CreatureModel): number => (SKIN_HEADER + model.bones.length * (swells(model) ? SKIN_BONE.swollen : SKIN_BONE.plain)) * 4;

/** Whether `model` is a body of globes: a bone's first swell alone is its size, the others its light and what it shows (shaders/globes.ts). */
export const isGlobes = (model: CreatureModel): boolean => model.meta.globes !== undefined;

/** What a chain's bone carries between frames: where its tip is and how fast it goes (world), and how far its clip carries it instead (0 to 1); by bone, how far it may stand bent against the one before it, radians (0: as far as any); its garments' cloth (modelDrape.ts); what of the body lies on the ground (lying.ts), and what of it the ground holds (dragged.ts). */
export interface ChainState { tip: Float32Array; vel: Float32Array; own: Float32Array; most: Float32Array; live: boolean; phase: number; drape: DrapeState; lying: Lying | null; drags: Dragged | null }
export const createChains = (model: CreatureModel, phase: number, lies?: RegExp, trails?: MotionTrail, bends: Motion['bends'] = motionOf(model.id)?.bends): ChainState => {
  const n = model.chains.reduce((s, c) => s + c.bones.length, 0);
  const hems = trails?.cloth ? trails.bones : undefined;
  const drags = hems || !trails ? lies && { bones: lies } : trails;
  return { tip: new Float32Array(n * 3), vel: new Float32Array(n * 3), own: new Float32Array(n), most: Float32Array.from(model.bones, (b) => ((bends?.find((t) => t.bones.test(b.name))?.most ?? 0) * Math.PI) / 180), live: false, phase, drape: createDrapes(model, hems), lying: lies ? lyingOf(model, lies) : null, drags: drags ? draggedOf(model, drags, !lies) : null };
};

const GRAVITY = 9.8;
export const CHAIN_LENGTH = 0.16; // metres from a chain bone's joint to the point that swings, of a body no taller than CHAIN_TALL...
const CHAIN_TALL = 2; // ...and the further the taller one is, by this power of it (2026-12-28: at a man's length a giant's joint went further than that in a frame, and Father Dagon's tail, Bokrug's
const CHAIN_LONGER = 0.75; // beards and the Black Goat's ropes flicked round through their own joints; the same pull bends them less now, and what they weigh bends them as much as it did)
const CHAIN_TAKEN = 0.06; // seconds over which a chain its clip begins to carry is taken up from its swinging, and let back into it after (at once, the Dunwich horror's trunks jumped a metre as it was struck)
const CHAIN_BENDS = -0.17; // the cosine of how far a chain is bent at one joint at the most, from where the clip has it: 100 degrees. No tail folds back into itself
const CHAIN_SPENT = 0.9; // of its speed, what a frame leaves one that drags on the ground, or is bent as far as it goes
export const DOWN_LOOSE = 0.78; // each bone down a chain springs back at this share of the stiffness of the one above it
const DOWN_PHASE = 0.11; // and sways this share of a beat after it

/** A globe's swell, the same every way. */
const EVEN = new Float32Array(3);

/**
 * Each bone's matrix in the world for `pose` at `place`, written as three rows of four into `out` from `at` (12 floats a bone):
 * a rest point through it is where the shader draws it. `chains`, if given, lets what never rests swing: each chain bone's tip is a
 * weight on a spring that follows where the clip would have it, `dt` seconds on; and hangs a long garment as cloth (modelDrape.ts).
 */
export function boneMatrices(model: CreatureModel, pose: Pose, place: Placement, s: PoseScratch, out: Float32Array, at: number, chains?: ChainState, dt = 0, time = 0): void {
  const { wq, wp } = s;
  const [hy, s0] = [place.yaw / 2, place.scale];
  const [yx, yy, yz, yw] = [0, Math.sin(hy), 0, Math.cos(hy)];
  const bones = model.bones;
  const globes = isGlobes(model);
  const lying = chains?.lying;
  const drags = chains?.drags;
  let chainAt = 0;
  for (let i = 0; i < bones.length; i++) {
    const b = bones[i];
    const p = b.parent;
    const [r, t] = [i * 4, i * 3];
    let [px, py, pz, pw] = p < 0 ? [yx, yy, yz, yw] : [wq[p * 4], wq[p * 4 + 1], wq[p * 4 + 2], wq[p * 4 + 3]];
    const [ax, ay, az] = p < 0 ? [0, 0, 0] : bones[p].at;
    // the joint: the parent's joint and the bone's rest offset (and its keyed one), turned by the parent
    const [ox, oy, oz] = [(b.at[0] - ax + pose.pos[t]) * s0, (b.at[1] - ay + pose.pos[t + 1]) * s0, (b.at[2] - az + pose.pos[t + 2]) * s0];
    const [cx, cy, cz] = [py * oz - pz * oy, pz * ox - px * oz, px * oy - py * ox];
    const [jx, jy, jz] = [ox + 2 * (pw * cx + py * cz - pz * cy), oy + 2 * (pw * cy + pz * cx - px * cz), oz + 2 * (pw * cz + px * cy - py * cx)];
    wp[t] = (p < 0 ? place.x : wp[p * 3]) + jx;
    wp[t + 1] = (p < 0 ? place.y : wp[p * 3 + 1]) + jy;
    wp[t + 2] = (p < 0 ? place.z : wp[p * 3 + 2]) + jz;
    if (lying?.on[i] && !lying.first[i]) [px, py, pz, pw] = lying.free.subarray(p * 4, p * 4 + 4);
    const [lx, ly, lz, lw] = [pose.rot[r], pose.rot[r + 1], pose.rot[r + 2], pose.rot[r + 3]];
    let qx = pw * lx + px * lw + py * lz - pz * ly;
    let qy = pw * ly - px * lz + py * lw + pz * lx;
    let qz = pw * lz + px * ly - py * lx + pz * lw;
    let qw = pw * lw - px * lx - py * ly - pz * lz;
    const [cqx, cqy, cqz, cqw] = [qx, qy, qz, qw];
    if (chains && isChain(model, i)) {
      const own = pose.pos[t] !== 0 || pose.pos[t + 1] !== 0 || pose.pos[t + 2] !== 0; // carried by its clip (a charm let go, a rope drawn out): the clip's
      const put = hiddenBy(model)[i]; // (2026-12-13) a part its morph has put away (the meta's `hides`) swings not at all: its points, drawn
      // to one inside the body, ride every bone of its chain, and a swing far down it carried them out through what hides them
      [qx, qy, qz, qw] = swing(model, i, chainAt, chains, qx, qy, qz, qw, wp[t], wp[t + 1], wp[t + 2], dt, time, s0, own, put > 0 && pose.morph[put - 1] >= 0.5);
      chainAt++;
      const most = p < 0 ? 0 : chains.most[i];
      if (most) [qx, qy, qz, qw] = bentLess([qx, qy, qz, qw], [wq[p * 4], wq[p * 4 + 1], wq[p * 4 + 2], wq[p * 4 + 3]], [lx, ly, lz, lw], most); // (it swings on as it would: only what is seen of it comes to an end)
    }
    if (lying?.on[i]) {
      [qx, qy, qz, qw] = laid(lying, i, [qx, qy, qz, qw], p < 0 ? [yx, yy, yz, yw] : [wq[p * 4], wq[p * 4 + 1], wq[p * 4 + 2], wq[p * 4 + 3]], [lx, ly, lz, lw], wp[t + 1] - place.y, s0, chains!.live ? dt : -1, isChain(model, i));
    }
    let round = 0;
    if (drags?.on[i]) {
      const swings = isChain(model, i);
      const on: Turn = p < 0 ? [yx, yy, yz, yw] : [wq[p * 4], wq[p * 4 + 1], wq[p * 4 + 2], wq[p * 4 + 3]];
      const now: Turn = [qx, qy, qz, qw];
      const sunk = lying?.on[i] ? lying.sunk[i] : 0; // (under the ground with its body, it lies nowhere)
      round = (1 - sunk) * dragged(drags, i, swings ? [cqx, cqy, cqz, cqw] : now, now, on, wp[t], wp[t + 1], wp[t + 2], place.y, place.yaw, s0, chains!.live && sunk < 1 ? dt : -1, !!pose.strikes);
      if (round) [qx, qy, qz, qw] = lying?.on[i] && !swings ? drawnRound(drags, i, on, now, round) : aroundUp(round, qx, qy, qz, qw); // (what is not laid on the ground after it is turned round alone: all it bears stays as high as it was)
      if (round && lying?.on[i]) lying.free.set(aroundUp(round, lying.free[r], lying.free[r + 1], lying.free[r + 2], lying.free[r + 3]), r);
    }
    const kept = lying?.on[i] ? lying.kept[i] : 0;
    const held = !!drags && drags.held[i] > 0.5;
    if (chains && isChain(model, i) && (kept || Math.abs(round) > 1e-3)) rest(model, i, chainAt - 1, chains, qx, qy, qz, qw, wp, s0, kept > 1 || held, kept > 0 || held); // (what the ground has let go of falls and swings as it did)
    wq[r] = qx; wq[r + 1] = qy; wq[r + 2] = qz; wq[r + 3] = qw;
    s.ws[t] = pose.scl[t]; s.ws[t + 1] = pose.scl[t + 1]; s.ws[t + 2] = pose.scl[t + 2];
    if (globes) EVEN.fill(s.ws[t]);
    writeBone(out, at + i * 12, wq, r, wp[t], wp[t + 1], wp[t + 2], b.at, s0, globes ? EVEN : s.ws, globes ? 0 : t);
  }
  if (chains && model.drapes.length) drapeBones(model, s, out, at, place, chains.drape, dt, time, chains.phase);
  if (chains) chains.live = true;
}

/** The bones of a body `w` of the way from how it stood at one moment to how it stands at the next, moved by (dx, dy, dz): as `boneMatrices` leaves them, into `s` and `out`. */
export function bonesBetween(model: CreatureModel, a: { bones: PoseScratch; mats: Float32Array }, b: { bones: PoseScratch; mats: Float32Array }, w: number, dx: number, dy: number, dz: number, s: PoseScratch, out: Float32Array): void {
  const n = model.bones.length;
  const by = [dx, dy, dz];
  for (let i = 0; i < n * 4; i += 4) {
    const [p, q] = [a.bones.wq, b.bones.wq];
    const sign = p[i] * q[i] + p[i + 1] * q[i + 1] + p[i + 2] * q[i + 2] + p[i + 3] * q[i + 3] < 0 ? -1 : 1;
    let long = 0;
    for (let k = i; k < i + 4; k++) {
      s.wq[k] = p[k] + (sign * q[k] - p[k]) * w;
      long += s.wq[k] * s.wq[k];
    }
    long = Math.sqrt(long) || 1;
    for (let k = i; k < i + 4; k++) s.wq[k] /= long;
  }
  for (let i = 0; i < n * 3; i++) {
    s.wp[i] = a.bones.wp[i] + (b.bones.wp[i] - a.bones.wp[i]) * w + by[i % 3];
    s.ws[i] = a.bones.ws[i] + (b.bones.ws[i] - a.bones.ws[i]) * w;
  }
  for (let i = 0; i < n * 12; i++) out[i] = a.mats[i] + (b.mats[i] - a.mats[i]) * w + (i % 4 === 3 ? by[((i % 12) - 3) / 4] : 0);
}

/** A chain's bone that lies on the ground (`lies`), or is bent no further, turned as `q` in the world: its tip is there, and what drove it on is spent. */
function rest(model: CreatureModel, bone: number, k: number, st: ChainState, qx: number, qy: number, qz: number, qw: number, wp: Float32Array, scale: number, lies: boolean, spent: boolean): void {
  const child = chainsOf(model).child[bone];
  const [from, to] = [model.bones[bone].at, child >= 0 ? model.bones[child].at : null];
  const [dx, dy, dz] = to ? [to[0] - from[0], to[1] - from[1], to[2] - from[2]] : restDir(model, bone);
  const [cx, cy, cz] = [qy * dz - qz * dy, qz * dx - qx * dz, qx * dy - qy * dx];
  const len = (CHAIN_LENGTH * scale * chainsOf(model).longer) / (Math.hypot(dx, dy, dz) || 1);
  st.tip[k * 3] = wp[bone * 3] + (dx + 2 * (qw * cx + qy * cz - qz * cy)) * len;
  st.tip[k * 3 + 1] = wp[bone * 3 + 1] + (dy + 2 * (qw * cy + qz * cx - qx * cz)) * len;
  st.tip[k * 3 + 2] = wp[bone * 3 + 2] + (dz + 2 * (qw * cz + qx * cy - qy * cx)) * len;
  if (spent) for (const c of [0, 1, 2]) st.vel[k * 3 + c] *= CHAIN_SPENT;
  if (lies) st.vel[k * 3 + 1] = Math.max(0, st.vel[k * 3 + 1]);
}

/** By bone, the morph that puts its part away (the meta's `hides`: Wilbur Whateley's `stowed` feelers), its index and one; 0: none. */
const hidden = new WeakMap<CreatureModel, Uint8Array>();
export function hiddenBy(model: CreatureModel): Uint8Array {
  let by = hidden.get(model);
  if (!by) {
    by = new Uint8Array(model.bones.length);
    const hides = (model.meta.hides ?? {}) as Record<string, { parts: string[] }>;
    for (const [morph, { parts }] of Object.entries(hides)) {
      const k = morphNames(model).indexOf(morph);
      if (k >= 0) for (const p of model.parts) if (parts.includes(p.name)) for (const b of p.bones) by[b] = k + 1;
    }
    hidden.set(model, by);
  }
  return by;
}

/** Each bone's chain (or -1), how far down it it hangs (0 for the first), and its child (or -1). */
export interface ChainSet { bone: Uint8Array; spec: Int16Array; depth: Uint8Array; child: Int16Array; longer: number }
const chainSets = new WeakMap<CreatureModel, ChainSet>();
export function chainsOf(model: CreatureModel): ChainSet {
  let set = chainSets.get(model);
  if (!set) {
    const n = model.bones.length;
    const s: ChainSet = { bone: new Uint8Array(n), spec: new Int16Array(n).fill(-1), depth: new Uint8Array(n), child: new Int16Array(n).fill(-1), longer: Math.max(1, model.height / CHAIN_TALL) ** CHAIN_LONGER };
    model.chains.forEach((c, k) => c.bones.forEach((b, d) => { s.bone[b] = 1; s.spec[b] = k; s.depth[b] = d; }));
    for (let i = n - 1; i >= 0; i--) if (model.bones[i].parent >= 0) s.child[model.bones[i].parent] = i;
    chainSets.set(model, (set = s));
  }
  return set;
}
const isChain = (model: CreatureModel, bone: number): boolean => chainsOf(model).bone[bone] === 1;

const swung: [number, number, number, number] = [0, 0, 0, 1];
/** A chain bone's world rotation: the clip's, turned so the bone points at its swinging tip; `own` (the clip carries it by an offset of its own, a thing let go): the clip's, come to little by little; `held` (put away): the clip's, its tip kept there. */
function swing(model: CreatureModel, bone: number, k: number, st: ChainState, qx: number, qy: number, qz: number, qw: number, hx: number, hy: number, hz: number, dt: number, time: number, scale: number, own = false, held = false): [number, number, number, number] {
  const set = chainsOf(model);
  const [spec, depth, child] = [model.chains[set.spec[bone]], set.depth[bone], set.child[bone]];
  const b = model.bones[bone];
  // the bone's rest direction: toward its child's joint, or straight down for a leaf (a rag's end, an ear, a jaw)
  let [dx, dy, dz] = child >= 0 ? [model.bones[child].at[0] - b.at[0], model.bones[child].at[1] - b.at[1], model.bones[child].at[2] - b.at[2]] : restDir(model, bone);
  const dn = 1 / (Math.hypot(dx, dy, dz) || 1);
  [dx, dy, dz] = [dx * dn, dy * dn, dz * dn];
  // where the clip points it, in the world
  const [cx, cy, cz] = [qy * dz - qz * dy, qz * dx - qx * dz, qx * dy - qy * dx];
  let [tx, ty, tz] = [dx + 2 * (qw * cx + qy * cz - qz * cy), dy + 2 * (qw * cy + qz * cx - qx * cz), dz + 2 * (qw * cz + qx * cy - qy * cx)];
  // its idle sway: the direction nodded, and leaned a little from side to side, each chain at its own pace, each bone down it a little
  // after the one above, so the sway runs down it
  const amount = spec.sway[0] * Math.PI / 180;
  const beat = (time * spec.sway[1] + st.phase + set.spec[bone] * 0.37 + depth * DOWN_PHASE) * 2 * Math.PI;
  const [sx, sz] = Math.abs(ty) > 0.9 ? [1, 0] : [-tz / (Math.hypot(tx, tz) || 1), tx / (Math.hypot(tx, tz) || 1)]; // across it, level
  const [nx0, ny0, nz0] = [-ty * sz, tz * sx - tx * sz, ty * sx]; // and the way it nods: across both
  const [nod, lean] = held ? [0, 0] : [amount * Math.sin(beat), 0.4 * amount * Math.sin(beat * 0.61 + 1.3)];
  tx += nx0 * nod + sx * lean;
  ty += ny0 * nod;
  tz += nz0 * nod + sz * lean;
  const len = CHAIN_LENGTH * scale * set.longer;
  const o = k * 3;
  if (!st.live) st.own[k] = own ? 1 : 0;
  else if (dt > 0) st.own[k] += ((own ? 1 : 0) - st.own[k]) * (1 - Math.exp(-dt / CHAIN_TAKEN));
  const [gx, gy, gz] = [hx + tx * len, hy + ty * len, hz + tz * len];
  if (held || !st.live || dt <= 0 || dt > 0.2 || Math.hypot(st.tip[o] - gx, st.tip[o + 1] - gy, st.tip[o + 2] - gz) > 1.5 * scale * set.longer) {
    st.tip[o] = gx; st.tip[o + 1] = gy; st.tip[o + 2] = gz;
    st.vel[o] = st.vel[o + 1] = st.vel[o + 2] = 0;
  } else {
    const steps = Math.max(1, Math.round(dt * 120));
    const h = dt / steps;
    // further down, looser and so later: the spring softer, its damping by the root of that (the same overshoot, slower)
    const [stiff, damp] = [spec.stiff * DOWN_LOOSE ** depth, spec.damp * DOWN_LOOSE ** (depth / 2)];
    for (let n = 0; n < steps; n++) {
      st.vel[o] += (stiff * (gx - st.tip[o]) - damp * st.vel[o]) * h;
      st.vel[o + 1] += (stiff * (gy - st.tip[o + 1]) - damp * st.vel[o + 1] - GRAVITY * spec.weight * 0.2 * set.longer) * h;
      st.vel[o + 2] += (stiff * (gz - st.tip[o + 2]) - damp * st.vel[o + 2]) * h;
      st.tip[o] += st.vel[o] * h; st.tip[o + 1] += st.vel[o + 1] * h; st.tip[o + 2] += st.vel[o + 2] * h;
    }
    // the tip keeps its distance from the joint
    const [ex, ey, ez] = [st.tip[o] - hx, st.tip[o + 1] - hy, st.tip[o + 2] - hz];
    const en = len / (Math.hypot(ex, ey, ez) || 1);
    st.tip[o] = hx + ex * en; st.tip[o + 1] = hy + ey * en; st.tip[o + 2] = hz + ez * en;
  }
  // the least turn carrying the clip's direction onto the swung one, laid over the clip's rotation
  let [nx, ny, nz] = [st.tip[o] - hx, st.tip[o + 1] - hy, st.tip[o + 2] - hz];
  const nn = 1 / (Math.hypot(nx, ny, nz) || 1);
  [nx, ny, nz] = [nx * nn, ny * nn, nz * nn];
  const tn = 1 / (Math.hypot(tx, ty, tz) || 1);
  [tx, ty, tz] = [tx * tn, ty * tn, tz * tn];
  const carried = st.own[k];
  if (carried > 0.995 && own) return (swung[0] = qx, swung[1] = qy, swung[2] = qz, swung[3] = qw, swung);
  if (carried > 0.005) {
    [nx, ny, nz] = [nx + (tx - nx) * carried, ny + (ty - ny) * carried, nz + (tz - nz) * carried];
    const n = 1 / (Math.hypot(nx, ny, nz) || 1);
    [nx, ny, nz] = [nx * n, ny * n, nz * n];
  }
  let dot = tx * nx + ty * ny + tz * nz;
  if (dot > 0.99999 || dot < -0.99999) return (swung[0] = qx, swung[1] = qy, swung[2] = qz, swung[3] = qw, swung);
  if (dot < CHAIN_BENDS && !held) { // bent as far as it goes: it stays on that side, and what drove it further is spent
    const side = 1 / Math.hypot(nx - tx * dot, ny - ty * dot, nz - tz * dot);
    const across = Math.sqrt(1 - CHAIN_BENDS * CHAIN_BENDS) * side;
    [nx, ny, nz] = [tx * CHAIN_BENDS + (nx - tx * dot) * across, ty * CHAIN_BENDS + (ny - ty * dot) * across, tz * CHAIN_BENDS + (nz - tz * dot) * across];
    dot = CHAIN_BENDS;
    st.tip[o] = hx + nx * len; st.tip[o + 1] = hy + ny * len; st.tip[o + 2] = hz + nz * len;
    st.vel[o] *= 0.5; st.vel[o + 1] *= 0.5; st.vel[o + 2] *= 0.5;
  }
  let [rx, ry, rz, rw] = [ty * nz - tz * ny, tz * nx - tx * nz, tx * ny - ty * nx, 1 + dot];
  const rn = 1 / Math.hypot(rx, ry, rz, rw);
  [rx, ry, rz, rw] = [rx * rn, ry * rn, rz * rn, rw * rn];
  swung[0] = rw * qx + rx * qw + ry * qz - rz * qy;
  swung[1] = rw * qy - rx * qz + ry * qw + rz * qx;
  swung[2] = rw * qz + rx * qy - ry * qx + rz * qw;
  swung[3] = rw * qw - rx * qx - ry * qy - rz * qz;
  return swung;
}

const DOWN: [number, number, number] = [0, -1, 0];
const leafDirs = new WeakMap<CreatureModel, Map<number, [number, number, number]>>();
/** A leaf bone's rest direction: away from its parent's joint (an ear stands up, a jaw runs forward), or down. */
function restDir(model: CreatureModel, bone: number): [number, number, number] {
  let dirs = leafDirs.get(model);
  if (!dirs) leafDirs.set(model, (dirs = new Map()));
  let d = dirs.get(bone);
  if (!d) {
    const b = model.bones[bone];
    const anchor = model.anchors.find((a) => a.bone === bone);
    const part = model.parts.flatMap((p) => p.capsules).find((c) => c[0] === bone);
    if (part) d = [part[4] - b.at[0], part[5] - b.at[1], part[6] - b.at[2]]; // toward its clay's far end
    else if (anchor) d = [anchor.at[0] - b.at[0], anchor.at[1] - b.at[1], anchor.at[2] - b.at[2]];
    else d = DOWN;
    if (Math.hypot(d[0], d[1], d[2]) < 1e-4) d = DOWN;
    dirs.set(bone, d);
  }
  return d;
}

/** Where a rest point `at` that rides bone `bone` is in the world, from matrices written by `boneMatrices` at `from`. */
/**
 * A row's texels for the skin (shaders/skin.ts), read off what `boneMatrices` left in its scratch: for each bone its turn in the
 * world as a quaternion, then where it carries the model's origin, measured from the body's own place (small numbers: the
 * shader's dual quaternions lose nothing to a far corner of the world), and the body's size.
 */
export function skinTexels(model: CreatureModel, s: PoseScratch, place: Placement, out: Float32Array, at: number): void {
  const { wq, wp, ws } = s;
  const step = (swells(model) ? SKIN_BONE.swollen : SKIN_BONE.plain) * 4;
  const globes = isGlobes(model);
  model.bones.forEach((b, i) => {
    const [qx, qy, qz, qw] = [wq[i * 4], wq[i * 4 + 1], wq[i * 4 + 2], wq[i * 4 + 3]];
    const [ax, ay, az] = [b.at[0] * place.scale, b.at[1] * place.scale, b.at[2] * place.scale];
    const [cx, cy, cz] = [qy * az - qz * ay + qw * ax, qz * ax - qx * az + qw * ay, qx * ay - qy * ax + qw * az]; // q x a + w a
    const o = at + i * step;
    if (step > 8) { // its own swell, and where that swell leaves its joint (shaders/skin.ts SKIN_SCALES)
      for (let c = 0; c < 3; c++) {
        out[o + 8 + c] = ws[i * 3 + c];
        out[o + 12 + c] = (1 - ws[i * 3 + (globes ? 0 : c)]) * b.at[c];
      }
      out[o + 11] = out[o + 15] = 0;
    }
    out[o] = qx; out[o + 1] = qy; out[o + 2] = qz; out[o + 3] = qw;
    out[o + 4] = wp[i * 3] - place.x - (ax + 2 * (qy * cz - qz * cy));
    out[o + 5] = wp[i * 3 + 1] - place.y - (ay + 2 * (qz * cx - qx * cz));
    out[o + 6] = wp[i * 3 + 2] - place.z - (az + 2 * (qx * cy - qy * cx));
    out[o + 7] = place.scale;
  });
}

/** One bone's texels (`skinTexels`: `step` numbers from `k`) carried whole into `out` at `at`: turned by the `i`th quaternion of `turn` about the `i`th point of `hinge`, which goes to the `i`th of `to`; its own swell as it was. */
export function carryTexels(texels: Float32Array, k: number, step: number, out: Float32Array, at: number, turn: ArrayLike<number>, hinge: ArrayLike<number>, to: ArrayLike<number>, i = 0): void {
  const [rx, ry, rz, rw] = [turn[i * 4], turn[i * 4 + 1], turn[i * 4 + 2], turn[i * 4 + 3]];
  const [qx, qy, qz, qw] = [texels[k], texels[k + 1], texels[k + 2], texels[k + 3]];
  out[at] = rw * qx + rx * qw + ry * qz - rz * qy;
  out[at + 1] = rw * qy - rx * qz + ry * qw + rz * qx;
  out[at + 2] = rw * qz + rx * qy - ry * qx + rz * qw;
  out[at + 3] = rw * qw - rx * qx - ry * qy - rz * qz;
  const [x, y, z] = [texels[k + 4] - hinge[i * 3], texels[k + 5] - hinge[i * 3 + 1], texels[k + 6] - hinge[i * 3 + 2]];
  const [cx, cy, cz] = [ry * z - rz * y + rw * x, rz * x - rx * z + rw * y, rx * y - ry * x + rw * z];
  out[at + 4] = x + 2 * (ry * cz - rz * cy) + to[i * 3];
  out[at + 5] = y + 2 * (rz * cx - rx * cz) + to[i * 3 + 1];
  out[at + 6] = z + 2 * (rx * cy - ry * cx) + to[i * 3 + 2];
  for (let j = 7; j < step; j++) out[at + j] = texels[k + j];
}

export function pointOn(matrices: Float32Array, from: number, bone: number, at: readonly [number, number, number], out: { x: number; y: number; z: number }): void {
  const o = from + bone * 12;
  out.x = matrices[o] * at[0] + matrices[o + 1] * at[1] + matrices[o + 2] * at[2] + matrices[o + 3];
  out.y = matrices[o + 4] * at[0] + matrices[o + 5] * at[1] + matrices[o + 6] * at[2] + matrices[o + 7];
  out.z = matrices[o + 8] * at[0] + matrices[o + 9] * at[1] + matrices[o + 10] * at[2] + matrices[o + 11];
}

/** How large a bone is now in the world against its rest, from the same matrices: nought for one drawn in to nothing (a lamp's flame not yet lit). */
export function sizeOf(matrices: Float32Array, from: number, bone: number): number {
  const m = matrices;
  const o = from + bone * 12;
  const x = m[o + 5] * m[o + 10] - m[o + 6] * m[o + 9];
  const y = m[o + 4] * m[o + 10] - m[o + 6] * m[o + 8];
  const z = m[o + 4] * m[o + 9] - m[o + 5] * m[o + 8];
  return Math.cbrt(Math.abs(m[o] * x - m[o + 1] * y + m[o + 2] * z));
}
