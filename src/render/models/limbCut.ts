/**
 * What a killing blade takes off the body it lands on (docs/IMPACT.md §7). The weapon's line as it is drawn and the way it goes are a plane; the
 * lengths of the body as it stands there (modelCut.ts) are met in the order the edge comes to them, and each costs the arm as much as it is thick. What it can go
 * through comes off, the first that it cannot stops it and is opened, and so does the trunk. Pure: no Three.js.
 */

import { SEVERS, TOUGH, type Matter, type WeaponPush } from '../../data/impact';
import type { Edge } from '../drawnBlade';
import type { V } from '../physics/turns';
import type { Flesh } from './flesh';
import { cutThrough, CUTTING, lengthsOf, wayOut, type Cut, type Length } from './modelCut';
import type { CreatureModel } from './modelFormat';
import { restWay } from './modelParts';
import { pointOn } from './modelPose';

export const LIMB_CUT = {
  misses: [0.07, 0.13] as const, // metres by which a light blow and a heavy one may pass a limb by and still have it, where they go through none: the weapon as it is drawn and the blow that counts are not to a hair the same
  meets: 0.02, // and by which it may pass and is still said to go through it
  sweeps: [0.75, 0.5] as const, // metres behind the edge as it lands, and before it, that it has gone and will go in a straight line
  haft: 0.06, // the share of its line, from his hand, that never meets anything
  square: 0.25, // a plane that lies along a limb (the sine of the angle between them is less than this) says nothing of where it is cut: it is cut where it was struck
  most: [1, 2] as const, // limbs that come off at one blow, a light one and a heavy one
  slim: 0.14, // metres: a trunk no thicker than this may be parted (a cat's, a crow's)
  neck: 0.7, // a neck is no harder to go through than a limb of so much of its breadth: one bone of many joints, a windpipe, and hair about it
  shoulder: 0.5, // along a collarbone, from where on it is the shoulder and not the trunk
  shaves: [0.6, 0.97] as const, // a blade that goes through the round end of the trunk, or the top of a shoulder, where it is no wider than so much of its breadth, is not stopped by it, and less still where it goes through the neck: that stands on both, and over the shoulders it is the neck it is in
  sure: 0.5, // metres from where the blow met the body within which a limb that comes off whatever it is (`Chop.sure`) is looked for
} as const;

/** A body as a blade meets it. */
export interface Struck {
  model: CreatureModel;
  mats: Float32Array; // its bones' matrices, in the world
  scale: number;
  flesh: Flesh; // what there is of it: the model's own, or what an earlier cut left
  may: Uint8Array; // by bone: 1 for one that can be cut through (mayCut)
  lost: Uint8Array; // by bone: 1 for one it has lost, or that was cut through
  matter: Matter;
}

/** A killing blow, as a cut. `points`: x, y, z of each point where it met the body. `sure`: the limb it struck comes off, however thick it is (data/gore.ts CREEPS). */
export interface Chop { edge?: Edge; points: ArrayLike<number>; arm: WeaponPush; heavy: boolean; sure?: boolean }

export interface Severing {
  off: Cut[]; // what comes off, in the order it is cut
  opened: { bone: number; part: number } | null; // the limb the blade stopped in
}

/** One length in the blade's way: how far along it, by how much the blade passes it by and when the edge comes to it (metres), what of its breadth is flesh there, and the plane, by its normal in the length's rest pose. */
interface Meeting { l: Length; share: number; gap: number; when: number; trunk: boolean; full: number; want: V }
interface P { x: number; y: number; z: number }
const point = (): P => ({ x: 0, y: 0, z: 0 });
const [A, B, D] = [point(), point(), point()];

const TRUNK = /^(chest|trunk|torso|body|hips|belly|spine|thorax|abdomen|core|forebody|side)/;
/** Whether a cut through `l`, `share` of the way along it, would be through the trunk of the body, or a skull. */
export const isTrunk = (model: CreatureModel, l: Length, share: number): boolean => l.skull || !l.neck && TRUNK.test(model.parts[l.part].name) && !(/^clav/.test(model.bones[l.bone].name) && share > LIMB_CUT.shoulder);

const NECK = /^(neck|nape)/;
/** What a cut through `l` costs an arm, for each metre of it. */
const tough = (b: Struck, l: Length): number => TOUGH[b.matter] * (l.neck || NECK.test(b.model.bones[l.bone].name) ? LIMB_CUT.neck : 1);

/** The plane that holds the way a blade goes and is otherwise as square to the length as it can be. */
function squarely(b: Struck, l: Length, way: P): V {
  restWay(b.mats, l.bone, way.x, way.y, way.z, D);
  const axis = wayOut(l);
  const k = axis[0] * D.x + axis[1] * D.y + axis[2] * D.z;
  const want: V = [axis[0] - D.x * k, axis[1] - D.y * k, axis[2] - D.z * k];
  const s = Math.hypot(...want);
  return s > 0.05 ? [want[0] / s, want[1] / s, want[2] / s] : axis;
}

/** How far off its middle line a length still has flesh, `at` metres along it and `size` long, `r` its own breadth (half): it is round at either end. */
function wide(at: number, size: number, r: number): number {
  const past = Math.max(0, r - at, at - (size - r));
  return Math.sqrt(Math.max(0, r * r - past * past));
}

/** What the edge meets of the lengths of the body, the first first: what it goes through, and only where that is no limb what it passes by. */
function meetings(b: Struck, edge: Edge, miss: number): Meeting[] {
  const e: V = [edge.to.x - edge.from.x, edge.to.y - edge.from.y, edge.to.z - edge.from.z];
  const long = Math.hypot(...e) || 1;
  for (let k = 0; k < 3; k++) e[k] /= long;
  const along = e[0] * edge.way.x + e[1] * edge.way.y + e[2] * edge.way.z;
  const w: V = [edge.way.x - e[0] * along, edge.way.y - e[1] * along, edge.way.z - e[2] * along];
  const across = Math.hypot(...w);
  if (across < 0.15) return []; // (it goes point first: it cuts nothing)
  for (let k = 0; k < 3; k++) w[k] /= across;
  const n: V = [e[1] * w[2] - e[2] * w[1], e[2] * w[0] - e[0] * w[2], e[0] * w[1] - e[1] * w[0]];
  const from = (p: P, d: V): number => (p.x - edge.from.x) * d[0] + (p.y - edge.from.y) * d[1] + (p.z - edge.from.z) * d[2];
  const out: Meeting[] = [];
  for (const l of lengthsOf(b.model)) {
    if (b.lost[l.bone]) continue;
    pointOn(b.mats, 0, l.bone, l.a, A);
    pointOn(b.mats, 0, l.bone, l.b, B);
    const [da, db] = [from(A, n), from(B, n)];
    const size = Math.hypot(B.x - A.x, B.y - A.y, B.z - A.z) || 1;
    const r = l.r * b.scale;
    const lies = Math.abs(da - db) / size < LIMB_CUT.square;
    const share = Math.min(CUTTING.ends[1], Math.max(CUTTING.ends[0], lies ? 0.5 : da / (da - db)));
    const p = { x: A.x + (B.x - A.x) * share, y: A.y + (B.y - A.y) * share, z: A.z + (B.z - A.z) * share };
    const by = Math.abs(from(p, n)); // (how far off the blade's plane its middle line is there)
    const off = Math.max(0, by - (lies ? r : 0));
    const [u, t] = [from(p, e), from(p, w)];
    const beside = Math.max(0, LIMB_CUT.haft * long - u, u - long - 0.5 * r);
    const trunk = isTrunk(b.model, l, share);
    const gap = Math.hypot(off, beside);
    if (gap > (trunk ? LIMB_CUT.meets : miss) || t < -LIMB_CUT.sweeps[0] || t > LIMB_CUT.sweeps[1]) continue; // (a blade that only passes the trunk by is not stopped by it)
    const flesh = lies ? Math.sqrt(Math.max(0, r * r - by * by)) : wide(share * size, size, r);
    if (trunk && flesh < LIMB_CUT.shaves[0] * r) continue;
    let want: V;
    if (lies) want = squarely(b, l, edge.way);
    else {
      restWay(b.mats, l.bone, n[0], n[1], n[2], D);
      want = [D.x, D.y, D.z];
    }
    out.push({ l, share, gap, when: t - flesh, trunk, full: flesh / r, want });
  }
  const necks = out.filter((m) => m.l.neck);
  const beheads = necks.some((m) => m.gap <= LIMB_CUT.meets);
  const all = out.filter((m) => !(m.l.skull ? necks.some((k) => k.l.part === m.l.part) : beheads && m.trunk && m.full < LIMB_CUT.shaves[1])).sort((x, y) => x.when - y.when); // (a blade in the neck of a head is not in its skull)
  const met = all.filter((m) => m.gap <= LIMB_CUT.meets);
  return met.length && !met[0].trunk ? met : all;
}

/** The lengths that lie where the blow met the body, the one it met the squarest first (a neck before the chest it goes down into): for a blow of which no more is known. */
function struck(b: Struck, chop: Chop, miss: number): Meeting[] {
  const out: Meeting[] = [];
  for (const l of lengthsOf(b.model)) {
    if (b.lost[l.bone]) continue;
    pointOn(b.mats, 0, l.bone, l.a, A);
    pointOn(b.mats, 0, l.bone, l.b, B);
    const d: V = [B.x - A.x, B.y - A.y, B.z - A.z];
    const span = d[0] * d[0] + d[1] * d[1] + d[2] * d[2] || 1;
    const r = l.r * b.scale;
    const round = Math.min(0.5, r / Math.sqrt(span)); // (the share of it at either end that is the round of it)
    let best: { gap: number; share: number } | null = null;
    for (let i = 0; i < chop.points.length; i += 3) {
      const q: V = [chop.points[i] - A.x, chop.points[i + 1] - A.y, chop.points[i + 2] - A.z];
      const share = Math.min(1, Math.max(0, (q[0] * d[0] + q[1] * d[1] + q[2] * d[2]) / span));
      const in_ = Math.min(1 - round, Math.max(round, share));
      const gap = Math.hypot(q[0] - d[0] * in_, q[1] - d[1] * in_, q[2] - d[2] * in_) - r;
      if (!best || gap < best.gap) best = { gap, share };
    }
    if (!best) continue;
    const when = best.gap > 0 ? best.gap : best.gap / r; // (within it: so much of the way in to its middle)
    out.push({ l, share: best.share, when, gap: best.gap, trunk: isTrunk(b.model, l, best.share), full: 1, want: chop.edge ? squarely(b, l, chop.edge.way) : wayOut(l) });
  }
  out.sort((x, y) => x.when - y.when);
  const near = Math.max(0, out[0]?.gap ?? 0) + miss;
  return out.filter((m) => m.gap < near);
}

/** The edge carried the shortest way to the flesh nearest to it: a weapon is drawn sweeping at a man's height, also over what stands no higher than his knee. */
function carried(b: Struck, edge: Edge): Edge {
  const e: V = [edge.to.x - edge.from.x, edge.to.y - edge.from.y, edge.to.z - edge.from.z];
  const ee = e[0] * e[0] + e[1] * e[1] + e[2] * e[2] || 1;
  let least = Infinity;
  let by: V = [0, 0, 0];
  for (const l of lengthsOf(b.model)) {
    if (b.lost[l.bone]) continue;
    pointOn(b.mats, 0, l.bone, l.a, A);
    pointOn(b.mats, 0, l.bone, l.b, B);
    for (let i = 0; i <= 4; i++) { // (from as many places along the length, the nearest of the blade)
      const p: V = [A.x + ((B.x - A.x) * i) / 4, A.y + ((B.y - A.y) * i) / 4, A.z + ((B.z - A.z) * i) / 4];
      const u = Math.min(1, Math.max(LIMB_CUT.haft, ((p[0] - edge.from.x) * e[0] + (p[1] - edge.from.y) * e[1] + (p[2] - edge.from.z) * e[2]) / ee));
      const d: V = [p[0] - edge.from.x - e[0] * u, p[1] - edge.from.y - e[1] * u, p[2] - edge.from.z - e[2] * u];
      const gap = Math.hypot(...d) - l.r * b.scale;
      if (gap < least) [least, by] = [gap, d];
    }
  }
  const moved = (p: P): P => ({ x: p.x + by[0], y: p.y + by[1], z: p.z + by[2] });
  return { from: moved(edge.from), to: moved(edge.to), way: edge.way };
}

/** What a killing blow takes off the body. */
export function severing(b: Struck, chop: Chop): Severing {
  const k = chop.heavy ? 1 : 0;
  const out: Severing = { off: [], opened: null };
  if (SEVERS[chop.arm][k] <= 0) return out;
  const miss = LIMB_CUT.misses[k];
  const its = (all: Meeting[]): Meeting[] => (chop.sure ? all.filter((m) => !m.trunk && b.may[m.l.bone]) : all);
  let met = chop.edge ? its(meetings(b, chop.edge, miss)) : [];
  if (!met.length && chop.edge) met = its(meetings(b, carried(b, chop.edge), miss));
  if (!met.length) met = its(struck(b, chop, chop.sure ? LIMB_CUT.sure : miss));
  through(b, met, chop.sure ? Infinity : SEVERS[chop.arm][k], chop.sure ? 1 : LIMB_CUT.most[k], out);
  return out;
}

/** Takes the arm through what it meets until it is spent, or stopped. */
function through(b: Struck, met: readonly Meeting[], arm: number, most: number, out: Severing): void {
  const kin = (x: number, y: number): boolean => { // (whether one hangs from the other)
    for (const [up, down] of [[x, y], [y, x]]) for (let k = down; k >= 0; k = b.model.bones[k].parent) if (k === up) return true;
    return false;
  };
  let left = arm;
  for (const { l, share, trunk, want } of met) {
    if (out.off.length >= most) return;
    if (out.off.some((c) => c.off[l.bone] || (!trunk && kin(c.length.root, l.root)))) continue; // (one cut to a limb; the trunk that it hung from still stands in the way)
    const cut = b.may[l.bone] ? cutThrough(b.model, b.flesh, l, share, want) : null;
    const thick = cut ? cut.across * b.scale : Infinity;
    const cost = thick * tough(b, l);
    if (cut && cost <= left && !(trunk && (l.skull || thick > LIMB_CUT.slim))) {
      out.off.push(cut);
      left -= cost;
    } else if (trunk || cut) { // (the blade stays in it)
      out.opened = { bone: l.bone, part: l.part };
      return;
    }
  }
}
