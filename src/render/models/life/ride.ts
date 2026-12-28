/**
 * What lies in the skin of others than the bone it hangs from (docs/BOSS_MOTION.md; 2026-12-28): the eyes of a mass of jelly. Each hangs
 * from one lobe, and the skin it looks out of is drawn by three or four; so when a blow drove those in, or they swelled or turned, it was
 * left hanging before them or went under. It goes with the skin round it: as far as the life has moved and turned that from where its clip
 * has it, so far is the eye moved and turned, and what its clip does with it stays its own. So does a horn that stands on a mass, or a
 * hoof: that is turned at its foot, where it goes into the skin, and not about the middle of the body, where its joint may be. Pure
 * numbers, no Three.js.
 */

import type { MotionRig } from '../../../data/motion/motionTypes';
import type { CreatureModel } from '../modelFormat';
import { morphNames, morphOffsets } from '../modelMorphs';
import type { Pose } from '../modelPose';
import type { Made } from './made';
import { carryBone, placeOn, product, turnedBy, turnOf, writeLocal, type Lay, type Stand } from './stand';

const ROUND = 16; // points of the skin about it that say whose it is
const LEAST = 0.03; // of its hold on the skin: a bone with less of it than this has no say
const RIM = 0.15; // what of a thing is no further from the skin than this, of how far the furthest of it is, is where it goes in

interface Rider {
  bone: number;
  lead: number; // the one of its set that all of them are turned by (itself, where it goes alone)
  foot: readonly [number, number, number]; // where it goes into that skin, at rest...
  tall: readonly [number, number, number]; // ...and from there to the furthest of it
  round: readonly [number, number, number]; // and what it turns about, at rest: the middle of an eye; of what stands on a stalk the end of that, deep in the skin, so that its root never shows
  sits: readonly [number, number, number]; // how far it is set down into it from where its clips have it, metres, as that skin lies at rest
  hosts: readonly (readonly [bone: number, share: number])[];
  shapes: readonly (readonly [morph: number, x: number, y: number, z: number])[]; // and how far each of its morphs moves that skin, at rest
}

interface Seats {
  list: readonly Rider[];
  bones: readonly number[]; // every bone whose skin any of them lies in
}

export interface Riders extends Seats {
  scl: Float32Array; // how wide each bone is by its clip alone, of the picture in hand...
  morph: Float32Array; // ...and how far each morph is
}

const known = new WeakMap<CreatureModel, WeakMap<MotionRig, Seats | null>>(); // read once of a model, however many of its kind there are

/** What of `rig.rides` lies in whose skin, and room for how wide that is; null for a body with none. */
export function ridersOf(model: CreatureModel, rig: MotionRig | undefined, made: Made): Riders | null {
  if (!rig?.rides) return null;
  let its = known.get(model);
  if (!its) known.set(model, (its = new WeakMap()));
  if (!its.has(rig)) its.set(rig, seatsOf(model, rig, made));
  const seats = its.get(rig);
  return seats ? { ...seats, scl: new Float32Array(model.bones.length * 3).fill(1), morph: new Float32Array(morphNames(model).length) } : null;
}

/** Whose skin lies round the foot of what `which` names, by the model's own mesh: the points of it nearest to each that are not theirs, nor a limb's (`limbs`), that starts there and goes its own way. */
function seatsOf(model: CreatureModel, { rides: which, limbs, sits = [] }: MotionRig, made: Made): Seats | null {
  const lod = model.lods[0];
  if (!which || !lod) return null;
  const rides = Uint8Array.from(model.bones, (b) => (which.test(b.name) ? 1 : 0));
  const apart = Uint8Array.from(model.bones, (b) => (limbs?.test(b.name) ? 1 : 0));
  const leadOf = (b: number): number => (made.first[b] < 0 ? b : made.first[b]);
  const skin: number[] = [];
  const owns = new Map<number, number[]>(); // the points that each has hold of the most
  for (let v = 0; v < lod.verts; v++) {
    let [its, most, whose, limb] = [0, 0, -1, 0];
    for (let k = v * 4; k < v * 4 + 4; k++) {
      if (!rides[lod.bones[k]]) {
        limb += apart[lod.bones[k]] * lod.weights[k];
        continue;
      }
      its += lod.weights[k];
      if (lod.weights[k] > most) [most, whose] = [lod.weights[k], leadOf(lod.bones[k])];
    }
    if (its < 5 && limb < 64) skin.push(v);
    else if (its > 127) {
      const all = owns.get(whose);
      if (all) all.push(v);
      else owns.set(whose, [v]);
    }
  }
  const rows = placesOf(lod.pos, skin.slice().sort((a, b) => lod.pos[a * 3] - lod.pos[b * 3]));
  const morphs = morphOffsets(model, 0);
  const list: Rider[] = [];
  model.bones.forEach((_, lead) => {
    if (!rides[lead] || leadOf(lead) !== lead) return;
    const foot = footOf(lod.pos, owns.get(lead) ?? [], rows) ?? model.bones[lead].at;
    const [tall, deep] = tallOf(lod.pos, owns.get(lead) ?? [], foot);
    const joint = model.bones[lead].at;
    const up = [0, 1, 2].reduce((sum, c) => sum + (joint[c] - foot[c]) * tall[c], 0) / (Math.hypot(...tall) || 1);
    const within = up >= -Math.hypot(...deep) - LEAST * model.height && up <= Math.hypot(...tall);
    const round = within ? joint : ([0, 1, 2].map((c) => foot[c] + deep[c]) as [number, number, number]);
    const by = sits.find((s) => s.bones.test(model.bones[lead].name))?.by ?? [0, 0, 0];
    const down = [by[0] * model.height, by[1] * model.height, by[2] * model.height] as const;
    const near = nearest(lod.pos, skin, foot);
    const holds = new Map<number, number>();
    for (const v of near) for (let k = 0; k < 4; k++) if (lod.weights[v * 4 + k]) holds.set(lod.bones[v * 4 + k], (holds.get(lod.bones[v * 4 + k]) ?? 0) + lod.weights[v * 4 + k] / 255 / near.length);
    const hosts = [...holds].filter(([, share]) => share > LEAST);
    const all = hosts.reduce((sum, [, share]) => sum + share, 0);
    if (!all) return;
    const moved = (by: Float32Array, c: number): number => near.reduce((sum, v) => sum + by[v * 3 + c], 0) / near.length;
    const shapes = morphs.map((by, k) => [k, moved(by, 0), moved(by, 1), moved(by, 2)] as const).filter(([, x, y, z]) => Math.hypot(x, y, z) > 1e-4 * model.height);
    const its = made.sets.find((set) => set[0] === lead) ?? [lead];
    for (const bone of its) list.push({ bone, lead, foot, tall, round, sits: down, hosts: hosts.map(([b, share]) => [b, share / all] as const), shapes });
  });
  if (!list.length) return null;
  return { list, bones: [...new Set(list.flatMap((r) => r.hosts.map(([b]) => b)))] };
}

/** Where the points `which` lie, one after the other. */
function placesOf(pos: Float32Array, which: readonly number[]): Float32Array {
  const at = new Float32Array(which.length * 3);
  which.forEach((v, i) => at.set(pos.subarray(v * 3, v * 3 + 3), i * 3));
  return at;
}

/** How far each of `own` is from the nearest of `at`, places told from one side of the body to the other: from where it lies among them outward both ways, no further than that nearest can be. The nearest to the last is the first tried: they follow each other over the mesh. */
function offsFrom(pos: Float32Array, own: readonly number[], at: Float32Array): number[] {
  const many = at.length / 3;
  let last = 0;
  return own.map((v) => {
    const x = pos[v * 3];
    const y = pos[v * 3 + 1];
    const z = pos[v * 3 + 2];
    let low = 0;
    let high = many;
    while (low < high) {
      const mid = (low + high) >> 1;
      if (at[mid * 3] < x) low = mid + 1;
      else high = mid;
    }
    let least = many ? (x - at[last * 3]) ** 2 + (y - at[last * 3 + 1]) ** 2 + (z - at[last * 3 + 2]) ** 2 : Infinity;
    for (const way of [-1, 1]) {
      for (let u = way < 0 ? low - 1 : low; u >= 0 && u < many; u += way) {
        const dx = (x - at[u * 3]) ** 2;
        if (dx >= least) break;
        const off = dx + (y - at[u * 3 + 1]) ** 2 + (z - at[u * 3 + 2]) ** 2;
        if (off >= least) continue;
        least = off;
        last = u;
      }
    }
    return Math.sqrt(least);
  });
}

/** The middle of where `own` goes into the skin at `rows`: the rim of an eye in its socket, the end of a stalk, between the roots of two horns. */
function footOf(pos: Float32Array, own: readonly number[], rows: Float32Array): [number, number, number] | null {
  if (!own.length) return null;
  const off = offsFrom(pos, own, rows);
  const [near, far] = [Math.min(...off), Math.max(...off)];
  const rim = own.filter((_, i) => off[i] <= near + RIM * (far - near));
  return [0, 1, 2].map((c) => rim.reduce((sum, v) => sum + pos[v * 3 + c], 0) / rim.length) as [number, number, number];
}

/** From there up the middle of it, as far as the furthest of it goes that way, and as far as any goes the other. */
function tallOf(pos: Float32Array, own: readonly number[], foot: readonly [number, number, number]): [tall: [number, number, number], deep: [number, number, number]] {
  const up = [0, 1, 2].map((c) => own.reduce((sum, v) => sum + pos[v * 3 + c] - foot[c], 0));
  const long = Math.hypot(...up) || 1;
  const along = own.map((v) => [0, 1, 2].reduce((sum, c) => sum + ((pos[v * 3 + c] - foot[c]) * up[c]) / long, 0));
  return [Math.max(0, ...along), Math.min(0, ...along)].map((far) => up.map((v) => (v / long) * far)) as [[number, number, number], [number, number, number]];
}

/** The `ROUND` of `skin` that lie nearest to `at`, the nearest first. */
function nearest(pos: Float32Array, skin: readonly number[], at: readonly [number, number, number]): number[] {
  const [near, far]: [number[], number[]] = [[], []];
  for (const v of skin) {
    const off = (pos[v * 3] - at[0]) ** 2 + (pos[v * 3 + 1] - at[1]) ** 2 + (pos[v * 3 + 2] - at[2]) ** 2;
    if (near.length === ROUND && off >= far[ROUND - 1]) continue;
    let k = near.length;
    while (k > 0 && far[k - 1] > off) k--;
    near.splice(k, 0, v);
    far.splice(k, 0, off);
    near.length = far.length = Math.min(ROUND, near.length);
  }
  return near;
}

/** Before anything is laid on the pose's own swells and shapes: how its clip has them. */
export function keepShape({ bones, scl, morph }: Riders, pose: Pose): void {
  for (let k = 0; k < morph.length; k++) morph[k] = pose.morph[k];
  for (const b of bones) for (let c = 0; c < 3; c++) scl[b * 3 + c] = pose.scl[b * 3 + c];
}

const [WAS, NOW, OFF, FOOT, ROUND_AT] = [new Float32Array(3), new Float32Array(3), new Float32Array(3), new Float32Array(3), new Float32Array(3)];
const [Q, H, T] = [new Float32Array(4), new Float32Array(4), new Float32Array(4)];

/** Adds `share` of the turn (x, y, z, w) to the mean of several, all told the same way about. */
function mean(out: Float32Array, x: number, y: number, z: number, w: number, share: number): void {
  const k = out[0] * x + out[1] * y + out[2] * z + out[3] * w < 0 ? -share : share;
  out[0] += x * k;
  out[1] += y * k;
  out[2] += z * k;
  out[3] += w * k;
}

function whole(q: Float32Array): void {
  const n = 1 / (Math.sqrt(q[0] * q[0] + q[1] * q[1] + q[2] * q[2] + q[3] * q[3]) || 1);
  q[0] *= n;
  q[1] *= n;
  q[2] *= n;
  q[3] *= n;
}

/** Where the skin at `at` is that bone `b` alone has hold of, into `out`, `share` of it: as `stand` has that bone, and so wide. */
function skinAt(model: CreatureModel, stand: Stand, scl: Float32Array, b: number, at: readonly [number, number, number], share: number, out: Float32Array): void {
  const rest = model.bones[b].at;
  const { q, p } = stand;
  const o = b * 3;
  const r = b * 4;
  const x = (at[0] - rest[0]) * scl[o];
  const y = (at[1] - rest[1]) * scl[o + 1];
  const z = (at[2] - rest[2]) * scl[o + 2];
  const qx = q[r];
  const qy = q[r + 1];
  const qz = q[r + 2];
  const qw = q[r + 3];
  const cx = qy * z - qz * y; // (as `turnedBy`, in plain numbers: this is done some hundreds of times a frame)
  const cy = qz * x - qx * z;
  const cz = qx * y - qy * x;
  out[0] += (p[o] + x + 2 * (qw * cx + qy * cz - qz * cy)) * share;
  out[1] += (p[o + 1] + y + 2 * (qw * cy + qz * cx - qx * cz)) * share;
  out[2] += (p[o + 2] + z + 2 * (qw * cz + qx * cy - qy * cx)) * share;
}

/** Whether bone `b` stands so. */
export const standsIn = ({ list }: Riders, b: number): boolean => list.some((r) => r.bone === b);

/** Every one of them set where the skin round it has gone: `clip`, the body as its clip has it, `stand` as it is about to be drawn; what `lay` asks of it itself it does there. `under`: how much of its height each is drawn under by a wound, `amount` of it; `seated`: how far it is set down into the skin at all. */
export function layRiders({ list, scl, morph }: Riders, model: CreatureModel, pose: Pose, clip: Stand, stand: Stand, { turn, bend }: Lay, under: (bone: number) => number, amount: number, seated: number): void {
  for (const { bone, lead, foot, tall, round, sits, hosts, shapes } of list) {
    WAS.fill(0);
    NOW.fill(0);
    Q.fill(0);
    H.fill(0);
    for (const [b, share] of hosts) {
      skinAt(model, clip, scl, b, foot, share, WAS);
      skinAt(model, stand, pose.scl, b, foot, share, NOW);
      const r = b * 4;
      product(T, 0, stand.q[r], stand.q[r + 1], stand.q[r + 2], stand.q[r + 3], -clip.q[r], -clip.q[r + 1], -clip.q[r + 2], clip.q[r + 3]);
      mean(Q, T[0], T[1], T[2], T[3], share);
      mean(H, stand.q[r], stand.q[r + 1], stand.q[r + 2], stand.q[r + 3], share);
    }
    whole(Q);
    whole(H);
    placeOn(model, clip, lead, foot, FOOT, 0);
    placeOn(model, clip, lead, round, ROUND_AT, 0);
    turnedBy(Q, 0, [FOOT[0] - WAS[0], FOOT[1] - WAS[1], FOOT[2] - WAS[2]], OFF); // (what its clip has it out by from there)
    for (let c = 0; c < 3; c++) NOW[c] += OFF[c];
    turnedBy(H, 0, sits, OFF);
    for (let c = 0; c < 3; c++) NOW[c] += OFF[c] * seated;
    for (const [k, dx, dy, dz] of shapes) {
      const more = pose.morph[k] - morph[k];
      if (Math.abs(more) < 1e-4) continue;
      turnedBy(H, 0, [dx * more, dy * more, dz * more], OFF);
      for (let c = 0; c < 3; c++) NOW[c] += OFF[c];
    }
    // turned as the skin is, and then as it is asked to be itself
    const [l, r, o] = [lead * 3, bone * 4, bone * 3];
    turnedBy(Q, 0, [ROUND_AT[0] - FOOT[0], ROUND_AT[1] - FOOT[1], ROUND_AT[2] - FOOT[2]], OFF);
    for (let c = 0; c < 3; c++) NOW[c] += OFF[c];
    turnOf(T, 0, turn[l], turn[l + 1], turn[l + 2]);
    product(Q, 0, Q[0], Q[1], Q[2], Q[3], T[0], T[1], T[2], T[3]);
    const sinks = under(lead) * amount;
    if (sinks) {
      turnedBy(clip.q, lead * 4, tall, OFF);
      turnedBy(Q, 0, [OFF[0], OFF[1], OFF[2]], OFF);
      for (let c = 0; c < 3; c++) NOW[c] -= OFF[c] * sinks;
    }
    turnedBy(Q, 0, [clip.p[o] - ROUND_AT[0], clip.p[o + 1] - ROUND_AT[1], clip.p[o + 2] - ROUND_AT[2]], OFF);
    const [x, y, z] = [NOW[0] + OFF[0] - stand.p[o], NOW[1] + OFF[1] - stand.p[o + 1], NOW[2] + OFF[2] - stand.p[o + 2]];
    carryBone(model, pose, stand, bone, x, y, z);
    stand.p[o] += x;
    stand.p[o + 1] += y;
    stand.p[o + 2] += z;
    product(stand.q, r, Q[0], Q[1], Q[2], Q[3], clip.q[r], clip.q[r + 1], clip.q[r + 2], clip.q[r + 3]);
    turnOf(T, 0, bend[l], bend[l + 1], bend[l + 2]);
    product(stand.q, r, stand.q[r], stand.q[r + 1], stand.q[r + 2], stand.q[r + 3], T[0], T[1], T[2], T[3]);
    writeLocal(model, pose, stand, bone);
  }
}
