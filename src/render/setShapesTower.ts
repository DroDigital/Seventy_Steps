/**
 * The towers of a horror's house (round 63; world/arenaHouse.ts, render/setShapes.ts): the square one with a machicolated top, the
 * round one, the spire (an obelisk with a band of light), and the grove's horned tree; with a brazier burning on the top of those
 * that are lit. In the piece's own frame, feet at the origin: `w` and `d` its half breadth at the foot, `h` its height. Render only.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Prop } from '../world/props';
import { LIGHTS } from '../data/tuning';
import { fireBasket } from './fireBodies';
import { bowlFire } from './fireSpot';
import { box, tileUv, tint } from './meshKit';
import { glowOf } from './workKit';
import { BASE, mixRgb, scaleRgb, type Rgb } from './palette';
import type { Piece } from './propShapes';
import { hornTree } from './setShapesRite';

const merged = (parts: THREE.BufferGeometry[]): THREE.BufferGeometry => mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)));
const stone = (p: Prop, k = 1): Rgb => scaleRgb(p.set?.tint ? mixRgb(scaleRgb(BASE.seaGrey, 1.7), p.set.tint, 0.65) : scaleRgb(BASE.seaGrey, 1.7), k);
const block = (w: number, h: number, d: number, x: number, y: number, z: number, c: Rgb): THREE.BufferGeometry => tileUv(box(w, h, d, x, y, z, c, Math.max(1.8, Math.max(w, h, d) / 6)), Math.max(w, d), h); // (its faces in cells 1.8 m wide at the least, and six across at the most: a wall of twenty metres is not cut into a thousand)

/**
 * A beacon on a tower's top, when the piece is lit (2026-12-22: its flames stood on the bare roof, or in the air over it): an iron basket of coals on a short stem let into the
 * stone at `top`, and the fire that fills it. Its light stands not under the top of the tower's collider (p.h) by less than three
 * quarters of a metre, or the eye, looking from the ground, finds the collider's edge between it and the fire (lightSight.ts).
 */
function beacon(p: Prop, top: number): Piece[] {
  if (!p.set?.lit) return [];
  const reach = Math.min(0.72, Math.max(0.3, p.w * 0.26));
  const rim = top + reach * 1.5;
  return [{ mat: 'metal', geo: fireBasket(reach, reach * 1.8).translate(0, rim, 0) }, { mat: 'glow', ...bowlFire(p.set.lit, [0, rim, 0], reach, Math.min(2, reach / LIGHTS.flames.fire.bed), Math.max(rim + 0.5, p.h + 0.75)) }];
}

/** The square tower: a battered shaft, a machicolated head wider than it, merlons about the top. */
export function towerSquare(p: Prop): Piece[] {
  const [w, H] = [p.w * 2, p.h];
  const parts = [block(w * 1.12, H * 0.08, w * 1.12, 0, H * 0.04, 0, stone(p, 0.75)), block(w * 0.94, H * 0.8, w * 0.94, 0, H * 0.08 + H * 0.4, 0, stone(p)), block(w * 1.12, H * 0.08, w * 1.12, 0, H * 0.9, 0, stone(p, 1.1))];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) parts.push(block(w * 0.28, H * 0.06, w * 0.28, sx * w * 0.42, H * 0.97, sz * w * 0.42, stone(p, 1.05)));
  return [{ mat: 'stone', geo: merged(parts) }, ...beacon(p, H * 0.94)];
}

/** The round tower: a tapering drum, a ring about its head, a roof of stone. */
export function towerRound(p: Prop): Piece[] {
  const [r, H] = [p.w, p.h];
  const drum = tint(tileUv(new THREE.CylinderGeometry(r * 0.78, r, H * 0.86, 24).translate(0, H * 0.43, 0), r * 6, H), stone(p));
  const ring = tint(tileUv(new THREE.CylinderGeometry(r * 1.02, r * 0.95, H * 0.07, 24).translate(0, H * 0.88, 0), r * 6, 1), stone(p, 1.15));
  const roof = tint(new THREE.ConeGeometry(r * 0.9, H * 0.14, 24).translate(0, H * 0.96, 0), stone(p, 0.8));
  return [{ mat: 'stone', geo: merged([drum, ring, roof]) }, ...beacon(p, H * 1.0)]; // (its stem let into the roof's apex)
}

/** The spire: a tall four-sided obelisk on a stepped plinth, girt by carved stone collars with recessed glyph slits of light, crowned by a faceted pyramidion. */
export function towerSpire(p: Prop): Piece[] {
  const [r, H] = [p.w, p.h];
  const plinth = block(r * 1.72, H * 0.07, r * 1.72, 0, H * 0.035, 0, stone(p, 0.72));
  const socle = tint(tileUv(new THREE.CylinderGeometry(r * 0.96, r * 1.12, H * 0.07, 4).rotateY(Math.PI / 4).translate(0, H * 0.1, 0), r * 4, 1), stone(p, 0.84));
  const shaft = tint(tileUv(new THREE.CylinderGeometry(r * 0.34, r * 0.94, H * 0.78, 4).rotateY(Math.PI / 4).translate(0, H * 0.51, 0), r * 4, H), stone(p));
  const collarLo = tint(tileUv(new THREE.CylinderGeometry(r * 0.86, r * 0.9, H * 0.04, 4).rotateY(Math.PI / 4).translate(0, H * 0.3, 0), r * 4, 0.5), stone(p, 1.1));
  const collarHi = tint(tileUv(new THREE.CylinderGeometry(r * 0.76, r * 0.8, H * 0.04, 4).rotateY(Math.PI / 4).translate(0, H * 0.42, 0), r * 4, 0.5), stone(p, 1.1));
  const cornice = tint(tileUv(new THREE.CylinderGeometry(r * 0.42, r * 0.36, H * 0.035, 4).rotateY(Math.PI / 4).translate(0, H * 0.895, 0), r * 2, 0.4), stone(p, 1.14));
  const point = tint(new THREE.ConeGeometry(r * 0.38, H * 0.11, 4).rotateY(Math.PI / 4).translate(0, H * 0.955, 0), stone(p, 1.18));
  const glow = scaleRgb(mixRgb(glowOf(p), BASE.charcoal, 0.22), 0.88);
  const faceR = r * 0.76 * Math.SQRT1_2 + 0.05;
  const slits: THREE.BufferGeometry[] = [];
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2;
    slits.push(box(0.08, H * 0.085, 0.07, 0, 0, 0, glow).rotateY(a).translate(Math.sin(a) * faceR, H * 0.36, Math.cos(a) * faceR));
  }
  return [{ mat: 'stone', geo: merged([plinth, socle, shaft, collarLo, collarHi, cornice, point]) }, { mat: 'glow', geo: merged(slits) }, ...beacon(p, H * 0.97)];
}

/** The horned tree: the grove's, grown to the size of a tower. */
export const towerHorn = (p: Prop): Piece[] => hornTree({ ...p, w: p.w * 0.5, d: p.d * 0.5 });
