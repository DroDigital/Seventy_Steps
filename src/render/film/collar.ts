/**
 * A collar that was sewn (2027-01-02, the review: "the collar is torn", "white flakes beside his neck"). The world's people have a shirt painted on them, and where a film took the hat off one, let his neck down into
 * his coat and bowed his head, what was between neck and coat showed its edges: a sliver of the coat, scraps of shirt and of skin. All of that is taken away there (throat.ts), and in its place stands a
 * turned-down collar as a man of 1928 wore it with a tie: a band about the neck, its leaf folded down over it all round, two points before, a seam along the edge; the knot of the tie between them, and under it
 * the front of the shirt. It goes with the trunk, and the neck turns in it; where the head is bowed far it gives by a third of that, as linen does. Render only.
 */

import * as THREE from 'three';
import type { Figure } from '../figures';
import type { Rgb } from '../palette';
import { casts, matter } from './setKit';

/** As it was measured on Dr. Armitage's body at rest, metres: the middle of his neck; and by the way round, degrees from the front (the same to both sides), how high its fold is, how far out, where the edge of the leaf is and how far out that. */
const NECK = { x: -0.0045, z: -0.0165 };
const CUT: readonly (readonly [way: number, fold: number, out: number, edge: number, off: number])[] = [
  [0, 1.5475, 0.0735, 1.5475, 0.0745],
  [5, 1.548, 0.0735, 1.5465, 0.0755],
  [31, 1.56, 0.0735, 1.4865, 0.0915],
  [37, 1.566, 0.0735, 1.4975, 0.0885],
  [50, 1.581, 0.0735, 1.53, 0.081],
  [65, 1.598, 0.0735, 1.556, 0.078],
  [85, 1.612, 0.0735, 1.574, 0.0775],
  [110, 1.622, 0.074, 1.585, 0.0785],
  [140, 1.632, 0.0745, 1.594, 0.0795],
  [180, 1.638, 0.0745, 1.6, 0.0805],
];
const STEP = 1.5; // degrees from one column to the next
const EDGE = [0, 0.0008, 0.0021, 0.0028, 0.0035, 0.0052, 0.009, 0.015, 0.023] as const; // metres over the leaf's edge at which it has a row: the seam is the fourth
const SEAM = 3;
const STAND = [0.03, 0.02, 0.01, 0.003] as const; // and under the fold, of the band within
const [CLOTH, ROLL] = [0.0022, 0.0019]; // how thick it is, and how round its fold

const GIVES = 0.35; // how much of what the head is turned against the trunk the collar goes with it, about the middle of the neck, so high up
const PIVOT = new THREE.Vector3(NECK.x, 1.53, NECK.z);

/** The front of the shirt, from well up under the collar, which goes up and down over it, into what is painted of it on the body: by the way round, how high its two edges are and how far out the lower one. */
const SHIRT: readonly (readonly [way: number, top: number, foot: number, out: number])[] = [
  [0, 1.53, 1.47, 0.0725],
  [35, 1.55, 1.47, 0.0745],
  [60, 1.575, 1.478, 0.0765],
  [90, 1.588, 1.5, 0.076],
  [120, 1.592, 1.53, 0.0735],
  [180, 1.597, 1.55, 0.072],
];
const TIE = { x: -0.0075, tone: [0.088, 0.07, 0.066] } as const; // where it hangs, as it is painted below, and its silk
/** Its knot and, from under it, its blade, row by row: how high, half how broad, how far before the spine its edges and, more than those, its middle. */
const KNOT = [[1.552, 0.0118, 0.0575, 0.0035], [1.549, 0.0142, 0.058, 0.0075], [1.543, 0.0148, 0.0592, 0.0098], [1.534, 0.0138, 0.061, 0.0105], [1.524, 0.0118, 0.0634, 0.0098], [1.516, 0.01, 0.0654, 0.008], [1.512, 0.0088, 0.0655, 0.0052], [1.5105, 0.0078, 0.064, 0.002]] as const;
const BLADE = [[1.519, 0.0066, 0.0625, 0.002], [1.508, 0.0082, 0.0665, 0.0032], [1.498, 0.0096, 0.0685, 0.0034], [1.488, 0.0108, 0.0695, 0.0032], [1.479, 0.0116, 0.068, 0.0028], [1.47, 0.012, 0.063, 0.002]] as const;
const ACROSS = 14; // corners across either

const smooth = (k: number): number => k * k * (3 - 2 * k);

/** The cut, `way` degrees from the front: smoothly between its places, but for its points, which are points. */
function cutAt(way: number): readonly [fold: number, out: number, edge: number, off: number] {
  const off = Math.abs(way);
  let i = 0;
  while (i < CUT.length - 2 && off > CUT[i + 1][0]) i++;
  const [a, b] = [CUT[i], CUT[i + 1]];
  const k = (off - a[0]) / (b[0] - a[0]);
  const round = off > 37 ? smooth(k) * 0.35 + k * 0.65 : k;
  return [1, 2, 3, 4].map((n) => a[n] + (b[n] - a[n]) * (n === 1 ? k : round)) as unknown as readonly [number, number, number, number];
}

/** Puts a collar of their shirt's `linen` on somebody's trunk. */
export function collared(f: Figure, linen: Rgb): void {
  const skin = f.skin!;
  const torso = skin.names.indexOf('torso');
  const [pos, uv, tone, index] = [[] as number[], [] as number[], [] as number[], [] as number[]];
  const columns = Math.round(360 / STEP) + 1;
  let rows = 0;
  for (let c = 0; c < columns; c++) {
    const way = -180 + c * STEP;
    const turn = (way * Math.PI) / 180;
    const [sin, cos] = [Math.sin(turn), Math.cos(turn)];
    const [fold, out, edge, off] = cutAt(way);
    const tall = Math.max(0, fold - ROLL - edge);
    const wave = 0.0007 * Math.sin(turn * 5 + 0.8) + 0.0005 * Math.sin(turn * 11 + 2.1); // (linen that was worn a day)
    const profile: [far: number, y: number, light: number][] = [];
    for (const down of STAND) profile.push([out - CLOTH + wave, fold - down, down > 0.015 ? 0.3 : 0.55]);
    const behind = THREE.MathUtils.smoothstep(Math.abs(way), 62, 100); // (there it stands off a bowed neck, and its fold, which the lamp finds through the gap, lay about his throat like a wire)
    for (const k of [0.1, 0.35, 0.6, 0.85]) profile.push([out - CLOTH + wave + ROLL * (1 - Math.cos(Math.PI * k)) * 0.9, fold - ROLL + ROLL * Math.sin(Math.PI * k), 0.97 - (0.77 - 0.35 * k) * behind]);
    const leaf = (d: number): number => {
      const k = tall > 0 ? 1 - d / tall : 0; // how far down it
      return out + 0.0014 + (off - out - 0.0014) * k ** 1.25 + 0.0016 * Math.sin(Math.PI * k) * Math.min(1, tall / 0.03) + wave * (1 + k);
    };
    for (let j: number = EDGE.length; j >= 0; j--) {
      const d = j === EDGE.length ? tall : Math.min(EDGE[j], (tall * j) / EDGE.length);
      profile.push([leaf(d) - (j === SEAM && tall > 0.008 ? 0.0006 : 0), edge + d, j === SEAM ? 0.8 : 1]);
    }
    profile.push([leaf(0) - 0.0007, edge - 0.0005, 0.9], [leaf(0) - 0.0016, edge, 0.7], [leaf(Math.min(0.006, tall)) - CLOTH, edge + Math.min(0.006, tall), 0.35]);
    rows = profile.length;
    let run = 0;
    profile.forEach(([far, y, light], r) => {
      if (r) run += Math.hypot(far - profile[r - 1][0], y - profile[r - 1][1]);
      pos.push(NECK.x + sin * far, y, NECK.z + cos * far);
      uv.push(turn * 0.08, run);
      tone.push(linen[0] * light, linen[1] * light * (0.98 + 0.02 * light), linen[2] * light * (0.94 + 0.06 * light));
      if (!c || !r) return;
      const o = c * rows + r;
      const [a, b] = [o - rows, o];
      if (r >= STAND.length + 4 && Math.abs(way) <= 5 && Math.abs(way - STEP) <= 5) return; // (before, where the tie is, it has no leaf)
      index.push(a - 1, a, b, a - 1, b, b - 1);
    });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(tone, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  const n = g.getAttribute('normal');
  for (let r = 0; r < rows; r++) { // (and where it closes on itself behind, one normal for both)
    const [a, b] = [r, (columns - 1) * rows + r];
    const sum = new THREE.Vector3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize();
    for (const v of [a, b]) n.setXYZ(v, sum.x, sum.y, sum.z);
  }
  const band = casts(new THREE.Mesh(g, matter('cloth')));
  const knot = casts(new THREE.Mesh(silk(KNOT, 1), matter('cloth')));
  for (const its of [band, knot]) {
    its.matrixAutoUpdate = false;
    its.userData.gives = GIVES;
  }
  for (const its of [band, knot, new THREE.Mesh(front(linen), matter('cloth')), casts(new THREE.Mesh(silk(BLADE, 0.7), matter('cloth')))]) {
    its.geometry.applyMatrix4(skin.inverseBind[torso]);
    skin.bones[torso].add(its);
  }
}

/** A sheet of `rows` of corners, `across` to each. */
function woven(pos: number[], uv: number[], tone: number[], rows: number, across: number): THREE.BufferGeometry {
  const index: number[] = [];
  for (let r = 1; r < rows; r++) for (let i = 1; i < across; i++) {
    const [a, b, c, d] = [(r - 1) * across + i - 1, (r - 1) * across + i, r * across + i, r * across + i - 1];
    index.push(a, d, c, a, c, b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(tone, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** The front of the shirt: what is seen between the collar's points and the coat. */
function front(linen: Rgb): THREE.BufferGeometry {
  const [pos, uv, tone] = [[] as number[], [] as number[], [] as number[]];
  const [rows, columns] = [9, 121];
  for (let r = 0; r < rows; r++) for (let c = 0; c < columns; c++) {
    const way = -180 + (c * 360) / (columns - 1);
    const off = Math.abs(way);
    const i = Math.max(0, SHIRT.findIndex(([to]) => off <= to) - 1);
    const k = (off - SHIRT[i][0]) / (SHIRT[i + 1][0] - SHIRT[i][0]);
    const [top, foot, out] = [1, 2, 3].map((n) => SHIRT[i][n] + (SHIRT[i + 1][n] - SHIRT[i][n]) * k);
    const down = r / (rows - 1);
    const far = 0.0712 + (out - 0.0712) * down ** 1.3;
    const turn = (way * Math.PI) / 180;
    const y = top + (foot - top) * down;
    pos.push(NECK.x + Math.sin(turn) * far, y, NECK.z + Math.cos(turn) * far);
    uv.push(turn * 0.08, y);
    const beside = 1 - 0.72 * THREE.MathUtils.smoothstep(off, 36, 54); // (and there the coat does: what showed of it between leaf and lapel was a strip of torn paper)
    const light = (0.3 + 0.48 * smooth(Math.min(1, Math.max(0, down - 0.2) * 1.6))) * beside; // (the leaf of the collar stands over it)
    tone.push(linen[0] * light, linen[1] * light, linen[2] * light * 0.98);
  }
  return woven(pos, uv, tone, rows, columns);
}

/** A tie's knot or its blade: across it round, its edges turned under, drawn a little askew as a hand has tied it. */
function silk(its: readonly (readonly [y: number, half: number, before: number, full: number])[], light: number): THREE.BufferGeometry {
  const [pos, uv, tone] = [[] as number[], [] as number[], [] as number[]];
  its.forEach(([y, half, before, full], r) => {
    for (let i = 0; i <= ACROSS; i++) {
      const u = (i / ACROSS) * 2 - 1;
      const round = Math.sqrt(Math.max(0, 1 - Math.abs(u) ** 3));
      const fold = 0.0006 * Math.sin(u * 7 + r * 0.9) * round; // (silk that is drawn together)
      pos.push(TIE.x + u * half * (1 - 0.08 * (1 - round)), y + 0.0016 * u, before - 0.003 * (1 - round) + full * round + fold);
      uv.push(u * half + y * 0.6, y - u * half * 0.6);
      const its = light * (0.62 + 0.38 * round);
      tone.push(TIE.tone[0] * its, TIE.tone[1] * its, TIE.tone[2] * its);
    }
  });
  return woven(pos, uv, tone, its.length, ACROSS + 1);
}

/** Has the collar of somebody go with their neck by as much as it gives: what is called each frame, when they are posed. */
export function giving(f: Figure): () => void {
  const skin = f.skin!;
  const [head, torso] = ['head', 'torso'].map((n) => skin.names.indexOf(n));
  const own = skin.bones[torso].children.filter((o) => o.userData.gives);
  const bind = skin.inverseBind[torso].clone().invert();
  const [m, back, turn, rest] = [new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Quaternion()];
  /** How a joint is turned from its rest, whatever it is scaled by. */
  const turned = (joint: number, to: THREE.Quaternion): THREE.Quaternion => to.setFromRotationMatrix(m.extractRotation(back.multiplyMatrices(skin.bones[joint].matrixWorld, skin.inverseBind[joint])));
  return () => {
    turned(torso, rest).invert();
    rest.multiply(turned(head, turn));
    for (const its of own) {
      turn.identity().slerp(rest, its.userData.gives);
      m.makeTranslation(PIVOT.x, PIVOT.y, PIVOT.z).multiply(back.makeRotationFromQuaternion(turn)).multiply(back.makeTranslation(-PIVOT.x, -PIVOT.y, -PIVOT.z));
      its.matrix.copy(skin.inverseBind[torso]).multiply(m).multiply(bind);
      its.matrixWorldNeedsUpdate = true;
    }
  };
}
