/** Bodies to cut, for tests (docs/IMPACT.md §7): a model's limbs, one of its bodies stood in a pose, and the blow of a blade that goes through a limb. */

import type { BloodKind } from '../src/data/gore';
import { SEVERS, TOUGH, type Matter } from '../src/data/impact';
import type { Blood } from '../src/render/blood';
import { SKIN_HEADER } from '../src/render/shaders/skin';
import { fleshOf, placeOf, planeOf, type Flesh, type Ring } from '../src/render/models/flesh';
import { isTrunk, LIMB_CUT, severing } from '../src/render/models/limbCut';
import type { Blow } from '../src/render/models/modelBlows';
import { cutThrough, insideOf, lengthsOf, mayCut, severed, wayOut, type Cut } from '../src/render/models/modelCut';
import type { CreatureModel } from '../src/render/models/modelFormat';
import { partJoints } from '../src/render/models/modelParts';
import { boneMatrices, createPose, createScratch, pointOn, rowLength, sampleClip, skinTexels, swells, type Pose } from '../src/render/models/modelPose';

/** Every cut square through the middle of a limb a killing blade may take, the thinnest first. */
export function cutsOf(m: CreatureModel): Cut[] {
  const may = mayCut(m);
  return lengthsOf(m).filter((l) => may[l.bone] && !isTrunk(m, l, 0.5)).map((l) => cutThrough(m, fleshOf(m), l, 0.5, wayOut(l))).filter((c): c is Cut => c !== null).sort((a, b) => a.across - b.across);
}

/** The two halves a cut leaves, closed as a weapon of that raggedness closes them. */
export const halvesOf = (m: CreatureModel, cut: Cut, matter: Matter, ragged = 1, seed = 7): [Flesh, Flesh] =>
  severed(fleshOf(m), cut, { matter, inside: insideOf(m, cut.length, matter), ragged, r: cut.across / 2, seed });

const dot = (a: readonly number[], b: readonly number[]): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const placesOf = (whole: Flesh, ring: Ring): number[][] => ring.points.map((p) => [...placeOf(whole, p)]);

/** Places within an outline, chosen by `rand`, no nearer to its edge than `clear` (or than there is room for). */
function spotsIn(outline: number[][], clear: number): (rand: () => number) => [number, number] {
  const [xs, ys] = [outline.map((p) => p[0]), outline.map((p) => p[1])];
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  /** How far within the outline (x, y) lies; less than nothing: without. */
  const room = (x: number, y: number): number => {
    let [inside, near] = [false, Infinity];
    outline.forEach(([ax, ay], k) => {
      const [bx, by] = outline[(k + 1) % outline.length];
      if (ay > y !== by > y && x < ax + ((y - ay) / (by - ay)) * (bx - ax)) inside = !inside;
      const [dx, dy] = [bx - ax, by - ay];
      const t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
      near = Math.min(near, Math.hypot(x - ax - dx * t, y - ay - dy * t));
    });
    return inside ? near : -near;
  };
  return (rand) => {
    let best: [number, number, number] = [0, 0, -Infinity];
    for (let n = 0; n < 40 && best[2] < clear; n++) {
      const [x, y] = [x0 + (x1 - x0) * rand(), y0 + (y1 - y0) * rand()];
      const own = room(x, y);
      if (own > best[2]) best = [x, y, own];
    }
    return [best[0], best[1]];
  };
}

/** Which faces of a half's skin hang together with one the blade parted, by their first index: a thing held in the hand, whole, does not. */
function parted(whole: Flesh, half: Flesh): (t: number) => boolean {
  const up = Int32Array.from(half.weld);
  const root = (v: number): number => {
    while (up[v] !== v) v = up[v] = up[up[v]];
    return v;
  };
  for (let t = 0; t < half.raw; t += 3) for (const k of [1, 2]) up[root(half.index[t])] = root(half.index[t + k]);
  const cut = new Set<number>();
  for (let t = 0; t < half.raw; t++) if (half.index[t] >= whole.verts) cut.add(root(half.index[t]));
  return (t) => cut.has(root(half.index[t]));
}

/**
 * The share of the lines of sight onto a cut face that go in at it: `half` is looked at from outside, through places all over the ring and from all sides of the way it faces. What such a line comes to first must turn its
 * face to the eye: the back of the skin is its inside, and through a gap one looks past it, for no back is drawn. (Where raw flesh lies close behind it that is what is seen: a last sliver of a sleeve over the wrist in it. The
 * back of raw flesh, a sinew's or a flap's, is looked past; and where something else of the body stands before the cut, a held thing or a loose strip, nothing is seen of it, and the line says nothing.)
 */
export function hollow(whole: Flesh, half: Flesh, ring: Ring, away: boolean, lines = 90): number {
  const pos = half.carried.position.data;
  const out = away ? ring.out.map((v) => -v) : [...ring.out];
  const r = Math.sqrt(ring.area / Math.PI);
  const near: number[][] = [];
  const corner = (v: number): number[] => [0, 1, 2].map((k) => pos[v * 3 + k] - ring.middle[k]);
  const own = parted(whole, half);
  for (let t = 0; t < half.index.length; t += 3) {
    if (t < half.raw && !own(t)) continue; // (nor is what the blade never met looked at)
    const [a, b, c] = [corner(half.index[t]), corner(half.index[t + 1]), corner(half.index[t + 2])];
    if (Math.min(Math.hypot(...a), Math.hypot(...b), Math.hypot(...c)) < 6 * r + 0.05) near.push([...a, ...b, ...c, t < half.raw ? 1 : 0]);
  }
  const [ex, ey] = planeOf(out as [number, number, number]);
  const around = placesOf(whole, ring).map((p) => [0, 1, 2].map((k) => p[k] - ring.middle[k]));
  const spot = spotsIn(around.map((p) => [dot(p, ex), dot(p, ey)]), 0.12 * r);
  const before = Math.max(...around.map((p) => dot(p, out))) + 0.35 * r; // (its relief stands so far out of it)
  let s = 11;
  const rand = (): number => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  const lead = 6 * r; // (so far out from the cut the eye stands)
  let [missed, looked] = [0, 0];
  for (let n = 0; n < lines; n++) {
    const [turn, lean] = [rand() * 6.2832, rand() * 1.05];
    const [x, y] = spot(rand);
    const d = [0, 1, 2].map((i) => -out[i] * Math.cos(lean) + (ex[i] * Math.cos(turn) + ey[i] * Math.sin(turn)) * Math.sin(lean)); // (the way the eye looks)
    const far = before / Math.cos(lean) + lead;
    const p = [0, 1, 2].map((i) => ex[i] * x + ey[i] * y - d[i] * far);
    let [first, seen, raw] = [Infinity, 0, Infinity];
    for (const [ax, ay, az, bx, by, bz, cx, cy, cz, skin] of near) {
      const [e1, e2] = [[bx - ax, by - ay, bz - az], [cx - ax, cy - ay, cz - az]];
      const h = [d[1] * e2[2] - d[2] * e2[1], d[2] * e2[0] - d[0] * e2[2], d[0] * e2[1] - d[1] * e2[0]];
      const det = dot(e1, h);
      if (Math.abs(det) < 1e-14 || (det < 0 && !skin)) continue;
      const q = [p[0] - ax, p[1] - ay, p[2] - az];
      const u = dot(q, h) / det;
      if (u < 0 || u > 1) continue;
      const g = [q[1] * e1[2] - q[2] * e1[1], q[2] * e1[0] - q[0] * e1[2], q[0] * e1[1] - q[1] * e1[0]];
      const v = dot(d, g) / det;
      if (v < 0 || u + v > 1) continue;
      const at = dot(e2, g) / det;
      if (at > 0 && at < first) [first, seen] = [at, Math.sign(det)]; // (more than nothing: turned to the eye)
      if (at > 0 && !skin) raw = Math.min(raw, at);
    }
    if (first < lead) continue;
    looked++;
    if (seen < 0 && raw - first > 0.25 * r) missed++;
  }
  return looked < lines / 6 ? 0 : missed / looked;
}

/** What is wrong with the two halves a cut leaves, in words: a face of the skin lost or doubled, or a cut one can look into. */
export function faultsOf(m: CreatureModel, cut: Cut, matter: Matter): string[] {
  const whole = fleshOf(m);
  const halves = halvesOf(m, cut, matter);
  const { far, flat, rings } = cut.parting;
  const [seen, out] = [new Map<string, number>(), [] as string[]];
  for (const h of halves) for (let t = 0; t < h.raw; t += 3) {
    const key = `${h.index[t]},${h.index[t + 1]},${h.index[t + 2]}`;
    seen.set(key, (seen.get(key) ?? 0) + 1);
  }
  let wrong = 0;
  for (let t = 0; t < whole.index.length; t += 3) {
    const [i, j, k] = [whole.index[t], whole.index[t + 1], whole.index[t + 2]];
    const cutThere = far[i] > 0 !== far[j] > 0 || far[i] > 0 !== far[k] > 0;
    if ((seen.get(`${i},${j},${k}`) ?? 0) !== (cutThere ? 0 : 1)) wrong++;
  }
  if (wrong) out.push(`${wrong} faces of the skin lost or doubled`);
  halves.forEach((h, n) => {
    const gap = hollow(whole, h, rings[0], n === 1);
    if (gap > (flat ? 0.04 : 0.1)) out.push(`${n ? 'what comes off' : 'the stump'} open to ${Math.round(gap * 100)} of a hundred looks`);
  });
  return out.map((x) => `${nameOf(m, cut)}, ${Math.round(cut.across * 100)} cm: ${x}`);
}

/** How far a cut is from the farthest of what comes off by it, metres. */
export function longOf(m: CreatureModel, cut: Cut): number {
  const ends = m.parts.flatMap((p) => p.capsules).filter((c) => cut.off[c[0]] || c[0] === cut.length.bone).flatMap((c) => [[c[1], c[2], c[3]], [c[4], c[5], c[6]]]);
  const past = ends.filter((e) => (e[0] - cut.at[0]) * cut.out[0] + (e[1] - cut.at[1]) * cut.out[1] + (e[2] - cut.at[2]) * cut.out[2] > -0.05);
  return Math.max(0, ...past.map((e) => Math.hypot(e[0] - cut.at[0], e[1] - cut.at[1], e[2] - cut.at[2])));
}

/** Whether the heaviest blow an investigator has goes through it, on a body of `matter` at `scale`. */
export const yields = (cut: Cut, matter: Matter, scale = 1): boolean => cut.across * scale * TOUGH[matter] * (cut.length.neck ? LIMB_CUT.neck : 1) <= SEVERS.axe[1];

export interface Stood { mats: Float32Array; row: Float32Array; place: { x: number; y: number; z: number; yaw: number; scale: number } }

/** A body of this model at (x, z), no lower than the ground at 0, `frame` frames into the clip it is struck in; `swell` lays a swell on its pose. */
export function stood(m: CreatureModel, at: { x: number; z: number; yaw?: number; scale?: number }, frame = 0, swell?: (pose: Pose) => void): Stood {
  const n = m.bones.length;
  const [mats, row, scratch, pose] = [new Float32Array(n * 12), new Float32Array(rowLength(m)), createScratch(n), createPose(n)];
  if (frame > 0) sampleClip(m.clips.get('hurt_front') ?? m.clips.get('idle')!, frame, pose);
  if (swells(m)) swell?.(pose);
  const place = { x: at.x, y: 0, z: at.z, yaw: at.yaw ?? 0, scale: at.scale ?? 1 };
  boneMatrices(m, pose, place, scratch, mats, 0);
  const p = { x: 0, y: 0, z: 0 };
  const low = m.parts.flatMap((part) => part.capsules).flatMap((c) => ([[c[1], c[2], c[3]], [c[4], c[5], c[6]]] as [number, number, number][]).map((q) => {
    pointOn(mats, 0, c[0], q, p);
    return p.y - c[7] * place.scale;
  }));
  place.y = Math.max(0, -Math.min(...low)); // (what flies hangs under its own place)
  boneMatrices(m, pose, place, scratch, mats, 0);
  skinTexels(m, scratch, place, row, SKIN_HEADER * 4);
  row.set([place.x, place.y, place.z], 12);
  return { mats, row, place };
}

/** The blow of an axe swung with all his strength that meets the body where `cut` is. */
export function blowAt(cut: Cut, mats: Float32Array, dx: number, dz: number, more: Partial<Blow> = {}): Blow {
  const at = { x: 0, y: 0, z: 0 };
  pointOn(mats, 0, cut.length.bone, cut.at, at);
  return { kind: 'cut', points: [at.x, at.y, at.z], dx, dy: 0, dz, ax: -dx, az: -dz, heavy: true, cuts: true, kill: true, weight: 0.5, arm: 'axe', push: 45, ...more };
}

/** The slightest limb of a body so stood at which that blow takes something off, or null where it takes nothing anywhere (`sure`: whatever is struck comes off: data/gore.ts CREEPS). */
export function slightest(m: CreatureModel, mats: Float32Array, matter: Matter, sure = false): Cut | null {
  const body = { model: m, mats, scale: 1, flesh: fleshOf(m), may: mayCut(m), lost: new Uint8Array(m.bones.length), matter };
  const takes = (c: Cut): boolean => severing(body, { points: blowAt(c, mats, 1, 0).points, arm: 'axe', heavy: true, sure }).off.length > 0;
  return cutsOf(m).filter((c) => sure || yields(c, matter)).find(takes) ?? null;
}

/** A blood that only knows what it is: whatever bleeds, bleeds `kind`, and nothing of it is drawn. */
export const bloodOf = (kind: BloodKind): Blood => new Proxy({} as Blood, { get: (_, what) => (what === 'kindOf' ? () => kind : () => undefined) });

/** The name of the limb a cut goes through. */
export const nameOf = (m: CreatureModel, cut: Cut): string => (cut.length.neck ? 'its neck' : m.bones[cut.length.bone].name);
/** The joint of the part it goes through. */
export const jointOf = (m: CreatureModel, cut: Cut): ReturnType<typeof partJoints>[number] => partJoints(m)[cut.length.part];
