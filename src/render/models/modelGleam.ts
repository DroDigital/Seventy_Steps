/**
 * A light that a body carries inside a thing of its own (shaders/gleam.ts; docs/creature_models/umr_at_tawil.md: "the great sphere of
 * strange, iridescent metal" that "glowed with a pulsating light of unassignable colour"). Its model's meta says so (`gleam`, written by
 * its maker: tools/creatures/build.py): the bone whose swell tells of the light (how far it is lit, how much of that beats, how far the
 * nimbus is up), the part that is lit from within, and how big that is. The beat is reckoned here, on the game's own clock, and not in a
 * clip: it is made of beats that no number brings together, so it never comes round, and where the share that beats goes to nothing it
 * stands where it is. A blade opens the cloth on the same light, and the cut closes (`CLOSES`). Pure: no Three.js.
 */

import { SKIN_BONE, SKIN_GLEAM, SKIN_HEADER } from '../shaders/skin';
import type { CreatureModel } from './modelFormat';
import { pointOn } from './modelPose';

export interface Gleam {
  /** the bone that tells of the light, where its joint is at rest, and the thing it is in, metres to its rim */
  light: number;
  at: readonly [number, number, number];
  round: number;
  /** the part that is lit from within */
  part: number;
}

interface Meta { light: string; part: string; round: number }

const cache = new WeakMap<CreatureModel, Gleam | null>();

/** What a model says of the light in it, if it has one. */
export function gleamOf(model: CreatureModel): Gleam | null {
  let g = cache.get(model);
  if (g !== undefined) return g;
  const meta = model.meta.gleam as Meta | undefined;
  g = null;
  if (meta) {
    const light = model.bones.findIndex((b) => b.name === meta.light);
    g = { light, at: model.bones[light].at, round: meta.round, part: model.parts.findIndex((p) => p.name === meta.part) };
  }
  cache.set(model, g);
  return g;
}

/** Each vertex's own number: 1 on what is lit from within. */
export function gleamVerts(g: Gleam, part: ArrayLike<number>): Uint8Array {
  return Uint8Array.from(part, (p) => (p === g.part ? 1 : 0));
}

const TURNS = [0.83, 0.83 * Math.SQRT2, 0.83 * 0.5 * (1 + Math.sqrt(5)), 0.83 * Math.sqrt(0.13)] as const; // beats a second, none a fraction of another
const DEEP = [0.20, 0.13, 0.08, 0.10] as const; // and how deep each goes, of the whole light
const PALE = [0.80, 0.875, 0.965] as const; // the pale of his own blows (data/bossAttackTheme.ts), about which its colour goes
const ROUND = [0.071, 0.071 * Math.SQRT2, 0.071 * Math.sqrt(3)] as const; // turns a second of each colour's own going
const ASIDE = [0.115, 0.085, 0.06] as const; // how far each goes: never so far that it could be named, nor to a warning's red, gold or green

/** How much brighter than it is by itself: something outside him that it answers (render/dreamedKey.ts; the one body with such a light is the Guide's). 0: nothing. */
export const SPHERE = { lift: 0 };

/** How bright the light is at `time` against its own mean, where `beats` of it beats (0: it stands). */
export function gleamBeat(time: number, beats: number): number {
  let sum = 0;
  for (let i = 0; i < TURNS.length; i++) sum += DEEP[i] * Math.sin(6.2832 * TURNS[i] * time + i * 1.7);
  return 1 + beats * sum;
}

/** And its colour: very nearly white, and never two minutes the same. */
export function gleamColour(time: number, beats: number, out: [number, number, number] = [0, 0, 0]): [number, number, number] {
  for (let c = 0; c < 3; c++) out[c] = PALE[c] + beats * ASIDE[c] * Math.sin(6.2832 * ROUND[c] * time + c * 2.1);
  return out;
}

const P = { x: 0, y: 0, z: 0 };
const RGB: [number, number, number] = [0, 0, 0];

/** What the light in a body is now: its colour at its brightness, and that brightness alone. */
export interface Shine { rgb: [number, number, number]; level: number }

/**
 * Written into the body's row, once its bones are: the light's colour at its brightness and how far the nimbus is up (texel `SKIN_GLEAM`), and
 * where it is from the body's place, with its reach (the next). `mats` are the bones' matrices in the world.
 */
export function layGleam(g: Gleam, mats: Float32Array, rows: Float32Array, o: number, scale: number, time: number, out: Shine): Shine {
  const swell = o + (SKIN_HEADER + g.light * SKIN_BONE.swollen + 2) * 4;
  const [far, beats, halo] = [rows[swell], Math.min(1, rows[swell + 1]), rows[swell + 2]];
  gleamColour(time, beats, RGB);
  out.level = far * gleamBeat(time, beats) * (1 + SPHERE.lift);
  pointOn(mats, 0, g.light, g.at, P);
  const at = o + SKIN_GLEAM * 4;
  for (let c = 0; c < 3; c++) rows[at + c] = out.rgb[c] = RGB[c] * out.level;
  rows[at + 3] = halo;
  rows[at + 4] = P.x - rows[o + 12];
  rows[at + 5] = P.y - rows[o + 13];
  rows[at + 6] = P.z - rows[o + 14];
  rows[at + 7] = g.round * scale;
  return out;
}

/** How a cut in the cloth closes on the light behind it: seconds from the blow until there is none, and how much longer it is than one in flesh. */
export const CLOSES = { seconds: 1.6, longer: 1.7 };
/** The number a cut that closes has among the wounds (shaders/skin.ts), and how far it has closed added to it (0..1). */
export const CLOSING = 4;

const REACH = 0.07; // metres about the way in, within which cloth is met: a little over half the space between two of its points
/**
 * Where a blade met the cloth, in the rest pose: `to`, the skin of the capsule that was struck, moved out along the way from its axis
 * (`from`) to the outermost of the part's own cloth there. Hanging cloth stands off what its bones hold by more than a cut is wide,
 * and a cut laid on the capsule opened in the air.
 */
export function onCloth(model: CreatureModel, part: number, from: Readonly<typeof P>, to: { x: number; y: number; z: number }): void {
  const [lod] = model.lods;
  const [ux, uy, uz] = [to.x - from.x, to.y - from.y, to.z - from.z];
  const long = Math.hypot(ux, uy, uz) || 1;
  let out = 0;
  let best = -1;
  for (let v = 0; v < lod.verts; v++) {
    if (lod.part[v] !== part) continue;
    const [x, y, z] = [lod.pos[v * 3] - from.x, lod.pos[v * 3 + 1] - from.y, lod.pos[v * 3 + 2] - from.z];
    const t = (x * ux + y * uy + z * uz) / long;
    if (t <= out || x * x + y * y + z * z - t * t > REACH * REACH) continue;
    out = t;
    best = v;
  }
  if (best < 0) return;
  to.x = lod.pos[best * 3];
  to.y = lod.pos[best * 3 + 1];
  to.z = lod.pos[best * 3 + 2];
}
