/**
 * A blanket over somebody in bed, as cloth (2026-12-27; tools/film_lay.page.js, src/render/film/blanket.ts): it is let fall on them from above, slides until it lies, and is tucked in at the foot; from then on it
 * goes where they take it. It lies on the mattress and on the pillow's edge, and hangs over the bed's sides. It is reckoned in the world, and told in the bed's own frame.
 */

import * as THREE from 'three';
import { BLANKET, flat } from '../../../src/render/film/blanket';
import { MATTRESS } from '../../../src/render/film/furnish';
import { bonesNow } from '../../../src/render/figureBones';
import { skinInto } from '../../../src/render/figureSkinMath';
import { bodyOf, trunkOf } from './body.js';
import { limb, planes, rubbing, stands } from './meets';
import { createCloth, STUFFS } from './solver';

const HZ = 60;
const STEPS = 12;
const WORN = 0.012; // metres of what they wear, between them and it
const [SLIPS, RUBS] = [0.2, 0.3]; // on an arm that comes out from under it, and on the rest of them
const WARM = { slides: 70, lies: 80 }; // ticks: it slides on whatever it falls on, and then it rubs
const HEAD = { half: [0.08, 0.1], from: 0.11, to: 0.2, over: 0.012 }; // one that it is drawn up over (2027-01-02, a child's): half its breadths, across and from front to back, where its two ends have their middles over the neck, and how much hair there is on it, metres
const FOOT = { ankle: [0.045, 0.05], toe: [0.034, 0.042], long: 0.17 }; // half its breadths, up and across, and how far the toes are from the ankle, metres
const BED = { ...MATTRESS, high: MATTRESS.top - MATTRESS.low, end: 0.976, rail: [0.46, 0.4, 0.02], pillow: [0.335, -0.67, 0.215] }; // as ironBed (furnish.ts) has it
const NEAR = 0.05;

/** What a bed is to its blanket, in its own frame: how far off each of its things a place is, and the way out of it. */
const things = [
  (x, y, z, into) => { // the mattress, its edges round
    const [hx, hy, hz] = [BED.wide - BED.round, BED.high / 2 - BED.round, BED.long - BED.round];
    const [px, py, pz] = [x, y - BED.top + BED.high / 2, z];
    const [qx, qy, qz] = [Math.abs(px) - hx, Math.abs(py) - hy, Math.abs(pz) - hz];
    const [ox, oy, oz] = [Math.max(0, qx), Math.max(0, qy), Math.max(0, qz)];
    const out = Math.hypot(ox, oy, oz);
    if (out > 1e-9) [into[0], into[1], into[2]] = [(ox / out) * Math.sign(px), (oy / out) * Math.sign(py), (oz / out) * Math.sign(pz)];
    else [into[0], into[1], into[2]] = [0, 1, 0];
    return out > 1e-9 ? out - BED.round : Math.max(qx, qy, qz) - BED.round;
  },
  (x, y, z, into) => { // the rail along each side of it
    const [rx, ry, r] = BED.rail;
    const [dx, dy] = [Math.abs(x) - rx, y - ry];
    const d = Math.hypot(dx, dy) || 1e-9;
    [into[0], into[1], into[2]] = [(dx / d) * Math.sign(x), dy / d, 0];
    return d - r;
  },
  (x, y, z, into) => { // the bars at its foot: what is tucked in stays before them
    [into[0], into[1], into[2]] = [0, 0, -1];
    return BED.end - z;
  },
  (x, y, z, into) => { // the pillow, a low hill
    const [w, mid, d] = BED.pillow;
    const high = (a, b) => (Math.abs(a) >= w || Math.abs(b - mid) >= d ? 0 : 0.552 + 0.115 * Math.sqrt(Math.max(0, (1 - (a / w) ** 6) * (1 - ((b - mid) / d) ** 6))));
    const h = high(x, z);
    if (!h) return 1;
    const [sx, sz] = [(high(x + 0.004, z) - h) / 0.004, (high(x, z + 0.004) - h) / 0.004].map((k) => Math.max(-3, Math.min(3, k)));
    const steep = Math.hypot(1, sx, sz);
    [into[0], into[1], into[2]] = [-sx / steep, 1 / steep, -sz / steep];
    return (y - h) / steep;
  },
];

/** `bed`: its holder, on which `blanket` (src/render/film/blanket.ts) said who is in it; `a`: whoever that is. */
export function covering(bed, a) {
  const { size, seed, lower } = bed.userData.blanket;
  const { cols, rows, wide } = BLANKET;
  const [long, head] = [BLANKET.long - lower, BLANKET.head + lower]; // (as it is folded back in this scene)
  const s = STUFFS.blanket;
  const count = cols * rows;
  const cloth = createCloth(count, s.air);
  cloth.apart = 0.02; // (less than from one of its points to the next: it lies on itself, and does not go through)
  const [across, down] = [wide / (cols - 1), long / (rows - 1)];
  const slant = Math.hypot(across, down);
  const at = (i, j) => j * cols + i;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const n = at(i, j);
    const edge = (i === 0 || i === cols - 1 ? 0.5 : 1) * (j === 0 || j === rows - 1 ? 0.5 : 1);
    cloth.light[n] = 1 / (s.weight * across * down * edge);
    if (i < cols - 1) cloth.thread(n, n + 1, across, s.gives);
    if (j < rows - 1) cloth.thread(n, n + cols, down, s.gives);
    if (i < cols - 1 && j < rows - 1) {
      cloth.thread(n, n + cols + 1, slant, s.slants);
      cloth.thread(n + 1, n + cols, slant, s.slants);
    }
    const twice = j < 10 ? 3 : 1; // (its upper end has the sheet turned down over it)
    if (i > 0 && i < cols - 1) cloth.bend(n - 1, n, n + 1, (twice * s.stiff * Math.sqrt(across * down)) / across ** 3);
    if (j > 0 && j < rows - 1) cloth.bend(n - cols, n, n + cols, (twice * s.stiff * Math.sqrt(across * down)) / down ** 3);
  }

  bed.updateWorldMatrix(true, false);
  const m = bed.matrixWorld.elements;
  const [ex, ez, from] = [[m[0], m[2]], [m[8], m[10]], [m[12], m[13], m[14]]]; // (it stands level: only turned)
  const world = (x, y, z) => [from[0] + ex[0] * x + ez[0] * z, from[1] + y, from[2] + ex[1] * x + ez[1] * z];
  const own = (x, y, z) => [(x - from[0]) * ex[0] + (z - from[2]) * ex[1], y - from[1], (x - from[0]) * ez[0] + (z - from[2]) * ez[1]];
  const bedding = things.map((off) => stands((x, y, z, into) => {
    const far = off(...own(x, y, z), into);
    [into[0], into[2]] = [ex[0] * into[0] + ez[0] * into[2], ex[1] * into[0] + ez[1] * into[2]];
    return far;
  }, s.thick, s.rubs));

  const { skin } = a.f;
  let bones = bonesNow(skin);
  const thick = s.thick + WORN;
  const body = bodyOf(skin, () => bones, { thick, slips: SLIPS, rubs: RUBS });
  const grown = skin.mesh.matrixWorld.getMaxScaleOnAxis();
  const feet = ['R', 'L'].map((side) => ({ side, it: limb(FOOT.ankle.map((x) => x * grown), FOOT.toe.map((x) => x * grown), thick, RUBS) }));
  const face = lower < 0 ? limb(HEAD.half.map((x) => x * grown), HEAD.half.map((x) => x * grown), thick + HEAD.over, SLIPS) : null;
  const v = new THREE.Vector3();
  const t3 = new Float64Array(3);
  const step = () => {
    bones = bonesNow(skin);
    body.follow();
    if (face) {
      const j = skin.names.indexOf('head');
      const rest = v.setFromMatrixPosition(skin.inverseBind[j].clone().invert()).toArray();
      const spot = (dx, dy, dz) => {
        skinInto(bones, [j], [1, 0, 0, 0], 0, rest[0] + dx, rest[1] + dy, rest[2] + dz, t3, 0);
        return new THREE.Vector3().fromArray(t3).applyMatrix4(skin.mesh.matrixWorld);
      };
      const [nape, crown] = [spot(0, HEAD.from, 0.012), spot(0, HEAD.to, 0.012)];
      const [X, Z] = [spot(0.1, HEAD.from, 0.012), spot(0, HEAD.from, 0.112)].map((p) => p.sub(nape).normalize().toArray());
      face.to({ a: nape.toArray(), b: crown.toArray(), ax: X, az: Z, bx: X, bz: Z });
    }
    for (const { side, it } of feet) {
      const j = skin.names.indexOf(`foot${side}`);
      const rest = v.setFromMatrixPosition(skin.inverseBind[j].clone().invert()).toArray();
      const spot = (dx, dy, dz) => {
        skinInto(bones, [j], [1, 0, 0, 0], 0, rest[0] + dx, rest[1] + dy, rest[2] + dz, t3, 0);
        return new THREE.Vector3().fromArray(t3).applyMatrix4(skin.mesh.matrixWorld);
      };
      const [ankle, toe, beside] = [spot(0, 0, 0), spot(0, -0.045, FOOT.long), spot(0.1, 0, 0)];
      const line = toe.clone().sub(ankle).normalize();
      const X = beside.sub(ankle).addScaledVector(line, -beside.dot(line)).normalize();
      const Y = new THREE.Vector3().crossVectors(line, X);
      it.to({ a: ankle.toArray(), b: toe.toArray(), ax: Y.toArray(), az: X.toArray(), bx: Y.toArray(), bz: X.toArray() });
    }
  };
  const trunk = planes(count, RUBS);
  const limbs = [...body.arms, ...body.legs].flatMap((l) => l.its).concat(feet.map((f) => f.it), face ?? []).map((l) => ({ step: l.step, push: l.push, near: l.near, only: [] }));
  const way = [0, 0, 0];
  const { who } = a.place.userData.actor;
  const tick = () => {
    step();
    const inside = trunkOf(who, skin, bones);
    for (const l of limbs) l.only = [];
    for (let i = 0; i < count; i++) {
      const o = i * 3;
      const deep = inside(cloth.p[o], cloth.p[o + 1], cloth.p[o + 2], way) + thick;
      if (deep > -0.03) trunk.set(i, way[0], way[1], way[2], deep, cloth.p);
      else trunk.none(i);
      for (const l of limbs) if (l.near(cloth.p, i, NEAR)) l.only.push(i);
    }
    cloth.frame(1 / HZ, STEPS, [trunk, ...limbs, ...bedding]);
  };
  const rest = flat(lower);
  return {
    /** Lets it fall on them as they lie now. */
    fall() {
      body.anew();
      for (const { it } of feet) it.anew();
      face?.anew();
      cloth.anew();
      const high = BED.top + 0.24 + 0.12 * size;
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        const [x, along] = [((i / (cols - 1)) - 0.5) * wide * 0.975, (j / (rows - 1)) * long * 0.985];
        const past = Math.max(0, head + along - 0.94);
        const loose = 0.016 * Math.sin(x * 5.1 + along * 3.3 + seed * 1.7) + 0.012 * Math.sin(along * 8.7 - x * 4.1 + seed * 2.9) + 0.007 * Math.sin(x * 17 + along * 13 + seed);
        const p = world(x + 0.01 * Math.sin(along * 4 + seed), high - past + loose, head + along - past);
        cloth.p.set(p, at(i, j) * 3);
      }
      cloth.q.set(cloth.p);
      cloth.v.fill(0);
      const start = own(...cloth.p.subarray(0, 3))[2];
      for (let n = 0; n < WARM.slides + WARM.lies; n++) {
        rubbing.share = n < WARM.slides ? 0.25 : 1;
        for (let i = 0; i < cols; i++) { // its upper edge stays by their chin, and what is over goes in at the foot
          const o = i * 3;
          const [x, y] = own(cloth.p[o], cloth.p[o + 1], cloth.p[o + 2]);
          cloth.hold(i, ...world(x, y, start), n < WARM.slides + WARM.lies / 2 ? 0.3 : 0);
        }
        tick();
      }
      rubbing.share = 1;
      for (let i = 0; i < count; i++) {
        const [x, y, z] = own(cloth.p[i * 3], cloth.p[i * 3 + 1], cloth.p[i * 3 + 2]);
        if (z > BED.long - 0.02 && y < BED.top - 0.03) cloth.hold(i, ...world(x, y, z), 1);
      }
    },
    /** A sixtieth of a second on. */
    on: tick,
    /** How it lies: how far each point is from where it is while it lies flat, in the bed's frame. */
    lies() {
      const key = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) key.set(own(cloth.p[i * 3], cloth.p[i * 3 + 1], cloth.p[i * 3 + 2]).map((x, e) => x - rest[i * 3 + e]), i * 3);
      return key;
    },
    cloth,
  };
}
