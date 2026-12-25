/**
 * How the eye is held before a creature on the menus' pages (2026-12-25; render/beastStage.ts): as near as it can be with all of the creature in
 * the picture, wherever it has a claw or a tail in all it does as it stands there; so nothing of it is cut off by the picture's edge, and
 * nothing it does moves the eye. It goes by the outermost points of the body's own skin (what can be struck ends short of the claws). Pure: no
 * Three.js.
 */

import type { ModelLod } from './models/modelFormat';
import { pointOn } from './models/modelPose';

export const FILL = 0.92; // the share of a picture its creature takes

type Axis = readonly [x: number, y: number, z: number];

/** Where the eye looks from, as the ways that are right, up and toward it, and how far the picture's side and its head are from its middle for each metre the eye is off. */
export interface Eye { readonly right: Axis; readonly up: Axis; readonly toward: Axis; readonly across: number; readonly upward: number }

/** A picture's four sides at the distance the body stands at, in metres out from where it stands. */
export type Frame = readonly [left: number, right: number, foot: number, head: number];

/** What is in the middle of a picture (metres to the right of where the body stands, and up), and how far off the eye is. */
export interface View { readonly x: number; readonly y: number; readonly far: number }

/** The eye `turn` radians about a body and `pitch` over it, through a lens whose half angle has the tangent `tan`, for a picture `aspect` times as wide as it is high. */
export function eyeAt(turn: number, pitch: number, tan: number, aspect: number): Eye {
  const [s, c, sp, cp] = [Math.sin(turn), Math.cos(turn), Math.sin(pitch), Math.cos(pitch)];
  return { right: [c, 0, -s], up: [-sp * s, cp, -sp * c], toward: [s * cp, sp, c * cp], across: tan * aspect, upward: tan };
}

/** The sides a picture must have for all of `ends` (x, y, z and a radius each) to be within `share` of it. With a share of 0: how far they go, whatever the eye's distance. */
export function frameOf(ends: Float32Array, eye: Eye, share: number): Frame {
  const [[rx, ry, rz], [ux, uy, uz], [tx, ty, tz]] = [eye.right, eye.up, eye.toward];
  const [kx, ky] = [eye.across * share, eye.upward * share]; // (what is nearer is larger: it needs so much more to either side for each metre)
  let [left, right, foot, head] = [-Infinity, -Infinity, -Infinity, -Infinity];
  for (let i = 0; i < ends.length; i += 4) {
    const [x, y, z, r] = [ends[i]!, ends[i + 1]!, ends[i + 2]!, ends[i + 3]!];
    const near = x * tx + y * ty + z * tz;
    const to = x * rx + y * ry + z * rz;
    const over = x * ux + y * uy + z * uz;
    left = Math.max(left, r + near * kx - to);
    right = Math.max(right, r + near * kx + to);
    foot = Math.max(foot, r + near * ky - over);
    head = Math.max(head, r + near * ky + over);
  }
  return [left, right, foot, head];
}

/** The one with `more` metres to each of its sides. */
export const widened = (frame: Frame, more: Frame): Frame => [frame[0] + more[0], frame[1] + more[1], frame[2] + more[2], frame[3] + more[3]];

/** The view of which `share` has these sides. */
export function viewOf([left, right, foot, head]: Frame, eye: Eye, share: number): View {
  return { x: (right - left) / 2, y: (head - foot) / 2, far: Math.max((left + right) / (2 * eye.across * share), (foot + head) / (2 * eye.upward * share)) };
}

/* Ways out from a body, evenly on all sides. */
const ROUND: readonly Axis[] = Array.from({ length: 256 }, (_, i) => {
  const [over, turn] = [1 - (2 * i + 1) / 256, i * Math.PI * (3 - Math.sqrt(5))];
  const out = Math.sqrt(1 - over * over);
  return [Math.cos(turn) * out, over, Math.sin(turn) * out];
});

/** The outermost of these ends, the farthest each of those ways: from any side they need the same picture as all of them. */
export function outermost(ends: Float32Array): Float32Array {
  const kept = new Set<number>();
  for (const [x, y, z] of ROUND) {
    let [far, which] = [-Infinity, -1];
    for (let i = 0; i < ends.length; i += 4) {
      const d = ends[i]! * x + ends[i + 1]! * y + ends[i + 2]! * z + ends[i + 3]!;
      if (d > far) [far, which] = [d, i];
    }
    if (which >= 0) kept.add(which);
  }
  return Float32Array.from([...kept].flatMap((i) => [...ends.subarray(i, i + 4)]));
}

/** Points of a skin at rest, x, y and z each, and the bone that carries each of them. */
export interface Skin { readonly at: Float32Array; readonly bones: Uint8Array }

const WAYS: readonly Axis[] = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1], [1, 1, 1], [1, 1, -1], [1, -1, 1], [1, -1, -1], [-1, 1, 1], [-1, 1, -1], [-1, -1, 1], [-1, -1, -1]];

/** The outermost points of a skin on `n` bones: of what each bone carries, those that go farthest each of fourteen ways. */
export function skinOf({ verts, pos, bones, weights }: ModelLod, n: number): Skin {
  const farthest = new Float32Array(n * WAYS.length).fill(-Infinity);
  const which = new Int32Array(n * WAYS.length).fill(-1);
  for (let v = 0; v < verts; v++) {
    let most = 0;
    for (let k = 1; k < 4; k++) if (weights[v * 4 + k]! > weights[v * 4 + most]!) most = k;
    const at = bones[v * 4 + most]! * WAYS.length;
    const [x, y, z] = [pos[v * 3]!, pos[v * 3 + 1]!, pos[v * 3 + 2]!];
    for (let w = 0; w < WAYS.length; w++) {
      const way = WAYS[w]!;
      const far = x * way[0] + y * way[1] + z * way[2];
      if (far > farthest[at + w]!) [farthest[at + w], which[at + w]] = [far, v];
    }
  }
  const kept: [v: number, bone: number][] = [];
  for (let b = 0; b < n; b++) for (const v of new Set(which.subarray(b * WAYS.length, (b + 1) * WAYS.length))) if (v >= 0) kept.push([v, b]);
  return { at: Float32Array.from(kept.flatMap(([v]) => [pos[v * 3]!, pos[v * 3 + 1]!, pos[v * 3 + 2]!])), bones: Uint8Array.from(kept, ([, b]) => b) };
}

/** Those of the points that `is` says. */
export function skinWhere(skin: Skin, is: (i: number) => boolean): Skin {
  const kept = [...skin.bones.keys()].filter(is);
  return { at: Float32Array.from(kept.flatMap((i) => [...skin.at.subarray(i * 3, i * 3 + 3)])), bones: Uint8Array.from(kept, (i) => skin.bones[i]!) };
}

const point = { x: 0, y: 0, z: 0 };
const rest: [number, number, number] = [0, 0, 0];

/** Where the points of a skin are by its bones' matrices (render/models/modelPose.ts), as ends of no width. */
export function skinNow(skin: Skin, matrices: Float32Array): Float32Array {
  const ends = new Float32Array(skin.bones.length * 4);
  for (let i = 0; i < skin.bones.length; i++) {
    for (let k = 0; k < 3; k++) rest[k] = skin.at[i * 3 + k]!;
    pointOn(matrices, 0, skin.bones[i]!, rest, point);
    ends[i * 4] = point.x;
    ends[i * 4 + 1] = point.y;
    ends[i * 4 + 2] = point.z;
  }
  return ends;
}

/** The two ends of each of these capsules (seven numbers each: render/models/modelParts.ts), but for those that `is` leaves out. */
export function capsuleEnds(capsules: Float32Array, is: (i: number) => boolean = () => true): Float32Array {
  const ends: number[] = [];
  for (let i = 0; i < capsules.length; i += 7) if (is(i / 7)) for (const o of [i, i + 3]) ends.push(capsules[o]!, capsules[o + 1]!, capsules[o + 2]!, capsules[i + 6]!);
  return Float32Array.from(ends);
}
