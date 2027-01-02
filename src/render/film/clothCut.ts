/**
 * How what somebody wears in a film is cut into nets of points (2026-12-27; clothNet.ts): a sleeve is a tube from a hand's breadth under the shoulder, where the coat holds it, to its
 * mouth at the wrist, as wide everywhere as it was made round the arm that hung in it. The outline is taken from the skin itself, evened until only the tube is left; what the skin has
 * over that, a crease or a facet, it keeps as it is carried (clothNet.ts `bind`). Render only.
 */

import * as THREE from 'three';
import { boundTo } from '../figureModels';
import type { Figure } from '../figures';
import type { NetShape } from './clothNet';

export type Side = 'R' | 'L';

/** A piece of what somebody wears. */
export interface Net extends NetShape {
  readonly name: string;
  /** Its points where it hangs as it was cut, in the figure's own frame. */
  readonly rest: Float32Array;
  /** The joint each point is told from: which of the figure's `names`. */
  readonly joint: Uint16Array;
  /** The joints that would carry each if it were skin, four to a point, and their shares: so its top goes, and all of it where nothing better is known. */
  readonly ids: Uint16Array;
  readonly weights: Float32Array;
  /** How much of each row is held by what it is sewn to: 1 at its top. */
  readonly held: Float32Array;
}

/** A sleeve's rows and columns: some 12 mm between two of either. */
const SLEEVE = { cols: 36, rows: 39, top: 0.2 }; // (`top`: metres over the elbow, where the arm comes free of the coat on everybody the films have)
const HELD = [1, 0.5, 0.2, 0.07, 0.02]; // from its top down
const RAYS = 64;
const EVEN = { along: 0.026, rounds: [1, 1, 0.85, 0.4] }; // metres its outline is evened over, and what is left of each of its waves round the arm
const FIST = 0.055; // metres over the wrist: under that the sleeves of the world's people were drawn in about a fist

/** Which corners of a skin's form are of a sleeve, and where each is in the elbow's own frame: `y` up the arm, `z` out of the crook, `x` to the side. */
export function sleeveOfSkin(f: Figure, g: THREE.BufferGeometry, side: Side, share = 0.5): { is(v: number): boolean; at(v: number, out: THREE.Vector3): THREE.Vector3 } {
  const skin = f.skin!;
  const into = skin.inverseBind[skin.names.indexOf('elbow' + side)];
  const of = boundTo(f, (name) => /^(elbow|fore|arm|upper|hand|palm)/.test(name) && new RegExp(`${side}(~\\d)?$`).test(name))(g);
  const pos = g.getAttribute('position') as THREE.BufferAttribute;
  return { is: (v) => of(v) > share, at: (v, out) => out.fromBufferAttribute(pos, v).applyMatrix4(into) };
}

/** How far a wrist is under the elbow. */
const foreOf = (f: Figure, side: Side): number => {
  const skin = f.skin!;
  return -new THREE.Vector3().setFromMatrixPosition(skin.inverseBind[skin.names.indexOf('hand' + side)].clone().invert()).applyMatrix4(skin.inverseBind[skin.names.indexOf('elbow' + side)]).y;
};

/** The outline of a sleeve at some heights: its middle, and how far it is from that every way round. */
function outlines(faces: Float32Array, heights: readonly number[], out: 1 | -1): { x: number; z: number; far: Float64Array }[] {
  return heights.map((h) => {
    const cuts: number[] = []; // the faces, cut through at that height
    for (let i = 0; i < faces.length; i += 9) {
      const ends: number[] = [];
      for (let k = 0; k < 3; k++) {
        const [a, b] = [i + k * 3, i + ((k + 1) % 3) * 3];
        if (faces[a + 1] < h === faces[b + 1] < h) continue;
        const part = (h - faces[a + 1]) / (faces[b + 1] - faces[a + 1]);
        ends.push(faces[a] + (faces[b] - faces[a]) * part, faces[a + 2] + (faces[b + 2] - faces[a + 2]) * part);
      }
      if (ends.length === 4) cuts.push(...ends);
    }
    const span = [9, -9, 9, -9];
    for (let i = 0; i < cuts.length; i += 2) {
      span[0] = Math.min(span[0], cuts[i]);
      span[1] = Math.max(span[1], cuts[i]);
      span[2] = Math.min(span[2], cuts[i + 1]);
      span[3] = Math.max(span[3], cuts[i + 1]);
    }
    const [x, z] = [(span[0] + span[1]) / 2, (span[2] + span[3]) / 2];
    const far = new Float64Array(RAYS);
    for (let i = 0; i < RAYS; i++) {
      const [c, s] = [out * Math.cos((i / RAYS) * 2 * Math.PI), Math.sin((i / RAYS) * 2 * Math.PI)];
      for (let j = 0; j < cuts.length; j += 4) {
        const [ax, az, bx, bz] = [cuts[j] - x, cuts[j + 1] - z, cuts[j + 2] - x, cuts[j + 3] - z];
        const [sa, sb] = [az * c - ax * s, bz * c - bx * s];
        if (sa < 0 === sb < 0) continue;
        const part = sa / (sa - sb);
        far[i] = Math.max(far[i], (ax + (bx - ax) * part) * c + (az + (bz - az) * part) * s);
      }
    }
    for (let i = 0; i < RAYS; i++) { // (a tear is bridged)
      if (far[i]) continue;
      let [l, r] = [1, 1];
      while (l < RAYS && !far[(i - l + RAYS) % RAYS]) l++;
      while (r < RAYS && !far[(i + r) % RAYS]) r++;
      far[i] = (far[(i - l + RAYS) % RAYS] * r + far[(i + r) % RAYS] * l) / (l + r);
    }
    return { x, z, far };
  });
}

/** Such an outline as a few round waves: how far it is from its middle, the first of them, and each wave's two shares. */
const waves = (far: Float64Array): number[] =>
  EVEN.rounds.flatMap((left, n) => {
    let [c, s] = [0, 0];
    far.forEach((x, i) => {
      c += (x * Math.cos((n * i * 2 * Math.PI) / RAYS) * (n ? 2 : 1)) / RAYS;
      s += (x * Math.sin((n * i * 2 * Math.PI) / RAYS) * 2) / RAYS;
    });
    return [c * left, n ? s * left : 0];
  });

const known = new Map<string, Net>();
/** The net of a sleeve of the body `who` has, down to `mouth` metres over the wrist. Everybody of that body shares it. */
export function sleeveNet(f: Figure, who: string, side: Side, mouth: number): Net {
  const key = `${who}:${side}:${mouth}`;
  let net = known.get(key);
  if (!net) known.set(key, (net = cutSleeve(f, side, mouth)));
  return net;
}

function cutSleeve(f: Figure, side: Side, mouth: number): Net {
  const skin = f.skin!;
  const g = skin.mesh.geometry;
  const { is, at } = sleeveOfSkin(f, g, side);
  const [index, p] = [g.index!.array, new THREE.Vector3()];
  const faces: number[] = [];
  for (let i = 0; i < index.length; i += 3) {
    if (!is(index[i]) || !is(index[i + 1]) || !is(index[i + 2])) continue;
    for (let k = 0; k < 3; k++) faces.push(...at(index[i + k], p).toArray());
  }
  const [low, out] = [mouth - foreOf(f, side), side === 'R' ? -1 : 1] as const;
  const { cols, rows, top } = SLEEVE;
  const heights = Array.from({ length: rows }, (_, r) => low + ((top - low) * r) / (rows - 1));
  const fist = endsInFist(f) ? FIST - foreOf(f, side) : low;
  const found = outlines(Float32Array.from(faces), heights.map((h) => Math.max(h, fist)), out);
  const told = found.map(({ x, z, far }) => [x, z, ...waves(far)]);
  const step = heights[1] - heights[0];
  const even = told.map((_, r) => {
    const sum = told[0].map(() => 0);
    let all = 0;
    told.forEach((row, q) => {
      const w = Math.exp(-0.5 * (((q - r) * step) / EVEN.along) ** 2);
      all += w;
      row.forEach((v, i) => (sum[i] += v * w));
    });
    return sum.map((v) => v / all);
  });
  const rest = new Float32Array(rows * cols * 3);
  const joint = new Uint16Array(rows * cols);
  const back = skin.inverseBind[skin.names.indexOf('elbow' + side)].clone().invert();
  const [upper, fore] = ['arm', 'elbow'].map((n) => skin.names.indexOf(n + side));
  even.forEach(([x, z, ...turns], r) => {
    for (let c = 0; c < cols; c++) {
      const a = (c / cols) * 2 * Math.PI;
      const far = EVEN.rounds.reduce((sum, _, n) => sum + turns[n * 2] * Math.cos(n * a) + turns[n * 2 + 1] * Math.sin(n * a), 0);
      p.set(x + out * Math.cos(a) * far, heights[r], z + Math.sin(a) * far).applyMatrix4(back).toArray(rest, (r * cols + c) * 3);
      joint[r * cols + c] = heights[r] >= 0 ? upper : fore;
    }
  });
  const shape: NetShape = { cols, rows, closed: true };
  const held = Float32Array.from({ length: rows }, (_, r) => HELD[rows - 1 - r] ?? 0);
  return { ...shape, name: `sleeve${side}`, rest, joint, held, ...carriedBy(g, rest, is) };
}

/** Whether a body is one of the world's people's, whose sleeves were closed about a fist, and not the investigator's own. */
const endsInFist = (f: Figure): boolean => f.skin!.names.includes('forearmRollR');

const ABOUT = 0.03; // metres round a point its skin is asked in
/** What would carry each point of a net if it were skin: the joints of the corners round it, the nearer the more. */
function carriedBy(g: THREE.BufferGeometry, rest: Float32Array, is: (v: number) => boolean): Pick<Net, 'ids' | 'weights'> {
  const [pos, bones, share] = ['position', 'aSkinIndex', 'aSkinWeight'].map((n) => g.getAttribute(n));
  const its = [...new Set(g.index!.array as Iterable<number>)].filter(is);
  if (!its.length) throw new Error('a sleeve is cut before it is taken off');
  const count = rest.length / 3;
  const [ids, weights] = [new Uint16Array(count * 4), new Float32Array(count * 4)];
  for (let n = 0; n < count; n++) {
    const sums = new Map<number, number>();
    for (let about = ABOUT; !sums.size; about *= 2)
      for (const v of its) {
        const far = (pos.getX(v) - rest[n * 3]) ** 2 + (pos.getY(v) - rest[n * 3 + 1]) ** 2 + (pos.getZ(v) - rest[n * 3 + 2]) ** 2;
        if (far > 4 * about * about) continue;
        const w = Math.exp(-far / (about * about));
        for (let k = 0; k < 4; k++) {
          const [bone, part] = [bones.getComponent(v, k), share.getComponent(v, k)];
          if (part > 0) sums.set(bone, (sums.get(bone) ?? 0) + part * w);
        }
      }
    const most = [...sums].sort((a, b) => b[1] - a[1]).slice(0, 4);
    const all = most.reduce((sum, [, w]) => sum + w, 0);
    most.forEach(([bone, w], k) => {
      ids[n * 4 + k] = bone;
      weights[n * 4 + k] = w / all;
    });
  }
  return { ids, weights };
}
