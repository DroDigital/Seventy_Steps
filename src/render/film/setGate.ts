/**
 * Where the second way ends (2026-12-25; data/film.ts; 2026-12-26 built again): on the other side of the Gate. A road torn out of some older place hangs over nothing, its stones trodden smooth; arch
 * stands within arch along it, some of them broken; and it goes to a door of light with globes gathered about it (cosmos.ts). Before the investigator goes the Guide, as the game has it (creatureBody.ts):
 * one cloth with nobody in it, and in its folds the sphere, whose light they walk by. Render only.
 */

import * as THREE from 'three';
import { createRng } from '../../core/rng';
import type { Rgb } from '../palette';
import { ORB_FRAG, ORB_VERT } from '../shaders/filmOrb';
import { worldUniforms } from '../worldMaterial';
import { cosmos } from './cosmos';
import { creatureBody } from './creatureBody';
import { createCast } from './filmCast';
import { alive } from './filmLife';
import { newLight, type FilmLamp } from './filmLight';
import { lookAt, walk } from './filmPoses';
import type { FilmSet } from './filmSet';
import { hewn, pier, ring, rubble } from './masonry';
import { createKit } from './setKit';

const STONE: Rgb = [0.6, 0.57, 0.66];
const ROAD = { half: 1.95, from: 15, to: -74 };
/** The arches down the road: how wide between the piers, how high they spring, how thick, where, and which stones of their heads have fallen. Each is so much larger than the last that they are seen one in another. */
const ARCHES: readonly { wide: number; high: number; thick: number; z: number; stones: number; gone?: readonly number[] }[] = [
  { wide: 5.4, high: 4.7, thick: 0.86, z: 4.6, stones: 13 },
  { wide: 5.6, high: 4.9, thick: 0.9, z: -4.4, stones: 13 },
  { wide: 6.8, high: 5.3, thick: 1.05, z: -12, stones: 13, gone: [6, 7, 8] },
  { wide: 8.6, high: 5.7, thick: 1.3, z: -20.5, stones: 15 },
  { wide: 11.2, high: 6.1, thick: 1.65, z: -30.5, stones: 15, gone: [3, 4] },
  { wide: 15, high: 6.5, thick: 2.1, z: -42.5, stones: 17 },
  { wide: 20.5, high: 6.9, thick: 2.8, z: -57, stones: 17, gone: [10] },
  { wide: 28, high: 7.3, thick: 3.7, z: -74, stones: 19 },
];
const PACE = 0.95; // metres a second
const AHEAD = 3.7; // and how far the Guide goes before
const GUIDE = { scale: 0.86, stride: 3, frames: 96 }; // the walk of its own (tools/creatures: metres a cycle covers, and its frames)

/** The road: stones of every breadth, their outer ends broken off, and the rock that came away with them underneath. */
function road(kit: ReturnType<typeof createKit>, rng: () => number): void {
  for (let z = ROAD.from; z > ROAD.to; ) {
    const deep = 0.78 + 0.62 * rng();
    const ends = [-ROAD.half - 0.5 * rng() ** 2 + 0.55 * rng() ** 3, ROAD.half + 0.5 * rng() ** 2 - 0.55 * rng() ** 3];
    const seams = rng() < 0.45 ? [(rng() - 0.5) * 1.4] : [-0.75 + 0.5 * (rng() - 0.5), 0.75 + 0.5 * (rng() - 0.5)];
    const cuts = [ends[0], ...seams, ends[1]];
    for (let i = 1; i < cuts.length; i++) {
      if (z < -14 && (i === 1 || i === cuts.length - 1) && rng() < 0.12) continue; // (far off, some have gone)
      const l = 0.78 + 0.3 * rng();
      const low = -0.016 * rng();
      const stone = hewn(rng, [cuts[i - 1] + 0.012, -0.24 - 0.2 * rng() + low, -deep / 2 + 0.012], [cuts[i] - 0.012, low, deep / 2 - 0.012], [STONE[0] * l, STONE[1] * l, STONE[2] * l], { ease: 0.022, chips: 0.3, deep: 0.12 });
      kit.lay('trodden', stone.rotateX(0.012 * (rng() - 0.5)).rotateZ(0.012 * (rng() - 0.5)).translate(0, 0, z - deep / 2));
    }
    z -= deep;
  }
  for (let z = ROAD.from; z > ROAD.to; z -= 1.15) {
    for (const x of [-1.05, 0.95]) kit.lay('crag', rubble(rng, 1.7 + 0.9 * rng(), [0.42, 0.4, 0.47]).translate(x + 0.5 * (rng() - 0.5), -1.0 - 0.25 * rng(), z));
    if (rng() < 0.7) kit.lay('crag', rubble(rng, 1.5 + 1.1 * rng(), [0.34, 0.32, 0.4]).translate(0.9 * (rng() - 0.5), -2.1 - 0.7 * rng(), z));
  }
}

export function gate(): FilmSet {
  const kit = createKit();
  const rng = createRng(17);
  road(kit, rng);
  ARCHES.forEach(({ wide, high, thick, z, stones, gone }, i) => {
    const l = 1 - 0.05 * i;
    const c: Rgb = [STONE[0] * l, STONE[1] * l, STONE[2] * l];
    const r = wide / 2;
    for (const s of [-1, 1]) kit.put('crag', { z }, ...pier(rng, s * (r + thick / 2), thick, -5 - 3.2 * i, high, 0, c));
    kit.put('crag', { z }, ...ring(rng, high, r, r + thick, thick * 0.94, stones, c, new Set(gone)));
    kit.put('crag', { z }, ...ring(rng, high, r + thick * 1.02, r + thick * 1.26, thick * 1.2, stones + 4, c, new Set((gone ?? []).map((n) => n + 2))));
  });
  for (let i = 0; i < 46; i++) { // what has fallen from them, and does not fall
    const [far, side] = [rng(), rng() < 0.5 ? -1 : 1];
    const at = [side * (4.6 + 3 * rng() + 24 * far * rng()), -3 + 10 * rng() * (0.4 + far), 2 - 72 * far] as const;
    kit.lay('crag', rubble(rng, 0.25 + (0.5 + 2.2 * far) * rng(), [0.46, 0.44, 0.53]).rotateX(rng() * 3).rotateY(rng() * 6).translate(...at));
  }
  kit.build();
  const loose = Array.from({ length: 11 }, (_, i) => { // and near them, what still turns
    const side = i % 2 ? -1 : 1;
    const piece = kit.thing('crag', rubble(rng, 0.14 + 0.34 * rng(), [0.5, 0.48, 0.57]));
    return { piece, at: [side * (2.5 + 2.4 * rng()), -0.7 + 3.6 * rng(), 1 - 13 * rng()] as const, turn: [0.1 + 0.2 * rng(), 0.08 + 0.2 * rng(), 6 * rng()] as const };
  });
  const worn = createRng(5);
  const age = Array.from({ length: 24 }, () => 0.86 + 0.24 * worn());
  const guide = creatureBody('umr_at_tawil', ['felted', 0.7, 0.55], { gloss: [0.07, 5, 0] }, (x, y, z) => { // (its cloth is older at the hem)
    const l = (0.3 + 0.5 * THREE.MathUtils.smoothstep(y, 0.1, 1.7)) * age[Math.floor((Math.atan2(x, z) / (2 * Math.PI) + 0.5) * 23.99)];
    return [l * 0.93, l * 0.95, l * 1.06];
  });
  guide.root.scale.setScalar(GUIDE.scale);
  guide.root.rotation.y = Math.PI;
  kit.root.add(guide.root);
  if (guide.parts.nimbus) guide.parts.nimbus.visible = false;
  const inner = { uDepthOnly: worldUniforms.uDepthOnly, uTime: { value: 0 }, uBeat: { value: 1 }, uCore: { value: new THREE.Vector3(0.42, 0.68, 1.1) } };
  const orb = new THREE.ShaderMaterial({ uniforms: inner, vertexShader: ORB_VERT, fragmentShader: ORB_FRAG });
  guide.parts.sphere.material = orb;
  guide.parts.sphere.layers.set(0); // (its own light is in it: it throws no shadow)
  const sky = cosmos([0, 0.035, -1, 0.098]);
  kit.root.add(sky.mesh);
  const cast = createCast(kit.root);
  const lamps: FilmLamp[] = [
    { at: [0, 1.5, -2.4], range: 10, tone: [0.5, 0.74, 1.12], power: 1.05, shadow: true, aim: [0, -0.28, -1], wide: 150, air: 1, halo: 0.8 }, // the sphere
  ];
  const light = newLight({
    sun: { to: [0, 0.3, -1], tone: [1.25, 0.86, 0.5] },
    air: [0.09, 0.09, 0.19],
    mist: [0.0003, 0.5, 0.95, 44],
    haze: { tone: [0.075, 0.042, 0.095], near: 16, far: 120, most: 0.86 },
    grade: [[0.01, 0.008, 0.026], [0.17, 0.13, 0.27], [0.66, 0.52, 0.5], [1.05, 0.96, 0.82]],
    graded: 0.26,
    bloom: 0.85,
    lamps,
  });
  const heart = new THREE.Vector3();
  return {
    root: kit.root,
    cast,
    windy: true,
    light,
    tick(m) {
      cast.begin(m);
      const [gone, swell] = [PACE * m.t, m.k('light')];
      sky.uniforms.uTime.value = m.time;
      sky.uniforms.uSwell.value = swell;
      const me = cast.me();
      me.place.position.set(0.52 + 0.05 * Math.sin(m.t * 0.7), 0, 1.9 - gone);
      me.place.rotation.y = Math.PI;
      walk(me, m.time, PACE, gone);
      lookAt(me, 0.1, 2.5, me.place.position.z - 9, 0.7);
      alive(me, m.time, 1, { breath: 1.4 });
      guide.stand(['walk', ((gone / GUIDE.scale) * GUIDE.frames) / GUIDE.stride], ['idle', m.time * 60], 0.4);
      guide.root.position.set(-0.42 + 0.05 * Math.sin(m.time * 0.6), 0.1 + 0.035 * Math.sin(m.time * 0.9), me.place.position.z - AHEAD);
      guide.root.updateMatrixWorld(true);
      guide.at('sphere', heart).applyMatrix4(guide.root.matrixWorld);
      lamps[0].at = [heart.x, heart.y, heart.z];
      const beat = 1 + 0.16 * Math.sin(m.time * 1.3) + 0.07 * Math.sin(m.time * 3.1);
      lamps[0].power = 1.05 * beat;
      inner.uTime.value = m.time;
      inner.uBeat.value = beat;
      for (const { piece, at, turn } of loose) {
        piece.position.set(at[0] + 0.1 * Math.sin(m.time * 0.13 + turn[2]), at[1] + 0.12 * Math.sin(m.time * 0.21 + turn[2]), at[2]);
        piece.rotation.set(m.time * turn[0] + turn[2], m.time * turn[1], turn[2]);
      }
      const ahead = m.shot > 0; // before them, or behind
      light.sun.to = ahead ? [0, 0.3, -1] : [0.95, 0.5, -0.62]; // (before them, what falls on them from the light they go to comes from beside the lens)
      const k = ahead ? 1 + 1.6 * swell : 0.8;
      light.sun.tone = [1.25 * k, 0.86 * k, 0.5 * k];
      light.bloom = 0.85 + 0.6 * swell;
    },
    dispose() {
      sky.dispose();
      orb.dispose();
      guide.dispose();
      kit.dispose();
    },
  };
}
