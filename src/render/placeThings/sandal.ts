/**
 * Barzai's left sandal (2027-01-02; data/placePeople/barzai.ts): three hundred years old and as dry as a leaf, "It weighs less than nothing, and has to
 * be held down." He went up Hatheg-Kla in it and fell into the sky (The Other Gods), and since then what is his falls upward: its thongs hang
 * up. He was a great walker, and the heel is all but gone. Render only.
 */

import * as THREE from 'three';
import { chance, p, tube, V } from '../curioKit';
import type { ErrandForm } from '../errandCurios';
import { mixRgb, scaleRgb, type Rgb } from '../palette';
import { closed, skin, strip } from './skin';

const LONG = 0.29;
const HIDE: Rgb = [0.42, 0.29, 0.195];
const THONG: Rgb = [0.33, 0.19, 0.12];

const smooth = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** A curve through points given as [v, x], with no corner in it. */
const through = (points: readonly (readonly [number, number])[]) => (v: number): number => {
  const i = Math.max(1, points.findIndex(([a]) => a >= v));
  const at = (k: number): readonly [number, number] => points[Math.min(points.length - 1, Math.max(0, k))]!;
  const slope = (k: number): number => (at(k + 1)[1] - at(k - 1)[1]) / Math.max(1e-4, at(k + 1)[0] - at(k - 1)[0]);
  const [[a, x], [b, y]] = [at(i - 1), at(i)];
  const [w, t] = [b - a, (v - a) / (b - a)];
  return x * (1 + 2 * t) * (1 - t) ** 2 + slope(i - 1) * w * t * (1 - t) ** 2 + y * t * t * (3 - 2 * t) + slope(i) * w * t * t * (t - 1);
};
/** The sole's two edges from the heel (0) to the toes (1), metres from its middle line: a left one, its arch and its great toe to the right as the foot stands in it. */
const inner = through([[0, 0.03], [0.16, 0.0305], [0.42, 0.0225], [0.6, 0.031], [0.76, 0.041], [0.9, 0.0415], [1, 0.039]]);
const outer = through([[0, -0.031], [0.2, -0.0325], [0.45, -0.036], [0.68, -0.0435], [0.84, -0.037], [1, -0.02]]);
/** How much of that breadth there is where the sole is rounded off, at the heel and before the toes. */
const cap = (v: number): number => Math.sqrt(Math.max(0.0004, 1 - Math.max(0, 1 - v / 0.1) ** 2 - Math.max(0, (v - 0.86) / 0.14) ** 2.2));

const HEEL = V(-0.001, 0, -LONG / 2 + 0.032); // where his weight went
const wornAt = (x: number, z: number): number => Math.max(0, 1 - Math.hypot((x - HEEL.x) / 0.021, (z - HEEL.z) / 0.026)); // 1 at the thinnest
const ball = (x: number, z: number): number => Math.max(0, 1 - Math.hypot((x - 0.012) / 0.03, (z - 0.062) / 0.034));

export function barzaisSandal(): ErrandForm {
  const rise = (v: number): number => 0.016 * smooth(0.7, 1, v) ** 1.5 + 0.007 * smooth(0.25, 0, v) + 0.004 * Math.sin(v * Math.PI); // dried, it has curled up at the toes
  const upper = (x: number, z: number, v: number): number => rise(v) + 0.0028 - 0.0024 * smooth(0, 0.7, wornAt(x, z)) - 0.0011 * ball(x, z);
  const under = (x: number, z: number, v: number): number => rise(v) - 0.0034 + 0.0016 * smooth(0.1, 0.8, wornAt(x, z));
  const point = (u: number, along: number, y: (x: number, z: number, v: number) => number): THREE.Vector3 => {
    const v = Math.min(1, Math.max(0, along));
    const [a, b] = [outer(v), inner(v)];
    const frayed = 1 + 0.004 * Math.sin(v * 47) + 0.004 * Math.sin(v * 143);
    const x = (a + b) / 2 + (b - a) * (u - 0.5) * cap(v) * frayed;
    const z = (v - 0.5) * LONG;
    const edge = 1 - (2 * u - 1) ** 8;
    return V(x, y(x, z, v) - (1 - edge) * 0.0012 * (y === upper ? 1 : -1), z);
  };
  const row = (t: number): number => (1 - Math.cos(t * Math.PI)) / 2; // (more rows where it is rounded off)
  const cracked = (x: number, z: number): number => Math.max(0, Math.sin(z * 310 + 2.2 * Math.sin(x * 120)) - 0.86) * 5;
  const top = skin(40, 130, (u, v) => point(1 - u, row(v), upper), (_u, v, q) => {
    const [w, b] = [wornAt(q.x, q.z), ball(q.x, q.z)];
    const print = Math.max(0, 1 - Math.hypot((q.x - 0.002) / 0.03, (Math.abs(row(v) - 0.5) - 0.2) / 0.26)); // where a foot has made it dark and smooth
    let c = mixRgb(HIDE, [0.24, 0.15, 0.1], 0.55 * print + 0.3 * b);
    c = mixRgb(c, [0.8, 0.62, 0.42], 0.85 * smooth(0.3, 0.72, w)); // the skin is off it
    c = mixRgb(c, [1, 0.9, 0.68], smooth(0.74, 0.9, w)); // and at one place the light comes through
    c = mixRgb(c, [0.06, 0.045, 0.035], Math.min(0.8, cracked(q.x, q.z) * (0.35 + 0.65 * Math.min(1, w * 3))));
    return scaleRgb(c, 0.92 + 0.16 * chance(Math.round(q.x * 700) * 41 + Math.round(q.z * 700), 231));
  });
  const bottom = skin(40, 130, (u, v) => point(u, row(v), under), (_u, _v, q) => mixRgb(mixRgb(scaleRgb(HIDE, 0.72), [0.5, 0.42, 0.33], 0.5 * ball(q.x, q.z)), [0.84, 0.68, 0.48], smooth(0.35, 0.85, wornAt(q.x, q.z))));
  const side = [0, 1].map((s) => skin(3, 130, (u, v) => point(s, row(v), upper).lerp(point(s, row(v), under), s ? u : 1 - u), (u, v) => scaleRgb(HIDE, (Math.abs(u - 0.5) < 0.2 ? 0.34 : 0.8) + 0.1 * Math.sin(v * 190)))); // two thicknesses, and the line between them
  const stitches = Array.from({ length: 46 }, (_, i) => { // sewn round, a finger's breadth in
    const v = 0.05 + (i % 23) / 24.5;
    const s = i < 23 ? 0.09 : 0.91;
    const [a, b] = [point(s, v, upper), point(s, v + 0.016, upper)];
    return tube([a.clone().add(V(0, 0.0001, 0)), a.clone().lerp(b, 0.5).add(V(0, 0.0009, 0)), b.add(V(0, 0.0001, 0))], 0.00055, [0.55, 0.43, 0.28], 4, 5);
  }).filter((_, i) => i % 23 < 2 || chance(i, 233) > 0.24);
  // The thongs, each with its root in the sole and its slack toward the sky.
  const shine = (t: number, a: number): Rgb => scaleRgb(mixRgb(THONG, [0.6, 0.39, 0.26], 0.4 + 0.4 * Math.sin(t * 46)), Math.abs(Math.cos(a)) > 0.5 ? 1.1 : 0.7);
  const on = (x: number, v: number): THREE.Vector3 => V(x, rise(v) + 0.001, (v - 0.5) * LONG);
  const toe = on(0.012, 0.83);
  const [ear, far] = [on(0.0255, 0.37), on(-0.0335, 0.37)];
  const knot = V(0.006, 0.083, 0.058);
  const flatOn = V(0, 0, 1);
  const thongs = [
    strip([toe, V(0.0125, 0.03, 0.098), V(0.009, 0.06, 0.08), knot], 0.0092, 0.0026, flatOn, shine, 0.5),
    strip([knot, V(0.02, 0.099, 0.03), V(0.0335, 0.085, -0.004), V(0.034, 0.045, -0.029), V(0.0275, 0.012, -0.037), ear], 0.0084, 0.0024, flatOn, shine, 0.9), // to the ear on the one side...
    strip([knot, V(-0.012, 0.101, 0.03), V(-0.037, 0.09, -0.002), V(-0.0425, 0.048, -0.029), V(-0.036, 0.013, -0.037), far], 0.0084, 0.0024, flatOn, shine, -0.9), // ...and on the other
    strip([ear, V(0.033, 0.036, -0.052), V(0.034, 0.082, -0.079), V(0.012, 0.113, -0.101), V(-0.016, 0.116, -0.1), V(-0.041, 0.086, -0.078), V(-0.0405, 0.038, -0.052), far], 0.0095, 0.0026, V(1, 0, 0), shine, 0), // the one behind the heel, standing where no heel is
    strip([V(0.0335, 0.07, -0.0735), V(0.045, 0.105, -0.066), V(0.039, 0.148, -0.05), V(0.05, 0.188, -0.046), V(0.045, 0.214, -0.035)], 0.0075, 0.0022, V(1, 0, 0), shine, 1.6), // and the two ends it was tied with, loose, and straight up
    strip([V(-0.0405, 0.074, -0.072), V(-0.05, 0.112, -0.058), V(-0.041, 0.142, -0.04), V(-0.047, 0.172, -0.03)], 0.0075, 0.0022, V(1, 0, 0), shine, -1.4),
  ];
  const wrap = (at: THREE.Vector3, r: number, tilt: number): THREE.BufferGeometry[] => [0, 1, 2].map((i) => closed(skin(14, 6, (u, v) => {
    const [q, w] = [u * Math.PI * 2, v * Math.PI * 2];
    const R = r + Math.cos(w) * 0.0017;
    return V(Math.cos(q) * R, Math.sin(w) * 0.0015 + (i - 1) * 0.0027 + 0.0009 * Math.sin(q), Math.sin(q) * R * 0.8).applyAxisAngle(V(0, 0, 1), tilt + i * 0.16).add(at);
  }, (u) => scaleRgb(THONG, 1 + 0.25 * Math.sin(u * 12 + i))), 14, 6));
  const ties = [...wrap(knot, 0.0052, 0.2), ...wrap(V(0.0336, 0.073, -0.0745), 0.0045, 0.5), ...wrap(V(-0.0407, 0.077, -0.0735), 0.0045, -0.5)];
  const ears = [ear, far].map((at, i) => skin(10, 12, (u, v) => { // a tongue of the sole's own leather, turned up, with the thong through it
    const wide = 0.0105 * Math.sqrt(Math.max(0.01, 1 - Math.max(0, v - 0.45) ** 2 * 3.3));
    return V(at.x + (i ? -1 : 1) * (0.0052 - 0.0022 * v + 0.0006 * Math.sin(u * 9)), at.y - 0.0035 + 0.0195 * v, at.z + (u - 0.5) * 2 * wide);
  }, (u, v) => scaleRgb(HIDE, (Math.hypot(u - 0.5, (v - 0.62) * 0.9) < 0.17 ? 0.3 : 1) * (0.84 + 0.2 * v))));
  const tilt = (g: THREE.BufferGeometry): THREE.BufferGeometry => g.rotateX(0.14).rotateZ(-0.1);
  return {
    parts: [p('leather', [top, bottom, ...side, ...ears].map(tilt)), p('leather', [...thongs, ...ties].map(tilt)), p('cloth', stitches.map(tilt))],
    pose: { way: 'stand', spin: 'sway', from: -1.05, pitch: 0.46, fill: 1.02 }, size: 1.25, on: 'stone', lift: 0.02, alive: { parts: [0, 1, 2], way: 'tug', about: [0, 0, 0] },
  };
}
