/**
 * What rolls down on whoever trod there (2026-12-31; rollers.ts rolls it). A stone of Sentinel Hill with the hill still on it, turf and lichen and pale quartz, and the
 * rings cut in it before there were Indians to ask about them; a ball of Leng's onyx with a squat face on its tread that is nearly a man's, and comes round and round;
 * a hogshead of the Whateleys' cider, with the marks on it of what shoved it. Each with its perch over the lane, and what it is when it has broken. Render only.
 */

import * as THREE from 'three';
import { mixRgb, scaleRgb, type Rgb } from '../palette';
import { broken, egg, hoop, noise3, rope, rough as chipped, type V3 as S3 } from '../sculpt';
import { bar, bent, CLOTH, flat, grained, hewn, IRON, join, mesh, METAL, OAK, own, plate, ring, rough, RUST, shade, STONE, stud, stuff, tube, turned, WOOD, type Geo, type P3 } from './kit';
import { carved, hollow, lump } from './carved';

export interface Shard { mesh: THREE.Mesh; at: P3; r: number } // a piece of it, about its own middle; where it was in the whole; how thick it lies
export interface Roller {
  ball: THREE.Group; // about its middle; it rolls about its x, its face the way it goes at +z
  shape: readonly Geo[]; // what it stands on, for how high its middle rides
  shards: Shard[];
  perch(f: { walls: readonly [number, number]; high: number; foot: number }): THREE.Object3D; // x from wall to wall, +z the way it will go, y 0 the floor, its seat at `foot`
  rut: number; // how dark a track it leaves
}
const TAU = Math.PI * 2;

// ---- the stone of the hill ---------------------------------------------------------------------------------------------------------------

const GREY: Rgb = [0.45, 0.43, 0.39];
const QUARTZ: Rgb = [0.86, 0.83, 0.75];
const TURF: Rgb = [0.25, 0.28, 0.13];
const EARTH: Rgb = [0.27, 0.19, 0.13];
const hillPaint = (x: number, y: number, z: number): Rgb => {
  const vein = Math.abs(noise3(x * 1.7 + 4, y * 1.7, z * 1.7) - 0.5) < 0.035;
  const lichen = noise3(x * 4.2, y * 4.2 + 9, z * 4.2);
  const n = noise3(x * 9, y * 9, z * 9);
  if (vein) return scaleRgb([1.85, 1.86, 1.85], 0.9 + 0.2 * n);
  if (lichen > 0.66) return n > 0.5 ? [1.35, 1.38, 1.0] : [1.1, 1.2, 0.95];
  return scaleRgb([1, 1, 1], 0.78 + 0.4 * n);
};
/** Cup and rings, cut about `n` in a ball of `r`. */
const cupRings = (n: P3, r: number, sizes: readonly number[]): ReturnType<typeof hollow>[] => {
  const d = new THREE.Vector3(...n).normalize();
  const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), d));
  return sizes.map((q) => { const out = Math.sqrt(Math.max(0, r * r - q * q)) + 0.012; return q < 0.05 ? hollow(egg([d.x * out, d.y * out, d.z * out], 0.05), scaleRgb(GREY, 0.45)) : hollow(hoop([d.x * out, d.y * out, d.z * out], q, 0.024, [e.x, e.y, e.z]), scaleRgb(GREY, 0.45)); });
};

function hillstone(): Roller {
  const ball = new THREE.Group();
  const stone = shade(carved([
    lump(chipped(broken([0, 0, 0], [0.8, 0.77, 0.79], 22, 5, 0.86), 0.03, 5, 3), GREY, 0),
    ...cupRings([0.1, 0.35, 1], 0.71, [0.03, 0.1, 0.17, 0.245]), ...cupRings([-0.75, -0.5, 0.6], 0.71, [0.03, 0.09, 0.15]), ...cupRings([0.5, -0.75, -0.55], 0.71, [0.03, 0.1, 0.17]),
  ], 0.036), hillPaint);
  // the bed it was torn out of: earth with its roots in it, and the turf over that
  const sod = shade(carved([lump(chipped(egg([-0.12, 0.5, -0.33], [0.42, 0.24, 0.36]), 0.06, 7, 8), EARTH, 0.05), lump(chipped(egg([-0.13, 0.6, -0.4], [0.35, 0.13, 0.29]), 0.05, 11, 3), TURF, 0.03)], 0.04), (x, y, z) => 0.7 + 0.6 * noise3(x * 13, y * 13, z * 13));
  const roots = Array.from({ length: 11 }, (_, i) => { const a = own(i, 1) * TAU; const o: P3 = [-0.12 + Math.cos(a) * 0.36, 0.45 + 0.1 * own(i, 2), -0.33 + Math.sin(a) * 0.3]; return tube([o, [o[0] + Math.cos(a) * 0.08, o[1] - 0.04, o[2] + Math.sin(a) * 0.08], [o[0] + Math.cos(a) * 0.1 + 0.05, o[1] - 0.14 - 0.1 * own(i, 3), o[2] + Math.sin(a) * 0.12]], (t) => 0.011 * (1.1 - t), [0.42, 0.32, 0.2], 4, 7); });
  const blades = Array.from({ length: 60 }, (_, i) => { const [u, v] = [own(i, 4) * 2 - 1, own(i, 5) * 2 - 1]; const o: P3 = [-0.13 + u * 0.27, 0.69 - 0.09 * (u * u + v * v), -0.4 + v * 0.22]; return tube([o, [o[0] + u * 0.03, o[1] + 0.05, o[2] + v * 0.03], [o[0] + u * 0.08, o[1] + 0.08 + 0.05 * own(i, 6), o[2] + v * 0.09]], (t) => 0.008 * (1.1 - t), scaleRgb([0.36, 0.38, 0.17], 0.7 + 0.6 * own(i, 7)), 3, 4); });
  ball.add(mesh(stone, STONE()), mesh(join([sod, ...roots, ...blades]), stuff('sod', { texture: 'mud' })));
  const shards = Array.from({ length: 11 }, (_, i): Shard => {
    const [a, e, r] = [own(i, 10) * TAU, own(i, 11) * 1.6 - 0.8, 0.17 + 0.17 * own(i, 12)];
    const g = shade(carved([lump(chipped(broken([0, 0, 0], [r, r * 0.8, r * 0.9], 9, i + 20, 0.7), 0.02, 9, i), i % 5 === 2 ? QUARTZ : GREY, 0)], 0.045), (x, y, z) => hillPaint(x + i, y, z));
    return { mesh: mesh(g, STONE()), at: [Math.cos(a) * 0.45, e * 0.45, Math.sin(a) * 0.45], r: r * 0.62 };
  });
  return {
    ball, shape: [stone], shards, rut: 0.6,
    perch({ walls: [a, b], foot }) { // two stones leaning out of the bank, and a third laid over them, hollowed by what has lain on it
      const g = new THREE.Group();
      const slab = hewn(a + b + 0.5, 0.42, 1.25, (b - a) / 2, 0, 0, scaleRgb(GREY, 0.95), { round: 0.12, wear: 0.05, cell: 0.13, seed: 4 });
      bent(slab, (v) => { const d = Math.hypot(v.x, v.z * 1.1); if (v.y > 0) v.y -= 0.13 * Math.max(0, 1 - (d / 0.7) ** 2); v.y += 0.05 * rough(v.x, 0, v.z, 3) - 0.05 * (v.z > 0.4 ? v.z : 0); });
      const legs = [-a, b].flatMap((w, i) => [hewn(0.62, foot - 0.2, 0.8, w + (i ? 0.02 : -0.02), (foot - 0.2) / 2, -0.05, scaleRgb(GREY, 0.85), { round: 0.12, wear: 0.06, cell: 0.2, seed: 6 + i })]);
      for (const [i, q] of legs.entries()) bent(q, (v) => void (v.x += (i ? -1 : 1) * 0.12 * (v.y / foot - 0.7)));
      const body = shade(join([slab.translate(0, foot - 0.17, 0), ...legs]), hillPaint);
      const grass = Array.from({ length: 90 }, (_, i) => { const [x, z] = [(own(i, 20) - 0.5) * (a + b), (own(i, 21) > 0.5 ? 0.42 : -0.42) + 0.12 * own(i, 22)]; const y = foot + 0.0; return tube([[x, y - 0.03, z], [x + 0.02, y + 0.07, z * 1.08], [x + 0.06 * (own(i, 23) - 0.5), y + 0.1 + 0.08 * own(i, 24), z * 1.25]], (t) => 0.009 * (1.1 - t), scaleRgb([0.36, 0.38, 0.17], 0.6 + 0.6 * own(i, 25)), 3, 4); });
      g.add(mesh(body, STONE()), mesh(join(grass), stuff('sod', { texture: 'mud' })));
      return g;
    },
  };
}

// ---- the ball of Leng --------------------------------------------------------------------------------------------------------------------

const ONYX: Rgb = [0.34, 0.32, 0.37];
const onyxPaint = (x: number, y: number, z: number): Rgb => {
  const band = Math.sin((y * 1.2 + x * 0.6 + 0.35 * noise3(x * 3, y * 3, z * 3)) * 17);
  return band > 0.88 ? [1.7, 1.62, 1.6] : scaleRgb([1, 1, 1], 0.86 + 0.24 * noise3(x * 6, y * 6, z * 6));
};
const ONYX_OF = (): THREE.ShaderMaterial => stuff('lengstone', { texture: 'onyx', gloss: [0.7, 30, 0.35] });

function lengstone(): Roller {
  const ball = new THREE.Group();
  const [deep, lit] = [scaleRgb(ONYX, 0.4), scaleRgb(ONYX, 1.25)];
  const m = (l: readonly S3[]): readonly S3[] => l.map(([x, y, z]) => [-x, y, z]);
  const brow: readonly S3[] = [[0.03, 0.2, 0.71], [0.18, 0.28, 0.69], [0.36, 0.25, 0.61], [0.47, 0.13, 0.55]];
  const horn: readonly S3[] = [[0.2, 0.47, 0.56], [0.27, 0.6, 0.45], [0.3, 0.69, 0.3], [0.24, 0.73, 0.15]];
  const cheek: S3 = [0.35, -0.1, 0.58];
  const lip = (y: number, k: number): readonly S3[] => [[-0.4, y + 0.1 * k, 0.57], [-0.2, y - 0.02 * k, 0.68], [0, y - 0.05 * k, 0.715], [0.2, y - 0.02 * k, 0.68], [0.4, y + 0.1 * k, 0.57]];
  const g = shade(carved([
    lump(chipped(egg([0, 0, 0], 0.735), 0.006, 5, 2), ONYX, 0),
    // the face, squat, too wide in the mouth, and pleased
    lump(rope(brow, [0.05, 0.06, 0.055, 0.03]), lit, 0.05), lump(rope(m(brow), [0.05, 0.06, 0.055, 0.03]), lit, 0.05),
    hollow(egg([0.22, 0.12, 0.72], [0.125, 0.07, 0.07], [0, 0, -0.32]), deep, 0.03), hollow(egg([-0.22, 0.12, 0.72], [0.125, 0.07, 0.07], [0, 0, 0.32]), deep, 0.03),
    lump(egg([0.215, 0.118, 0.655], [0.07, 0.038, 0.05], [0, 0, -0.32]), [0.8, 0.74, 0.6], 0.004), lump(egg([-0.215, 0.118, 0.655], [0.07, 0.038, 0.05], [0, 0, 0.32]), [0.8, 0.74, 0.6], 0.004),
    lump(rope([[0, 0.17, 0.71], [0, 0.04, 0.76], [0, -0.05, 0.765]], [0.035, 0.06, 0.085]), lit, 0.05), lump(egg([0.095, -0.06, 0.73], [0.06, 0.05, 0.05]), lit, 0.04), lump(egg([-0.095, -0.06, 0.73], [0.06, 0.05, 0.05]), lit, 0.04),
    lump(egg(cheek, [0.12, 0.09, 0.08]), ONYX, 0.09), lump(egg([-cheek[0], cheek[1], cheek[2]], [0.12, 0.09, 0.08]), ONYX, 0.09),
    hollow(rope(lip(-0.27, 1), [0.03, 0.055, 0.06, 0.055, 0.03]), scaleRgb(ONYX, 0.2), 0.02), lump(rope(lip(-0.2, 1), [0.02, 0.034, 0.03, 0.034, 0.02]), lit, 0.02), lump(rope(lip(-0.355, 1), [0.02, 0.036, 0.042, 0.036, 0.02]), lit, 0.02),
    ...[-3, -2, -1, 0, 1, 2, 3].map((i) => lump(egg([i * 0.085, -0.285 + 0.011 * i * i, 0.705 - 0.013 * i * i], [0.034, 0.05, 0.035]), [0.72, 0.66, 0.54], 0.003)),
    lump(rope(horn, [0.06, 0.05, 0.036, 0.015]), lit, 0.03), lump(rope(m(horn), [0.06, 0.05, 0.036, 0.015]), lit, 0.03),
    // the rest of it: the turban's folds, that hide the horns by day
    ...[0, 1, 2, 3].map((i) => hollow(hoop([0, 0, 0], 0.745, 0.024, [Math.PI / 2 + 0.24 * (i - 1.5), 0.3 * (i - 1.5), 0], 1), deep, 0.02)).map((h) => ({ ...h, d: ((d) => (x: number, y: number, z: number): number => Math.max(d(x, y, z), z - 0.12))(h.d) })),
    ...[-1, 1].flatMap((k) => [hollow(hoop([k * 0.6, 0, 0], 0.33, 0.026, [0, Math.PI / 2, 0]), deep, 0.02), lump(egg([k * 0.7, 0, 0], [0.05, 0.13, 0.13]), lit, 0.02)]),
  ], 0.027), onyxPaint);
  ball.add(mesh(g, ONYX_OF()));
  const shards = Array.from({ length: 12 }, (_, i): Shard => {
    const [a, e, r] = [own(i, 30) * TAU, own(i, 31) * 1.6 - 0.8, 0.15 + 0.18 * own(i, 32)];
    const face = i === 0; // one piece keeps an eye and the half of a grin
    const q = face
      ? shade(carved([lump(chipped(broken([0, 0, 0], [0.34, 0.3, 0.2], 8, 41, 0.75), 0.015, 9, 1), ONYX, 0), hollow(egg([0.03, 0.08, 0.17], [0.12, 0.06, 0.06]), deep, 0.03), lump(egg([0.03, 0.08, 0.13], [0.065, 0.036, 0.04]), [0.8, 0.74, 0.6], 0), hollow(rope([[-0.2, -0.1, 0.16], [0, -0.14, 0.18], [0.2, -0.08, 0.14]], [0.03, 0.04, 0.02]), scaleRgb(ONYX, 0.2), 0.01)], 0.034), onyxPaint)
      : shade(carved([lump(chipped(broken([0, 0, 0], [r, r * 0.75, r * 0.9], 8, i + 40, 0.68), 0.012, 9, i), ONYX, 0)], 0.045), (x, y, z) => onyxPaint(x + i, y, z));
    return { mesh: mesh(q, ONYX_OF()), at: face ? [0, 0.1, 0.45] : [Math.cos(a) * 0.45, e * 0.45, Math.sin(a) * 0.45], r: face ? 0.16 : r * 0.58 };
  });
  return {
    ball, shape: [g], shards, rut: 0.3,
    perch({ walls: [a, b], foot }) { // a lintel of the same onyx on two squat brackets, a trough worn in it
      const o = new THREE.Group();
      const wide = a + b + 0.3;
      const lintel = hewn(wide, 0.4, 1.2, (b - a) / 2, foot - 0.17, 0, scaleRgb(ONYX, 1.1), { round: 0.04, wear: 0.01, cell: 0.12, seed: 2 });
      bent(lintel, (v) => { if (v.y > foot) v.y -= 0.14 * Math.max(0, 1 - (v.x / 0.62) ** 2) * (v.z > 0 ? 1 : Math.max(0, 1 - (v.z / 0.55) ** 2)); });
      const carvedBand = Array.from({ length: Math.floor(wide / 0.3) }, (_, i) => { // a row of little squat dancers, that have hoofs
        const x = -a + 0.1 + i * 0.3;
        const k = i % 2 ? 1 : -1;
        return tube([[x - 0.07 * k, foot - 0.31, 0.61], [x - 0.02 * k, foot - 0.22, 0.615], [x + 0.03 * k, foot - 0.16, 0.615], [x, foot - 0.07, 0.61], [x + 0.08 * k, foot - 0.04, 0.61]], (t) => 0.021 * (1 - 0.4 * t), scaleRgb(ONYX, 1.7), 5, 12);
      });
      const brackets = [-a, b].flatMap((w, i) => { const k = i ? -1 : 1; return [hewn(0.55, 0.36, 0.9, w + k * 0.2, foot - 0.54, 0, scaleRgb(ONYX, 0.95), { round: 0.06, seed: 5 + i }), hewn(0.32, 0.4, 0.66, w + k * 0.1, foot - 0.9, 0, scaleRgb(ONYX, 0.85), { round: 0.08, seed: 8 + i })]; });
      o.add(mesh(shade(join([lintel, ...carvedBand, ...brackets]), onyxPaint), ONYX_OF()));
      return o;
    },
  };
}

// ---- the hogshead ------------------------------------------------------------------------------------------------------------------------

const STAVES = 20;
const bilge = (x: number): number => 0.735 - 0.13 * (Math.abs(x) / 0.72) ** 2.1; // its radius at each x of its length
function stave(i: number): Geo {
  const w = TAU / STAVES;
  const n = 10;
  const at: number[] = [], col: number[] = [];
  const c = scaleRgb([0.47, 0.32, 0.19], 0.72 + 0.5 * own(i, 50));
  const lift = own(i, 51) > 0.8 ? 0.02 : 0; // one sprung out of true
  const p = (t: number, u: number, k: number): P3 => { const x = (t * 2 - 1) * 0.74; const r = bilge(x) - k * 0.045 + lift * Math.sin(Math.PI * t) - 0.008 * (1 - k) * Math.abs(u) ** 3; const a = i * w + (u * w * 0.485); return [x, Math.cos(a) * r, Math.sin(a) * r]; };
  const quad = (q: P3[], k: number): void => { for (const j of [0, 1, 2, 0, 2, 3]) { at.push(...q[j]!); col.push(...scaleRgb(c, k)); } };
  for (let j = 0; j < n; j++) {
    const [a, b] = [j / n, (j + 1) / n];
    for (const [u0, u1] of [[-1, -0.4], [-0.4, 0.4], [0.4, 1]] as const) quad([p(a, u0, 0), p(a, u1, 0), p(b, u1, 0), p(b, u0, 0)].reverse(), u0 === -0.4 ? 1.06 : 0.86);
    quad([p(a, -1, 1), p(a, 1, 1), p(b, 1, 1), p(b, -1, 1)], 0.5);
    quad([p(a, -1, 0), p(b, -1, 0), p(b, -1, 1), p(a, -1, 1)].reverse(), 0.4);
    quad([p(a, 1, 0), p(b, 1, 0), p(b, 1, 1), p(a, 1, 1)], 0.4);
  }
  quad([p(0, -1, 0), p(0, 1, 0), p(0, 1, 1), p(0, -1, 1)], 0.9);
  quad([p(1, -1, 0), p(1, 1, 0), p(1, 1, 1), p(1, -1, 1)].reverse(), 0.9);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return grained(flat(g), 3 + (i % 5));
}
const hoopAt = (x: number, c: Rgb): Geo => { const [a, b] = [bilge(x - 0.03) + 0.006, bilge(x + 0.03) + 0.006]; return turned([[a - 0.01, x - 0.03], [a + 0.009, x - 0.028], [b + 0.009, x + 0.028], [b - 0.01, x + 0.03]], c, 30).rotateZ(-Math.PI / 2); };
const headAt = (k: number): Geo => {
  const boards = Array.from({ length: 6 }, (_, i) => { const y = (i - 2.5) * 0.194; const half = Math.sqrt(Math.max(0.01, 0.575 ** 2 - (Math.abs(y) - 0.02) ** 2)); return grained(bar(0.035, 0.19, half * 2, k * 0.66, y, 0, scaleRgb([0.45, 0.31, 0.19], 0.7 + 0.4 * own(i + k * 9, 52)), 0.006), 4 + i); });
  return join([...boards, grained(bar(0.04, 0.95, 0.11, k * 0.69, 0, 0, scaleRgb([0.4, 0.27, 0.16], 0.9), 0.01), 5)]);
};
const SLIME = (): THREE.ShaderMaterial => stuff('whateleySlime', { texture: 'cloth', neutralCloth: true, gloss: [1, 34, 0.8] });

function cask(): Roller {
  const ball = new THREE.Group();
  const staves = Array.from({ length: STAVES }, (_, i) => stave(i));
  const rusty = (k: number): Rgb => scaleRgb(mixRgb(IRON, RUST, 0.35 + 0.4 * own(k, 53)), 1.15);
  const xs = [-0.66, -0.47, -0.22, 0.22, 0.47, 0.66];
  ball.add(mesh(join([...staves, headAt(-1), headAt(1)]), WOOD()), mesh(join([...xs.map((x, i) => hoopAt(x, rusty(i))), ...xs.map((x, i) => stud([x, Math.cos(i * 2) * (bilge(x) + 0.014), Math.sin(i * 2) * (bilge(x) + 0.014)], [0, Math.cos(i * 2), Math.sin(i * 2)], 0.018, scaleRgb(IRON, 1.5))), turned([[0.001, 0.02], [0.045, 0.018], [0.05, -0.02]], [0.5, 0.36, 0.22], 10).translate(0, 0.735, 0)]), METAL()));
  // where it was taken hold of: round prints as broad as a hand's span, of many mouths or feet, tarry and wet, that run
  const prints: Geo[] = [];
  for (let i = 0; i < 9; i++) {
    const [a, x, r] = [own(i, 54) * TAU, (own(i, 55) - 0.5) * 1.0, 0.09 + 0.07 * own(i, 56)];
    const blob = plate(Array.from({ length: 18 }, (_, j): [number, number] => { const q = (j / 18) * TAU; const k = r * (0.86 + 0.22 * Math.sin(q * 5 + i) + 0.14 * own(j, i + 60)); return [Math.cos(q) * k, Math.sin(q) * k]; }), 0.012, [0.16, 0.2, 0.12], [ring(r * 0.42, 9).reverse()], 0.004);
    const drips = [0, 1, 2].map((j) => tube([[(j - 1) * r * 0.6, -r * 0.7, 0], [(j - 1) * r * 0.62, -r * 1.3 - 0.06 * own(j, i + 61), 0]], (t) => 0.013 * (1.15 - 0.5 * t), [0.18, 0.23, 0.13], 5, 4));
    prints.push(bent(join([blob, ...drips]), (v) => { const [u, w] = [v.x + x, v.y]; const R = bilge(u) + 0.012 + v.z; const q = a + w / 0.74; v.set(u, Math.cos(q) * R, Math.sin(q) * R); }));
  }
  ball.add(mesh(shade(join(prints), (x, y, z) => 0.8 + 0.5 * noise3(x * 15, y * 15, z * 15)), SLIME()));
  const shards: Shard[] = staves.map((g, i): Shard => {
    const a = i * (TAU / STAVES);
    const q = g.clone().translate(0, -Math.cos(a) * 0.68, -Math.sin(a) * 0.68).rotateX(a);
    const cutAt = own(i, 57) > 0.55 ? own(i, 58) - 0.4 : 9; // broken across, or whole
    if (cutAt < 1) bent(q, (v) => { if (v.x > cutAt) v.x = cutAt + (v.x - cutAt) * 0.12 + 0.05 * Math.sin(v.z * 90 + v.y * 60); });
    return { mesh: mesh(q, WOOD()), at: [0, Math.cos(a) * 0.68, Math.sin(a) * 0.68], r: 0.035 };
  });
  for (const [i, x] of [-0.47, 0.22, 0.66].entries()) { const h = hoopAt(x, rusty(i)).translate(-x, 0, 0); shards.push({ mesh: mesh(bent(h, (v) => void (v.z *= 0.8 + 0.1 * i)).rotateZ(Math.PI / 2), METAL()), at: [x, 0, 0], r: 0.04 }); }
  for (const k of [-1, 1]) shards.push({ mesh: mesh(headAt(k).translate(-k * 0.67, 0, 0).rotateZ(Math.PI / 2), WOOD()), at: [k * 0.67, 0, 0], r: 0.04 });
  return {
    ball, shape: [join([...staves, ...xs.map((x) => hoopAt(x, IRON))])], shards, rut: 0.34,
    perch({ walls: [a, b], foot, high }) { // the edge of the loft: two joists, a floor of loose boards, chocks, and the hay that hangs off it
      const o = new THREE.Group();
      const [wide, mid] = [a + b + 0.2, (b - a) / 2];
      const old = (k: number): Rgb => scaleRgb(OAK, 0.6 + 0.35 * own(k, 70));
      const wood = [
        ...[-0.62, 0.58].map((z, i) => grained(bar(wide, 0.22, 0.16, mid, foot - 0.17, z, old(i), 0.02), 3 + i)),
        ...Array.from({ length: Math.floor(wide / 0.24) }, (_, i) => grained(bar(0.215, 0.04, 1.42 + 0.16 * own(i, 71), -a + 0.02 + i * 0.24, foot - 0.03, 0.03 * own(i, 72), old(i + 5), 0.008), 7 + i)),
        ...[-1, 1].map((k) => grained(bar(0.13, high - foot + 0.1, 0.13, k > 0 ? b - 0.12 : -a + 0.12, (high + foot) / 2, -0.55, old(k + 40), 0.02), 9)),
        ...[-1, 1].map((k) => bar(0.3, 0.09, 0.16, k * 0.4, foot + 0.03, 0.42, old(k + 50), 0.02).rotateY(0)),
      ];
      const hay = Array.from({ length: 240 }, (_, i) => {
        const [x, z] = [-a + own(i, 73) * (a + b), own(i, 74) < 0.6 ? 0.55 + 0.2 * own(i, 75) : -0.6 + 1.0 * own(i, 75)];
        const [q, hung] = [own(i, 76) * TAU, z > 0.6 ? 0.1 + 0.35 * own(i, 77) : 0];
        return tube([[x, foot + 0.02 + 0.09 * own(i, 78), z], [x + Math.cos(q) * 0.1, foot + 0.03 - hung * 0.2, z + Math.abs(Math.sin(q)) * 0.1], [x + Math.cos(q) * 0.17, foot + 0.01 - hung, z + 0.06 + 0.08 * Math.sin(q)]], 0.0065, scaleRgb([0.66, 0.54, 0.27], 0.6 + 0.6 * own(i, 79)), 3, 4);
      });
      o.add(mesh(join(wood), WOOD()), mesh(join(hay), CLOTH()));
      return o;
    },
  };
}

export const ROLLERS = { hillstone, lengstone, cask } as const;
