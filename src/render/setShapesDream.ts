/**
 * What burns in the Cavern of Flame, and what the sculptures of the Stairs of Slumber stand on (round 122, asked: the cavern and the whole of the stairs "way more lore accurate"; 2027-01-02, asked: "anything
 * crude in the cavern or stairs can be replaced by generating fitting tripo models": its stones, its effigies and its sphinxes had been boxes, and the sculptures that stand for them are drawn by
 * render/gulf/statues.ts; here are their fires, the ground under them, and what was worth keeping). In the piece's own frame, feet at the origin, facing +z. Render only: geometry.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { hash2 } from '../core/rng';
import type { Prop } from '../world/props';
import { bowlFire, fireSpot, tongues } from './fireSpot';
import { box, tileUv, tint } from './meshKit';
import { BASE, mixRgb, scaleRgb, type Rgb } from './palette';
import type { Piece } from './propShapes';

const merged = (parts: THREE.BufferGeometry[]): THREE.BufferGeometry => mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)));
const EMBER: Rgb = [1, 0.42, 0.12];
const stone = (p: Prop): Rgb => (p.set?.tint ? mixRgb(scaleRgb(BASE.seaGrey, 1.7), p.set.tint, 0.6) : scaleRgb(BASE.seaGrey, 1.7));
const cube = (w: number, h: number, d: number, x: number, y: number, z: number, c: Rgb): THREE.BufferGeometry => tileUv(box(w, h, d, x, y, z, c, 1), Math.max(w, d), h);

/** The flame of the Cavern of Flame at its foot: the coals in the rift, a fire taller than a man out of them, and lesser tongues about it; the pillar that it is goes up from there (render/gulf/pillar.ts). `w` the kerb's radius. */
export function cleft(p: Prop): Piece[] {
  const r = p.w * 0.5; // the rift's, within its kerb
  const fires: Piece[] = [{ mat: 'glow', ...bowlFire('fire', [0, 0.14, 0], r * 0.58, 4, 2) }]; // (round 123: four times a fire's height, its light high in it)
  for (let i = 0; i < 3; i++) { // lesser tongues licking up from the rift's edges
    const a = (i / 3) * Math.PI * 2 + 0.5;
    fires.push({ mat: 'glow', ...fireSpot('fire', [Math.cos(a) * r * 0.5, 0.1, Math.sin(a) * r * 0.5], 1.4), bed: 0 });
  }
  return [{ mat: 'rock', geo: tint(new THREE.CylinderGeometry(r, r * 1.1, 0.06, 18).translate(0, 0.03, 0), scaleRgb(BASE.charcoal, 0.6)) }, ...fires]; // the rift's mouth, black
}

/**
 * A fissure in the cavern's floor with fire breaking out of it (round 123: the cavern of flame was a black hall with one fire in its middle, its
 * priests unseen in the dark): a black slit, the fire seen down it, and tongues all along it. `w` half its length, `d` half its breadth.
 */
export function vent(p: Prop): Piece[] {
  const slit = cube(p.w * 1.5, 0.05, p.d * 0.5, 0, 0.025, 0, scaleRgb(BASE.charcoal, 0.55));
  const seam = tint(new THREE.CircleGeometry(1, 14).scale(p.w * 0.72, p.d * 0.2, 1).rotateX(-Math.PI / 2).translate(0, 0.057, 0), EMBER);
  const feet = [-0.52, -0.26, 0, 0.24, 0.5].map((t, i): readonly [number, number, number, number] => [t * p.w, 0.04, (hash2(i, 23, p.seed) - 0.5) * p.d * 0.12, [0.55, 0.85, 1.15, 0.95, 0.5][i]! * (0.85 + 0.3 * hash2(i, 29, p.seed))]);
  return [{ mat: 'rock', geo: merged([slit]) }, { mat: 'glow', geo: seam }, { mat: 'glow', ...tongues('fire', feet, 3.1, [0, 0.77, 0]) }]; // (2026-12-22: tongues all along the slit: it was one camp fire stood in its middle)
}

/** The step that one of the sculptures sits on, two courses of it, no broader than what holds a body off. */
function step(p: Prop, high: number): THREE.BufferGeometry {
  const c = stone(p);
  return merged([cube(p.w * 2, high * 0.55, p.d * 2, 0, high * 0.275, 0, scaleRgb(c, 0.86)), cube(p.w * 1.94, high * 0.45, p.d * 1.94, 0, high * 0.775, 0, c)]);
}
/** What is under an effigy of one of the priests, under a sphinx, and under a sleeper's bier. */
export const priest = (p: Prop): Piece[] => [{ mat: 'stone', geo: step(p, 0.34) }];
export const dream_sphinx = (p: Prop): Piece[] => [{ mat: 'stone', geo: step(p, 0.16) }];
export const bier = (p: Prop): Piece[] => [{ mat: 'stone', geo: step(p, 0.1) }];

/** The bed that is made: a plain block as the newest of the others has, a pillow of stone with the dint of no head in it, and the sheet turned down. */
export function bier_empty(p: Prop): Piece[] {
  const c = scaleRgb([0.5, 0.485, 0.53], 1.18), pale = scaleRgb(c, 1.22); // (the grey of the three beside it)
  const [x, z] = [p.w * 0.95, p.d * 0.88];
  const pillow = tint(new THREE.SphereGeometry(1, 18, 10).scale(0.25, 0.1, z * 0.82).translate(-x + 0.33, p.h + 0.05, 0), pale);
  const sheet = new THREE.BoxGeometry(x * 1.5, 0.05, z * 2 + 0.05, 24, 1, 12);
  const at = sheet.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < at.count; i++) { // it lies in folds, and hangs a hand's breadth over the two sides
    const [a, b, d] = [at.getX(i), at.getY(i), at.getZ(i)];
    const side = Math.max(0, Math.abs(d) - z * 0.9);
    at.setXYZ(i, a + x * 0.22 + 0.02 * Math.sin(d * 23), b + 0.02 * Math.sin(a * 17 + d * 9) * Math.cos(d * 13) - side * 4.6, d);
  }
  sheet.computeVertexNormals();
  return [{ mat: 'stone', geo: merged([step(p, 0.1), cube(x * 2, p.h - 0.1, z * 2, 0, 0.1 + (p.h - 0.1) / 2, 0, c)]) }, { mat: 'cloth', geo: merged([pillow, tint(sheet.translate(0, p.h + 0.02, 0), pale)]) }];
}
