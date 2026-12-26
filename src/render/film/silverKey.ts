/**
 * The silver key (2026-12-26, asked for: "every texture should have way more detail"; it was three rings and a rod): as it is told of, near five inches long, tarnished, and covered with arabesques nobody
 * can read. Its bow is a cusped ring of twisted wire round a knot that has no end, with an eye in the middle of it; a beaded collar; a shank cut with a vine that winds down it; and wards like a
 * small labyrinth. Drawn 0.3 m long and upright, its bow at the top (`KEY`); whoever holds it scales it. Render only.
 */

import * as THREE from 'three';
import { tint } from '../meshKit';
import type { Rgb } from '../palette';
import { turned } from './furnish';

/** Where its bit ends and its bow does. */
export const KEY = { foot: -0.153, head: 0.121 } as const;
const [BRIGHT, BLACK]: readonly Rgb[] = [[0.86, 0.87, 0.9], [0.13, 0.125, 0.135]];
/** Silver as it lies: `k` 1 where hands have rubbed it, 0 in the cuts, where it is black. */
const worn = (k: number): Rgb => {
  const s = Math.min(1, Math.max(0, k));
  return [0, 1, 2].map((i) => BLACK[i] + (BRIGHT[i] - BLACK[i]) * s) as unknown as Rgb;
};

/** A wire laid along `way` (0..1), `thick(s, a)` its radius there and round it, `rubbed(s, a)` how bright; closed, its ends meet. */
function wire(way: (s: number) => THREE.Vector3, thick: (s: number, a: number) => number, rubbed: (s: number, a: number) => number, along: number, round: number, closed = false): THREE.BufferGeometry {
  const at = Array.from({ length: along + 1 }, (_, i) => way(i / along));
  const forward = at.map((p, i) => {
    const [a, b] = closed ? [at[(i - 1 + along) % along], at[(i + 1) % along]] : [at[Math.max(0, i - 1)], at[Math.min(along, i + 1)]];
    return b.clone().sub(a).normalize() ?? p;
  });
  const out: THREE.Vector3[] = [new THREE.Vector3(0, 0, 1).addScaledVector(forward[0], -forward[0].z).normalize()];
  if (out[0].lengthSq() < 0.5) out[0].set(1, 0, 0);
  for (let i = 1; i <= along; i++) out.push(out[i - 1].clone().addScaledVector(forward[i], -out[i - 1].dot(forward[i])).normalize()); // (carried along, so that it does not turn over)
  const [pos, col, index]: [number[], number[], number[]] = [[], [], []];
  for (let i = 0; i <= along; i++) {
    const side = forward[i].clone().cross(out[i]);
    for (let j = 0; j <= round; j++) {
      const a = (j / round) * Math.PI * 2;
      const r = thick(i / along, a);
      const p = at[i].clone().addScaledVector(out[i], Math.cos(a) * r).addScaledVector(side, Math.sin(a) * r);
      pos.push(p.x, p.y, p.z);
      col.push(...worn(rubbed(i / along, a)));
      if (i < along && j < round) {
        const n = i * (round + 1) + j;
        index.push(n, n + round + 1, n + 1, n + 1, n + round + 1, n + round + 2);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.setIndex(index);
  g.computeVertexNormals();
  const nor = g.getAttribute('normal');
  const alike = (a: number, b: number): void => { // the seam along it (and where it meets itself) is no edge
    const n = new THREE.Vector3(nor.getX(a) + nor.getX(b), nor.getY(a) + nor.getY(b), nor.getZ(a) + nor.getZ(b)).normalize();
    for (const v of [a, b]) nor.setXYZ(v, n.x, n.y, n.z);
  };
  for (let i = 0; i <= along; i++) alike(i * (round + 1), i * (round + 1) + round);
  if (closed) for (let j = 0; j <= round; j++) alike(j, along * (round + 1) + j);
  return g;
}

const bead = (x: number, y: number, z: number, r: number, k = 1): THREE.BufferGeometry => tint(new THREE.SphereGeometry(r, 18, 12).translate(x, y, z), worn(k));
const MIDDLE = 0.066; // of the bow

function bow(): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = [];
  const cusped = (r: number, deep: number) => (s: number): THREE.Vector3 => {
    const a = s * Math.PI * 2 + Math.PI / 2;
    const lobe = Math.abs(Math.cos(1.5 * (a - Math.PI / 2)));
    const far = r * (1 - deep + deep * lobe ** 0.7);
    return new THREE.Vector3(Math.cos(a) * far, MIDDLE + Math.sin(a) * far, 0);
  };
  const rope = (s: number, a: number): number => Math.cos(3 * a + s * 330);
  out.push(wire(cusped(0.044, 0.24), (s, a) => 0.0047 * (1 + 0.15 * rope(s, a)), (s, a) => 0.42 + 0.62 * rope(s, a), 420, 18, true)); // the ring, of three wires twisted
  out.push(wire(cusped(0.0372, 0.24), () => 0.0016, () => 0.62, 160, 9, true));
  const knot = (size: number) => (s: number): THREE.Vector3 => { // a knot that has no end
    const t = s * Math.PI * 2;
    return new THREE.Vector3(((Math.sin(t) + 2 * Math.sin(2 * t)) / 3) * size, MIDDLE + ((Math.cos(t) - 2 * Math.cos(2 * t)) / 3) * size, -Math.sin(3 * t) * 0.0036);
  };
  out.push(wire(knot(0.0355), (_, a) => 0.0031 * (1 - 0.16 * Math.max(0, Math.cos(2 * a)) ** 6), (_, a) => 1 - 0.75 * Math.max(0, Math.cos(2 * a)) ** 6, 260, 16, true));
  // the eye in the middle of it
  out.push(tint(new THREE.TorusGeometry(0.0088, 0.0021, 12, 40).translate(0, MIDDLE, 0), worn(0.95)), tint(new THREE.SphereGeometry(0.0079, 28, 18).scale(1, 1, 0.62).translate(0, MIDDLE, 0), worn(0.72)));
  for (const s of [-1, 1]) out.push(tint(new THREE.SphereGeometry(1, 18, 12).scale(0.0014, 0.0054, 0.0012).translate(0, MIDDLE, s * 0.0046), worn(-1)));
  for (const a of [90, 210, 330].map((d) => (d * Math.PI) / 180)) { // a flower at the point of each lobe
    const [x, y] = [Math.cos(a) * 0.0492, MIDDLE + Math.sin(a) * 0.0492];
    out.push(bead(x, y, 0, 0.0052), bead(x + Math.cos(a) * 0.0066, y + Math.sin(a) * 0.0066, 0, 0.0032));
    for (const s of [-1, 1]) out.push(bead(x - Math.sin(a) * s * 0.0058, y + Math.cos(a) * s * 0.0058, 0, 0.0029, 0.85));
  }
  for (const s of [-1, 1]) { // and scrolls that bear it on the collar
    out.push(wire((k) => {
      const [turn, r] = [k * Math.PI * 3.1, 0.0128 * (1 - k) ** 0.85 + 0.0016];
      return new THREE.Vector3(s * (0.0148 - Math.cos(turn) * r * 1.02), 0.0188 + Math.sin(turn) * r * 0.92 - 0.002 * k, 0);
    }, (k) => 0.0029 - 0.0011 * k, (k, a) => 0.55 + 0.45 * Math.cos(a) + 0.2 * k, 90, 12));
    out.push(bead(s * 0.0148, 0.0168, 0, 0.0027));
  }
  return out;
}

function shank(): THREE.BufferGeometry[] {
  const [top, low] = [-0.024, -0.136];
  const vine = (s: number, a: number): number => { // a stem that winds down it, and its leaves
    const y = s * 20;
    const stem = Math.abs(Math.sin(a - y));
    const leaf = Math.max(0, Math.cos(2 * (a - y) + 0.9)) ** 2 * Math.max(0, Math.sin(s * 62.8 + 1.2 * Math.sin(a * 2)));
    return Math.max(1 - Math.min(1, stem / 0.3), 0.85 * leaf);
  };
  const bands = (s: number): number => Math.exp(-(((s - 0.49) / 0.03) ** 2));
  const plain = (s: number): number => Math.min(1, Math.min(s, 1 - s) * 22) * (1 - bands(s));
  return [
    turned([[0, 0.027], [0.0085, 0.024], [0.0072, 0.018], [0.0108, 0.0145], [0.0142, 0.0095], [0.0112, 0.0045], [0.0088, 0.0015], [0.0118, -0.002], [0.0118, -0.012], [0.0086, -0.0155], [0.0104, -0.019], [0.0084, -0.0235], [0, -0.0235]], worn(0.8), 48),
    ...Array.from({ length: 18 }, (_, i) => bead(Math.cos((i / 18) * Math.PI * 2) * 0.0122, -0.007, Math.sin((i / 18) * Math.PI * 2) * 0.0122, 0.0021)),
    wire((s) => new THREE.Vector3(0, top + (low - top) * s, 0), (s, a) => 0.0074 - 0.0006 * s + 0.0011 * vine(s, a) * plain(s) + 0.0028 * bands(s), (s, a) => (plain(s) > 0.5 ? 0.14 + 0.95 * vine(s, a) : 0.9), 340, 44),
    turned([[0, -0.134], [0.0078, -0.134], [0.0094, -0.138], [0.0078, -0.142], [0.0052, -0.145], [0.0062, -0.148], [0.0042, -0.152], [0, -0.153]], worn(0.85), 32),
  ];
}

/** Its wards: a plate cut through and through, and on either face of it a line that turns in on itself. */
function wards(): THREE.BufferGeometry[] {
  const at = (x: number, y: number): THREE.Vector2 => new THREE.Vector2(x, y);
  const shape = new THREE.Shape([at(0.004, -0.132), at(0.05, -0.132), at(0.05, -0.121), at(0.0445, -0.121), at(0.0445, -0.1165), at(0.052, -0.1165), at(0.052, -0.1035), at(0.0455, -0.1035), at(0.0455, -0.0985), at(0.05, -0.0985), at(0.05, -0.0865), at(0.004, -0.0865)]);
  const hole = (...p: [number, number][]): void => void shape.holes.push(new THREE.Path(p.map(([x, y]) => at(x, y))));
  hole([0.0125, -0.1275], [0.0125, -0.1235], [0.036, -0.1235], [0.036, -0.1275]);
  hole([0.0125, -0.0955], [0.0125, -0.091], [0.036, -0.091], [0.036, -0.0955]);
  const c = [0.0245, -0.1095] as const;
  const [n, w] = [0.0022, 0.0078]; // a cross in the middle of them
  hole([c[0] - w, c[1] - n], [c[0] - w, c[1] + n], [c[0] - n, c[1] + n], [c[0] - n, c[1] + w * 0.92], [c[0] + n, c[1] + w * 0.92], [c[0] + n, c[1] + n], [c[0] + w, c[1] + n], [c[0] + w, c[1] - n], [c[0] + n, c[1] - n], [c[0] + n, c[1] - w * 0.92], [c[0] - n, c[1] - w * 0.92], [c[0] - n, c[1] - n]);
  const plate = new THREE.ExtrudeGeometry(shape, { depth: 0.0052, bevelEnabled: true, bevelSize: 0.0008, bevelThickness: 0.0008, bevelSegments: 2 }).translate(0, 0, -0.0026);
  const out = [tint(plate, worn(0.42))];
  for (const s of [-1, 1]) {
    out.push(wire((k) => new THREE.Vector3(0.0405 + Math.cos(k * 15) * 0.0042 * (1 - k * 0.86), -0.1095 + Math.sin(k * 15) * 0.0052 * (1 - k * 0.86), s * 0.0036), () => 0.0012, () => 1, 70, 8));
    for (const y of [-0.1175, -0.1015]) out.push(wire((k) => new THREE.Vector3(0.0125 + k * 0.026, y + 0.0014 * Math.sin(k * 25), s * 0.0036), () => 0.0011, () => 1, 60, 8));
  }
  return out;
}

export const silverKey = (): THREE.BufferGeometry[] => [...bow(), ...shank(), ...wards()];
