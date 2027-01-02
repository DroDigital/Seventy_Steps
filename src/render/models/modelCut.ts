/**
 * Where a creature's body may be cut through, and the cut itself (docs/IMPACT.md §7). A body has lengths: a forearm, a shin, a wing's
 * spar, and one neck, found at its narrowest. A blade's plane, told in the rest pose, goes through one of them; the mesh is parted there (flesh.ts), and it
 * is known how thick the flesh was and which bones went with what came off. Pure: no Three.js.
 */

import type { V } from '../physics/turns';
import type { Matter } from '../../data/impact';
import { createAhead } from '../ahead';
import { boneParting, flatParting, fleshOf, part, trianglesBy, type Flesh, type Limb, type Parting } from './flesh';
import type { CreatureModel } from './modelFormat';
import { partJoints } from './modelParts';
import { capRing, closeRing, drawsBack, stout, within, type Face, type Inside } from './stumpCap';

export const CUTTING = {
  lean: 0.82, // radians a cut leans off square to its limb at the most (47 degrees): a blade that goes more along it than across is turned by the bone
  ends: [0.1, 0.9] as const, // along a length, between which it is cut
  moves: [0, 0.07, -0.07, 0.14, -0.14, 0.22, -0.22, 0.32, -0.32], // where a plane runs on into the body it is moved along the limb by these shares of it, the nearest first, until it does not
  least: 0.022, // metres (half): what is thinner than this is no length of its own (a man's thumb, a lip)
  reach: 2.7, // so many times a length's own half-breadth from its middle, its ring may reach
  strays: 0.35, // the share of its ring that may lie off the plane where it is told off by its bones
  stout: 0.3, // what is cut with it and is not so thick, in shares of the limb, has no flesh in it: a lock of hair, a hem, a strap
  neck: { from: 0.5, step: 0.02, wide: 1.35, whole: 0.5 }, // looked for from here along the bone it stands on, by such steps (metres, for a man's height); so much thicker than its narrowest it is still a neck; and so much of the head comes off with it at the least (long hair stays about the shoulders)
} as const;

const dot = (a: V, b: V): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const along = (a: V, d: V, k: number): V => [a[0] + d[0] * k, a[1] + d[1] * k, a[2] + d[2] * k];
const size = (a: V): number => Math.hypot(a[0], a[1], a[2]);
const unit = (a: V): V => {
  const l = size(a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const joint = (model: CreatureModel, bone: number): V => [model.bones[bone].at[0], model.bones[bone].at[1], model.bones[bone].at[2]];

/** A length of a body that a blade may cross, in the rest pose, from the body outward. */
export interface Length {
  bone: number; // the one it is carried by, in whose rest frame a plane through it is told
  root: number; // the first bone of what comes off with it
  part: number;
  a: V;
  b: V;
  r: number; // metres, half its breadth
  neck: boolean;
  skull: boolean; // it is in a blade's way, and is not cut: a head comes off at its neck
}

/** A body's bones that hang from `root`, and itself. */
export function below(model: CreatureModel, root: number): Uint8Array {
  const out = new Uint8Array(model.bones.length);
  out[root] = 1;
  for (let i = root + 1; i < out.length; i++) if (out[model.bones[i].parent]) out[i] = 1; // (a parent comes before its children)
  return out;
}

const HEAD = /^(head|crown|maw)/;
const HELD = /^(sword|spear|key|lantern|torch|pole|javelin|flute|conch|weapon|case|box|book|charm|tiara)/; // what a creature holds or wears goes with what holds it: there is no flesh in it
const SHOULDER = /^clav/;

/** Every model's lengths, and with them its flesh (flesh.ts) and what may be cut: up to 180 ms of work, the necks' most of all, wanted ahead of the first cut. */
export const lengths = createAhead<CreatureModel, readonly Length[]>(measure);
/** Every length of the body: one to a bone that has flesh of its own, but for what is of a head, which comes off at its neck or not at all, and what is only held. */
export const lengthsOf = lengths.now;

function* measure(model: CreatureModel): Generator<void, readonly Length[]> {
  fleshOf(model);
  yield;
  const joints = partJoints(model);
  const ofHead = new Uint8Array(model.parts.length);
  joints.forEach((j) => { if (HEAD.test(j.name)) for (const p of j.below) if (joints[p].sever !== 'any') ofHead[p] = 1; });
  const out = new Map<number, Length>();
  /** The lengths of a part's bones, but for those of the head that is `whole`. */
  const lay = (part: number, whole: boolean): void => {
    for (const c of model.parts[part].capsules) {
      const { name } = model.bones[c[0]];
      if (c[7] < CUTTING.least || HELD.test(name) || (whole && !/^neck/.test(name))) continue; // (the long neck of a head: every bone of it)
      const [a, b]: [V, V] = [[c[1], c[2], c[3]], [c[4], c[5], c[6]]];
      const from = joint(model, c[0]);
      const near = size(sub(a, from)) <= size(sub(b, from));
      const way = size(sub(b, a)) > 0.2 * c[7] ? unit(sub(b, a)) : unit(sub(a, along(from, [0, 1e-4, 0], 1)));
      const [lo, hi] = near ? [along(a, way, -c[7]), along(b, way, c[7])] : [along(b, way, c[7]), along(a, way, -c[7])]; // (to the ends of its flesh)
      const had = out.get(c[0]);
      if (had && size(sub(had.b, had.a)) >= size(sub(hi, lo))) continue; // (the longest of a bone's shapes)
      out.set(c[0], { bone: c[0], root: c[0], part, a: lo, b: hi, r: c[7], neck: false, skull: false });
    }
  };
  model.parts.forEach((p, part) => { if (!HELD.test(p.name)) lay(part, ofHead[part] > 0); });
  const heads: Length[] = [];
  for (const [part, j] of joints.entries()) {
    if (!HEAD.test(j.name)) continue;
    const head = model.parts[part].bones.find((b) => HEAD.test(model.bones[b].name)) ?? j.bone;
    const neck = yield* neckOf(model, head, part);
    if (neck) heads.push(neck);
    else if (model.meta.plan === 'soft') { // (the crown of a thing of jelly stands on no neck: it is a lobe of it, and parts anywhere)
      lay(part, false);
      continue;
    }
    heads.push(...skullsOf(model, head, part));
  }
  return [...out.values(), ...heads];
}

/** The skull of `head`: the stoutest of its own shapes. */
function skullsOf(model: CreatureModel, head: number, part: number): Length[] {
  const own = model.parts[part].capsules.filter((c) => c[0] === head).sort((x, y) => y[7] - x[7])[0];
  if (!own) return [];
  const [a, b]: [V, V] = [[own[1], own[2], own[3]], [own[4], own[5], own[6]]];
  const way = size(sub(b, a)) > 1e-3 ? unit(sub(b, a)) : [0, 1, 0] as V;
  return [{ bone: head, root: head, part, a: along(a, way, -own[7]), b: along(b, way, own[7]), r: own[7], neck: false, skull: true }];
}

/** The neck of `head`: the narrowest place between the bone it stands on and its own middle, and as far about it as it is hardly thicker. */
function* neckOf(model: CreatureModel, head: number, part: number): Generator<void, Length | null> {
  const up = model.bones[head].parent;
  if (up < 0) return null;
  const flesh = fleshOf(model);
  const man = model.height / 1.8;
  const [foot, top] = [joint(model, up), joint(model, head)];
  const own = model.parts[part].capsules.find((c) => c[0] === head);
  const middle: V = own ? [(own[1] + own[4]) / 2, (own[2] + own[5]) / 2, (own[3] + own[6]) / 2] : top;
  const out = unit(sub(middle, foot));
  const root = /^neck/.test(model.bones[up].name) ? up : head;
  const limb = limbOf(model, { root, bone: root, r: own?.[7] ?? 0.1 * man }, man);
  limb.near = trianglesBy(flesh, [foot, top, middle], limb.reach);
  const path: V[] = [];
  const steps = (from: V, to: V, a: number): void => {
    const n = Math.max(2, Math.ceil((size(sub(to, from)) * (1 - a)) / (CUTTING.neck.step * man)));
    for (let k = 0; k < n; k++) path.push(along(from, sub(to, from), a + ((1 - a) * k) / n));
  };
  steps(foot, top, CUTTING.neck.from);
  steps(top, middle, 0);
  const found: ({ ring: Parting['rings'][number]; thick: number } | null)[] = [];
  for (const at of path) {
    const p = flatParting(flesh, at, out, limb);
    found.push(p?.rings[0].closed && beheads(flesh, p, limb) ? { ring: p.rings[0], thick: 2 * Math.sqrt(p.rings[0].area / Math.PI) } : null);
    yield;
  }
  let best = -1;
  found.forEach((f, k) => { if (f && (best < 0 || f.thick < found[best]!.thick)) best = k; });
  if (best < 0) return null;
  const { ring, thick } = found[best]!;
  let [lo, hi] = [best, best];
  while (found[lo - 1] && found[lo - 1]!.thick < thick * CUTTING.neck.wide) lo--;
  while (found[hi + 1] && found[hi + 1]!.thick < thick * CUTTING.neck.wide) hi++;
  const held = [0, 0]; // (of the two bones it lies between, the one that holds more of its ring carries the plane)
  for (const m of ring.points) for (let k = 0; k < 4; k++) {
    const at = [up, head].indexOf(flesh.carried.aSkinIndex.data[m.i * 4 + k]);
    if (at >= 0) held[at] += flesh.carried.aSkinWeight.data[m.i * 4 + k];
  }
  const half = (CUTTING.neck.step * man) / 2; // (one place alone is a length as well)
  return { bone: held[0] > held[1] ? up : head, root, part, a: along(found[lo]!.ring.middle, out, -half), b: along(found[hi]!.ring.middle, out, half), r: thick / 2, neck: true, skull: false };
}

/** Whether what came off is the head: most of what its own bones carry, and little else (a plane that takes the shoulders with it is through no neck). */
function beheads(flesh: Flesh, p: Parting, limb: Limb): boolean {
  let [own, off, other] = [0, 0, 0];
  for (let v = 0; v < flesh.verts; v++) {
    const its = limb.of(flesh.strong[v]);
    if (its) own++;
    if (p.far[v] > 0) its ? off++ : other++;
  }
  return off > CUTTING.neck.whole * own && off > 4 * other;
}

function limbOf(model: CreatureModel, l: Pick<Length, 'root' | 'bone' | 'r'>, man: number): Limb {
  const own = below(model, l.root);
  return { of: (b) => own[b] > 0, past: (b) => own[b] > 0 && b !== l.bone, r: l.r, reach: Math.max(CUTTING.reach * l.r, 0.05 * man), size: man };
}

/** The way a length goes, outward (unit). */
export const wayOut = (l: Length): V => unit(sub(l.b, l.a));
/** The point `share` of the way along it. */
export const pointAlong = (l: Length, share: number): V => along(l.a, sub(l.b, l.a), share);

/** `wanted` (unit), leant no further from `axis` (unit) than `most` radians, and on its side. */
export function leant(axis: V, wanted: V, most: number = CUTTING.lean): V {
  const n: V = dot(axis, wanted) < 0 ? [-wanted[0], -wanted[1], -wanted[2]] : wanted;
  const c = Math.min(1, dot(axis, n));
  if (Math.acos(c) <= most) return n;
  const across = along(n, axis, -c);
  const l = size(across);
  return l < 1e-6 ? axis : unit(along(along([0, 0, 0], axis, Math.cos(most)), across, Math.sin(most) / l));
}

export interface Cut {
  readonly length: Length;
  readonly share: number; // how far along it, 0..1
  readonly at: V; // the middle of its face, in the rest pose, metres
  readonly out: V; // its normal, from what stays to what comes off (unit)
  readonly across: number; // metres: how thick a round limb of that section is, cut square
  readonly parting: Parting;
  readonly off: Uint8Array; // by bone: 1 for one that goes with what comes off (not the one that was cut: it is in both)
}

/** How much of the ring lies off the plane, 0..1. */
function straying(flesh: Flesh, p: Parting, at: V, out: V, man: number): number {
  const pos = flesh.carried.position.data;
  let off = 0;
  for (const { i, j, t } of p.rings[0].points) {
    const d = [0, 1, 2].reduce((s, c) => s + (pos[i * 3 + c] + (pos[j * 3 + c] - pos[i * 3 + c]) * t - at[c]) * out[c], 0);
    if (Math.abs(d) > 0.015 * man) off++;
  }
  return off / p.rings[0].points.length;
}

/** Cuts `flesh` (the model's own, or a half that is left of it) through `l`, `share` of the way along it, in the plane square to `wanted` as nearly as the limb allows; null where nothing can be parted there. */
export function cutThrough(model: CreatureModel, flesh: Flesh, l: Length, share: number, wanted: V): Cut | null {
  const man = model.height / 1.8;
  const limb = limbOf(model, l, man);
  limb.near = trianglesBy(flesh, [l.a, l.b], limb.reach);
  const axis = wayOut(l);
  const done = (k: number, out: V, p: Parting): Cut => ({
    length: l, share: k, at: p.rings[0].middle, out, parting: p, off: gone(model, flesh, l, p, out),
    across: 2 * Math.sqrt((p.rings[0].area * Math.max(0.2, dot(axis, p.rings[0].out))) / Math.PI),
  });
  const own = Math.min(CUTTING.ends[1], Math.max(CUTTING.ends[0], share));
  for (const most of [CUTTING.lean, CUTTING.lean / 2.5]) {
    const out = leant(axis, wanted, most);
    for (const by of CUTTING.moves) {
      const k = own + by;
      if (k < CUTTING.ends[0] - 1e-6 || k > CUTTING.ends[1] + 1e-6) continue;
      const p = flatParting(flesh, pointAlong(l, k), out, limb);
      if (p) return done(k, out, p);
    }
    const at = pointAlong(l, own);
    const p = boneParting(flesh, at, out, limb);
    if (p && straying(flesh, p, at, out, man) < CUTTING.strays) return done(own, out, p);
  }
  return null;
}

const NO_BONE = /^(pod|tentacle|tendril|lobe|curl|feeler|ear|web|fin|tail\w*fin|lips|veil|cil|trumpet|flower|flipper|emitter|disc|jelly)/;
const HORN = /^(horn|spike|spk|beak|hoof|brow)/;
const PAIR = /^(fore|shin|hock|wrist|ankle|hand|foot|paw|mid)/;

/** What stands in the middle of a length of a body of such a matter: a forearm and a shin have two bones, a neck and a tail a spine, a tentacle none. */
export function insideOf(model: CreatureModel, l: Length, matter: Matter): Inside {
  const [bone, part] = [model.bones[l.bone].name, model.parts[l.part].name];
  if (HORN.test(bone) || HORN.test(part)) return 'horn';
  if (NO_BONE.test(bone) || NO_BONE.test(part) || matter === 'slime' || matter === 'chitin') return 'none';
  if (l.neck || /^(neck|tail|len|spine|chest|hips)/.test(bone)) return 'spine';
  return PAIR.test(bone) ? 'two' : 'one';
}

/** Parts `flesh` by `cut`: what stays, and what comes off, each closed with its raw face. */
export function severed(flesh: Flesh, cut: Cut, face: Face): [stays: Flesh, off: Flesh] {
  const halves = part(flesh, cut.parting, drawsBack(face));
  const [main, ...others] = cut.parting.rings;
  for (const half of halves) {
    capRing(half, main, face);
    for (const ring of others) {
      if (!ring.closed || within(flesh, ring, main)) continue; // (a sheet has no inside)
      if (stout(flesh, ring) < CUTTING.stout * face.r) closeRing(half, ring);
      else capRing(half, ring, { ...face, inside: 'none', r: Math.sqrt(ring.area / Math.PI) });
    }
  }
  return [halves[0].build(), halves[1].build()];
}

/** Which bones went with what came off: those that hang past the cut, and those most of whose flesh did. */
function gone(model: CreatureModel, flesh: Flesh, l: Length, p: Parting, out: V): Uint8Array {
  const n = model.bones.length;
  const [here, there] = [new Uint32Array(n), new Uint32Array(n)];
  const used = new Uint8Array(flesh.verts);
  const { index } = flesh;
  for (let k = 0; k < index.length; k++) used[index[k]] = 1;
  for (let v = 0; v < flesh.verts; v++) if (used[v]) (p.far[v] > 0 ? there : here)[flesh.strong[v]]++;
  const off = new Uint8Array(n);
  const at = p.rings[0].middle;
  for (let b = 0; b < n; b++) {
    if (b === l.bone) continue;
    const up = model.bones[b].parent;
    if (up < 0) continue;
    if (here[b] + there[b] > 0) off[b] = there[b] > here[b] ? 1 : 0;
    else off[b] = off[up] || (up === l.bone && dot(sub(joint(model, b), at), out) > 0) ? 1 : 0;
  }
  return off;
}

/** By bone: whether a blade may go through it. Those of the parts that are marked to come off and of all that hangs from them, and the shoulder an arm of that kind hangs from; with `loose`, only what comes off in a fight. */
export function mayCut(model: CreatureModel, loose = false): Uint8Array {
  const known = cuttable[loose ? 1 : 0].get(model);
  if (known) return known;
  const joints = partJoints(model);
  const out = new Uint8Array(model.bones.length);
  cuttable[loose ? 1 : 0].set(model, out);
  for (const j of joints) if (j.sever && (!loose || j.sever === 'any')) for (const p of j.below) for (const b of model.parts[p].bones) out[b] = 1;
  if (!loose) model.bones.forEach((b, i) => { if (b.parent >= 0 && out[i] && SHOULDER.test(model.bones[b.parent].name)) out[b.parent] = 1; });
  return out;
}
const cuttable = [new WeakMap<CreatureModel, Uint8Array>(), new WeakMap<CreatureModel, Uint8Array>()] as const;
