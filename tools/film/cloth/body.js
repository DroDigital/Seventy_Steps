/**
 * Who is in the cloth (2026-12-27; tools/film_lay.page.js): somebody's arms, legs and trunk as cloth meets them (meets.ts), each where it is now. An arm is as thick as an arm in its shirt; what a coat hangs over
 * is the trunk that was measured under it (trunks.json, by nets.py), which bends where they do: the hips go with the one joint, the ribs with the other.
 */

import * as THREE from 'three';
import { skinInto } from '../../../src/render/figureSkinMath';
import trunks from './trunks.json';
import { limb, MOST } from './meets';

/** Half the breadths of an arm in its shirt, through the palm's way and across it: at the wrist, the elbow and up to the shoulder, which is round and slight at its top; and of a hand. */
export const THICK = { wrist: [0.031, 0.037], elbow: [0.048, 0.051], upper: [0.055, 0.057], top: [0.041, 0.043], palm: [0.024, 0.04] };
const ROUNDED = 0.09; // metres under the shoulder's joint that the arm is as thick as it is
/** A shoulder between the two: from beside the neck's foot, metres from the spine, up, and before it, out to the arm's joint and a little behind that; and half its breadths there, up and from back to front. */
const YOKE = { from: [0.13, 1.475, -0.028], in: [0.055, 0.05], to: [0, -0.002, -0.018], at: [0.034, 0.044] };
const LEG = { hip: [0.085, 0.085], knee: [0.066, 0.066], foot: [0.052, 0.052] };
const UNDER = 0.008; // metres from the coat as it was modelled to what it hangs over
const WAIST = [0.9, 1.0]; // metres up: the hips end over the one, the ribs begin at the other
const GIRDLE = { up: [1.2, 1.42], out: [0.1, 0.23] }; // metres up, and from the spine: from the one to the other a trunk goes with the shoulder there, which comes forward with an arm that reaches

const across = (way, along) => way.addScaledVector(along, -way.dot(along)).normalize();

/**
 * `skin`: a figure's; `bones`: gives where its joints are now; `thick`: half of how thick the cloth is; `slips`: how it rubs on the arm in it, and `rubs` on the rest. `form`: how thick their arms, their legs and
 * their shoulders are, if they have less on than the others (gown.js `BARE`).
 */
export function bodyOf(skin, bones, { thick, slips, rubs, form = { arm: THICK, leg: LEG, yoke: YOKE } }) {
  const { arm: ARM, leg: LIMB, yoke: SHOULDER } = form;
  const { mesh, names } = skin;
  const of = (name) => names.indexOf(name);
  const size = mesh.matrixWorld.getMaxScaleOnAxis();
  const restOf = (name) => new THREE.Vector3().setFromMatrixPosition(skin.inverseBind[of(name)].clone().invert());
  const one = [1, 0, 0, 0];
  const t3 = new Float64Array(3);
  const v = new THREE.Vector3();
  /** A place at rest as joint `j` has it now, in the world. */
  const carry = (j, p) => {
    skinInto(bones(), [j], one, 0, p.x, p.y, p.z, t3, 0);
    return v.fromArray(t3).applyMatrix4(mesh.matrixWorld).toArray();
  };
  const joint = new THREE.Quaternion();
  const turned = (j, way) => new THREE.Vector3().copy(way).applyQuaternion(joint.fromArray(bones(), j * 8)).transformDirection(mesh.matrixWorld);
  const big = (k) => k.map((x) => x * size);
  const pairAt = (j, x, line) => {
    const X = across(turned(j, x), line);
    return [X.toArray(), new THREE.Vector3().crossVectors(line, X).toArray()];
  };
  const lineOf = (a, b) => new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();

  const arms = ['R', 'L'].map((side) => {
    const [S, E, W] = [restOf(`arm${side}`), restOf(`elbow${side}`), restOf(`hand${side}`)];
    const [arm, elbow, hand] = [of(`arm${side}`), of(`elbow${side}`), of(`hand${side}`)];
    const up = E.clone().sub(W).normalize();
    const palm = new THREE.Vector3().crossVectors(up, across(new THREE.Vector3(0, 0, 1), up));
    const high = S.clone().sub(E).normalize();
    const sideUp = new THREE.Vector3().crossVectors(high, across(new THREE.Vector3(0, 0, 1), high));
    const knuckles = W.clone().addScaledVector(up, -0.075);
    const under = S.clone().addScaledVector(high, -ROUNDED);
    const [neck, tip] = [new THREE.Vector3(...SHOULDER.from), S.clone().add(new THREE.Vector3(...SHOULDER.to))];
    neck.x *= Math.sign(S.x);
    const [torso, above] = [of('torso'), new THREE.Vector3(0, 1, 0)];
    const its = [
      limb(big(ARM.wrist), big(ARM.elbow), thick, slips),
      limb(big(ARM.elbow), big(ARM.upper), thick, slips),
      limb(big(ARM.upper), big(ARM.top), thick, slips),
      limb(big(ARM.palm), big(ARM.wrist), thick, slips),
      limb(big(SHOULDER.in), big(SHOULDER.at), thick, rubs, MOST),
    ];
    return {
      its,
      wrist: null, // ...and where those are now
      elbow: null,
      follow() {
        const [w, e, u, sh, k] = [carry(elbow, W), carry(elbow, E), carry(arm, under), carry(arm, S), carry(hand, knuckles)];
        [this.wrist, this.elbow] = [w, e];
        const [wx, wz] = pairAt(hand, palm, lineOf(w, e));
        const [ex, ez] = pairAt(elbow, palm, lineOf(w, e));
        its[0].to({ a: w, b: e, ax: wx, az: wz, bx: ex, bz: ez });
        const [ux, uz] = pairAt(arm, sideUp, lineOf(e, sh));
        its[1].to({ a: e, b: u, ax: ux, az: uz, bx: ux, bz: uz });
        its[2].to({ a: u, b: sh, ax: ux, az: uz, bx: ux, bz: uz });
        const [hx, hz] = pairAt(hand, palm, lineOf(k, w));
        its[3].to({ a: k, b: w, ax: hx, az: hz, bx: hx, bz: hz });
        const [n, t] = [carry(torso, neck), carry(arm, tip)];
        const [nx, nz] = pairAt(torso, above, lineOf(n, t));
        its[4].to({ a: n, b: t, ax: nx, az: nz, bx: nx, bz: nz });
      },
    };
  });
  const legs = ['R', 'L'].map((side) => {
    const [H, K, F] = [restOf(`leg${side}`), restOf(`knee${side}`), restOf(`foot${side}`)];
    const [leg, knee] = [of(`leg${side}`), of(`knee${side}`)];
    const beside = new THREE.Vector3().crossVectors(K.clone().sub(H).normalize(), new THREE.Vector3(0, 0, 1));
    const its = [limb(big(LIMB.hip), big(LIMB.knee), thick, rubs, MOST), limb(big(LIMB.knee), big(LIMB.foot), thick, rubs, MOST)];
    const calf = LIMB.calf?.map(({ at, r }) => ({ at: F.clone().add(new THREE.Vector3(...at)), r }));
    if (calf) its.push(limb(big(calf[0].r), big(calf[1].r), thick, rubs, MOST));
    return {
      its,
      follow() {
        const [h, k, f] = [carry(leg, H), carry(leg, K), carry(knee, F)];
        for (const [it, j, a, b] of [[its[0], leg, h, k], [its[1], knee, k, f]]) {
          const [x, z] = pairAt(j, beside, lineOf(a, b));
          it.to({ a, b, ax: x, az: z, bx: x, bz: z });
        }
        if (calf) {
          const [a, b] = calf.map(({ at }) => carry(knee, at));
          const [x, z] = pairAt(knee, beside, lineOf(a, b));
          its[2].to({ a, b, ax: x, az: z, bx: x, bz: z });
        }
      },
    };
  });
  return { arms, legs, size, follow: () => [...arms, ...legs].forEach((l) => l.follow()), anew: () => [...arms, ...legs].forEach((l) => l.its.forEach((it) => it.anew())) };
}

/** What `who` has under their coat (or, if it is no name, what that says): asked, for a place in the world, how deep in it that is (less than nothing: how far off), with the way out of it in `into`. To be asked for anew when they have moved. */
export function trunkOf(who, skin, bones) {
  const { z, low, step, far } = typeof who === 'string' ? trunks[who] : who;
  const [rows, ways] = [far.length, far[0].length];
  const r = Float64Array.from(far.flat(), (x) => x / 1000 - UNDER);
  const { mesh, names } = skin;
  const back = mesh.matrixWorld.clone().invert();
  const size = mesh.matrixWorld.getMaxScaleOnAxis();
  const parts = [['torso', WAIST[0], 9], ['body', -9, WAIST[1]]].map(([name, from, to]) => {
    const o = names.indexOf(name) * 8;
    return { q: new THREE.Quaternion().fromArray(bones, o), t: new THREE.Vector3().fromArray(bones, o + 4), from, to };
  });
  for (const part of parts) part.un = part.q.clone().conjugate();
  /** How far each shoulder has gone from where it was at rest, in the ribs' own frame. */
  const gone = ['R', 'L'].map((side) => {
    const [ribs, i] = [parts[0], names.indexOf(`arm${side}`)];
    const at = new THREE.Vector3().setFromMatrixPosition(skin.inverseBind[i].clone().invert());
    const now = at.clone().applyQuaternion(new THREE.Quaternion().fromArray(bones, i * 8)).add(new THREE.Vector3().fromArray(bones, i * 8 + 4));
    return now.sub(ribs.t).applyQuaternion(ribs.un).sub(at);
  });
  const rise = (x, [a, b]) => {
    const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return k * k * (3 - 2 * k);
  };
  const [p, n, best] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  return (px, py, pz, into) => {
    let most = -1;
    for (const { q, un, t, from, to } of parts) {
      p.set(px, py, pz).applyMatrix4(back).sub(t).applyQuaternion(un);
      if (from === WAIST[0]) p.addScaledVector(gone[p.x < 0 ? 0 : 1], -rise(p.y, GIRDLE.up) * rise(Math.abs(p.x), GIRDLE.out));
      const row = (p.y - low) / step;
      if (p.y < from || p.y > to || row < 0 || row >= rows - 1.001) continue;
      const [x, dz] = [p.x, p.z - z];
      const out = Math.hypot(x, dz);
      if (out > 0.5 || out < 1e-4) continue;
      const turn = (((Math.atan2(x, dz) / (2 * Math.PI)) % 1) + 1) % 1 * ways - 0.5;
      const [i, w] = [Math.floor(row), Math.floor(turn)];
      const [ki, kw] = [row - i, turn - w];
      const [w0, w1] = [(w + ways) % ways, (w + 1) % ways];
      const [a, b, c, d] = [r[i * ways + w0], r[i * ways + w1], r[(i + 1) * ways + w0], r[(i + 1) * ways + w1]];
      const here = (a * (1 - kw) + b * kw) * (1 - ki) + (c * (1 - kw) + d * kw) * ki;
      const [round, up] = [(((b - a) * (1 - ki) + (d - c) * ki) * ways) / (2 * Math.PI) / out, ((c - a) * (1 - kw) + (d - b) * kw) / step];
      const steep = Math.sqrt(1 + round * round + up * up);
      const deep = (here - out) / steep;
      if (deep <= most) continue;
      most = deep;
      n.set((x / out - (round * dz) / out) / steep, -up / steep, (dz / out + (round * x) / out) / steep);
      best.copy(n).applyQuaternion(q);
    }
    if (most > -1) best.transformDirection(mesh.matrixWorld).toArray(into);
    return most * size;
  };
}
