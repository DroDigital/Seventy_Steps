/**
 * The stance the world's people were modelled in (2026-12-27, asked for: "weird bulge and unnatural shoulder bending and texture stretching"): a tailor's dummy with its arms held out. For the
 * world they were bound with their arms hanging, which blew up a coat's shoulders like bolsters and crumpled what is under them; and an arm that was raised again was bent out of that. For a
 * film they rest as they were made: every bend begins where the coat lies smooth, and what is cut out of it (clothNet.ts) is cut from there. Render only.
 */

import * as THREE from 'three';
import type { Figure } from '../figures';
import { madeShares } from '../figureSwing';
import { withPoints } from './finer';

/** How far from hanging the arms were, when they were modelled. */
export const OUT = (42 * Math.PI) / 180;
const LIMB = /^(arm|elbow|fore|hand|palm|thumb|index|middle|ring|little)\w*?([RL])\d*(?:~(\d))?$/;

/** Where a place of an arm that is held out is while it hangs, both in the figure's own frame. */
export function hanging(f: Figure, side: 'R' | 'L', p: THREE.Vector3): THREE.Vector3 {
  const { names, inverseBind } = f.skin!;
  const at = new THREE.Vector3().setFromMatrixPosition(inverseBind[names.indexOf('arm' + side)].clone().invert());
  return p.sub(at).applyAxisAngle(new THREE.Vector3(0, 0, 1), side === 'R' ? OUT : -OUT).add(at);
}

/** Has a figure's joints rest with the arms out: what binds its skin to them, and what is made at its shoulders. Gives how each was turned for it. */
export function jointsOut(f: Figure): (THREE.Matrix4 | null)[] {
  const skin = f.skin!;
  const back = new THREE.Vector3(0, 0, 1);
  const moves = skin.names.map((name) => {
    const [, , side, made] = LIMB.exec(name) ?? [];
    if (!side) return null;
    const turn = new THREE.Quaternion().setFromAxisAngle(back, (side === 'R' ? -1 : 1) * OUT * (made ? madeShares()[Number(made) - 1] : 1));
    const at = new THREE.Vector3().setFromMatrixPosition(skin.inverseBind[skin.names.indexOf('arm' + side)].clone().invert());
    return new THREE.Matrix4().makeRotationFromQuaternion(turn).setPosition(at.clone().sub(at.clone().applyQuaternion(turn)));
  });
  skin.names.forEach((name, j) => {
    if (moves[j] && !name.includes('~')) skin.inverseBind[j].multiply(moves[j].clone().invert());
  });
  for (const j of skin.blends) if (j.made && moves[j.childIndex]) j.line = new THREE.Vector3(...j.line).transformDirection(moves[j.childIndex]!).toArray();
  return moves;
}

/**
 * Has a figure rest with its arms out, whatever its joints are at: they, and its skin's corners. Gives the form it had, with the same corners; where each
 * was then goes with it (`aHung`): what cloth is woven of runs down its sleeves.
 */
export function armsOut(f: Figure): THREE.BufferGeometry {
  const skin = f.skin!;
  const hung = skin.mesh.geometry;
  const moves = jointsOut(f);
  const out = hung.clone();
  out.setAttribute('aHung', hung.getAttribute('position'));
  const [pos, nor, ids, weights] = ['position', 'normal', 'aSkinIndex', 'aSkinWeight'].map((n) => out.getAttribute(n) as THREE.BufferAttribute);
  const [p, n, q, place, way] = Array.from({ length: 5 }, () => new THREE.Vector3());
  for (let v = 0; v < pos.count; v++) {
    p.fromBufferAttribute(pos, v);
    n.fromBufferAttribute(nor, v);
    place.set(0, 0, 0);
    way.set(0, 0, 0);
    let all = 0;
    for (let k = 0; k < 4; k++) {
      const share = weights.getComponent(v, k);
      if (!share) continue;
      const m = moves[ids.getComponent(v, k)];
      all += share;
      place.addScaledVector(m ? q.copy(p).applyMatrix4(m) : p, share);
      way.addScaledVector(m ? q.copy(n).transformDirection(m) : n, share);
    }
    if (!all) continue;
    pos.setXYZ(v, place.x / all, place.y / all, place.z / all);
    way.normalize();
    nor.setXYZ(v, way.x, way.y, way.z);
  }
  skin.mesh.geometry = out;
  return hung;
}

/**
 * Sets a coat's sleeves in (asked for: "the texture is stretched"): each is woven for itself, its threads run down it, and the body's go straight up and down; and they meet in a seam round the armhole. As `aHung`
 * came, the weave of the one ran over into the other, and was drawn out there to three times its length.
 */
export function setIn(f: Figure, g: THREE.BufferGeometry): THREE.BufferGeometry {
  const { names } = f.skin!;
  const [pos, ids, weights] = ['position', 'aSkinIndex', 'aSkinWeight'].map((n) => g.getAttribute(n));
  const limb = names.map((name) => LIMB.exec(name)?.[2] ?? '');
  const p = new THREE.Vector3();
  /** The sleeve a corner is of, if it is. */
  const sleeve = Array.from({ length: pos.count }, (_, v): '' | 'R' | 'L' => {
    const share = { R: 0, L: 0 };
    for (let k = 0; k < 4; k++) {
      const side = limb[ids.getComponent(v, k)] as '' | 'R' | 'L';
      if (side) share[side] += weights.getComponent(v, k);
    }
    return share.R > 0.5 ? 'R' : share.L > 0.5 ? 'L' : '';
  });
  const index = Array.from(g.index!.array as Iterable<number>);
  const [other, twice] = [new Map<string, number>(), [] as [v: number, side: '' | 'R' | 'L'][]];
  for (let i = 0; i < index.length; i += 3) {
    const its = [sleeve[index[i]], sleeve[index[i + 1]], sleeve[index[i + 2]]];
    if (its[0] === its[1] && its[1] === its[2]) continue;
    const side = its[0] === its[1] || its[0] === its[2] ? its[0] : its[1];
    for (let k = i; k < i + 3; k++) {
      if (sleeve[index[k]] === side) continue;
      const key = `${index[k]} ${side}`;
      if (!other.has(key)) {
        other.set(key, pos.count + twice.length);
        twice.push([index[k], side]);
      }
      index[k] = other.get(key)!;
    }
  }
  const out = withPoints(g, twice.map(([v]) => [v, v]));
  out.setIndex(index);
  const [at, hung] = [out.getAttribute('position'), out.getAttribute('aHung')];
  const all = [...sleeve, ...twice.map(([, side]) => side)];
  all.forEach((side, v) => {
    p.fromBufferAttribute(at, v);
    if (side) hanging(f, side, p);
    hung.setXYZ(v, p.x, p.y, p.z);
  });
  [out.boundingSphere, out.boundingBox] = [g.boundingSphere, g.boundingBox];
  return out;
}
