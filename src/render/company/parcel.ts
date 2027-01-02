/**
 * The parcel put by for him at an Elder Sign (2027-01-02; docs/OUTSIDENESS.md 8.3, IV): brown paper folded in at its ends by somebody who has wrapped many, string round it both ways with a
 * bow where it crosses, and a card under the string with two lines in ink on it, which are not read from here. When it is there, and where: systems/parcel.ts. Render only.
 */

import * as THREE from 'three';
import type { Game } from '../../systems/components';
import { parcelNow, type Parcel } from '../../systems/parcel';
import { casting } from '../moonShadow';
import { createWorldMaterial } from '../worldMaterial';

type Rgb = readonly [number, number, number];
const [W, H, D] = [0.3, 0.215, 0.115]; // metres
const LEAN = 0.24; // radians back against the stone
const BROWN: Rgb = [0.66, 0.5, 0.31];
const FOLD: Rgb = [0.53, 0.39, 0.235];
const STRING: Rgb = [0.84, 0.78, 0.62];
const CARD: Rgb = [0.94, 0.9, 0.78];
const INK: Rgb = [0.13, 0.12, 0.16];

function of(geo: THREE.BufferGeometry, rgb: Rgb): THREE.BufferGeometry {
  const n = geo.attributes.position!.count;
  const c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.set(rgb, i * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return geo;
}
const slab = (w: number, h: number, d: number, x: number, y: number, z: number, rgb: Rgb, turn = 0): THREE.BufferGeometry => of(new THREE.BoxGeometry(w, h, d).rotateZ(turn).translate(x, y, z), rgb);

/** One end of the paper: two flaps folded in, and the third over them to a point. */
function end(side: 1 | -1): THREE.BufferGeometry {
  const s = new THREE.Shape([new THREE.Vector2(-D / 2, H), new THREE.Vector2(D / 2, H), new THREE.Vector2(0.004, H * 0.3), new THREE.Vector2(-0.004, H * 0.3)]);
  return of(new THREE.ExtrudeGeometry(s, { depth: 0.004, bevelEnabled: false }).rotateY((side * Math.PI) / 2).translate((side * W) / 2, 0, 0), FOLD);
}

/** The bow: two loops and two ends. */
function bow(x: number, y: number, z: number): THREE.BufferGeometry[] {
  const loop = (s: number): THREE.BufferGeometry => of(new THREE.TorusGeometry(0.021, 0.0032, 5, 12).scale(1.35, 0.72, 1).rotateZ(s * 0.35).translate(x + s * 0.029, y + 0.004, z + 0.005), STRING);
  const tail = (s: number): THREE.BufferGeometry => slab(0.0055, 0.05, 0.0055, x + s * 0.02, y - 0.026, z + 0.004, STRING, s * 0.6);
  return [loop(1), loop(-1), tail(1), tail(-1), of(new THREE.SphereGeometry(0.008, 6, 5).translate(x, y, z + 0.004), STRING)];
}

export function createParcelView(scene: THREE.Scene, g: Game): (seen: boolean) => void {
  let group: THREE.Group | null = null;
  let last: Parcel | null = null;
  const make = (): THREE.Group => {
    const out = new THREE.Group();
    const paper = createWorldMaterial({ texture: 'cloth', seed: 23, vertexColors: true, vary: 0.16 });
    const f = D / 2;
    const [x, y] = [-0.045, H * 0.54]; // where the strings cross, a little off the middle
    const geos = [
      slab(W, H, D, 0, H / 2, 0, BROWN), end(1), end(-1), slab(W * 0.985, 0.004, 0.003, 0, H * 0.79, f + 0.001, FOLD), // (the edge of the paper, where it is folded over itself)
      slab(0.006, H + 0.008, D + 0.009, x, H / 2, 0, STRING), slab(W + 0.008, 0.006, D + 0.009, 0, y, 0, STRING), ...bow(x, y, f + 0.006),
      slab(0.098, 0.062, 0.003, 0.063, H * 0.42, f + 0.0075, CARD, -0.11), slab(0.07, 0.0042, 0.002, 0.064, H * 0.42 + 0.011, f + 0.0095, INK, -0.11), slab(0.05, 0.0042, 0.002, 0.055, H * 0.42 - 0.006, f + 0.0095, INK, -0.11),
    ];
    for (const geo of geos) out.add(casting(new THREE.Mesh(geo, paper)));
    scene.add(out);
    return out;
  };
  return (seen) => {
    const now = parcelNow(g);
    if (now && now !== last) {
      group ??= make();
      group.position.set(now.at.x, now.at.y, now.at.z);
      group.rotation.set(-LEAN, now.yaw, 0.02, 'YXZ');
    }
    last = now;
    if (group) group.visible = seen && !!now;
  };
}
