/**
 * What the sleepers speak of (2026-12-25; data/film.ts; 2026-12-26: wellStair.ts, silverKey.ts): a stair that goes down into the dark with no end to it, and a silver key that turns with no hand on it.
 * Each a set of its own, seen for a breath. Render only.
 */

import * as THREE from 'three';
import { createRng } from '../../core/rng';
import { procession } from './descent';
import { createCast } from './filmCast';
import { newLight, type FilmLamp } from './filmLight';
import type { FilmSet } from './filmSet';
import { createKit } from './setKit';
import { silverKey } from './silverKey';
import { ASLEEP, PEASLEE } from './sleepers';
import { deepLight, wellStair, type Well } from './wellStair';

const WELL: Well = { inner: 1.45, outer: 3.2, round: 34, rise: 0.15, steps: 250, top: 0, high: 4, walled: 38 };
const LIT = [1, 2, 3, 4, 9, 14] as const; // whose lights light anything: those near the lens, and two for all who are far down

const DOWN = [8, 2, -1, 1, 5, 8, 10, 3, 7] as const; // who goes down it, by their beds, and he who was found in the library
const APART = 6; // steps

const FLAMES = 4; // of those lights that are drawn as flames

export function stair(): FilmSet {
  const kit = createKit();
  wellStair(kit, createRng(70), WELL);
  const cast = createCast(kit.root);
  const crowd = procession(cast, kit, WELL, DOWN.map((i) => (i < 0 ? PEASLEE : ASLEEP[i]!)), 17, APART, 2.2, LIT.slice(0, FLAMES));
  deepLight(kit, WELL, -39, 1.4);
  kit.build();
  const at = new THREE.Vector3();
  const lamps: FilmLamp[] = [
    { at: [1.4, 6.5, 1.2], range: 17, tone: [0.5, 0.7, 1.05], power: 2.2, shadow: true, aim: [-0.16, -1, -0.14], wide: 74, air: 0.9 }, // the night they come from
    { at: [0, -31, 0], range: 34, tone: [0.26, 1.0, 0.78], power: 8, halo: 0, air: 0.5 }, // and what is under all of it
    ...LIT.map((_, i): FilmLamp => ({ at: [0, 0, 0], range: i < FLAMES ? 2.7 : 5, tone: [1.05, 0.58, 0.22], power: i < FLAMES ? 0.85 : 0.9, flicker: 0.1, halo: i < FLAMES ? 0.42 : 0, shadow: i === 1 || i === 2, flame: i < FLAMES ? { tall: 0.066, form: 'wick' } : undefined })),
  ];
  const light = newLight({
    air: [0.03, 0.045, 0.055],
    mist: [0.016, 0.5, 0.7, 30],
    haze: { tone: [0.013, 0.062, 0.055], near: 5, far: 42, most: 0.97 },
    grade: [[0.006, 0.012, 0.018], [0.08, 0.15, 0.17], [0.46, 0.58, 0.52], [0.98, 1, 0.9]],
    graded: 0.25,
    lamps,
  });
  return {
    root: kit.root,
    cast,
    light,
    floor: -200,
    tick(m) {
      cast.begin(m);
      crowd.tick(Math.max(0, m.since('stair')) * 1.1);
      lamps[1].power = 8 + 1.6 * Math.sin(m.time * 2.1);
      LIT.forEach((who, i) => {
        const lamp = lamps[2 + i];
        lamp.at = crowd.light(who, at).toArray();
        if (lamp.flame) lamp.flame.at = [at.x, at.y - (who < DOWN.length ? 0.036 : 0.085), at.z];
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
