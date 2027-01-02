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
const HIDE: Rgb = [0.34, 0.215, 0.135];
const THONG: Rgb = [0.3, 0.16, 0.095];

const smooth = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** A curve through points given as [v, x]. */
const through = (points: readonly (readonly [number, number])[]) => (v: number): number => {
  const i = Math.max(1, points.findIndex(([a]) => a >= v));
  const [[a, x], [b, y]] = [points[i - 1]!, points[i]!];
  return x + (y - x) * smooth(a, b, v);
};
/** The sole's two edges from the heel (0) to the toes (1), metres from its middle line: a left one, its arch and its great toe to the right as the foot stands in it. */
const inner = through([[0, 0.004], [0.03, 0.019], [0.1, 0.029], [0.22, 0.0285], [0.42, 0.0215], [0.6, 0.031], [0.74, 0.0395], [0.88, 0.037], [0.96, 0.027], [1, 0.012]]);
const outer = through([[0, -0.004], [0.03, -0.02], [0.1, -0.0295], [0.25, -0.032], [0.45, -0.0345], [0.66, -0.041], [0.78, -0.039], [0.89, -0.028], [0.96, -0.013], [1, 0.006]]);

const HEEL = V(-0.001, 0, -LONG / 2 + 0.032); // where his weight went
const wornAt = (x: number, z: number): number => Math.max(0, 1 - Math.hypot((x - HEEL.x) / 0.021, (z - HEEL.z) / 0.026)); // 1 at the thinnest
const ball = (x: number, z: number): number => Math.max(0, 1 - Math.hypot((x - 0.012) / 0.03, (z - 0.062) / 0.034));

export function barzaisSandal(): ErrandForm {
  const rise = (v: number): number => 0.016 * smooth(0.7, 1, v) ** 1.5 + 0.007 * smooth(0.25, 0, v) + 0.004 * Math.sin(v * Math.PI); // dried, it has curled up at the toes
  const upper = (x: number, z: number, v: number): number => rise(v) + 0.0028 - 0.0024 * smooth(0, 0.7, wornAt(x, z)) - 0.0011 * ball(x, z);
  const under = (x: number, z: number, v: number): number => rise(v) - 0.0034 + 0.0016 * smooth(0.1, 0.8, wornAt(x, z));
  const point = (u: number, v: number, y: (x: number, z: number, v: number) => number): THREE.Vector3 => {
    const [a, b] = [outer(v), inner(v)];
    const ragged = 1 + 0.012 * Math.sin(v * 61) + 0.008 * Math.sin(v * 143);
    const x = (a + (b - a) * u) * ragged;
    const z = (v - 0.5) * LONG;
    const edge = 1 - (2 * u - 1) ** 8;
    return V(x, y(x, z, v) - (1 - edge) * 0.0012 * (y === upper ? 1 : -1), z);
  };
  const cracked = (x: number, z: number): number => Math.max(0, Math.sin(z * 310 + 2.2 * Math.sin(x * 120)) - 0.86) * 5;
  const top = skin(40, 110, (u, v) => point(1 - u, v, upper), (_u, v, q) => {
    const [w, b] = [wornAt(q.x, q.z), ball(q.x, q.z)];
    const print = Math.max(0, 1 - Math.hypot((q.x - 0.002) / 0.03, (Math.abs(v - 0.5) - 0.2) / 0.26)); // where a foot has made it dark and smooth
    let c = mixRgb(HIDE, [0.17, 0.11, 0.075], 0.55 * print + 0.3 * b);
    c = mixRgb(c, [0.66, 0.5, 0.34], 0.85 * smooth(0.3, 0.72, w)); // the skin is off it
    c = mixRgb(c, [0.9, 0.76, 0.54], smooth(0.74, 0.9, w)); // and at one place the light comes through
    c = mixRgb(c, [0.06, 0.045, 0.035], Math.min(0.8, cracked(q.x, q.z) * (0.35 + 0.65 * Math.min(1, w * 3))));
    return scaleRgb(c, 0.92 + 0.16 * chance(Math.round(q.x * 700) * 41 + Math.round(q.z * 700), 231));
  });
  const bottom = skin(40, 110, (u, v) => point(u, v, under), (_u, _v, q) => mixRgb(mixRgb(scaleRgb(HIDE, 0.72), [0.5, 0.42, 0.33], 0.5 * ball(q.x, q.z)), [0.84, 0.68, 0.48], smooth(0.35, 0.85, wornAt(q.x, q.z))));
  const side = [0, 1].map((s) => skin(3, 110, (u, v) => point(s, v, upper).lerp(point(s, v, under), s ? u : 1 - u), (u, v) => scaleRgb(HIDE, (Math.abs(u - 0.5) < 0.2 ? 0.34 : 0.8) + 0.1 * Math.sin(v * 190)))); // two thicknesses, and the line between them
  const stitches = Array.from({ length: 46 }, (_, i) => { // sewn round, a finger's breadth in
    const v = 0.05 + (i % 23) / 24.5;
    const s = i < 23 ? 0.09 : 0.91;
    const [a, b] = [point(s, v, upper), point(s, v + 0.016, upper)];
    return tube([a.clone().add(V(0, 0.0001, 0)), a.clone().lerp(b, 0.5).add(V(0, 0.0009, 0)), b.add(V(0, 0.0001, 0))], 0.00055, [0.55, 0.43, 0.28], 4, 5);
  }).filter((_, i) => i % 23 < 2 || chance(i, 233) > 0.24);
  // The thongs, each with its root in the sole and its slack toward the sky.
  const shine = (t: number, a: number): Rgb => scaleRgb(mixRgb(THONG, [0.5, 0.3, 0.18], 0.4 + 0.4 * Math.sin(t * 46)), Math.abs(Math.cos(a)) > 0.5 ? 1.1 : 0.7);
  const on = (x: number, v: number): THREE.Vector3 => V(x, rise(v) + 0.001, (v - 0.5) * LONG);
  const toe = on(0.012, 0.83);
  const [ear, far] = [on(0.0255, 0.37), on(-0.0335, 0.37)];
  const knot = V(0.006, 0.083, 0.058);
  const flatOn = V(0, 0, 1);
  const thongs = [
    strip([toe, V(0.0125, 0.03, 0.098), V(0.009, 0.06, 0.08), knot], 0.0062, 0.0021, flatOn, shine, 0.5),
    strip([knot, V(0.02, 0.099, 0.03), V(0.0335, 0.085, -0.004), V(0.034, 0.045, -0.029), V(0.0275, 0.012, -0.037), ear], 0.0056, 0.002, flatOn, shine, 0.9), // to the ear on the one side...
    strip([knot, V(-0.012, 0.101, 0.03), V(-0.037, 0.09, -0.002), V(-0.0425, 0.048, -0.029), V(-0.036, 0.013, -0.037), far], 0.0056, 0.002, flatOn, shine, -0.9), // ...and on the other
    strip([ear, V(0.033, 0.036, -0.052), V(0.034, 0.082, -0.079), V(0.012, 0.113, -0.101), V(-0.016, 0.116, -0.1), V(-0.041, 0.086, -0.078), V(-0.0405, 0.038, -0.052), far], 0.0066, 0.0021, V(1, 0, 0), shine, 0), // the one behind the heel, standing where no heel is
    strip([V(0.0335, 0.07, -0.0735), V(0.045, 0.105, -0.066), V(0.039, 0.148, -0.05), V(0.05, 0.188, -0.046), V(0.045, 0.214, -0.035)], 0.005, 0.0018, V(1, 0, 0), shine, 1.6), // and the two ends it was tied with, loose, and straight up
    strip([V(-0.0405, 0.074, -0.072), V(-0.05, 0.112, -0.058), V(-0.041, 0.142, -0.04), V(-0.047, 0.172, -0.03)], 0.005, 0.0018, V(1, 0, 0), shine, -1.4),
  ];
  const wrap = (at: THREE.Vector3, r: number, tilt: number): THREE.BufferGeometry[] => [0, 1, 2].map((i) => closed(skin(14, 6, (u, v) => {
    const [q, w] = [u * Math.PI * 2, v * Math.PI * 2];
    const R = r + Math.cos(w) * 0.0017;
    return V(Math.cos(q) * R, Math.sin(w) * 0.0015 + (i - 1) * 0.0027 + 0.0009 * Math.sin(q), Math.sin(q) * R * 0.8).applyAxisAngle(V(0, 0, 1), tilt + i * 0.16).add(at);
  }, (u) => scaleRgb(THONG, 1 + 0.25 * Math.sin(u * 12 + i))), 14, 6));
  const ties = [...wrap(knot, 0.0052, 0.2), ...wrap(V(0.0336, 0.073, -0.0745), 0.0045, 0.5), ...wrap(V(-0.0407, 0.077, -0.0735), 0.0045, -0.5)];
  const ears = [ear, far].map((at, i) => closed(skin(12, 4, (u, v) => {
    const q = u * Math.PI * 2;
    return V(at.x + (i ? -1 : 1) * (0.0012 + 0.002 * v), at.y - 0.002 + Math.sin(q) * (0.0092 - 0.001 * v) + 0.005, at.z + Math.cos(q) * (0.0125 - 0.002 * v));
  }, () => scaleRgb(HIDE, 0.9)), 12, 4));
  const tilt = (g: THREE.BufferGeometry): THREE.BufferGeometry => g.rotateX(0.14).rotateZ(-0.1);
  return {
    parts: [p('leather', [top, bottom, ...side, ...ears].map(tilt)), p('leather', [...thongs, ...ties].map(tilt)), p('cloth', stitches.map(tilt))],
    pose: { way: 'stand', spin: 'sway', from: 0.72, pitch: 0.42, fill: 0.9 }, size: 1.25, on: 'stone', lift: 0.006,
  };
}
