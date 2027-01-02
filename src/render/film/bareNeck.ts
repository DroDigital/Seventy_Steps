/**
 * A neck with nothing round it (2027-01-02, asked for: "the new models skins look plasticky", "hyper-realistic"): the world's people have a collar, a scarf or a beard there and no neck behind it, so whoever
 * goes down the stair in a nightshirt (shirtWorn.ts) had a head that hung over its band. All that is under the jaw is cut off along a clean line, and a whole neck comes out from under it and goes down into
 * the shirt: as their own skin is coloured, bending from the shoulders to the head, its two long muscles and its throat on it. Metres, in a figure's own frame. Render only.
 */

import * as THREE from 'three';
import type { FigureSkin } from '../figureSkin';
import { withPoints } from './finer';
import { skinSpot } from './nape';
import { hold } from './yoke';

type Line = readonly (readonly [z: number, y: number])[];
/** What of a head is under this line, from behind it to before it, is no longer its own: by whose it is. */
const JAWS: Readonly<Record<string, Line>> = {
  gilman: [[-0.12, 1.665], [-0.03, 1.652], [0.03, 1.625], [0.085, 1.592], [0.13, 1.585]],
  zamacona: [[-0.12, 1.673], [-0.06, 1.66], [-0.02, 1.645], [0.03, 1.62], [0.06, 1.583], [0.12, 1.572]],
  carter: [[-0.12, 1.665], [-0.02, 1.65], [0.03, 1.622], [0.075, 1.597], [0.12, 1.59]],
  willett: [[-0.12, 1.655], [-0.03, 1.645], [0.005, 1.612], [0.035, 1.565], [0.068, 1.52], [0.12, 1.505]], // (his beard is his own)
};
/** The neck, from within the head down into the shirt: metres up, half as broad and half as deep as it is there, and where its middle is. */
const NECK = [
  [1.71, 0.046, 0.046, -0.02], [1.685, 0.053, 0.0545, -0.024], [1.655, 0.056, 0.058, -0.026], [1.6, 0.0575, 0.0585, -0.026], [1.57, 0.0595, 0.061, -0.025], [1.545, 0.0615, 0.0635, -0.0235], [1.52, 0.0605, 0.0625, -0.023],
  [1.47, 0.061, 0.063, -0.024], [1.43, 0.07, 0.062, -0.03],
] as const;
const ROWS = 30;
const ROUND = 48;
const TURNS = { from: 1.5, to: 1.65 } as const; // metres up: it goes with the trunk below, with the head above
const NAPE = { y: 1.76, z: 0.06 } as const; // under that, and behind, there is skin to take its colour from

const COLLAR = 0.02; // and what stands up behind this without going with the head is no skin at all

const mix = (a: number, b: number, k: number): number => a + (b - a) * k;
const bell = (x: number, wide: number): number => Math.exp(-((x / wide) ** 2));
const along = (rows: readonly (readonly number[])[], x: number, k: number): number => { // (each told by its first number, rising or falling)
  const up = rows[0][0] < rows[rows.length - 1][0];
  const i = rows.findIndex((r) => (up ? r[0] >= x : r[0] <= x));
  if (i <= 0) return i ? rows[rows.length - 1][k] : rows[0][k];
  return mix(rows[i - 1][k], rows[i][k], (x - rows[i - 1][0]) / (rows[i][0] - rows[i - 1][0]));
};

/** How far out of a plain round neck its skin is, `a` round it (0 before it), `y` up. */
function muscled(a: number, y: number): number {
  const off = Math.abs(a);
  const long = mix(0.3, 2.05, THREE.MathUtils.clamp((y - 1.47) / 0.19, 0, 1)); // where the muscle is that goes from behind an ear to the breastbone
  const here = THREE.MathUtils.smoothstep(y, 1.51, 1.55) * (1 - THREE.MathUtils.smoothstep(y, 1.63, 1.68)); // (under that a shirt's band stands about it)
  return here * (0.0036 * bell(off - long, 0.24) - 0.0026 * bell(off - long * 0.45, 0.3)) + 0.0052 * bell(a, 0.24) * bell(y - 1.55, 0.017) + 0.002 * bell(a, 0.3) * bell(y - 1.518, 0.012);
}

const known = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();

/** Somebody's head, and a bare neck under it, instead of all the skin they have in the world. */
export function throated(skin: FigureSkin, who: string): THREE.BufferGeometry {
  const g = skin.mesh.geometry;
  const was = known.get(g);
  if (was) return was;
  const [pos, uv, cloth] = ['position', 'uv', 'aCloth'].map((n) => g.getAttribute(n) as THREE.BufferAttribute);
  const line = JAWS[who] ?? JAWS.carter;
  const over = (v: number): number => pos.getY(v) - along(line, pos.getZ(v), 1);
  const ofHead = skin.names.map((n) => /^(head|hat|jaw)/.test(n));
  const [ids, weights] = [g.getAttribute('aSkinIndex'), g.getAttribute('aSkinWeight')];
  const goes = (v: number): number => [0, 1, 2, 3].reduce((sum, k) => sum + (ofHead[ids.getComponent(v, k)] ? weights.getComponent(v, k) : 0), 0);
  const one = (a: number, b: number): boolean => uv.getX(a) === uv.getX(b) && uv.getY(a) === uv.getY(b);

  // what is over the line stays, cut off along it
  const count = pos.count;
  const pairs: [a: number, b: number, share?: number][] = [];
  const ends = new Map<string, number>();
  const end = (a: number, b: number): number => {
    const [low, high] = a < b ? [a, b] : [b, a];
    const key = `${low} ${high}`;
    let n = ends.get(key);
    if (n === undefined) {
      ends.set(key, (n = count + pairs.length));
      const [x, y] = [over(low), over(high)];
      pairs.push([low, high, x / (x - y)]);
    }
    return n;
  };
  const kept: number[] = [];
  const index = g.index!.array;
  for (let i = 0; i < index.length; i += 3) {
    const face = [index[i], index[i + 1], index[i + 2]];
    if (one(face[0], face[1]) && one(face[1], face[2])) continue; // (what was let down into a collar: nape.ts)
    if (!face.some((v) => over(v) > 0)) continue;
    if (!face.some((v) => goes(v) > 0.05 || pos.getZ(v) > COLLAR)) continue; // (a collar that stands up behind it)
    const round: number[] = [];
    face.forEach((v, k) => {
      const next = face[(k + 1) % 3];
      if (over(v) > 0) round.push(v);
      if (over(v) > 0 !== over(next) > 0) round.push(end(v, next));
    });
    for (let k = 2; k < round.length; k++) kept.push(round[0], round[k - 1], round[k]);
  }

  // and the neck, begun as some corner of theirs that is nothing but skin
  const near = [...new Set(kept)].filter((v) => v < count && pos.getY(v) < NAPE.y && pos.getZ(v) < NAPE.z && (!cloth || cloth.getW(v) >= 1));
  const first = count + pairs.length;
  for (let n = 0; n < ROWS * ROUND; n++) pairs.push([near[0] ?? kept[0], near[0] ?? kept[0]]);
  const out = withPoints(g, pairs);
  const [p, nor, spot, tone] = ['position', 'normal', 'uv', 'color'].map((n) => out.getAttribute(n) as THREE.BufferAttribute);
  const skinned = skinSpot(skin, g, near);
  const [held, shares] = [out.getAttribute('aSkinIndex') as THREE.BufferAttribute, out.getAttribute('aSkinWeight') as THREE.BufferAttribute];
  const [head, torso] = ['head', 'torso'].map((n) => skin.names.indexOf(n));
  const [top, foot] = [NECK[0][0], NECK[NECK.length - 1][0]];
  const at = (row: number, turn: number): THREE.Vector3 => {
    const [y, a] = [mix(top, foot, row / (ROWS - 1)), (turn / ROUND) * 2 * Math.PI];
    const round = Math.atan2(Math.sin(a), Math.cos(a));
    const far = muscled(round, y);
    return new THREE.Vector3(Math.sin(a) * (along(NECK, y, 1) + far), y, Math.cos(a) * (along(NECK, y, 2) + far) + along(NECK, y, 3));
  };
  const laid = out.getAttribute('aCloth') as THREE.BufferAttribute | undefined;
  for (const v of new Set(kept)) { // (a chin that is in a scarf in the world goes with that there, and lies as it does)
    laid?.setW(v, 1);
    const its = [0, 1, 2, 3].map((k): [number, number] => [held.getComponent(v, k), shares.getComponent(v, k)]).filter(([joint, w]) => w > 0 && ofHead[joint]);
    const all = its.reduce((sum, [, w]) => sum + w, 0);
    hold(shares, held, v, all > 0.05 ? its.map(([joint, w]) => [joint, w / all]) : [[head, 1]]);
  }
  for (let row = 0; row < ROWS; row++) for (let turn = 0; turn < ROUND; turn++) {
    const v = first + row * ROUND + turn;
    const here = at(row, turn);
    const n = at(row, turn + 0.5).sub(at(row, turn - 0.5)).cross(at(row - 0.5, turn).sub(at(row + 0.5, turn))).normalize();
    p.setXYZ(v, here.x, here.y, here.z);
    nor.setXYZ(v, n.x, n.y, n.z);
    if (skinned) spot.setXY(v, ...skinned.uv);
    const under = 1 - 0.3 * bell(here.y - 1.62, 0.03) * Math.max(0, Math.cos((turn / ROUND) * 2 * Math.PI)) - 0.35 * (1 - THREE.MathUtils.smoothstep(here.y, 1.47, 1.52)); // (less light gets in under a jaw, and into a shirt)
    for (let k = 0; k < tone.itemSize; k++) tone.setComponent(v, k, under);
    const k = THREE.MathUtils.smoothstep(here.y, TURNS.from, TURNS.to);
    hold(shares, held, v, ([[head, k], [torso, 1 - k]] as [number, number][]).filter(([, w]) => w > 0));
    if (row) {
      const next = first + row * ROUND + ((turn + 1) % ROUND);
      kept.push(v, next, next - ROUND, v, next - ROUND, v - ROUND);
    }
  }
  const [hung, worn, far] = ['aHung', 'aWorn', 'aFar'].map((n) => out.getAttribute(n) as THREE.BufferAttribute | undefined);
  for (let v = first; v < p.count; v++) {
    hung?.setXYZ(v, p.getX(v), p.getY(v), p.getZ(v));
    worn?.setXY(v, 0, 0);
    far?.setX(v, 0);
  }
  out.setIndex(kept);
  [out.boundingSphere, out.boundingBox] = [g.boundingSphere, g.boundingBox];
  known.set(g, out);
  return out;
}
