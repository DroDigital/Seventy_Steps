/**
 * The eyes of a model that are lit (2027-01-01; docs/EYES.md): where they are, which way each looks and how far it is open now, from the bones as they
 * stand. An eye whose lid has come down gives no light, nor does one that has not formed; a pair far off is drawn a little further apart than it
 * is, so that it reads as two. What the light is, and whose, is data/eyeLights.ts. Pure: no Three.js.
 */

import { blinkOpen, EYE_LIGHT, type EyeLight } from '../../data/eyeLights';
import type { CreatureModel } from './modelFormat';
import { morphNames } from './modelMorphs';
import { pointOn, sizeOf } from './modelPose';

interface Eye {
  bone: number;
  at: readonly [number, number, number];
  right: boolean;
  grows: boolean; // it is as wide as its bone stands
  lid: { bone: number; parent: number; shut: number } | { shape: number } | null;
}

interface Eyes {
  eyes: readonly Eye[];
  about: boolean; // they stand all about the body, and each looks out of it; else all look as their head does
}

const EYE_ANCHOR = /^eye([LRM]?\d*|[A-Z])$/; // (`eyes`, the middle of the two, is none)
const REACHES = 1.2; // how many times its own size a light may be from the skin and still be on it
const PROUD = 0.15; // how far of its own size a light may stand before the skin
const cache = new WeakMap<CreatureModel, Map<EyeLight, Eyes>>();

/** The middle of the ball that hangs on a bone: a bone stands at its root, and the eye beside it. The bone's own place if nothing is wholly its own. */
function ballOn(model: CreatureModel, bone: number): readonly [number, number, number] {
  const lod = model.lods[0];
  const sum = [0, 0, 0];
  let count = 0;
  for (let v = 0; v < (lod?.verts ?? 0); v++) {
    let own = 0;
    for (let k = v * 4; k < v * 4 + 4; k++) if (lod!.bones[k] === bone) own += lod!.weights[k]!;
    if (own < 200) continue;
    for (let c = 0; c < 3; c++) sum[c]! += lod!.pos[v * 3 + c]!;
    count++;
  }
  return count < 4 ? model.bones[bone]!.at : [sum[0]! / count, sum[1]! / count, sum[2]! / count];
}

/** A place marked in the air before the face, set back on the skin behind it: a light that hangs free leaves the head as soon as it is seen from the side. One whose ball reaches the skin stays. */
function seated(model: CreatureModel, at: readonly [number, number, number], size: number): readonly [number, number, number] {
  const lod = model.lods[0];
  let [skin, near] = [-Infinity, Infinity];
  for (let v = 0; v < (lod?.verts ?? 0); v++) {
    const aside = Math.hypot(lod!.pos[v * 3]! - at[0], lod!.pos[v * 3 + 1]! - at[1]);
    if (aside < size) skin = Math.max(skin, lod!.pos[v * 3 + 2]!);
    near = Math.min(near, Math.hypot(aside, lod!.pos[v * 3 + 2]! - at[2]));
  }
  return near > size * REACHES && Number.isFinite(skin) ? [at[0], at[1], Math.min(at[2], skin + size * PROUD)] : at; // (every head is built looking along +z)
}

/** The eyes of `model` that `def` lights. */
export function litEyesOf(model: CreatureModel, def: EyeLight): Eyes {
  let of = cache.get(model);
  if (!of) cache.set(model, (of = new Map()));
  const had = of.get(def);
  if (had) return had;
  const named = (name: string): number => model.bones.findIndex((b) => b.name === name);
  const own = def.places?.[model.id];
  const places = own
    ? own.map((p) => ({ name: p.at[0] < 0 ? 'eyeR' : 'eyeL', bone: named(p.bone), at: seated(model, p.at, def.size) }))
    : def.bones
      ? model.bones.flatMap((b, bone) => (EYE_ANCHOR.test(b.name) ? [{ name: b.name, bone, at: ballOn(model, bone) }] : []))
      : model.anchors.filter((n) => EYE_ANCHOR.test(n.name)).map((n) => ({ name: n.name, bone: n.bone, at: seated(model, n.at as readonly [number, number, number], def.size) }));
  const lidOf = (i: number): Eye['lid'] => {
    if (!def.lids) return null;
    if ('shapes' in def.lids) {
      const shape = morphNames(model).indexOf(def.lids.shapes[i] ?? def.lids.shapes[0]!);
      return shape < 0 ? null : { shape };
    }
    const bone = named(def.lids.bones[i] ?? '');
    return bone < 0 ? null : { bone, parent: model.bones[bone]!.parent, shut: (def.lids.shut * Math.PI) / 180 };
  };
  const eyes = places.filter((p) => p.bone >= 0).map((p, i): Eye => ({ bone: p.bone, at: p.at, right: p.name.startsWith('eyeR'), grows: /^(eye|ogle)/.test(model.bones[p.bone]!.name), lid: lidOf(i) }));
  const out = { eyes, about: !!def.bones || new Set(eyes.map((e) => e.bone)).size > 3 && !def.lids };
  of.set(def, out);
  return out;
}

/** How far a bone is turned from the one it hangs on, radians, against how the two were built. */
function turnedBy(m: Float32Array, parent: number, bone: number): number {
  const [p, b] = [parent * 12, bone * 12];
  let [trace, pp, bb] = [0, 0, 0];
  for (const i of [0, 1, 2, 4, 5, 6, 8, 9, 10]) {
    trace += m[p + i]! * m[b + i]!;
    pp += m[p + i]! ** 2;
    bb += m[b + i]! ** 2;
  }
  return Math.acos(Math.min(1, Math.max(-1, ((3 * trace) / Math.sqrt(pp * bb || 1) - 1) / 2)));
}

/** An eye as it stands now: its place in the world, which way it looks over the ground, how open it is and how many times its own size. */
export interface EyeSeen {
  x: number;
  y: number;
  z: number;
  right: boolean;
  open: number;
  scale: number;
  ahead: { x: number; z: number };
}

const at = { x: 0, y: 0, z: 0 };

/**
 * Tells `each` of the eyes that are open. `mats` are the bones in the world, `shapes` the face's shapes, `middle` the body's own place, `size` its scale, `blink` who
 * blinks, `time` the clock; `pixel` how large a pixel is a metre off, and `lens` where it is looked at from.
 */
export function eyesNow(model: CreatureModel, def: EyeLight, mats: Float32Array, shapes: Float32Array, middle: { x: number; z: number }, size: number, blink: number, time: number, pixel: number, lens: { x: number; y: number; z: number }, each: (eye: EyeSeen) => void): void {
  const { eyes, about } = litEyesOf(model, def);
  const blinks = def.lidless ? 1 : blinkOpen(blink, time);
  if (blinks <= 0.02) return;
  const seen: EyeSeen[] = [];
  for (const eye of eyes) {
    let open = blinks;
    if (eye.lid) open *= 'shape' in eye.lid ? 1 - Math.min(1, Math.max(0, shapes[eye.lid.shape]!)) : 1 - Math.min(1, turnedBy(mats, eye.lid.parent, eye.lid.bone) / eye.lid.shut);
    const grown = eye.grows ? Math.min(1.25, sizeOf(mats, 0, eye.bone) / size) : 1;
    if (open <= 0.02 || grown <= 0.08) continue;
    pointOn(mats, 0, eye.bone, eye.at, at);
    let [ax, az] = about ? [at.x - middle.x, at.z - middle.z] : [mats[eye.bone * 12 + 2]!, mats[eye.bone * 12 + 10]!]; // (every head is built looking along +z)
    const long = Math.hypot(ax, az) || 1;
    [ax, az] = [ax / long, az / long];
    seen.push({ x: at.x, y: at.y, z: at.z, right: eye.right, open: open * Math.min(1, grown), scale: size * grown, ahead: { x: ax, z: az } });
  }
  if (!about && seen.length === 2) apart(seen[0]!, seen[1]!, pixel, lens);
  for (const eye of seen) each(eye);
}

interface At { x: number; y: number; z: number }

/** Two eyes far off moved a little from one another, as the lens has them, so that they are two in the picture. */
export function apart(a: At, b: At, pixel: number, lens: { x: number; y: number; z: number }): void {
  const [mx, my, mz] = [(a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2];
  const far = Math.hypot(mx - lens.x, my - lens.y, mz - lens.z);
  const wide = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) || 1e-3;
  const by = Math.min(EYE_LIGHT.pair.most, Math.max(1, (EYE_LIGHT.pair.apart * pixel * far) / wide)) - 1;
  if (by <= 0) return;
  for (const eye of [a, b]) {
    eye.x += (eye.x - mx) * by;
    eye.y += (eye.y - my) * by;
    eye.z += (eye.z - mz) * by;
  }
}
