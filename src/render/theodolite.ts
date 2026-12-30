/**
 * The surveyor's instrument (2026-12-29; docs/those_who_wait/surveyor.md 2): a brass theodolite on three legs of yellowed ash with iron points, worn bright at the two screws, a level on
 * top whose bubble is always in the middle. It never falls over. Made in code, as errand things are; metres; the origin under its plumb-bob, at the height of the ground he stands on, its eyepiece toward -z. Render only.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { THEODOLITE } from '../data/careMotion';
import { part, type Figure } from './figures';
import { tint } from './meshKit';
import type { Rgb } from './palette';

const [ASH, IRON, BRASS, WORN, DARK]: Rgb[] = [[0.78, 0.63, 0.36], [0.24, 0.24, 0.26], [0.74, 0.54, 0.2], [1, 0.85, 0.46], [0.13, 0.13, 0.14]];
const cyl = (r0: number, r1: number, h: number, c: Rgb, n = 10): THREE.BufferGeometry => tint(new THREE.CylinderGeometry(r0, r1, h, n), c);
const joined = (all: THREE.BufferGeometry[]): THREE.BufferGeometry => mergeGeometries(all.map((g) => {
  const flat = g.index ? g.toNonIndexed() : g;
  flat.deleteAttribute('uv1');
  return flat;
}));

/** How its legs stand, as seen from above: one away from him, and one to either side, clear of his feet. */
const LEGS = [0, 2.2, -2.2] as const;
const SPREAD = 0.44; // metres from under its middle to a leg's point
const HEAD = THEODOLITE.eye - 0.23; // the tripod's head

/** Its parts, by what they are of. `lie`: how high the ground is about it over where he stands, metres to its left and ahead: each leg is let out as far as it has to be, for he sets it to his eye. */
export function theodoliteForm(lie: (x: number, z: number) => number = () => 0): { wood: THREE.BufferGeometry; brass: THREE.BufferGeometry } {
  const wood: THREE.BufferGeometry[] = [];
  const brass: THREE.BufferGeometry[] = [];
  for (const a of LEGS) {
    const [top, foot] = [new THREE.Vector3(Math.sin(a) * 0.055, HEAD - 0.02, Math.cos(a) * 0.055), new THREE.Vector3(Math.sin(a) * SPREAD, lie(Math.sin(a) * SPREAD, Math.cos(a) * SPREAD), Math.cos(a) * SPREAD)];
    const along = foot.clone().sub(top);
    const long = along.length();
    const turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), along.clone().normalize());
    const lay = (g: THREE.BufferGeometry, from: number): THREE.BufferGeometry => g.applyQuaternion(turn).translate(top.x + along.x * from, top.y + along.y * from, top.z + along.z * from);
    const across = new THREE.Vector3(Math.cos(a), 0, -Math.sin(a));
    for (const s of [-1, 1]) wood.push(lay(tint(new THREE.BoxGeometry(0.017, long * 0.56, 0.026).rotateY(a), ASH), 0.28).translate(across.x * s * 0.017, 0, across.z * s * 0.017)); // two rails above...
    wood.push(lay(tint(new THREE.BoxGeometry(0.021, long * 0.5, 0.024).rotateY(a), ASH.map((v) => v * 0.9) as unknown as Rgb), 0.7)); // ...and the one that slides between them
    brass.push(lay(cyl(0.006, 0.013, long * 0.07, IRON, 6).rotateX(Math.PI), 0.965), lay(tint(new THREE.BoxGeometry(0.06, 0.03, 0.034).rotateY(a), IRON), 0.52));
  }
  const up = THEODOLITE.eye;
  brass.push(
    cyl(0.078, 0.082, 0.026, ASH.map((v) => v * 0.8) as unknown as Rgb, 12).translate(0, HEAD, 0),
    cyl(0.05, 0.058, 0.016, BRASS, 14).translate(0, HEAD + 0.05, 0),
    ...LEGS.map((a) => cyl(0.011, 0.011, 0.042, WORN, 8).translate(Math.sin(a + 0.5) * 0.043, HEAD + 0.03, Math.cos(a + 0.5) * 0.043)), // the levelling screws
    cyl(0.066, 0.066, 0.014, BRASS, 18).translate(0, HEAD + 0.075, 0), // the plate, with its figures round it
    cyl(0.068, 0.068, 0.004, WORN, 18).translate(0, HEAD + 0.076, 0),
    ...[-1, 1].map((s) => tint(new THREE.BoxGeometry(0.011, up - HEAD - 0.06, 0.03).translate(s * 0.043, (up + HEAD + 0.09) / 2, 0), BRASS)),
    cyl(0.055, 0.055, 0.007, BRASS, 18).rotateZ(Math.PI / 2).translate(0.057, up, 0), // the upright circle
    cyl(0.0105, 0.0105, 0.12, WORN, 8).rotateZ(Math.PI / 2).translate(0, up, 0),
    cyl(0.019, 0.022, 0.24, BRASS, 12).rotateX(Math.PI / 2).translate(0, up, 0.045), // the telescope: its glass away from him
    cyl(0.026, 0.026, 0.024, BRASS, 12).rotateX(Math.PI / 2).translate(0, up, 0.17),
    cyl(0.021, 0.021, 0.003, DARK, 12).rotateX(Math.PI / 2).translate(0, up, 0.1828),
    cyl(0.013, 0.013, 0.07, BRASS, 10).rotateX(Math.PI / 2).translate(0, up, -0.1),
    cyl(0.017, 0.014, 0.018, DARK, 10).rotateX(Math.PI / 2).translate(0, up, -THEODOLITE.near + 0.018),
    cyl(0.014, 0.014, 0.018, WORN, 10).rotateZ(Math.PI / 2).translate(-0.062, up - 0.012, -0.03), // the two screws he turns by a hair
    cyl(0.013, 0.013, 0.016, WORN, 10).rotateZ(Math.PI / 2).translate(-0.06, HEAD + 0.1, -0.02),
    cyl(0.0085, 0.0085, 0.085, BRASS, 8).rotateX(Math.PI / 2).translate(0, up + 0.041, 0.04), // the level on top...
    tint(new THREE.BoxGeometry(0.009, 0.005, 0.02).translate(0, up + 0.0485, 0.04), [0.72, 0.9, 0.62]), // ...and its bubble
    cyl(0.0014, 0.0014, HEAD - 0.42, [0.5, 0.46, 0.38], 4).translate(0, 0.42 + (HEAD - 0.42) / 2, 0),
    cyl(0.014, 0.001, 0.05, BRASS, 8).translate(0, 0.4, 0), // and what hangs from it, and never stirs
  );
  return { wood: joined(wood), brass: joined(brass) };
}

/** Whether it stands in the world by itself (surveyorStand.ts): his act, which has one with it where there is no world about him, leaves its own out then. */
export const INSTRUMENT = { built: false };

/** What is left where it has been: three holes in the grey. */
export function theodoliteHoles(lie: (x: number, z: number) => number): THREE.BufferGeometry {
  return joined(LEGS.map((a) => {
    const [x, z] = [Math.sin(a) * SPREAD, Math.cos(a) * SPREAD];
    return tint(new THREE.CylinderGeometry(0.034, 0.02, 0.012, 9), [0.05, 0.05, 0.055]).translate(x, lie(x, z) + 0.002, z);
  }));
}

/** It, hung in `parent` with the materials of the figure `f`. */
export function theodoliteIn(f: Figure, parent: THREE.Object3D, lie?: (x: number, z: number) => number): THREE.Group {
  const g = new THREE.Group();
  parent.add(g);
  const form = theodoliteForm(lie);
  part(f, g, form.wood, 'wood');
  part(f, g, form.brass, 'cloth', 0.06);
  return g;
}
