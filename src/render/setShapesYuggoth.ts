/**
 * The Outer Ones' brain cylinders on a shelf (2026-12-14, Phase 12: Akeley's study; "The Whisperer in Darkness", VII: "cylinders about a
 * foot high", of a metal not of the earth, each with three sockets set in a triangle on its front, on a high shelf): a plank on two
 * brackets hung high on a wall, and three cylinders standing on it. Built, not baked: no kit had such a thing (the set's glass jars
 * stood in for them until then). In the piece's own frame, the plank's foot at the origin (it is hung by its `lift`), facing +z. Render
 * only: geometry.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Prop } from '../world/props';
import { box, tileUv, tint } from './meshKit';
import { BASE, mixRgb, scaleRgb, type Rgb } from './palette';
import type { SolidPiece } from './propShapes';

const WOOD: Rgb = scaleRgb(mixRgb(BASE.charcoal, BASE.rust, 0.35), 1.6); // the study's shelving, as a reading room's (setShapesBooks.ts)
const METAL: Rgb = [0.5, 0.5, 0.56]; // a dull cold grey with a faint violet cast (docs/creature_models/whisperer.md, "Page and paint")
const SOCKET: Rgb = [0.07, 0.07, 0.09];
const FOOT = 0.3; // "about a foot high"
const ACROSS = 0.11; // its radius: the tale gives none; a can a hand and a half across

const merged = (parts: THREE.BufferGeometry[]): THREE.BufferGeometry => mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)));

/** One cylinder standing on `y` at `x`: its body, a lid a shade darker, and its three sockets in a triangle on its front (+z). */
function cylinder(x: number, y: number, c: Rgb): THREE.BufferGeometry[] {
  const body = tint(tileUv(new THREE.CylinderGeometry(ACROSS, ACROSS, FOOT, 10).translate(x, y + FOOT / 2, 0), 1, 1), c);
  const lid = tint(new THREE.CylinderGeometry(ACROSS * 0.92, ACROSS, 0.02, 10).translate(x, y + FOOT + 0.01, 0), scaleRgb(c, 0.8));
  const sockets = ([[0, 0.205], [-0.04, 0.135], [0.04, 0.135]] as const).map(([sx, sy]) => box(0.032, 0.032, 0.02, x + sx, y + sy, ACROSS - 0.004, SOCKET));
  return [body, lid, ...sockets];
}

/** A shelf of three cylinders, hung high on a wall. */
export function cylinderShelf(p: Prop): SolidPiece[] {
  const c = p.set?.tint ? mixRgb(METAL, p.set.tint, 0.4) : METAL;
  const frame = [box(p.w * 2, 0.04, p.d * 2, 0, 0.02, 0, WOOD), ...[-1, 1].map((e) => box(0.04, 0.12, p.d * 1.6, e * (p.w - 0.12), -0.06, 0, scaleRgb(WOOD, 0.8)))];
  const cans = [-1, 0, 1].flatMap((k) => cylinder(k * (p.w - 0.2), 0.04, scaleRgb(c, 1 + k * 0.04)));
  return [{ mat: 'wood', geo: merged(frame) }, { mat: 'metal', geo: merged(cans) }];
}
