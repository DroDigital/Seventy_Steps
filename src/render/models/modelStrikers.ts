/**
 * What of a body strikes in each of its blows, and where what it looses leaves it, found from the body itself (docs/FX_FIDELITY.md): the
 * effects are drawn from there (render/bodyFx.ts), not from a point turned about its middle.
 *   A blow's strikers: the blow's clip is played through its last frames before it lands and those it lands on, and of the model's named
 *   points (`anchors`) those of the part the data says strikes (`by`: data/bossMoveKit.ts) that go furthest through the air and pass by the
 *   game's own hit sphere are taken, one to a limb. Each has an edge, from the point back along its limb: what a blade's edge is to a sword.
 *   A cast's source: the anchor the data names (`from`), or the point nearest where the simulation looses what it throws.
 * Each is found once for a model and a blow, when it is first asked for. Pure: no Three.js, and read-only on everything.
 */

import { OWN_SPECS } from '../../data/bossMoves';
import type { MoveDef } from '../../data/moves';
import { hitCentre } from '../../systems/combat';
import type { CreatureModel, ModelAnchor, ModelClip } from './modelFormat';
import { boneMatrices, createPose, createScratch, pointOn, sampleClip } from './modelPose';

export interface BodyPoint { bone: number; at: readonly [number, number, number] }
/** One limb of a body that strikes: its furthest point, and a point back along the limb. */
export interface Striker { name: string; tip: BodyPoint; base: BodyPoint; path: number } // (`path`: metres its tip goes through the blow, about its own body)

const STRIKE = {
  before: 10, // frames before it lands that a blow is watched from: a slam's hands have all but stopped by then
  samples: 14, // moments it is looked at
  near: 0.35, // metres past the hit sphere (for a man-high body; more for a greater) that a point may pass and still be what strikes
  share: 0.5, // of the furthest-going point's path that another must go to strike with it
  most: 6, // limbs of one body that strike at once: a horror of twenty arms draws six
  edge: [0.045, 0.13] as readonly [number, number], // of the body's height: the shortest and the longest edge a limb has
} as const;

const NEVER = /^(eye|gleam|brand)/; // points that mark a light on it, and strike nothing

type V = { x: number; y: number; z: number };
const HERE = { x: 0, y: 0, z: 0 };

const kin = new WeakMap<CreatureModel, Map<string, ReadonlySet<number> | null>>();
/** The bones of the part `by` names (or of its pair, by its plural, as tests/creatureModels.test.ts reads it), and all that hangs from them: null where the model has no such part. */
export function bonesOf(model: CreatureModel, by: string): ReadonlySet<number> | null {
  let of = kin.get(model);
  if (!of) kin.set(model, (of = new Map()));
  const kept = of.get(by);
  if (kept !== undefined) return kept;
  const stem = by === 'feet' ? 'foot' : by.replace(/s$/, '');
  const pair = new RegExp(`^${stem}_?([LRab]\\d*|\\d+)$`);
  const parts = model.parts.filter((p) => p.name === by);
  const bones = new Set((parts.length ? parts : model.parts.filter((p) => pair.test(p.name))).flatMap((p) => p.bones));
  model.bones.forEach((b, i) => { if (bones.has(b.parent)) bones.add(i); }); // (a parent comes before its children)
  const found = bones.size ? bones : null;
  of.set(by, found);
  return found;
}

/** Whether bone `a` is `b`, or one hangs from the other. */
export function sameLimb(model: CreatureModel, a: number, b: number): boolean {
  for (let i = a; i >= 0; i = model.bones[i].parent) if (i === b) return true;
  for (let i = b; i >= 0; i = model.bones[i].parent) if (i === a) return true;
  return false;
}

/** The point back along the limb from `tip` that its edge runs to: along its bone, and up the limb where the bone is too short for it. */
function edgeFrom(model: CreatureModel, tip: BodyPoint): BodyPoint {
  const [least, most] = STRIKE.edge.map((k) => k * model.height);
  let bone = tip.bone;
  const far = (i: number): number => Math.hypot(...tip.at.map((v, k) => v - model.bones[i].at[k]));
  while (far(bone) < least && model.bones[bone].parent > 0) bone = model.bones[bone].parent;
  const joint = model.bones[bone].at;
  if (far(bone) < least) return { bone: tip.bone, at: [tip.at[0], tip.at[1] - least, tip.at[2]] }; // (a thing that hangs from nothing, a globe: its edge is its own width)
  const k = Math.min(1, most / Math.max(1e-6, far(bone)));
  return { bone, at: [0, 1, 2].map((i) => tip.at[i] + (joint[i] - tip.at[i]) * k) as unknown as [number, number, number] };
}

const strikers = new WeakMap<CreatureModel, Map<string, readonly Striker[]>>();

/** What of `model` strikes in the blow `move` (its `def`, struck by a body `scale` times the model's size): nothing for a blow that wounds by no body of its own. */
export function strikersOf(model: CreatureModel, move: string, def: MoveDef, scale = 1): readonly Striker[] {
  let of = strikers.get(model);
  if (!of) strikers.set(model, (of = new Map()));
  let found = of.get(move);
  if (!found) of.set(move, (found = find(model, move, def, scale)));
  return found;
}

const clipOf = (model: CreatureModel, move: string): ModelClip | undefined => model.clips.get(move) ?? model.clips.get(model.borrows[move] ?? '');

function find(model: CreatureModel, move: string, def: MoveDef, scale: number): Striker[] {
  const clip = clipOf(model, move);
  const hit = def.hit;
  if (!clip || !hit) return [];
  const [w0, w1] = hit.window;
  const from = Math.max(0, w0 - STRIKE.before);
  const n = model.bones.length;
  const [pose, scratch, mats] = [createPose(n), createScratch(n), new Float32Array(n * 12)];
  const place = { ...HERE, yaw: 0, scale };
  const told = OWN_SPECS[move]?.by ? bonesOf(model, OWN_SPECS[move].by!) : null;
  const points = model.anchors.filter((a) => !NEVER.test(a.name));
  const own = told ? points.filter((a) => told.has(a.bone)) : [];
  const anchors = own.length ? own : points;
  const seen = anchors.map((a) => ({ a, path: 0, gap: Infinity, last: null as V | null }));
  for (let s = 0; s <= STRIKE.samples; s++) {
    const f = from + ((w1 - from) * s) / STRIKE.samples;
    sampleClip(clip, Math.min(clip.frames, f), pose);
    boneMatrices(model, pose, place, scratch, mats, 0);
    const c = f >= w0 ? hitCentre(HERE, 0, hit, (f - w0) / Math.max(1, w1 - w0)) : null;
    for (const p of seen) {
      const at = { x: 0, y: 0, z: 0 };
      pointOn(mats, 0, p.a.bone, p.a.at, at);
      if (p.last) p.path += Math.hypot(at.x - p.last.x, at.y - p.last.y, at.z - p.last.z);
      if (c) p.gap = Math.min(p.gap, Math.hypot(at.x - c.x, at.y - c.y, at.z - c.z) - hit.radius);
      p.last = at;
    }
  }
  const near = STRIKE.near * Math.max(1, (model.height * scale) / 1.8);
  const met = seen.filter((p) => p.gap <= near);
  const of = met.length ? met : [...seen].sort((a, b) => a.gap - b.gap).slice(0, 1); // (none passes it: what comes nearest)
  of.sort((a, b) => b.path - a.path);
  const out: Striker[] = [];
  for (const p of of) {
    if (out.length >= STRIKE.most || p.path < of[0].path * STRIKE.share) break;
    if (out.some((o) => sameLimb(model, o.tip.bone, p.a.bone))) continue;
    const tip = { bone: p.a.bone, at: p.a.at };
    out.push({ name: p.a.name, tip, base: edgeFrom(model, tip), path: p.path });
  }
  return out;
}

const sources = new WeakMap<CreatureModel, Map<string, ModelAnchor | null>>();

/** Where on `model` what the blow `move` looses leaves it: null for a body with no such point. */
export function sourceOf(model: CreatureModel, move: string): ModelAnchor | null {
  let of = sources.get(model);
  if (!of) sources.set(model, (of = new Map()));
  let found = of.get(move);
  if (found === undefined) {
    const spec = OWN_SPECS[move];
    const named = spec?.from ? model.anchors.find((a) => a.name === spec.from) : undefined;
    const told = spec?.by ? bonesOf(model, spec.by) : null;
    of.set(move, (found = named ?? (told && model.anchors.find((a) => told.has(a.bone))) ?? null));
  }
  return found;
}
