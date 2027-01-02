/**
 * Khephnes's case (2027-01-02; data/placePeople/khephnes.ts): what the Great Race keeps a book in, and his own writing on it. "The records ...
 * were bound into books that opened from the top, and were kept in individual cases of a strange, extremely light rustless metal of greyish hue,
 * decorated with mathematical designs"; and of one that is taken down: "The odd mechanism of the hooked fastener was perfectly well known to me,
 * and I snapped up the still rustless and workable lid and drew out the book within" (The Shadow Out of Time). Render only.
 */

import * as THREE from 'three';
import { p, slab, V } from '../curioKit';
import type { ErrandForm } from '../errandCurios';
import { cyl } from '../lootKit';
import { box } from '../meshKit';
import { scaleRgb, type Rgb } from '../palette';

const GREY: Rgb = [0.52, 0.55, 0.58];
const [W, H, D] = [0.226, 0.302, 0.021]; // a ledger's, metres

function plate(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-w / 2 + r, -h / 2);
  s.lineTo(w / 2 - r, -h / 2).quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
  s.lineTo(w / 2, h / 2 - r).quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
  s.lineTo(-w / 2 + r, h / 2).quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
  s.lineTo(-w / 2, -h / 2 + r).quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  return s;
}

export function khephnesCase(): ErrandForm {
  const lid = 0.03;
  const body = slab(plate(W, H - lid, 0.006), D, 0.0016, GREY, 2).translate(0, -lid / 2, 0);
  const cap = slab(plate(W + 0.003, lid, 0.005), D + 0.003, 0.0016, scaleRgb(GREY, 1.08), 2).translate(0, H / 2 - lid / 2 + 0.0008, 0);
  const at = V(0, H / 2 - lid, D / 2 + 0.003);
  const hook = [box(0.012, 0.034, 0.003, at.x, at.y, at.z, scaleRgb(GREY, 0.8)), cyl(0.006, 0.006, 0.005, scaleRgb(GREY, 1.2), 16).rotateX(Math.PI / 2).translate(at.x, at.y - 0.012, at.z)];
  return {
    parts: [p('metal', [body, cap]), p('metal', hook)],
    pose: { way: 'stand', spin: 'sway', from: 0.3, pitch: 0.08, fill: 0.94 }, size: 1.3, on: 'stone', lies: [-1.3, 0, 0.14], lift: 0.02,
  };
}
