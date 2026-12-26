/**
 * What the sleepers speak of (2026-12-25; data/film.ts; 2026-12-26: wellStair.ts, silverKey.ts): a stair that goes down into the dark with no end to it, and a silver key that turns with no hand on it.
 * Each a set of its own, seen for a breath. Render only.
 */

import * as THREE from 'three';
import { createRng } from '../../core/rng';
import { tint } from '../meshKit';
import { newLight, type FilmLamp } from './filmLight';
import type { FilmSet } from './filmSet';
import { createKit } from './setKit';
import { silverKey } from './silverKey';
import { walkers, wellStair, type Well } from './wellStair';

const WELL: Well = { inner: 1.45, outer: 3.2, round: 24, rise: 0.17, steps: 250, top: 0, high: 4, walled: 38 };
const LIT = [1, 2, 3, 4, 9, 14] as const; // whose lights light anything: those near the lens, and two for all who are far down

export function stair(): FilmSet {
  const kit = createKit();
  wellStair(kit, createRng(70), WELL);
  const crowd = walkers(kit, WELL, 26, 4.2, 1.5);
  kit.put('glow', { y: -39 }, tint(new THREE.CircleGeometry(WELL.outer, 40).rotateX(-Math.PI / 2), [0.035, 0.19, 0.155])); // (there is a light under all of it)
  kit.build();
  const at = new THREE.Vector3();
  const lamps: FilmLamp[] = [
    { at: [1.4, 6.5, 1.2], range: 17, tone: [0.5, 0.7, 1.05], power: 4.6, shadow: true, aim: [-0.16, -1, -0.14], wide: 74, air: 0.9 }, // the night they come from
    { at: [0, -31, 0], range: 30, tone: [0.26, 1.0, 0.78], power: 5, halo: 0, air: 1.4 }, // and what is under all of it
    ...LIT.map((_, i): FilmLamp => ({ at: [0, 0, 0], range: i < 4 ? 3.5 : 7, tone: [1.05, 0.58, 0.22], power: i < 4 ? 0.95 : 1.5, flicker: 0.1, halo: i < 4 ? 0.34 : 0, shadow: i === 1 || i === 2, flame: i < 4 ? { tall: 0.05, form: 'wick' } : undefined })),
  ];
  const light = newLight({
    air: [0.075, 0.1, 0.12],
    mist: [0.012, 0.5, 0.7, 30],
    haze: { tone: [0.012, 0.05, 0.045], near: 6, far: 46, most: 0.96 },
    grade: [[0.006, 0.012, 0.018], [0.08, 0.15, 0.17], [0.46, 0.58, 0.52], [0.98, 1, 0.9]],
    graded: 0.25,
    lamps,
  });
  return {
    root: kit.root,
    light,
    floor: -200,
    tick(m) {
      crowd.tick(Math.max(0, m.since('stair')) * 1.25);
      lamps[1].power = 5 + Math.sin(m.time * 2.1);
      LIT.forEach((who, i) => {
        const lamp = lamps[2 + i];
        lamp.at = crowd.light(who, at).toArray();
        if (lamp.flame) lamp.flame.at = [at.x, at.y - 0.085, at.z];
      });
    },
    dispose: () => kit.dispose(),
  };
}

export function keyInTheDark(): FilmSet {
  const kit = createKit();
  const key = kit.thing('metal', silverKey());
  const dark = new THREE.Mesh(new THREE.SphereGeometry(6, 24, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.002, 0.003, 0.007), side: THREE.BackSide })); // (or the clear colour shows, which is the world's fog)
  kit.root.add(dark);

  const light = newLight({
    air: [0.03, 0.035, 0.055],
    mist: [0.02, 0.5, 0.8, 3],
    haze: { tone: [0.004, 0.006, 0.012], near: 3, far: 12, most: 1 },
    grade: [[0.003, 0.004, 0.01], [0.09, 0.115, 0.18], [0.58, 0.63, 0.7], [1, 1, 1]],
    graded: 0.3,
    bloom: 1.2,
    lamps: [
      { at: [0.42, 0.55, 0.36], range: 2.4, tone: [0.85, 0.95, 1.2], power: 0.5, shadow: true, aim: [-0.42, -0.55, -0.36], wide: 40, air: 0.6 },
      { at: [-0.6, 0.12, -0.4], range: 2.4, tone: [0.42, 0.66, 1.3], power: 1.1 },
      { at: [0.5, -0.3, -0.45], range: 2.2, tone: [0.4, 0.6, 1.2], power: 0.6 },
      { at: [-0.3, -0.35, 0.5], range: 1.6, tone: [1.0, 0.62, 0.3], power: 0.12 },
    ],
  });
  return {
    root: kit.root,
    light,
    tick(m) {
      key.rotation.set(0.12 * Math.sin(m.time), -0.75 + (m.since('key') > -90 ? m.since('key') : m.time) * 0.95, 0.16);
    },
    dispose: () => kit.dispose(),
  };
}
