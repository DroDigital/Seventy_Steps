/**
 * The limbs that come out of the investigator's clothes (docs/OUTSIDENESS.md 7.1), cut from Wilbur Whateley's own: "from the abdomen a
 * score of long greenish-grey tentacles with red sucking mouths protruded limply". Each is the outer part of one of his ten feelers, with
 * its own twist, its own mouth and Tripo's own surface as his page has it, nothing painted or modelled anew: what is changed is its size,
 * and how it rests. His hang in curves out of his belly; these are laid straight, so that a joint of theirs can be bent, swollen or drawn
 * in without the old curve showing in it, and are given more joints than his, since a limb seen from two metres shows each knee it has.
 * What comes out is a creature's model like any other (modelFormat.ts), with nothing in it but limbs, which the creatures' own batch draws
 * (models/modelBatch.ts); render/playerGrowth.ts lays it. Pure: no Three.js.
 */

import type { CreatureModel, ModelBone, ModelClip, ModelLod } from './models/modelFormat';

/** One limb to be cut: which of the creature's chains, how much of it from the root is left off, and how large what is kept is to be. */
export interface LimbCut {
  chain: number; // index into the model's chains
  from: number; // the share of its length left behind (0: all of it is kept)
  long: number; // metres, from the cut to the mouth
  girth: readonly [root: number, end: number]; // its thickness at the cut and at the mouth, of what its own proportions would give it
}

/** A limb as it was cut: where its joints begin among the model's bones, how many it has, how long each piece is, and how thick the flesh is about each. */
export interface CutLimb {
  first: number;
  joints: number;
  step: number;
  radius: readonly number[];
}

export interface CutLimbs {
  model: CreatureModel;
  limbs: readonly CutLimb[];
}

/** Joints a limb has, evenly down it. */
export const LIMB_JOINTS = 14;
const APART = 0.6; // metres between two limbs as they rest, so that none lies in another
const FINE = 12; // points of the line to each bone of the creature's

type V = [number, number, number];
const sub = (a: readonly number[], b: readonly number[]): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: readonly number[], b: readonly number[]): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: readonly number[], b: readonly number[]): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: readonly number[]): V => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** The line a chain rests along: points close together, how far along it each is, and at each the way on and a side of it carried along without twist. */
interface Line { at: V[]; far: number[]; way: V[]; side: V[]; bone: number[] }

function lineOf(model: CreatureModel, chain: number): Line {
  const bones = model.chains[chain].bones;
  const joints: V[] = bones.map((b) => [...model.bones[b].at]);
  const last = joints[joints.length - 1];
  const tip = model.anchors.find((a) => a.bone === bones[bones.length - 1])?.at;
  joints.push(tip ? [...tip] : [last[0] * 2 - joints[joints.length - 2][0], last[1] * 2 - joints[joints.length - 2][1], last[2] * 2 - joints[joints.length - 2][2]]);
  const line: Line = { at: [], far: [], way: [], side: [], bone: [] };
  for (let j = 0; j + 1 < joints.length; j++) {
    const [b, c] = [joints[j], joints[j + 1]];
    const a = joints[j - 1] ?? [2 * b[0] - c[0], 2 * b[1] - c[1], 2 * b[2] - c[2]];
    const d = joints[j + 2] ?? [2 * c[0] - b[0], 2 * c[1] - b[1], 2 * c[2] - b[2]];
    for (let n = 0; n < FINE + (j + 2 === joints.length ? 1 : 0); n++) {
      const t = n / FINE;
      line.at.push([0, 1, 2].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)) as V);
      line.bone.push(j);
    }
  }
  const n = line.at.length;
  for (let i = 0; i < n; i++) {
    line.far.push(i ? line.far[i - 1] + Math.hypot(...sub(line.at[i], line.at[i - 1])) : 0);
    line.way.push(unit(sub(line.at[Math.min(n - 1, i + 1)], line.at[Math.max(0, i - 1)])));
    const from = i ? line.side[i - 1] : Math.abs(line.way[0][1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    const along = dot(from, line.way[i]);
    line.side.push(unit([from[0] - line.way[i][0] * along, from[1] - line.way[i][1] * along, from[2] - line.way[i][2] * along]));
  }
  return line;
}

/** Where a point of the flesh is by the line it lies about: how far along it, and off it by its two sides. Sought only by the bones that carry it, since the line may pass itself. */
function about(line: Line, p: V, bone: number): { far: number; piece: number; t: number } {
  let [best, piece, at] = [Infinity, 0, 0];
  for (let i = 0; i + 1 < line.at.length; i++) {
    if (Math.abs(line.bone[i] - bone) > 1) continue;
    const [a, d] = [line.at[i], sub(line.at[i + 1], line.at[i])];
    const l = dot(d, d);
    let t = dot(sub(p, a), d) / l;
    if (i > 0) t = Math.max(0, t); // (past its two ends the line goes straight on)
    if (i + 2 < line.at.length) t = Math.min(1, t);
    const off = Math.hypot(p[0] - a[0] - d[0] * t, p[1] - a[1] - d[1] * t, p[2] - a[2] - d[2] * t);
    if (off < best) [best, piece, at] = [off, i, t];
  }
  return { far: line.far[piece] + (line.far[piece + 1] - line.far[piece]) * at, piece, t: at };
}

/** The limbs `cuts` names, cut from `of` and laid straight down side by side, a part to each. */
export function cutLimbs(of: CreatureModel, cuts: readonly LimbCut[]): CutLimbs {
  const lines = cuts.map((c) => lineOf(of, c.chain));
  const ends = cuts.map((c, k) => { // how far along its line the mouth is: past the last joint, by the finest mesh
    const [lod, own] = [of.lods[0], of.chains[c.chain].bones];
    let most = 0;
    for (let v = 0; v < lod.verts; v++) {
      const b = own.indexOf(lod.bones[v * 4]);
      if (b >= 0) most = Math.max(most, about(lines[k], [lod.pos[v * 3], lod.pos[v * 3 + 1], lod.pos[v * 3 + 2]], b).far);
    }
    return most;
  });
  const radius = cuts.map(() => new Float32Array(LIMB_JOINTS));
  const many = cuts.map(() => new Float32Array(LIMB_JOINTS));
  const lods = of.lods.map((lod, level): ModelLod => {
    const owner = new Int16Array(of.bones.length).fill(-1);
    const place = new Uint8Array(of.bones.length);
    cuts.forEach((c, k) => of.chains[c.chain].bones.forEach((b, i) => { owner[b] = k; place[b] = i; }));
    const out: Flesh = { pos: [], nrm: [], uv: [], ao: [], part: [], index: [] };
    const known = new Int32Array(lod.verts).fill(-1);
    const down = new Float32Array(lod.verts); // metres down its limb, from the cut
    const seen = new Uint8Array(lod.verts);
    const measure = (v: number): number => {
      if (seen[v]) return down[v];
      seen[v] = 1;
      const k = owner[lod.bones[v * 4]];
      const start = ends[k] * cuts[k].from;
      const { far } = about(lines[k], [lod.pos[v * 3], lod.pos[v * 3 + 1], lod.pos[v * 3 + 2]], place[lod.bones[v * 4]]);
      return (down[v] = ((far - start) * cuts[k].long) / (ends[k] - start));
    };
    const lay = (v: number): number => {
      if (known[v] >= 0) return known[v];
      const k = owner[lod.bones[v * 4]];
      const [cut, line] = [cuts[k], lines[k]];
      const p: V = [lod.pos[v * 3], lod.pos[v * 3 + 1], lod.pos[v * 3 + 2]];
      const { piece, t } = about(line, p, place[lod.bones[v * 4]]);
      const way = unit([0, 1, 2].map((i) => line.way[piece][i] + (line.way[piece + 1][i] - line.way[piece][i]) * Math.min(1, Math.max(0, t))));
      const side = unit(cross(cross(way, line.side[piece]), way));
      const over = cross(way, side);
      const on = [0, 1, 2].map((i) => line.at[piece][i] + (line.at[piece + 1][i] - line.at[piece][i]) * t);
      const off = sub(p, on);
      const far = Math.max(0, measure(v)); // (what the cut goes through is drawn up to it: a flat end, inside the cloth)
      const size = cut.long / (ends[k] * (1 - cut.from));
      const thick = size * (cut.girth[0] + (cut.girth[1] - cut.girth[0]) * (far / cut.long));
      const [x, z] = [dot(off, side) * thick, dot(off, over) * thick];
      const n: V = [lod.nrm[v * 4], lod.nrm[v * 4 + 1], lod.nrm[v * 4 + 2]];
      known[v] = out.part.length;
      out.pos.push(k * APART + x, -far, z);
      out.nrm.push(Math.round(dot(n, side)), Math.round(-dot(n, way)), Math.round(dot(n, over)), 0);
      out.uv.push(lod.uv[v * 2], lod.uv[v * 2 + 1]);
      out.ao.push(lod.ao[v]);
      out.part.push(k);
      return known[v];
    };
    for (let i = 0; i < lod.index.length; i += 3) {
      const q = [lod.index[i], lod.index[i + 1], lod.index[i + 2]];
      if (q.some((v) => owner[lod.bones[v * 4]] < 0) || q.every((v) => measure(v) <= 0)) continue;
      // (side, way down, over) is the line's own frame turned about: a mirror would turn the triangles inside out, and this is none
      out.index.push(...q.map(lay));
    }
    if (level === 0) finer(out);
    const [carried, weights] = [new Uint8Array(out.part.length * 4), new Uint8Array(out.part.length * 4)];
    out.part.forEach((k, v) => { // each point goes with the two pieces it lies between the middles of
      const [far, step] = [-out.pos[v * 3 + 1], cuts[k].long / LIMB_JOINTS];
      const between = Math.min(LIMB_JOINTS - 1, Math.max(0, far / step - 0.5));
      const upper = Math.min(LIMB_JOINTS - 2, Math.floor(between));
      const w = Math.round((between - upper) * 255);
      carried.set([k * LIMB_JOINTS + upper, k * LIMB_JOINTS + upper + 1], v * 4);
      weights.set([255 - w, w], v * 4);
      if (level > 0) return;
      const j = Math.min(LIMB_JOINTS - 1, Math.floor(far / step));
      radius[k][j] += Math.hypot(out.pos[v * 3] - k * APART, out.pos[v * 3 + 2]);
      many[k][j]++;
    });
    return {
      verts: out.part.length, tris: out.index.length / 3, pos: Float32Array.from(out.pos), nrm: Int8Array.from(out.nrm), uv: Uint16Array.from(out.uv), ao: Uint8Array.from(out.ao),
      bones: carried, weights, part: Uint8Array.from(out.part), index: Uint16Array.from(out.index),
    };
  });
  const bones = cuts.flatMap((c, k) => Array.from({ length: LIMB_JOINTS }, (_, j): ModelBone => ({ name: `limb${k}_${j}`, parent: j ? k * LIMB_JOINTS + j - 1 : -1, at: [k * APART, (-j * c.long) / LIMB_JOINTS, 0] })));
  const own = (k: number): number[] => Array.from({ length: LIMB_JOINTS }, (_, j) => k * LIMB_JOINTS + j);
  // (a track that swells a bone, which nothing plays: by it the batch gives every joint a girth of its own, modelPose.ts `swells`)
  const swell: ModelClip = { name: 'girth', frames: 1, loop: false, stride: 0, markers: {}, tracks: [{ bone: 0, kind: 'scale', times: Uint16Array.of(0), values: Int16Array.of(32767, 32767, 32767), scale: 1 }] };
  const tall = Math.max(...cuts.map((c) => c.long));
  const model: CreatureModel = {
    id: of.id, plan: of.plan, height: tall, radius: 0.1, box: [-0.3, -tall, -0.3, APART * cuts.length, 0, 0.3], bones, anchors: [],
    parts: cuts.map((c, k) => ({ name: of.parts[partOf(of, c.chain)]?.name ?? 'limb', bones: own(k), capsules: [] })), // (their own part's name, by which their colour deepens as they breathe: data/creatureFx.ts BREATH)
    chains: [], drapes: [], borrows: {}, stages: {}, sever: {}, lods, pages: of.pages, skins: of.skins, clips: new Map([['girth', swell]]), bytes: 0, meta: {}, slice: () => new ArrayBuffer(0),
  };
  const limbs = cuts.map((c, k): CutLimb => ({ first: k * LIMB_JOINTS, joints: LIMB_JOINTS, step: c.long / LIMB_JOINTS, radius: Array.from(radius[k], (r, j) => (many[k][j] ? r / many[k][j] : 0)) }));
  return { model, limbs };
}

interface Flesh { pos: number[]; nrm: number[]; uv: number[]; ao: number[]; part: number[]; index: number[] }

const ROUND = 0.8; // how far a new point goes out to the round the normals at its two ends speak of

/** Every triangle into four, each new point set out on the curve of the flesh and not on the flat between its ends: his feelers were made to be seen among twenty from ten metres, eight-sided. The page is not touched. */
function finer(o: Flesh): void {
  const middles = new Map<number, number>();
  const count = o.part.length;
  const middle = (a: number, b: number): number => {
    const key = a < b ? a * count + b : b * count + a;
    const known = middles.get(key);
    if (known !== undefined) return known;
    const [p, q] = [o.pos.slice(a * 3, a * 3 + 3), o.pos.slice(b * 3, b * 3 + 3)];
    const [m, n] = [unit(o.nrm.slice(a * 4, a * 4 + 3)), unit(o.nrm.slice(b * 4, b * 4 + 3))];
    const mid = [0, 1, 2].map((k) => (p[k] + q[k]) / 2);
    const [offP, offQ] = [dot(sub(mid, p), m), dot(sub(mid, q), n)];
    o.pos.push(...[0, 1, 2].map((k) => mid[k] - (ROUND * (offP * m[k] + offQ * n[k])) / 2));
    o.nrm.push(...unit([m[0] + n[0], m[1] + n[1], m[2] + n[2]]).map((x) => Math.round(x * 127)), 0);
    o.uv.push(Math.round((o.uv[a * 2] + o.uv[b * 2]) / 2), Math.round((o.uv[a * 2 + 1] + o.uv[b * 2 + 1]) / 2));
    o.ao.push(Math.round((o.ao[a] + o.ao[b]) / 2));
    o.part.push(o.part[a]);
    middles.set(key, o.part.length - 1);
    return o.part.length - 1;
  };
  const index = o.index.splice(0);
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = [index[i], index[i + 1], index[i + 2]];
    const [ab, bc, ca] = [middle(a, b), middle(b, c), middle(c, a)];
    o.index.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca);
  }
}

const partOf = (model: CreatureModel, chain: number): number => model.parts.findIndex((p) => p.bones.includes(model.chains[chain].bones[0]));
