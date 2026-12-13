/**
 * The Ancient Ones' place built ("Through the Gates of the Silver Key", IV and V; 2026-12-12; world/places/ancients.ts stands these): the
 * "cloaked, ill-defined Shapes" that sit the hexagonal pedestals, each "surmounted by" a "tall, uncertainly coloured mitre" and grasping
 * "long sceptres whose carven heads bodied forth a grotesque and archaic mystery", seeming to nod "in sleep" until the rite begins; the
 * Guide's "quasi-sphere" of "obscurely iridescent metal" that pulses with a light of no assignable colour; and the Ultimate Gate, a titan
 * arch with the great hand carved over it and in its opening a dark that is no colour at all. What moves: each Shape's head and mitre,
 * nodding slowly and never together; the sphere, turning and riding the air; broken rings of pale light turning in the Gate's dark.
 * Each in its own frame, feet at the origin, its front toward +z. Render only.
 */

import * as THREE from 'three';
import { tileUv, tint, worldUv } from '../meshKit';
import { moving, type Move } from '../motion';
import { mixRgb, scaleRgb, type Rgb } from '../palette';
import { roughen } from '../propKit';
import type { Piece } from '../propShapes';
import { merged, rnd, signs, tube, type V3 } from './placesDKit';
import type { ShapeFn } from './types';

const CLOAK: Rgb = [0.46, 0.45, 0.5]; // "some neutral-coloured fabric"
const PALE: Rgb = [0.8, 0.82, 0.88]; // the precinct's stone
const VOID: Rgb = [0.012, 0.012, 0.018]; // the Gate's dark
const SCEPTRE: Rgb = [0.52, 0.5, 0.46];
/** The mitres' colours: no one of them, but drifting from one to the next up the mitre and about it ("uncertainly coloured"). */
const O = { x: 0, z: 0 };
const MITRE: readonly Rgb[] = [[0.58, 0.54, 0.7], [0.46, 0.62, 0.64], [0.72, 0.66, 0.5], [0.64, 0.5, 0.56]];

/** Paints a geometry's points by `f` of each point. */
function paint(g: THREE.BufferGeometry, f: (x: number, y: number, z: number) => Rgb): THREE.BufferGeometry {
  const pos = g.getAttribute('position');
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) col.set(f(pos.getX(i), pos.getY(i), pos.getZ(i)), i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

/** A pointed leaf of a mitre, `w` wide at its foot and `h` high, `t` thick, in the plane z = 0 (both faces drawn). */
function mitreLeaf(w: number, h: number, t: number): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0);
  s.lineTo(w / 2, 0);
  s.quadraticCurveTo(w * 0.62, h * 0.55, 0, h);
  s.quadraticCurveTo(-w * 0.62, h * 0.55, -w / 2, 0);
  return worldUv(new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false, curveSegments: 8 }).translate(0, 0, -t / 2), O, 0.6);
}

/**
 * A cloaked Shape, seated: a robe that pools on its pedestal in folds, sleeves, a hood with nothing to be made out in it, the tall mitre;
 * at its right hand a long sceptre standing on the pedestal, its head a knot of carven horns about a stone that holds a little light.
 * Its head and mitre nod. `p.w` its half breadth, `p.h` its height to the mitre's point.
 */
export const shape: ShapeFn = (p) => {
  const [W, H] = [p.w, p.h];
  const seed = p.seed;
  const cloak = p.set?.tint ? mixRgb(CLOAK, p.set.tint, 0.4) : CLOAK;
  const shoulder = H * 0.52;
  // the robe: a bell from the pedestal to the shoulders, deeper before (the knees under it), folded more toward its foot
  const prof: [number, number][] = [[W * 0.98, 0], [W * 0.95, H * 0.05], [W * 0.86, H * 0.14], [W * 0.74, H * 0.26], [W * 0.62, H * 0.38], [W * 0.56, H * 0.46], [W * 0.5, shoulder], [W * 0.3, H * 0.555], [W * 0.17, H * 0.57]];
  const robe = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 28);
  const rp = robe.getAttribute('position');
  for (let i = 0; i < rp.count; i++) {
    const [x, y, z] = [rp.getX(i), rp.getY(i), rp.getZ(i)];
    const a = Math.atan2(z, x);
    const low = 1 - Math.min(1, y / shoulder);
    const fold = 1 + (0.07 * Math.sin(a * 9 + seed) + 0.04 * Math.sin(a * 5 - seed * 0.7)) * (0.3 + low);
    const knee = z > 0 ? 1 + 0.3 * Math.max(0, 1 - Math.abs(y / H - 0.2) * 5) : 1;
    rp.setXYZ(i, x * fold, y, z * fold * knee);
  }
  robe.computeVertexNormals();
  paint(tileUv(robe, W * 4, H), (_x, y) => scaleRgb(cloak, 0.62 + 0.38 * Math.min(1, y / shoulder))); // (darker in its folds at the foot)

  // the sleeves: the right drawn forward to the sceptre, the left laid along the lap
  const [sx, sz] = [W * 0.92, W * 0.62]; // where the sceptre stands
  const grip = H * 0.36;
  const sleeves = [
    tube([[W * 0.44, shoulder - 0.1, 0], [W * 0.66, shoulder - H * 0.1, W * 0.18], [W * 0.82, grip + 0.15, sz * 0.7], [sx - 0.12, grip, sz]], [W * 0.2, W * 0.19, W * 0.2, W * 0.24], 8, scaleRgb(cloak, 0.92)),
    tube([[-W * 0.44, shoulder - 0.1, 0], [-W * 0.62, shoulder - H * 0.12, W * 0.12], [-W * 0.48, H * 0.27, W * 0.62], [-W * 0.12, H * 0.24, W * 0.84]], [W * 0.2, W * 0.19, W * 0.21, W * 0.25], 8, scaleRgb(cloak, 0.88)),
  ];
  const hand = tint(tileUv(roughen(new THREE.SphereGeometry(W * 0.13, 8, 6).scale(1, 1.3, 1), 0.02, seed).translate(sx - 0.04, grip, sz + 0.02), 1, 1), [0.66, 0.64, 0.6]); // (a pale knot of fingers: nothing more is made out)

  // the sceptre: a shaft from the pedestal to over the mitre's point, bands on it, and its carven head
  const top = H * 1.18;
  const rod: THREE.BufferGeometry[] = [tint(tileUv(new THREE.CylinderGeometry(0.05, 0.08, top, 7).translate(sx, top / 2, sz), 0.3, top), SCEPTRE)];
  for (const t of [0.08, 0.36, 0.62, 0.9]) rod.push(tint(tileUv(new THREE.CylinderGeometry(0.1, 0.1, 0.12, 7).translate(sx, top * t, sz), 0.3, 0.2), scaleRgb(SCEPTRE, 1.25)));
  const knot: THREE.BufferGeometry[] = [tint(tileUv(roughen(new THREE.IcosahedronGeometry(0.26, 1), 0.06, seed + 3).translate(sx, top + 0.18, sz), 1, 1), scaleRgb(SCEPTRE, 0.9))];
  const horns = 3 + (seed % 3);
  for (let k = 0; k < horns; k++) { // horns or arms that curl out of the knot and back, each its own way
    const a = (k / horns) * Math.PI * 2 + seed;
    const [cx, cz] = [Math.cos(a), Math.sin(a)];
    const r = 0.5 + 0.25 * rnd(seed, k);
    knot.push(tube([[sx + cx * 0.15, top + 0.22, sz + cz * 0.15], [sx + cx * r, top + 0.5, sz + cz * r], [sx + cx * r * 0.9, top + 0.95, sz + cz * r * 0.9], [sx + cx * r * 0.35, top + 1.05 + 0.2 * rnd(seed, k + 9), sz + cz * r * 0.35]], [0.07, 0.06, 0.045, 0.02], 5, scaleRgb(SCEPTRE, 1.05)));
  }
  const gem = tint(new THREE.IcosahedronGeometry(0.12, 1).translate(sx, top + 0.62, sz), [0.8, 0.82, 0.9]);

  // the head: a hood fallen forward, a dark in it, the mitre over it in two leaves with a band at its foot; all of it nods
  const neck: V3 = [0, H * 0.56, -W * 0.04];
  const hy = H * 0.64;
  const hood = new THREE.SphereGeometry(1, 16, 12).scale(W * 0.34, H * 0.1, W * 0.36);
  const hp = hood.getAttribute('position');
  for (let i = 0; i < hp.count; i++) if (hp.getZ(i) > W * 0.1) hp.setZ(i, W * 0.1 + (hp.getZ(i) - W * 0.1) * 0.25); // (open to the front)
  hood.computeVertexNormals();
  const cowl = [tint(tileUv(hood, 2, 2), scaleRgb(cloak, 0.84)).translate(0, hy, W * 0.06)];
  const dark = [tint(new THREE.SphereGeometry(1, 12, 8).scale(W * 0.22, H * 0.07, W * 0.05).translate(0, hy - H * 0.01, W * 0.13), VOID)];
  const mh = H * 0.36;
  const my = hy + H * 0.05;
  const hue = (x: number, y: number, z: number): Rgb => {
    const t = ((y - my) / mh) * 2.2 + Math.atan2(z, x) * 0.5 + seed * 0.37;
    const i = ((Math.floor(t) % MITRE.length) + MITRE.length) % MITRE.length;
    return mixRgb(MITRE[i]!, MITRE[(i + 1) % MITRE.length]!, t - Math.floor(t));
  };
  const mitre = [
    paint(mitreLeaf(W * 0.62, mh, 0.07).rotateX(-0.09).translate(0, my, W * 0.05), hue),
    paint(mitreLeaf(W * 0.62, mh * 0.94, 0.07).rotateX(0.09).translate(0, my, -W * 0.1), hue),
    paint(tileUv(new THREE.CylinderGeometry(W * 0.33, W * 0.35, H * 0.04, 14).scale(1, 1, 0.62).translate(0, my + H * 0.015, -W * 0.02), 2, 0.2), hue),
  ];
  const band = [tint(tileUv(new THREE.TorusGeometry(W * 0.34, 0.035, 5, 20).rotateX(Math.PI / 2).scale(1, 1, 0.62).translate(0, my + H * 0.035, -W * 0.02), 2, 1), [0.62, 0.56, 0.4])];
  for (const e of [-1, 1]) band.push(tube([[e * W * 0.12, my + 0.02, -W * 0.2], [e * W * 0.16, my - H * 0.12, -W * 0.32], [e * W * 0.18, my - H * 0.2, -W * 0.36]], [0.05, 0.045, 0.03], 4, scaleRgb(cloak, 0.7))); // the lappets behind
  const nod: Move = { pivot: neck, axis: [1, 0, 0.25 * (rnd(seed, 40) - 0.5)], swing: 0.06 + 0.03 * rnd(seed, 41), rate: 0.16 + 0.1 * rnd(seed, 42), phase: seed * 2.3 };
  return [
    { mat: 'cloth', geo: merged([robe, ...sleeves]) },
    { mat: 'bone', geo: hand },
    { mat: 'metal', geo: merged([...rod, ...knot]) },
    { mat: 'glow', geo: gem },
    { mat: 'cloth', geo: moving(merged([...cowl, ...dark, ...band.slice(1)]), nod) },
    { mat: 'cloth', geo: moving(merged([...mitre, band[0]!]), nod) },
  ];
};

/**
 * The quasi-sphere: a globe not quite round, of a metal whose colour slides as it turns, seams of pale light about it; it turns slowly
 * and rides the air. `p.h` across. It is stood aloft by its place.
 */
export const sphere: ShapeFn = (p) => {
  const r = p.h / 2;
  const g = new THREE.IcosahedronGeometry(r, 4);
  const pos = g.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const v = new THREE.Vector3().fromBufferAttribute(pos, i).normalize();
    const k = 1 + 0.06 * Math.sin(v.x * 3.1 + p.seed) * Math.cos(v.y * 2.3) + 0.04 * Math.sin(v.z * 4.7 - v.y * 2); // (neither sphere nor anything else)
    pos.setXYZ(i, v.x * r * k, v.y * r * k, v.z * r * k);
  }
  g.computeVertexNormals();
  const nrm = g.getAttribute('normal');
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) { // obscurely iridescent: a dull metal whose tone drifts round the wheel with the face's turn
    const a = nrm.getX(i) * 2.6 + nrm.getY(i) * 3.4 + nrm.getZ(i) * 1.3;
    col.set([0.5 + 0.12 * Math.sin(a), 0.52 + 0.12 * Math.sin(a + 2.1), 0.54 + 0.12 * Math.sin(a + 4.2)], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const seams: THREE.BufferGeometry[] = [];
  for (const [k, [tx, tz]] of ([[0.3, 0.1], [1.2, 0.5], [-0.6, 1.4]] as const).entries()) seams.push(tint(tileUv(new THREE.TorusGeometry(r * (1.005 - k * 0.01), r * 0.018, 4, 48).rotateX(tx).rotateZ(tz), 1, 1), [0.78, 0.8, 0.84]));
  g.computeBoundingBox();
  const lift = -g.boundingBox!.min.y + 0.01;
  const turn: Move = { pivot: [0, lift, 0], axis: [0.25, 1, 0.15], spin: 0.12, bob: r * 0.12, bobRate: 0.5, phase: p.seed };
  return [
    { mat: 'metal', geo: moving(tileUv(g, 3, 3).translate(0, lift, 0), turn) },
    { mat: 'glow', geo: moving(merged(seams).translate(0, lift, 0), turn) },
    { mat: 'glow', light: 'sigil', at: [0, lift, 0], halo: r * 1.2, haloGain: 0.2 }, // (its pale light of no assignable colour on the pedestals about it)
  ];
};

/** A wedge of an arch: the ring between radii `ri` and `ro` from angle `a0` to `a1` (radians, 0 to the right, up positive), `d` deep, about z = 0. */
function voussoir(ri: number, ro: number, a0: number, a1: number, d: number, c: Rgb): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(Math.cos(a0) * ro, Math.sin(a0) * ro);
  s.absarc(0, 0, ro, a0, a1, false);
  s.lineTo(Math.cos(a1) * ri, Math.sin(a1) * ri);
  s.absarc(0, 0, ri, a1, a0, true);
  s.closePath();
  return tint(worldUv(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, -d / 2), O), c);
}

/** The great hand, open, its palm toward +z and its fingers up, `s` metres to its unit (about ten tall), flattened into a relief from z = 0. */
function greatHand(s: number, c: Rgb, seed: number): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = [tint(tileUv(roughen(new THREE.SphereGeometry(1, 14, 10).scale(1.9 * s, 2.2 * s, 0.7 * s), 0.03 * s, seed).translate(0, 2.6 * s, 0), 3, 3), c)]; // the palm
  out.push(tint(tileUv(new THREE.CylinderGeometry(1.2 * s, 1.35 * s, 2 * s, 12).scale(1, 1, 0.5).translate(0, 0.5 * s, -0.1 * s), 3, 2), scaleRgb(c, 0.92))); // the wrist, going down into the stone
  const fingers: [number, number, number][] = [[-1.35, 3.9, 0.82], [-0.45, 4.5, 1], [0.45, 4.4, 0.96], [1.3, 3.9, 0.78]]; // (x, root height, length share)
  for (const [k, [x, y, len]] of fingers.entries()) {
    const L = 4.4 * s * len;
    const lean = (x / 1.35) * 0.18 + (rnd(seed, k) - 0.5) * 0.06;
    const pts: V3[] = [0, 0.38, 0.7, 1].map((t) => [x * s + Math.sin(lean) * L * t, y * s + Math.cos(lean) * L * t, 0.2 * s * Math.sin(t * 2.6)]);
    out.push(tube(pts, [0.42 * s, 0.38 * s, 0.33 * s, 0.24 * s], 8, scaleRgb(c, 1 - k * 0.02)));
  }
  out.push(tube([[1.6 * s, 1.8 * s, 0], [2.6 * s, 2.6 * s, 0.2 * s], [3.3 * s, 3.6 * s, 0.25 * s], [3.6 * s, 4.4 * s, 0.1 * s]], [0.5 * s, 0.44 * s, 0.36 * s, 0.26 * s], 8, scaleRgb(c, 0.96))); // the thumb
  return out.map((g) => g.scale(1, 1, 0.5));
}

/**
 * The Ultimate Gate: a titan arch of pale stone on two piers of coursed blocks, an attic over it with the great hand carved on its face;
 * in its opening a dark that is no colour, in which broken rings of pale light turn. `p.w` its half breadth, `p.d` its half depth,
 * `p.h` its height.
 */
export const gate: ShapeFn = (p) => {
  const [W, D, H] = [p.w, p.d, p.h];
  const c = p.set?.tint ? mixRgb(PALE, p.set.tint, 0.5) : PALE;
  const pw = W * 0.26; // a pier's breadth
  const ri = W - pw; // the opening's half breadth
  const spring = H * 0.36; // where the arch springs
  const crown = spring + W; // its outer crown
  const stone: THREE.BufferGeometry[] = [];
  const carved: THREE.BufferGeometry[] = [];
  for (const e of [-1, 1]) {
    stone.push(tint(tileUv(new THREE.BoxGeometry(pw * 1.3, H * 0.04, D * 2.4).translate(e * (W - pw / 2), H * 0.02, 0), pw, D), scaleRgb(c, 0.7))); // a plinth
    const courses = 7;
    for (let k = 0; k < courses; k++) {
      const [y0, y1] = [H * 0.04 + ((spring - H * 0.04) * k) / courses, H * 0.04 + ((spring - H * 0.04) * (k + 1)) / courses];
      const inset = 1 - 0.015 * k;
      stone.push(tint(tileUv(new THREE.BoxGeometry(pw * inset, y1 - y0, D * 2 * inset).translate(e * (W - pw / 2) + e * (rnd(p.seed, k) - 0.5) * 0.15, (y0 + y1) / 2, 0), pw, y1 - y0), scaleRgb(c, 0.78 + 0.12 * ((k + (e > 0 ? 1 : 0)) % 2))));
      if (k % 2 === 1) carved.push(...signs(e * (W - pw / 2) - pw * 0.36, e * (W - pw / 2) + pw * 0.36, (y0 + y1) / 2, Math.min(1.4, pw * 0.16), p.seed + k * 11 + (e > 0 ? 70 : 0), scaleRgb(c, 0.5), 0.12).map((g) => g.translate(0, 0, D * inset)));
    }
    stone.push(tint(tileUv(new THREE.BoxGeometry(pw * 1.12, H * 0.03, D * 2.2).translate(e * (W - pw / 2), spring - H * 0.012, 0), pw, 1), scaleRgb(c, 0.94))); // the impost
  }
  const n = 15;
  for (let k = 0; k < n; k++) { // the voussoirs, the keystone the broadest
    const [a0, a1] = [Math.PI * (1 - k / n), Math.PI * (1 - (k + 1) / n)];
    const key = k === (n - 1) / 2;
    stone.push(voussoir(ri, W, a1, a0, D * (key ? 2.3 : 2), scaleRgb(c, key ? 1.02 : 0.84 + 0.08 * (k % 2))).translate(0, spring, 0));
  }
  // the attic over the arch, filling its shoulders, a cornice on it, and the great hand on its face
    const sh = new THREE.Shape();
  sh.moveTo(-W, 0);
  sh.absarc(0, 0, W - 0.02, Math.PI, 0, true);
  sh.lineTo(W, 0);
  sh.lineTo(W, H - spring);
  sh.lineTo(-W, H - spring);
  sh.closePath();
  stone.push(tint(worldUv(new THREE.ExtrudeGeometry(sh, { depth: D * 1.6, bevelEnabled: false, curveSegments: 16 }).translate(0, spring, -D * 0.8), O), scaleRgb(c, 0.72)));
  stone.push(tint(tileUv(new THREE.BoxGeometry(W * 2.2, H * 0.03, D * 2.3).translate(0, H - H * 0.015, 0), W, 1), scaleRgb(c, 0.9)));
  carved.push(...signs(-W * 0.9, W * 0.9, H - H * 0.06, H * 0.03, p.seed + 300, scaleRgb(c, 0.5), 0.14).map((g) => g.translate(0, 0, D * 0.8)));
  const hs = Math.min((H - crown) / 9.5, W / 8) * 1.05;
  const hand = greatHand(hs, scaleRgb(c, 1.12), p.seed).map((g) => g.translate(0, crown - hs * 1.2, D * 0.8 - 0.05));
  // the dark of the opening, set back in the arch, and its broken rings of light
  const op = new THREE.Shape();
  op.moveTo(-ri, H * 0.04);
  op.lineTo(ri, H * 0.04);
  op.lineTo(ri, spring);
  op.absarc(0, spring, ri, 0, Math.PI, false);
  op.closePath();
  const dark = tint(worldUv(new THREE.ExtrudeGeometry(op, { depth: 0.3, bevelEnabled: false, curveSegments: 20 }).translate(0, 0, -D * 0.55), O), VOID);
  const out: Piece[] = [
    { mat: 'slab', geo: merged([...stone, dark]) },
    { mat: 'dressing', geo: merged([...carved, ...hand]) },
  ];
  const mid: V3 = [0, spring * 0.86, -D * 0.2];
  out.push({ mat: 'glow', light: 'sigil', at: [0, spring * 0.5, D * 0.2], halo: 3, haloGain: 0.15 }); // (the opening's pale light on the threshold)
  for (let k = 0; k < 4; k++) {
    const r = ri * (0.3 + 0.17 * k);
    const arcs: THREE.BufferGeometry[] = [];
    const parts = 3 + k;
    for (let j = 0; j < parts; j++) arcs.push(tint(tileUv(new THREE.TorusGeometry(r, 0.09 + 0.03 * k, 4, 24, ((Math.PI * 2) / parts) * (0.45 + 0.3 * rnd(p.seed, k * 7 + j))).rotateZ((j / parts) * Math.PI * 2), 1, 1), scaleRgb([0.74, 0.76, 0.84], 0.7 + 0.1 * k)));
    out.push({ mat: 'glow', geo: moving(merged(arcs).translate(mid[0], mid[1], mid[2] - k * 0.12), { pivot: mid, axis: [0, 0, 1], spin: (k % 2 ? -1 : 1) * (0.05 + 0.03 * k), phase: k }) });
  }
  return out;
};

export const ANCIENTS: Readonly<Record<string, ShapeFn>> = { anc_shape: shape, anc_sphere: sphere, anc_gate: gate };
