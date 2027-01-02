/**
 * Khephnes's case (2027-01-02; data/placePeople/khephnes.ts): what the Great Race keeps a book in, and his own writing on it. "The records ...
 * were bound into books that opened from the top, and were kept in individual cases of a strange, extremely light rustless metal of greyish hue,
 * decorated with mathematical designs"; and of one that is taken down: "The odd mechanism of the hooked fastener was perfectly well known to me,
 * and I snapped up the still rustless and workable lid and drew out the book within"; its designs are "curved mathematical designs in low
 * relief", and its "movable fastener" will hook into a coat's collar (The Shadow Out of Time). On theirs the title stands in "curvilinear
 * hieroglyphs"; a captive writes in his own hand (hieratic.ts). It is as it was made: nothing in that place wears. Render only.
 */

import * as THREE from 'three';
import { p, slab, tube, V } from '../curioKit';
import type { ErrandForm } from '../errandCurios';
import { cyl } from '../lootKit';
import { box } from '../meshKit';
import { scaleRgb, type Rgb } from '../palette';
import { account } from './hieratic';
import type { Lay } from './lettering';
import { skin } from './skin';

const GREY: Rgb = [0.5, 0.535, 0.575];
const BLACK: Rgb = [0.035, 0.03, 0.035];
const RED: Rgb = [0.66, 0.1, 0.06];
const [W, H, D] = [0.226, 0.302, 0.021]; // a ledger's, metres
const LID = 0.034;

function plate(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-w / 2 + r, -h / 2);
  s.lineTo(w / 2 - r, -h / 2).quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
  s.lineTo(w / 2, h / 2 - r).quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
  s.lineTo(-w / 2 + r, h / 2).quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
  s.lineTo(-w / 2, -h / 2 + r).quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  return s;
}

/** A curve raised on the metal: a low ridge, round above. */
const ridge = (points: readonly THREE.Vector3[], r: number, c: Rgb): THREE.BufferGeometry => tube(points, r, c, 6, points.length * 2, 1, true);

export function khephnesCase(): ErrandForm {
  const front = D / 2;
  const body = slab(plate(W, H - LID, 0.007), D, 0.0018, GREY, 3).translate(0, -LID / 2, 0);
  const cap = slab(plate(W + 0.0036, LID, 0.006), D + 0.0036, 0.0018, scaleRgb(GREY, 1.05), 3).translate(0, H / 2 - LID / 2 + 0.0012, 0);
  const swell = (x: number, y: number): number => 0.0026 * (1 - (x / (W / 2)) ** 2) * (1 - ((y + LID / 2) / ((H - LID) / 2)) ** 2); // thin plate, drawn: it swells a hair toward its middle, and light runs over it
  const on: Lay = (x, y) => V(x, y, front + swell(x, y));
  const [fw, fh] = [W - 0.016, H - LID - 0.016];
  const face = skin(28, 32, (u, v) => on((u - 0.5) * fw, (v - 0.5) * fh - LID / 2).add(V(0, 0, 0.0001)), (u, v) => scaleRgb(GREY, 0.96 + 0.1 * v + 0.05 * Math.sin(u * 3)));
  const gap = box(W - 0.003, 0.0016, D - 0.001, 0, H / 2 - LID + 0.0004, 0, scaleRgb(GREY, 0.25));
  // The design: one circle rolled round within another, and drawn from nearer and nearer its middle, so that its loops open into waves and the waves into a ring.
  const [cx, cy] = [0, -0.048];
  const design = [0, 1, 2, 3, 4, 5].map((i) => {
    const [R, r, d] = [0.0655, 0.0655 / 7, 0.0295 - i * 0.0052];
    const n = 168;
    return ridge(Array.from({ length: n }, (_, k) => {
      const t = (k / n) * Math.PI * 2;
      return on(cx + (R - r) * Math.cos(t) + d * Math.cos(((R - r) / r) * t), cy + (R - r) * Math.sin(t) - d * Math.sin(((R - r) / r) * t));
    }), 0.00082, scaleRgb(GREY, 1.16 - i * 0.03));
  });
  const heart = Array.from({ length: 5 }, (_, i) => ridge(Array.from({ length: 40 }, (_, k) => {
    const t = (k / 40) * Math.PI * 2;
    const r = 0.021 * (1 - i * 0.19);
    return on(cx + Math.cos(t) * r, cy + 0.021 - r + Math.sin(t) * r);
  }), 0.0007, scaleRgb(GREY, 1.14))); // and in the middle circles that touch at one point
  const frame = [0, 1].map((i) => {
    const [w, h] = [W / 2 - 0.011 - i * 0.0042, (H - LID) / 2 - 0.011 - i * 0.0042];
    return ridge(Array.from({ length: 120 }, (_, k) => {
      const t = (k / 120) * Math.PI * 2;
      const q = (Math.abs(Math.cos(t)) ** 7 + Math.abs(Math.sin(t)) ** 7) ** (-1 / 7);
      return on(w * q * Math.cos(t), -LID / 2 + h * q * Math.sin(t));
    }), 0.0009 - i * 0.0002, scaleRgb(GREY, 1.12));
  });
  // The fastener: an arm hinged on the lid's far side, over the top, and down to a knob with turnings in it, whose neck its hook goes round.
  const top = H / 2 + 0.0012;
  const way = new THREE.CatmullRomCurve3([V(0, top - 0.017, -front - 0.0042), V(0, top + 0.001, -front - 0.005), V(0, top + 0.0092, -0.004), V(0, top + 0.0075, 0.007), V(0, top - 0.006, front + 0.0062), V(0, top - 0.022, front + 0.0058), V(0, top - 0.038, front + 0.0052)]);
  const square = (x: number): number => Math.sign(x) * Math.abs(x) ** 0.5;
  const strap = skin(8, 46, (u, v) => {
    const q = u * Math.PI * 2;
    const off = way.getTangentAt(v).cross(V(1, 0, 0));
    return way.getPointAt(v).add(V(square(Math.cos(q)) * (0.0068 - 0.0022 * v), 0, 0)).addScaledVector(off, square(Math.sin(q)) * 0.0013);
  }, () => scaleRgb(GREY, 0.86));
  const neck = V(0, top - 0.0455, front);
  const hook = tube(Array.from({ length: 12 }, (_, i) => V(neck.x + Math.sin(0.35 + i * 0.43) * 0.0076, neck.y + Math.cos(0.35 + i * 0.43) * 0.0076, front + 0.005)), 0.0023, scaleRgb(GREY, 0.86), 7, 40, 0.55);
  const knob = [
    cyl(0.0038, 0.0044, 0.0068, scaleRgb(GREY, 0.7), 16).rotateX(Math.PI / 2).translate(neck.x, neck.y, front + 0.003),
    cyl(0.0052, 0.0062, 0.0026, scaleRgb(GREY, 1.22), 22).rotateX(Math.PI / 2).translate(neck.x, neck.y, front + 0.0082),
    ...Array.from({ length: 7 }, (_, i) => box(0.0009, 0.0036, 0.0008, 0, 0.0034, 0, scaleRgb(GREY, 0.42)).rotateZ((i / 7) * Math.PI * 2).translate(neck.x, neck.y, front + 0.0096)),
  ];
  const hinge = [-1, 0, 1].map((s) => cyl(0.0026, 0.0026, 0.0052, scaleRgb(GREY, s ? 0.95 : 0.75), 12).rotateZ(Math.PI / 2).translate(s * 0.0056, top - 0.0175, -front - 0.003));
  const back = [-1, 1].map((s) => cyl(0.0024, 0.0024, 0.052, scaleRgb(GREY, 0.9), 12).rotateZ(Math.PI / 2).translate(s * 0.07, H / 2 - LID + 0.001, -front - 0.0014));
  const wrote = account(W / 2 - 0.0195, 0.043, 0.0265, BLACK, RED, (x, y) => on(x, y).add(V(0, 0, 0.0006)));
  return {
    parts: [{ ...p('metal', [body, cap, gap, face]), grain: 16 }, p('metal', [...design, ...heart, ...frame]), p('metal', [strap, hook, ...knob, ...hinge, ...back]), p('cloth', wrote.geo)],
    pose: { way: 'stand', spin: 'sway', from: 0.24, pitch: 0.07, fill: 0.95 }, size: 1.3, on: 'stone', lies: [-1.3, 0, 0.14], lift: 0.026,
  };
}
