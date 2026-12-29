/**
 * What the people of a care's scene have in their hands (2026-12-29; render/careActs/), each as a group whose origin is where a hand closes on it. Zadok's bottle, a quart of brown
 * glass: "He carried a bottle in his hand", the tale's quart; and his father's bosun's whistle, a call of silvered brass as the merchant ships had them: the gun, the buoy at its end, the
 * keel under both and the ring. Made in code; nothing here casts a light. Render only.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { part, type Figure } from '../figures';
import { tint } from '../meshKit';
import type { Rgb } from '../palette';

const joined = (all: THREE.BufferGeometry[]): THREE.BufferGeometry => mergeGeometries(all.map((g) => {
  const flat = g.index ? g.toNonIndexed() : g;
  flat.deleteAttribute('uv1');
  return flat;
}));
const lathe = (points: readonly (readonly [r: number, y: number])[], c: Rgb, n = 12): THREE.BufferGeometry => tint(new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), n), c);
const cyl = (r0: number, r1: number, h: number, c: Rgb, n = 8): THREE.BufferGeometry => tint(new THREE.CylinderGeometry(r0, r1, h, n), c);

/** Where the hand is on the bottle: metres over its foot. */
export const BOTTLE = { grip: 0.13, tall: 0.262, r: 0.041 } as const;

/** The bottle, its foot down along -y, held about its shoulder. */
export function bottleIn(f: Figure): THREE.Group {
  const g = new THREE.Group();
  f.root.add(g);
  const glass: Rgb = [0.5, 0.27, 0.11]; // (lighter than the glass is: what is in it, and the lantern through it)
  part(f, g, joined([
    lathe([[0, 0.004], [0.036, 0], [0.041, 0.01], [0.041, 0.13], [0.036, 0.152], [0.017, 0.182], [0.0145, 0.2], [0.0145, 0.24], [0.019, 0.242], [0.019, 0.252], [0.012, 0.254]], glass, 14).translate(0, -BOTTLE.grip, 0),
    lathe([[0.0424, 0.04], [0.0428, 0.042], [0.0428, 0.104], [0.0424, 0.106]], [0.92, 0.8, 0.56], 14).translate(0, -BOTTLE.grip, 0), // what is left of the label
    cyl(0.0125, 0.0115, 0.022, [0.55, 0.42, 0.27]).translate(0, 0.258 - BOTTLE.grip, 0),
  ]), 'stone');
  g.visible = false;
  return g;
}

/** The whistle: its gun along x, the buoy toward +x; the hand's palm is under it. */
export function whistleIn(f: Figure): THREE.Group {
  const g = new THREE.Group();
  f.root.add(g);
  const [brass, worn]: [Rgb, Rgb] = [[0.72, 0.64, 0.44], [0.86, 0.8, 0.62]];
  part(f, g, joined([
    cyl(0.0052, 0.0036, 0.085, brass).rotateZ(Math.PI / 2).translate(-0.01, 0, 0),
    tint(new THREE.SphereGeometry(0.0125, 9, 7).translate(0.041, -0.001, 0), worn),
    tint(new THREE.BoxGeometry(0.06, 0.016, 0.0028).translate(0.002, -0.0105, 0), brass),
    tint(new THREE.TorusGeometry(0.0095, 0.0018, 4, 9).translate(-0.002, -0.024, 0), worn),
  ]), 'stone');
  g.visible = false;
  return g;
}
