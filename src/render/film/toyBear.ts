/**
 * The bear that somebody has brought to the ward (2027-01-02: "two of them children", and a child asleep under a blanket in a bed for the grown is hardly to be told from a fold of it). Mohair over wood wool,
 * 24 cm high as it sits, its glass eyes open; it has been slept with for some years: its mohair lies in short curls, and is gone where it has been kissed and held, so that one sees the cloth it was woven in and
 * the thread it was closed with. It looks to +z and sits at 0. Render only.
 */

import * as THREE from 'three';
import { tint } from '../meshKit';
import type { Rgb } from '../palette';
import { locks, type Ground } from './locks';
import { matter } from './setKit';
import { chances } from './wisps';

const MOHAIR: Rgb = [0.66, 0.49, 0.29];
const WOVEN: Rgb = [0.33, 0.265, 0.19]; // the cloth it stands in, where there is none left
const PAD: Rgb = [0.15, 0.108, 0.076]; // (black with a child's floors)
const SEWN: Rgb = [0.05, 0.04, 0.04];
const FUR = { curls: 6800, hairs: 11, broad: 0.0024, long: [0.0085, 0.0135], wide: 0.0015, lift: 0.0029, curl: 1.3, steps: 5 } as const; // (a curl of it: locks.ts)

/** A part of it: where its middle is, half its breadths, and how it is turned, radians; and which way its mohair lies, in its own frame. */
interface Part {
  at: readonly [number, number, number];
  half: readonly [number, number, number];
  turned?: readonly [number, number, number];
  lies?: readonly [number, number, number];
  bare?: boolean; // felt, and no mohair on it
  worn?: (x: number, y: number, z: number) => number; // how much of it is gone, by the shares of its halves
}
const both = (p: Part): Part[] => [p, { ...p, at: [-p.at[0], p.at[1], p.at[2]], turned: p.turned && [p.turned[0], -p.turned[1], -p.turned[2]] }];
const smooth = (from: number, to: number, x: number): number => {
  const k = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return k * k * (3 - 2 * k);
};
const TILT = 0.17; // its head has worked loose
const SEAM = { half: 0.05, from: 0.034, to: 0.128, apart: 0.0062, across: 0.0031 } as const; // down its belly: how broad that is (the shares above are of it); where the thread goes, metres up; from one stitch to the next, and how far one reaches to either side
const TRUNK = { at: [0, 0.073, 0], half: [SEAM.half, 0.071, 0.045] } as const;
const PARTS: readonly Part[] = [
  { ...TRUNK, lies: [0, -1, 0.1], worn: (x, y, z) => (z < 0.2 ? 0 : Math.max(0.82 * Math.exp(-((x / 0.42) ** 2) - ((y - 0.02) / 0.5) ** 2), Math.exp(-((x / 0.07) ** 2)))) }, // (its belly, and along the seam)
  { at: [0.004, 0.176, 0.008], half: [0.047, 0.044, 0.043], turned: [0.12, 0, TILT], lies: [0, 0.3, -1], worn: (_x, y, z) => 0.45 * smooth(0.3, 0.8, y) * smooth(-0.2, 0.3, z) }, // (between the ears, by a chin)
  { at: [0.001, 0.164, 0.047], half: [0.022, 0.018, 0.02], turned: [0.12, 0, TILT], lies: [0, 0.2, -1], worn: (_x, _y, z) => smooth(-0.1, 0.55, z) },
  { at: [0.046, 0.209, 0.002], half: [0.017, 0.018, 0.0085], turned: [0, 0.25, -0.5], lies: [0, 1, 0] },
  { at: [-0.037, 0.211, -0.001], half: [0.0165, 0.0175, 0.0085], turned: [0.42, -0.35, 1.2], lies: [0, 1, 0], worn: () => 0.35 }, // (it has been carried by this one)
  { at: [0.061, 0.088, 0.022], half: [0.0185, 0.043, 0.0185], turned: [-0.62, 0, 0.5], lies: [0, -1, 0], worn: (_x, y) => smooth(-0.35, -0.8, y) },
  { at: [-0.063, 0.082, 0.014], half: [0.0185, 0.043, 0.0185], turned: [-0.35, 0, -0.42], lies: [0, -1, 0], worn: (_x, y) => smooth(-0.3, -0.75, y) },
  ...both({ at: [0.045, 0.026, 0.062], half: [0.025, 0.056, 0.026], turned: [1.5, 0, -0.3], lies: [0, 1, 0.25], worn: (_x, y) => 0.8 * smooth(0.45, 0.85, y) }),
  ...both({ at: [0.061, 0.03, 0.114], half: [0.021, 0.027, 0.007], turned: [0.08, 0.28, 0], bare: true }),
];

const matrixOf = ({ at, half, turned = [0, 0, 0] }: Part): THREE.Matrix4 => new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turned)), new THREE.Vector3(...half));

/** Its mohair: short curls that lie along one way on each part of it, thick but where it has been worn off. */
function mohair(): THREE.BufferGeometry {
  const chance = chances(1902);
  const furred = PARTS.filter((p) => !p.bare);
  const size = furred.map(({ half: [a, b, c] }) => a * b + b * c + c * a);
  const whole = size.reduce((sum, x) => sum + x, 0);
  const its = locks(chance, FUR.steps);
  const [n, root, out, way] = Array.from({ length: 4 }, () => new THREE.Vector3());
  furred.forEach((part, k) => {
    const m = matrixOf(part);
    const back = m.clone().invert();
    const turned = new THREE.Quaternion().setFromEuler(new THREE.Euler(...(part.turned ?? [0, 0, 0])));
    const ways = new THREE.Matrix3().getNormalMatrix(m);
    const ground: Ground = (p, its) => {
      n.copy(p).applyMatrix4(back);
      if (n.lengthSq() < 1) p.copy(n.normalize()).applyMatrix4(m);
      its.copy(n).applyMatrix3(ways).normalize();
    };
    for (let i = 0; i < (FUR.curls * size[k]) / whole; i++) {
      do n.set(chance() - 0.5, chance() - 0.5, chance() - 0.5); while (n.length() > 0.5 || n.length() < 0.05);
      n.normalize();
      const worn = part.worn?.(n.x, n.y, n.z) ?? 0;
      if (chance() < worn * 1.08) continue;
      root.copy(n).applyMatrix4(m);
      out.copy(n).applyMatrix3(ways).normalize();
      way.set(...part.lies!).applyQuaternion(turned);
      way.addScaledVector(out, -way.dot(out));
      if (way.lengthSq() < 1e-4) way.set(chance() - 0.5, chance() - 0.5, chance() - 0.5);
      way.applyAxisAngle(out, 0.8 * (chance() - 0.5));
      const light = (0.66 + 0.36 * chance() ** 1.3) * (1 - 0.15 * worn);
      its.add(root, way, ground, {
        many: Math.round(FUR.hairs * (1 - 0.5 * worn)),
        broad: FUR.broad * (0.75 + 0.5 * chance()),
        long: (FUR.long[0] + (FUR.long[1] - FUR.long[0]) * chance()) * (1 - 0.5 * worn),
        wide: FUR.wide,
        curl: FUR.curl * (chance() < 0.5 ? -1 : 1) * (0.5 + 0.5 * chance()),
        lift: FUR.lift * (0.6 + 0.8 * chance()) * (1 - 0.5 * worn),
        ends: 0.15,
        together: 0.35,
        tone: MOHAIR.map((c) => c * light) as unknown as Rgb,
      });
    }
  });
  return its.done();
}

/** The cloth it is made of: dark under its mohair, and pale with wear where that is gone. */
const woven = (): THREE.BufferGeometry[] => PARTS.filter((p) => !p.bare).map((part) => {
  const g = new THREE.SphereGeometry(1, 64, 44);
  const at = g.getAttribute('position');
  const tone = new Float32Array(at.count * 3);
  for (let i = 0; i < at.count; i++) {
    const worn = part.worn?.(at.getX(i), at.getY(i), at.getZ(i)) ?? 0;
    tone.set(MOHAIR.map((c, k) => c * 0.34 + (WOVEN[k] - c * 0.34) * Math.min(1, worn)), i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(tone, 3));
  return g.applyMatrix4(matrixOf(part));
});
const felted = (): THREE.BufferGeometry[] => PARTS.filter((p) => p.bare).map((p) => tint(new THREE.SphereGeometry(1, 40, 28).applyMatrix4(matrixOf(p)), PAD));

/** A piece of thread from one place to another, standing a little out of what it is sewn in. */
function thread(from: THREE.Vector3, to: THREE.Vector3, out: THREE.Vector3, thick: number): THREE.BufferGeometry {
  const middle = from.clone().add(to).multiplyScalar(0.5).addScaledVector(out, thick * 1.1);
  return tint(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(from, middle, to), 6, thick, 6), SEWN);
}

/** What its belly was closed with: the two edges drawn together, and the thread that goes over and over them. */
function seam(): THREE.BufferGeometry[] {
  const { at: [, mid], half: [a, b, c] } = TRUNK;
  const on = (x: number, y: number): THREE.Vector3 => new THREE.Vector3(x, y, c * Math.sqrt(Math.max(0, 1 - (x / a) ** 2 - ((y - mid) / b) ** 2)) + 0.0003);
  const wanders = (y: number): number => 0.0011 * Math.sin(y * 130) + 0.0006 * Math.sin(y * 410);
  const all: THREE.BufferGeometry[] = [];
  const joint = Array.from({ length: 24 }, (_, i) => on(wanders(SEAM.from + ((SEAM.to - SEAM.from) * i) / 23), SEAM.from + ((SEAM.to - SEAM.from) * i) / 23));
  all.push(tint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(joint), 60, 0.00055, 6), SEWN));
  for (let y = SEAM.from + 0.002, i = 0; y < SEAM.to; y += SEAM.apart, i++) {
    const its = SEAM.across * (0.8 + 0.4 * Math.abs(Math.sin(i * 2.7)));
    const [from, to] = [on(wanders(y) - its, y - 0.0012 - 0.0006 * Math.sin(i * 1.9)), on(wanders(y) + its, y + 0.0014)];
    all.push(thread(from, to, new THREE.Vector3(0, 0.1, 1).normalize(), 0.00052));
  }
  return all;
}

/** It: what it is made of and its pads, its eyes and what is sewn in its face, its seam, and its mohair. */
export function toyBear(thing: (m: 'wool' | 'felt' | 'enamel', g: THREE.BufferGeometry[], parent: THREE.Object3D) => void): THREE.Group {
  const bear = new THREE.Group();
  thing('wool', woven(), bear);
  thing('felt', felted(), bear);
  const face = new THREE.Matrix4().compose(new THREE.Vector3(0.004, 0.176, 0.008), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.12, 0, TILT)), new THREE.Vector3(1, 1, 1));
  const on = (g: THREE.BufferGeometry, x: number, y: number, z: number): THREE.BufferGeometry => tint(g.translate(x, y, z).applyMatrix4(face), SEWN);
  thing('enamel', [-1, 1].map((s) => on(new THREE.SphereGeometry(0.0056, 20, 14), s * 0.0175, 0.0085, 0.0405)), bear);
  const nose = on(new THREE.SphereGeometry(1, 20, 14).scale(0.0075, 0.005, 0.0045), -0.001, -0.005, 0.0605);
  const lip = on(new THREE.CylinderGeometry(0.0009, 0.0009, 0.011, 8), -0.001, -0.0145, 0.0605);
  const mouth = [-1, 1].map((s) => on(new THREE.CylinderGeometry(0.0009, 0.0009, 0.012, 8).rotateZ(s * 1.05), s * 0.005 - 0.001, -0.0225, 0.0575));
  thing('felt', [nose, lip, ...mouth, ...seam()], bear);
  const fur = new THREE.Mesh(mohair(), matter('hair')); // (what it is on throws its shadow: its own, curl on curl, left it black but for the tips)
  fur.name = 'hair';
  bear.add(fur);
  return bear;
}
