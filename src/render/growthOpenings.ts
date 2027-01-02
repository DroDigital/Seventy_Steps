/**
 * Where the limbs of the Tall Man's way leave the investigator (docs/OUTSIDENESS.md 7.1; which limbs: growthSix.ts). Each frame, once he is
 * posed and his coat hung, `lead` reads where his joints and his cloth are and lays the first joints of a limb inside the sleeve, the collar,
 * the skirt or the open breast it leaves by, with the way it goes from there and what of him it lies against.
 * That is what makes it come out of him. No root is ever laid on a flat of cloth: it lies behind the cloth, thinner there, on the very
 * nodes and joints that carry the cloth, and is first seen at an edge. So it can neither slide on him nor stand off him.
 */

import * as THREE from 'three';
import type { Figure } from './figures';
import type { FigureSkin } from './figureSkin';
import type { CutLimb } from './growthLimbs';
import type { LimbFrame, LimbState } from './growthMotion';
import type { BodyName, GrownLimb, Opening } from './growthSix';

const [a, b, c, d] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
const [m, twist] = [new THREE.Matrix4(), new THREE.Matrix4()];
const Y = new THREE.Vector3(0, 1, 0);

/** A leg's, an arm's or his back's place, as a body a limb lies against: two ends and a radius at each. */
const BODIES: Readonly<Record<BodyName, (f: Figure, out: Float32Array, o: number) => void>> = {
  thighR: (f, out, o) => bone(f.legR, f.kneeR, 0.09, 0.07, out, o),
  thighL: (f, out, o) => bone(f.legL, f.kneeL, 0.09, 0.07, out, o),
  shinR: (f, out, o) => bone(f.kneeR, f.footR, 0.07, 0.06, out, o),
  shinL: (f, out, o) => bone(f.kneeL, f.footL, 0.07, 0.06, out, o),
  back: (f, out, o) => span(f.torso, [0.02, 0.0, 0.0], f.chest ?? f.torso, [0.03, 0.12, 0.0], 0.125, 0.125, out, o),
  shoulders: (f, out, o) => span(f.chest ?? f.torso, [-0.12, 0.15, -0.02], f.chest ?? f.torso, [0.15, 0.17, -0.015], 0.1, 0.075, out, o),
  brim: (f, out, o) => span(f.head, [-0.09, 0.2, 0.05], f.head, [0.07, 0.2, 0.05], 0.125, 0.125, out, o), // his hat's, as measured: it stands 0.22 above the joint of his head and 0.2 out from it
  armL: (f, out, o) => bone(f.armL, f.elbowL, 0.075, 0.06, out, o),
  foreL: (f, out, o) => bone(f.elbowL, f.handL, 0.06, 0.055, out, o),
  handL: (f, out, o) => span(f.handL, [0, 0, 0], f.handL, [0, -0.13, 0.01], 0.035, 0.045, out, o),
  belly: (f, out, o) => span(f.torso, [0, 0.02, 0.01], f.torso, [0, 0.24, 0.02], 0.135, 0.13, out, o),
  satchel: (f, out, o) => span(f.body, [-0.2, 0, 0.02], f.body, [-0.24, -0.2, -0.02], 0.09, 0.1, out, o),
  head: (f, out, o) => span(f.head, [0, 0.05, 0.02], f.head, [0, 0.16, 0.02], 0.11, 0.11, out, o),
  lantern: (f, out, o) => {
    const [top, flame] = [f.lantern ?? f.body, f.flame ?? f.lantern ?? f.body];
    a.setFromMatrixPosition(top.matrixWorld).toArray(out, o);
    out[o + 3] = 0.02;
    b.setFromMatrixPosition(flame.matrixWorld).toArray(out, o + 4);
    out[o + 7] = 0.12; // (its cage, and as near as anything of theirs cares to come to the light)
  },
};

function bone(from: THREE.Object3D, to: THREE.Object3D, r0: number, r1: number, out: Float32Array, o: number): void {
  a.setFromMatrixPosition(from.matrixWorld).toArray(out, o);
  b.setFromMatrixPosition(to.matrixWorld).toArray(out, o + 4);
  out[o + 3] = r0;
  out[o + 7] = r1;
}

function span(from: THREE.Object3D, p: readonly [number, number, number], to: THREE.Object3D, q: readonly [number, number, number], r0: number, r1: number, out: Float32Array, o: number): void {
  a.set(...p).applyMatrix4(from.matrixWorld).toArray(out, o);
  b.set(...q).applyMatrix4(to.matrixWorld).toArray(out, o + 4);
  out[o + 3] = r0;
  out[o + 7] = r1;
}

/** A limb as it is this frame, and what the opening it leaves by has to say of it. */
export interface Living {
  lamp: number; // 0..1: how far one of them has the lantern out on his left
  of: GrownLimb;
  cut: CutLimb;
  state: LimbState;
  frame: LimbFrame;
  sewn?: Stitch[]; // for one that hangs in the coat: where its hidden joints are on the cloth
  over?: Cloth; // ...and the cloth it lies behind
  tight: Float32Array; // how thick each joint of it is now for want of room, of what it would be: 1 but where the cloth lies close on him
  back: Float32Array; // which side of it is its back, where it begins: carried down it without a twist
}

/** The forearm's own frame as his sleeve is carried by it: his elbow's, with half of what his wrist is turned (playerHands.ts `sleeve`). */
function sleeveOf(f: Figure, out: THREE.Matrix4): THREE.Matrix4 {
  const q = f.handL.quaternion;
  const w = Math.hypot(q.y, q.w) || 1;
  let turn = 2 * Math.atan2(q.y / w, q.w / w);
  if (turn > Math.PI) turn -= 2 * Math.PI;
  if (turn < -Math.PI) turn += 2 * Math.PI;
  return out.multiplyMatrices(f.elbowL.matrixWorld, twist.makeRotationAxis(Y, turn / 2));
}

/** Where the cuff stands open: before the wrist, where the sleeve is a hand's breadth wider than the arm in it. In the sleeve's frame, metres. */
const CUFF = { deep: [0, -0.13, 0.042], mouth: [0, -0.272, 0.06], out: [0.5, -0.8, 0.2], aside: [0.12, -0.93, 0.35], under: { deep: [0.012, -0.13, 0.012], mouth: [0.03, -0.272, -0.002], out: [0.42, -0.9, -0.12] } } as const;
/** Below his left ear, where the collar stands four centimetres off the neck, and over its edge. In the frame of his ribs. */
const COLLAR = { deep: [0.05, 0.33, 0], mouth: [0.077, 0.462, -0.002], out: [0.8, 0.35, -0.4], aside: [0.3, 0.45, -0.8] } as const;
/** Of one that hangs in a skirt (where round him: its `seat`): how far in from the cloth its side is in the opening and further up, and how far above the edge its last hidden joint. Metres. */
export const HEM = { off: 0.006, deep: 0.036, short: 0.02 } as const;
/** Where his coat stands open, once it no longer shuts: from beside his ribs, out between its left edge and his shirt, over the belt. In the frame of his back, as he stands
 * in the bind; and kept from there as the coat about it is kept (`about`, metres): a blow turns his ribs a hand's breadth out of the frame of his back, and the coat goes with them. */
const BREAST = { deep: [0.04, 0.42, 0.02], mouth: [0.09, 0.375, 0.135], out: [0.7, -0.1, 0.7], about: 0.09 } as const;
/** The middle of his skirts, front to back, as he stands in the bind. */
const HIPS = 0.025;

/** A place behind a point of his coat, kept as that point is: `bind`, in the bind; and by each bone that carries it, where it is in that bone's own frame. `on`: the point of the cloth itself. */
export interface Stitch { bind: THREE.Vector3; bones: { of: THREE.Object3D; share: number; at: THREE.Vector3; on: THREE.Vector3 }[] }

/**
 * Places down the inside of a skirt of his, his left or his right, `up` metres above its edge and `deep` behind the cloth: each hangs on the bones of the point of the
 * coat it lies behind, in that point's own shares, so it goes wherever that point of the cloth goes. (The coat's nodes alone are not enough:
 * the cloth between them folds, and a limb laid by the nodes' own faces slid seven centimetres along it in a turn.)
 */
export function sewn(skin: FigureSkin, angle: number, up: readonly number[], deep: readonly number[], side: 'L' | 'R' = 'L'): Stitch[] {
  const g = skin.mesh.geometry;
  const [pos, index, weight] = ['position', 'aSkinIndex', 'aSkinWeight'].map((key) => g.attributes[key] as THREE.BufferAttribute);
  const cloth: number[] = [];
  let edge = Infinity;
  for (let v = 0; v < pos.count; v++) {
    if (!skin.names[index.getX(v)].startsWith('coat' + side)) continue;
    if (Math.abs(Math.atan2(pos.getX(v), HIPS - pos.getZ(v)) - angle) > 0.5) continue;
    cloth.push(v);
    edge = Math.min(edge, pos.getY(v));
  }
  const [x, z] = [Math.sin(angle), -Math.cos(angle)];
  return up.map((rise, i) => {
    let [best, least] = [cloth[0], Infinity];
    for (const v of cloth) {
      const [px, pz] = [pos.getX(v), pos.getZ(v) - HIPS];
      const far = Math.hypot(px * z - pz * x, pos.getY(v) - edge - rise) - 0.2 * (px * x + pz * z); // (of the coat's two faces, the outer)
      if (far < least) [best, least] = [v, far];
    }
    const out = Math.hypot(pos.getX(best), pos.getZ(best) - HIPS);
    const on = new THREE.Vector3(x * out, edge + rise, z * out + HIPS);
    const at = new THREE.Vector3(x * (out - deep[i]), edge + rise, z * (out - deep[i]) + HIPS);
    const bones: Stitch['bones'] = [];
    for (let k = 0; k < 4; k++) {
      const share = weight.getComponent(best, k);
      if (!share) continue;
      const bone = index.getComponent(best, k);
      bones.push({ of: skin.bones[bone], share, at: at.clone().applyMatrix4(skin.inverseBind[bone]), on: on.clone().applyMatrix4(skin.inverseBind[bone]) });
    }
    return { bind: at, bones };
  });
}

/** Of the one at his breast: its mouth, where it comes from, a place on its way out and one above it, all four hung on the bones that carry the coat about its mouth. */
function breasted(skin: FigureSkin): Stitch[] {
  const g = skin.mesh.geometry;
  const [pos, index, weight] = ['position', 'aSkinIndex', 'aSkinWeight'].map((key) => g.attributes[key] as THREE.BufferAttribute);
  const back = m.copy(skin.inverseBind[skin.names.indexOf('torso')]).invert();
  const { mouth, deep, out: way } = BREAST;
  const places = [mouth, deep, mouth.map((x, k) => x + 0.2 * way[k]), [mouth[0], mouth[1] + 0.2, mouth[2]]].map((p) => new THREE.Vector3().fromArray(p).applyMatrix4(back));
  const shares = new Map<number, number>();
  let all = 0;
  for (let v = 0; v < pos.count; v++) {
    const near = 1 - a.fromBufferAttribute(pos, v).distanceTo(places[0]) / BREAST.about;
    if (near <= 0) continue;
    all += near;
    for (let k = 0; k < 4; k++) shares.set(index.getComponent(v, k), (shares.get(index.getComponent(v, k)) ?? 0) + near * weight.getComponent(v, k));
  }
  return places.map((bind) => ({
    bind,
    bones: [...shares].filter(([, share]) => share > 0).map(([bone, share]) => {
      const at = bind.clone().applyMatrix4(skin.inverseBind[bone]);
      return { of: skin.bones[bone], share: share / all, at, on: at };
    }),
  }));
}

/** Where a stitch is now, in the world; or the point of the cloth before it. */
export function carried(stitch: Stitch, into: THREE.Vector3, cloth = false): THREE.Vector3 {
  into.set(0, 0, 0);
  for (const { of, share, at, on } of stitch.bones) into.addScaledVector(d.copy(cloth ? on : at).applyMatrix4(of.matrixWorld), share);
  return into;
}

/** Points of his coat, each as it stands in the bind (`at`) and as it is `now` in the world, with the bones that carry it. */
export interface Cloth { bones: readonly { of: THREE.Object3D; bind: THREE.Matrix4 }[]; carry: Float32Array; count: number; at: Float32Array; now: Float32Array; index: Uint8Array; share: Float32Array }

/** How near to the hidden flesh a point of the cloth must stand in the bind to be asked for, and how far apart those asked for are, metres. */
const OVER = { near: 0.07, apart: 0.011 } as const;

/** The points of a skirt of his that lie over the hidden length of a limb: both faces of it, thinned out evenly. `path`: where `sewn` puts that length in the bind. */
export function clothOver(skin: FigureSkin, path: readonly THREE.Vector3[], side: 'L' | 'R' = 'L'): Cloth {
  const g = skin.mesh.geometry;
  const [pos, index, weight] = ['position', 'aSkinIndex', 'aSkinWeight'].map((key) => g.attributes[key] as THREE.BufferAttribute);
  const at: number[] = [];
  const carriers: number[] = [];
  const own: number[] = [];
  const share: number[] = [];
  const line = new THREE.Line3();
  for (let v = 0; v < pos.count; v++) {
    if (!skin.names[index.getX(v)].startsWith('coat' + side)) continue;
    a.fromBufferAttribute(pos, v);
    let near = Infinity;
    for (let i = 1; i < path.length; i++) near = Math.min(near, line.set(path[i - 1], path[i]).closestPointToPoint(a, true, b).distanceTo(a));
    if (near > OVER.near) continue;
    let close = false;
    for (let k = 0; k < at.length && !close; k += 3) close = Math.hypot(at[k] - a.x, at[k + 1] - a.y, at[k + 2] - a.z) < OVER.apart;
    if (close) continue;
    at.push(a.x, a.y, a.z);
    for (let k = 0; k < 4; k++) {
      const [bone, w] = [index.getComponent(v, k), weight.getComponent(v, k)];
      if (w && !carriers.includes(bone)) carriers.push(bone);
      own.push(w ? carriers.indexOf(bone) : 0);
      share.push(w);
    }
  }
  return { bones: carriers.map((bone) => ({ of: skin.bones[bone], bind: skin.inverseBind[bone] })), carry: new Float32Array(carriers.length * 16), count: at.length / 3, at: new Float32Array(at), now: new Float32Array(at.length), index: new Uint8Array(own), share: new Float32Array(share) };
}

/** The flesh is not round, and its thickness is told as the mean of it: how much thicker it is at the most; how softly the cloth about it is asked for; how often it is looked at
 * in a frame; and from how far a push to how far it goes thin, and how thin (where a skirt is drawn over a bent knee there is no room behind it). `behind`: a point this far
 * behind the flesh is of another fold, and `most` is as far as it is ever pushed: or it came out on his other side. Metres. (2027-01-02: measured over four runs of every blow of his,
 * with the chance that shakes a struck man set otherwise in each: tests/playerGrowth.test.ts.) */
const KEPT = { thick: 1.5, soft: 0.045, looks: 3, behind: 0.05, most: 0.09, tight: [0.005, 0.035, 0.2] } as const;
const [inward, shove] = [new Float32Array(16 * 3), new Float32Array(16)];

/**
 * Keeps the hidden length of a limb behind the cloth that is over it. Its joints are a hand's breadth apart and each goes with the cloth before
 * it, but the skirt folds between them, and there the flesh stood out through the flat of it in every second stride. So each point of the
 * cloth over it that comes nearer than the flesh is thick pushes that length inward, toward his legs.
 */
function keepBehind(l: Living): void {
  const { path } = l.frame;
  const { hidden } = l.of.nature;
  const cloth = l.over!;
  const { carry } = cloth;
  cloth.bones.forEach(({ of, bind }, i) => m.multiplyMatrices(of.matrixWorld, bind).toArray(carry, i * 16));
  for (let i = 0; i <= hidden; i++) {
    carried(l.sewn![i], a, true);
    b.fromArray(path, i * 3).sub(a).normalize().toArray(inward, i * 3);
    l.tight[i] = 0;
  }
  for (let v = 0; v < cloth.count; v++) {
    const px = cloth.at[v * 3];
    const py = cloth.at[v * 3 + 1];
    const pz = cloth.at[v * 3 + 2];
    let x = 0;
    let y = 0;
    let z = 0;
    for (let k = v * 4; k < v * 4 + 4; k++) {
      const w = cloth.share[k];
      if (!w) continue;
      const e = cloth.index[k] * 16;
      x += w * (carry[e] * px + carry[e + 4] * py + carry[e + 8] * pz + carry[e + 12]);
      y += w * (carry[e + 1] * px + carry[e + 5] * py + carry[e + 9] * pz + carry[e + 13]);
      z += w * (carry[e + 2] * px + carry[e + 6] * py + carry[e + 10] * pz + carry[e + 14]);
    }
    cloth.now[v * 3] = x;
    cloth.now[v * 3 + 1] = y;
    cloth.now[v * 3 + 2] = z;
  }
  for (let look = 0; look < KEPT.looks; look++) {
    pressed(l, cloth);
    for (let i = 0; i < hidden; i++) { // (the last stays by the edge)
      const far = Math.min(shove[i], KEPT.most - l.tight[i]);
      l.tight[i] += far;
      for (let k = 0; k < 3; k++) path[i * 3 + k] += inward[i * 3 + k] * far;
    }
  }
  const [from, to, least] = KEPT.tight;
  for (let i = 0; i <= hidden; i++) l.tight[i] = 1 - (1 - least) * Math.min(1, Math.max(0, (l.tight[i] - from) / (to - from)));
}

/** How far each hidden joint of a limb must go inward, for the cloth as it is now, to have the flesh about it behind it: into `shove`. */
function pressed(l: Living, cloth: Cloth): void {
  const { path } = l.frame;
  const { hidden } = l.of.nature;
  const { now } = cloth;
  shove.fill(0);
  for (let i = 0; i < hidden; i++) {
    const o = i * 3;
    const n = o + 3;
    const px = path[o];
    const py = path[o + 1];
    const pz = path[o + 2];
    const dx = path[n] - px;
    const dy = path[n + 1] - py;
    const dz = path[n + 2] - pz;
    const long = dx * dx + dy * dy + dz * dz;
    const thick0 = KEPT.thick * l.cut.radius[i] * neckAt(l.of, i);
    const thick1 = KEPT.thick * l.cut.radius[i + 1] * neckAt(l.of, i + 1);
    const reach = Math.max(thick0, thick1) + KEPT.soft + KEPT.behind;
    for (let v = 0; v < cloth.count * 3; v += 3) {
      const x = now[v] - px;
      const y = now[v + 1] - py;
      const z = now[v + 2] - pz;
      const t = (x * dx + y * dy + z * dz) / long;
      if (t < (i ? 0 : -0.3) || t > 1) continue;
      const vx = x - dx * t;
      const vy = y - dy * t;
      const vz = z - dz * t;
      const away = vx * vx + vy * vy + vz * vz;
      if (away > reach * reach) continue;
      const outside = -(vx * (inward[o] + (inward[n] - inward[o]) * t) + vy * (inward[o + 1] + (inward[n + 1] - inward[o + 1]) * t) + vz * (inward[o + 2] + (inward[n + 2] - inward[o + 2]) * t)); // how far the cloth is outside the middle of it
      if (outside < -KEPT.behind) continue;
      const beside = Math.sqrt(Math.max(0, away - outside * outside));
      const thick = thick0 + (thick1 - thick0) * t;
      if (beside > thick + KEPT.soft) continue;
      const need = (thick + HEM.off * 0.5 - outside) * Math.min(1, (thick + KEPT.soft - beside) / KEPT.soft);
      if (need > shove[i]) shove[i] = need;
      if (need > shove[i + 1]) shove[i + 1] = need;
    }
  }
}

const OPENINGS: Readonly<Record<Opening, (f: Figure, l: Living) => boolean>> = {
  cuffL(f, l) {
    sleeveOf(f, m);
    const second = l.of.nature.curl < 0; // (the second of the two comes from the other side of the wrist)
    straight(l, m, second ? CUFF.under.deep : CUFF.deep, second ? CUFF.under.mouth : CUFF.mouth, second ? CUFF.under.out : between(CUFF.out, CUFF.aside, l.lamp));
    m.extractBasis(a, b, c);
    a.toArray(l.back);
    // it bows from his hand out past the lantern, away from its light and where the camera behind his right shoulder sees the whole of it, and turns its end up there
    // (once they carry the lantern out on that side, these two keep behind him, and out of its light)
    const off = 1 - 0.85 * l.lamp;
    out(f, (second ? 0.5 : 1.7 - 0.75 * l.lamp) * off, -0.85, (second ? -0.75 : -0.2 - 0.35 * l.lamp) - 0.5 * l.frame.haste, l.frame.hang);
    if (second) out(f, -0.5 * off, -0.55 + 0.25 * l.lamp, 0.75, l.frame.toward); // (its curl is the other way about: its end goes behind him and up, clear of the lantern at his hip, which it went round before)
    else out(f, 0.75 * off, 0.6 - 0.3 * l.lamp, -0.3 - 0.5 * l.lamp, l.frame.toward);
    return true;
  },
  collarL(f, l) {
    const ribs = (f.chest ?? f.torso).matrixWorld;
    // (once another has the lantern out on that side, it goes behind him and down his back, out of the light)
    straight(l, ribs, COLLAR.deep, COLLAR.mouth, between(COLLAR.out, COLLAR.aside, l.lamp));
    c.setFromMatrixColumn(ribs, 0).toArray(l.back);
    out(f, 0.22 - 0.4 * l.lamp, -1, -0.16 - 0.35 * l.lamp - 0.9 * l.frame.haste, l.frame.hang);
    out(f, 0.75 - 1.1 * l.lamp, 0.3, -0.7, l.frame.toward);
    return true;
  },
  hemL: (f, l) => skirted(f, l, [0.42, -0.8, -0.4], [0.8, 0.6, -0.35]),
  vent: (f, l) => skirted(f, l, [-0.5, -0.62, -0.62], [-0.85, 0.5, -0.1]),
  breast(f, l) {
    const { skin } = f;
    if (!skin) return false;
    l.sewn ??= breasted(skin);
    skin.grip?.();
    const [mouth, deep, on, over] = l.sewn;
    carried(mouth, a).toArray(l.frame.path, l.of.nature.hidden * 3);
    carried(deep, b).sub(a).normalize();
    for (let i = 0; i < l.of.nature.hidden; i++) c.copy(a).addScaledVector(b, (l.of.nature.hidden - i) * l.cut.step).toArray(l.frame.path, i * 3);
    carried(on, b).sub(a).normalize().toArray(l.frame.out);
    carried(over, b).sub(a).normalize().toArray(l.back);
    out(f, 0.8, -0.75, 0.35 - 0.7 * l.frame.haste, l.frame.hang);
    out(f, 0.9, 0.7, 0.1, l.frame.toward);
    return true;
  },
};

type Way = readonly [left: number, up: number, front: number];

/** One way, or another, or what lies between them: `k` of the second. */
const between = (one: Way, other: Way, k: number): Way => [one[0] + (other[0] - one[0]) * k, one[1] + (other[1] - one[1]) * k, one[2] + (other[2] - one[2]) * k];

/** One that hangs behind a skirt and comes out below its edge. */
function skirted(f: Figure, l: Living, hang: Way, toward: Way): boolean {
  const coat = f.skin?.coat;
  if (!coat?.live) return false;
  f.skin!.grip?.(); // (the coat's bones are laid from its nodes only as he is drawn, and that comes after this)
  const { path } = l.frame;
  const { hidden } = l.of.nature;
  const { angle, side } = l.of.seat!;
  l.sewn ??= sewn(f.skin!, angle, Array.from({ length: hidden + 1 }, (_, i) => HEM.short + (hidden - i) * l.cut.step), l.cut.radius.map((r, i) => (i < hidden ? HEM.deep : HEM.off) + r * neckAt(l.of, i)), side);
  l.over ??= clothOver(f.skin!, l.sewn.map((stitch) => stitch.bind), side);
  l.sewn.forEach((stitch, i) => carried(stitch, a).toArray(path, i * 3));
  keepBehind(l);
  carried(l.sewn[hidden], a, true).sub(b.fromArray(path, hidden * 3)).toArray(l.back);
  out(f, hang[0], hang[1], hang[2] - 0.6 * l.frame.haste, l.frame.hang);
  // (as the skirt lies there, but not wholly: a skirt is thrown about by his knees, and what hangs in it is heavier than it is)
  a.fromArray(path, hidden * 3).sub(b.fromArray(path, hidden * 3 - 3)).normalize().add(b.fromArray(l.frame.hang)).normalize().toArray(l.frame.out);
  out(f, ...toward, l.frame.toward);
  return true;
}

/** Lays what a limb is to follow this frame. False where the cloth it leaves by is not there: it cannot be shown. */
export function lead(f: Figure, l: Living): boolean {
  if (!OPENINGS[l.of.opening](f, l)) return false;
  l.of.against.forEach((name, i) => BODIES[name](f, l.frame.bodies, i * 8));
  return true;
}

/** A path straight through an opening, in the frame `of`: from `deep` on, its last joint in the `mouth`. */
function straight(l: Living, of: THREE.Matrix4, deep: readonly [number, number, number], mouth: readonly [number, number, number], way: readonly [number, number, number]): void {
  const { hidden } = l.of.nature;
  a.set(...mouth).applyMatrix4(of);
  b.set(...deep).applyMatrix4(of).sub(a).normalize();
  for (let i = 0; i <= hidden; i++) c.copy(a).addScaledVector(b, (hidden - i) * l.cut.step).toArray(l.frame.path, i * 3);
  a.set(...way).transformDirection(of).toArray(l.frame.out);
}

/** A way given by his left, up, and his front, into the world. */
export function out(f: Figure, left: number, up: number, front: number, into: Float32Array): void {
  const w = f.root.matrixWorld.elements;
  const flat = Math.hypot(w[8], w[10]) || 1;
  const [x, z] = [w[8] / flat, w[10] / flat]; // his front, level
  a.set(left * z + front * x, up, -left * x + front * z).normalize().toArray(into);
}

/** How thick a limb is about joint `i`, of its own thickness: drawn in where the cloth has it. */
export function neckAt(of: GrownLimb, i: number): number {
  const [inside, opening, past] = of.neck;
  const { hidden } = of.nature;
  if (i < hidden) return inside;
  const k = Math.min(1, (i - hidden) / past);
  return opening + (1 - opening) * k * k * (3 - 2 * k);
}
