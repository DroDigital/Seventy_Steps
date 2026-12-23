/**
 * A street lantern on the top of its post (2026-12-22): a square iron frame that widens upward, four panes of clear glass in it, a brass burner, a hipped cap with
 * its vent and finial. Its light was a solid block of cream; now one sees the flame on its wick through the glass (render/fireSeat.ts seats it). The streets'
 * lamps stand it (render/propShapes.ts), and the lamps of a horror's fight (render/fightViews.ts). Render only: geometry.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { box, tint } from './meshKit';
import { BASE, mixRgb, scaleRgb, type Rgb } from './palette';

export const IRON: Rgb = scaleRgb(BASE.charcoal, 1.8);
const BRASS: Rgb = mixRgb(BASE.rust, [0.85, 0.62, 0.3], 0.55);
const PANE: Rgb = [1, 0.9, 0.72];
const [LOW, HIGH] = [0.05, 0.5]; // the panes' foot and head, over the post's top
const [NARROW, WIDE] = [0.105, 0.155]; // half its width there
export const LANTERN_WICK = 0.15; // the wick, over the post's top

export interface Lantern {
  iron: THREE.BufferGeometry;
  glass: THREE.BufferGeometry;
  wick: readonly [number, number, number]; // where its flame stands
}

export function streetLantern(y: number): Lantern {
  const quad = (top: number, bottom: number, h: number, at: number, c: Rgb): THREE.BufferGeometry => tint(new THREE.CylinderGeometry(top * Math.SQRT2, bottom * Math.SQRT2, h, 4).rotateY(Math.PI / 4).translate(0, y + at, 0), c);
  const round = (top: number, bottom: number, h: number, at: number, c: Rgb): THREE.BufferGeometry => tint(new THREE.CylinderGeometry(top, bottom, h, 10).translate(0, y + at + h / 2, 0), c);
  const parts: THREE.BufferGeometry[] = [
    quad(NARROW + 0.03, NARROW - 0.02, 0.06, LOW - 0.03, IRON), // the seat
    round(0.028, 0.05, 0.05, LOW, BRASS), round(0.036, 0.03, 0.03, LOW + 0.05, BRASS), round(0.012, 0.014, LANTERN_WICK - LOW - 0.08, LOW + 0.08, BRASS), // the burner, its gallery, its wick
    quad(WIDE + 0.03, WIDE + 0.03, 0.03, HIGH + 0.015, IRON), // the head rail
    quad(0.06, WIDE + 0.09, 0.17, HIGH + 0.115, IRON), quad(0.05, 0.05, 0.05, HIGH + 0.225, IRON), quad(0.012, 0.085, 0.07, HIGH + 0.285, IRON), // the cap, hipped, its vent and the vent's own
    tint(new THREE.SphereGeometry(0.035, 12, 8).translate(0, y + HIGH + 0.345, 0), IRON),
  ];
  for (const [cx, cz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { // a bar at each corner, leaning as the glass does
    const [foot, head] = [new THREE.Vector3(cx * NARROW, LOW - 0.01, cz * NARROW), new THREE.Vector3(cx * WIDE, HIGH + 0.01, cz * WIDE)];
    const way = head.clone().sub(foot);
    const bar = new THREE.CylinderGeometry(0.015, 0.015, way.length(), 4).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), way.normalize()));
    parts.push(tint(bar.translate((foot.x + head.x) / 2, y + (foot.y + head.y) / 2, (foot.z + head.z) / 2), IRON));
  }
  for (const s of [-1, 1]) parts.push(box(0.012, 0.014, 2 * NARROW + 0.055, s * (NARROW + 0.027), y + 0.28, 0, IRON), box(2 * NARROW + 0.055, 0.014, 0.012, 0, y + 0.28, s * (NARROW + 0.027), IRON)); // a glazing bar across each pane
  const glass = tint(new THREE.CylinderGeometry(WIDE * Math.SQRT2, NARROW * Math.SQRT2, HIGH - LOW, 4, 1, true).rotateY(Math.PI / 4).translate(0, y + (LOW + HIGH) / 2, 0), PANE);
  return { iron: mergeGeometries(parts.map((p) => (p.index ? p.toNonIndexed() : p)))!, glass, wick: [0, y + LANTERN_WICK, 0] };
}
