/**
 * What the sleepers speak of (2026-12-25; data/film.ts): a stair that goes down into the dark with no end to it, and a silver key that
 * turns with no hand on it. Each a set of its own, seen for a breath. Render only.
 */

import * as THREE from 'three';
import { createRng } from '../../core/rng';
import { box, tint } from '../meshKit';
import type { Rgb } from '../palette';
import { newLight } from './filmLight';
import type { FilmSet } from './filmSet';
import { turned } from './furnish';
import { createKit, slab } from './setKit';

const [TREAD, RISE, WIDE, DEEP] = [0.38, 0.21, 3.0, 78];
const SILVER: Rgb = [0.82, 0.85, 0.92];

export function stair(): FilmSet {
  const kit = createKit();
  const rng = createRng(70);
  for (let i = -5; i < DEEP; i++) {
    const [y, z] = [-RISE * i, -TREAD * i];
    const worn = 0.03 * rng();
    const c: Rgb = [0.6 + worn, 0.6 + worn, 0.62 + worn];
    kit.lay('stone', slab(-WIDE / 2, WIDE / 2, y - 0.6, y - 0.012 * rng(), z - TREAD, z + 0.03, c));
    if (i % 6) continue;
    for (const s of [-1, 1]) { // the ribs of the vault, and the walls between them
      kit.lay('stone', slab(s * (WIDE / 2 + 0.05) - 0.18, s * (WIDE / 2 + 0.05) + 0.18, y - 0.6, y + 2.6, z - TREAD, z, [0.36, 0.37, 0.41]));
    }
    kit.lay('stone', tint(new THREE.TorusGeometry(WIDE / 2 + 0.05, 0.19, 12, 36, Math.PI).translate(0, y + 2.6, z - TREAD / 2), [0.34, 0.35, 0.4]));
  }
  const shear = new THREE.Matrix4().set(1, 0, 0, 0, 0, 1, RISE / TREAD, 0, 0, 0, 1, 0, 0, 0, 0, 1);
  kit.lay('stone', slab(-WIDE, WIDE, 4.1, 4.5, -DEEP * TREAD, 6 * TREAD, [0.26, 0.27, 0.31]).applyMatrix4(shear));
  for (const s of [-1, 1]) {
    const wall = slab(-0.2, 0.2, -1.2, 4.4, -DEEP * TREAD, 6 * TREAD, [0.3, 0.31, 0.35]).applyMatrix4(shear);
    kit.lay('stone', wall.translate(s * (WIDE / 2 + 0.35), 0, 0));
  }
  kit.build();
  const light = newLight({
    air: [0.32, 0.38, 0.45],
    haze: { tone: [0.05, 0.16, 0.15], near: 5, far: 27, most: 1 },
    grade: [[0.008, 0.014, 0.022], [0.09, 0.17, 0.2], [0.42, 0.6, 0.55], [0.9, 1, 0.9]],
    graded: 0.45,
    lamps: [
      { at: [0.5, 1.5, 0.2], range: 9, tone: [0.6, 0.74, 0.95], power: 2.1 },
      { at: [0, -5.4, -11.5], range: 9, tone: [0.45, 1.0, 0.85], power: 1.3 },
      { at: [0, -10.4, -21], range: 11, tone: [0.45, 1.0, 0.85], power: 1.9, halo: 3.2 },
    ],
  });
  return {
    root: kit.root,
    light,
    tick(m) {
      light.lamps[1].power = 1.1 + 0.4 * Math.sin(m.time * 2.1);
      light.lamps[2].power = 1.7 + 0.5 * Math.sin(m.time * 2.1 - 0.9);
    },
    dispose: () => kit.dispose(),
  };
}

/** A key's own shape, 0.3 m long and upright, its bow at the top: three rings, a long shank, wards. */
export function greatKey(): THREE.BufferGeometry[] {
  const g: THREE.BufferGeometry[] = [turned([[0, -0.15], [0.007, -0.15], [0.0085, -0.14], [0.0075, -0.03], [0.012, -0.02], [0.016, -0.012], [0.012, -0.004], [0.0085, 0.004], [0.013, 0.014], [0.009, 0.024], [0, 0.026]], SILVER, 18)];
  for (const [x, y, r] of [[0, 0.066, 0.032], [-0.038, 0.034, 0.021], [0.038, 0.034, 0.021]] as const) g.push(tint(new THREE.TorusGeometry(r, 0.0052, 12, 36).translate(x, y, 0), SILVER));
  g.push(tint(new THREE.TorusGeometry(0.014, 0.0035, 12, 36).translate(0, 0.066, 0), SILVER), tint(new THREE.SphereGeometry(0.008, 24, 16).translate(0, 0.104, 0), SILVER));
  g.push(box(0.045, 0.012, 0.007, 0.026, -0.138, 0, SILVER), box(0.036, 0.009, 0.007, 0.022, -0.115, 0, SILVER), box(0.028, 0.012, 0.007, 0.018, -0.094, 0, SILVER), box(0.009, 0.05, 0.007, 0.05, -0.118, 0, SILVER), box(0.007, 0.014, 0.007, 0.038, -0.128, 0, SILVER));
  for (const y of [-0.03, -0.055, -0.08]) g.push(tint(new THREE.TorusGeometry(0.0095, 0.0022, 12, 36).rotateX(Math.PI / 2).translate(0, y, 0), SILVER));
  return g;
}

export function keyInTheDark(): FilmSet {
  const kit = createKit();
  const key = kit.thing('metal', greatKey());
  const dark = new THREE.Mesh(new THREE.SphereGeometry(6, 24, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.004, 0.006, 0.014), side: THREE.BackSide })); // (or the clear colour shows, which is the world's fog)
  kit.root.add(dark);

  const light = newLight({
    air: [0.045, 0.05, 0.08],
    haze: { tone: [0.006, 0.008, 0.016], near: 3, far: 12, most: 1 },
    grade: [[0.004, 0.005, 0.012], [0.1, 0.125, 0.2], [0.6, 0.65, 0.72], [1, 1, 1]],
    graded: 0.35,
    bloom: 1.1,
    lamps: [
      { at: [0.5, 0.5, 0.45], range: 2.4, tone: [0.85, 0.95, 1.2], power: 0.34, shadow: true, aim: [-0.5, -0.5, -0.45], wide: 40 },
      { at: [-0.6, 0.1, -0.35], range: 2.4, tone: [0.45, 0.65, 1.3], power: 0.7 },
      { at: [-0.25, -0.4, 0.5], range: 1.6, tone: [1.0, 0.66, 0.36], power: 0.16 },
      { at: [0, 0.02, -0.5], range: 0.5, tone: [0.3, 0.42, 0.85], power: 0.3, halo: 0.3 },
    ],
  });
  return {
    root: kit.root,
    light,
    tick(m) {
      key.rotation.set(0.12 * Math.sin(m.time), m.time * 1.9, 0.18);
    },
    dispose: () => kit.dispose(),
  };
}
