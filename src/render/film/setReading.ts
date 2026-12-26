/**
 * The reading room of the Miskatonic library (2026-12-25; data/film.ts): where Peaslee was found, where the investigator lies down on a
 * bench a little after eleven and where whoever comes back wakes. Three tall windows in the far wall (-z), a clock between them, cases of books down
 * both sides, two long tables with their green lamps, and the bench in the middle of the floor. Its lamps are lit or out, and what lies
 * beyond the glass is the college at night, a town nobody knows, or a morning, as the scene's marks say. Render only.
 */

import * as THREE from 'three';
import { createRng } from '../../core/rng';
import type { Figure } from '../figures';
import { box } from '../meshKit';
import type { Rgb } from '../palette';
import { actor, armitage as makeArmitage, createCast, type Actor } from './filmCast';
import { alive } from './filmLife';
import { lean, lids, lie, lookAt, onThigh, sit, slump, stand } from './filmPoses';
import { hold, leanTo, spot, way } from './filmReach';
import { keyAsh } from './keyAsh';
import { newLight, type FilmLamp } from './filmLight';
import type { FilmSet, Moment } from './filmSet';
import { filmSky } from './filmSky';
import { bench, chair, feltHat, handLamp, longcase, openBook, readingTable, rod, tableLamp, WALNUT } from './furnish';
import { cases } from './shelves';
import { casts, createKit, pierced, sash, slab, type Kit, type Opening } from './setKit';

const WIDE = 14;
const LONG = 18;
const HIGH = 7.2;
const BACK = -9;
const PLASTER: Rgb = [0.5, 0.46, 0.38];
const DARK: Rgb = [0.3, 0.19, 0.12];
const WINDOWS: readonly Opening[] = [-4.3, 0, 4.3].map((x) => ({ x, wide: 2.1, sill: 1.15, head: 4.6, arch: true }));
const TABLES = [[-3.7, -4.6], [3.7, -4.6], [-3.9, 3.4], [3.9, 3.4]] as const;
const LAMPS: readonly (readonly [number, number])[] = TABLES.flatMap(([x, z]) => [[x - 0.75, z], [x + 0.75, z]] as const);
/** Where Peaslee lies over his table. */
const PEASLEE = { x: -3.7, z: -5.36 };

/** The town beyond the glass: gables too steep and too close, and towers that lean, on the slope below the windows. */
function town(root: THREE.Object3D): Kit {
  const kit = createKit();
  root.add(kit.root);
  const rng = createRng(1928);
  const roof = (w: number, d: number, h: number, c: Rgb): THREE.BufferGeometry => {
    const g = new THREE.CylinderGeometry(0.02, Math.SQRT1_2, 1, 4, 1).rotateY(Math.PI / 4).scale(w, h, d).translate(0, h / 2, 0);
    const n = g.getAttribute('position').count;
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).map((_, i) => c[i % 3]), 3));
    return g;
  };
  for (let i = 0; i < 95; i++) {
    const far = rng() ** 0.8;
    const z = -21 - 62 * far;
    const x = (rng() - 0.5) * (46 + 95 * far);
    const foot = -11.5 + 8.5 * far + 2.5 * Math.sin(x * 0.09);
    const spire = rng() < 0.16 && Math.abs(x + z * 0.05) > -z * 0.17; // (none before the moon)
    const [w, d, h] = spire ? [2.2 + rng(), 2.2 + rng(), 11 + 13 * rng()] : [3.4 + 3.4 * rng(), 3.6 + 3 * rng(), 5 + 6 * rng()];
    const p = { x, y: foot, z, yaw: (rng() - 0.5) * 0.9 };
    const c: Rgb = [0.42 + 0.1 * rng(), 0.4 + 0.07 * rng(), 0.48 + 0.08 * rng()];
    const tilt = spire ? (rng() - 0.5) * 0.16 : (rng() - 0.5) * 0.05;
    kit.put('brick', p, slab(-w / 2, w / 2, 0, h, -d / 2, d / 2, c).rotateZ(tilt));
    kit.put('shingle', p, roof(w * 1.12, d * 1.12, spire ? h * 0.75 : w * (0.9 + 0.7 * rng()), [0.28, 0.27, 0.36]).translate(0, h - 0.05, 0).rotateZ(tilt));
    if (!spire && rng() < 0.7) kit.put('brick', p, slab(w * 0.22, w * 0.36, h * 0.7, h + w * 0.9, -0.25, 0.25, c).rotateZ(tilt));
    const lit = spire ? 3 : 2 + Math.floor(rng() * 6);
    const tone: Rgb = rng() < 0.7 ? [0.42, 0.95, 0.5] : [1.1, 0.75, 0.3];
    for (let k = 0; k < lit; k++) kit.put('glow', p, box(0.42, 0.78, 0.06, (rng() - 0.5) * (w - 1), h * (spire ? 0.86 - 0.22 * k : 0.3 + 0.55 * rng()), d / 2 + 0.01, tone).rotateZ(tilt));
  }
  for (let i = 0; i < 26; i++) { // what stands between them and the wall: chimneys of the near roofs
    const x = (rng() - 0.5) * 44;
    kit.put('brick', { x, y: -9 + 2 * rng(), z: -15 - 5 * rng() }, slab(-0.35, 0.35, 0, 4 + 3 * rng(), -0.3, 0.3, [0.17, 0.16, 0.2]));
  }
  kit.lay('slab', slab(-160, 160, -14, -13.4, -190, -12, [0.12, 0.12, 0.16]));
  kit.build();
  return kit;
}

/** Bare elms against the sky, in the yard below. */
function elms(root: THREE.Object3D): Kit {
  const kit = createKit();
  root.add(kit.root);
  const rng = createRng(3);
  const branch = (x: number, y: number, z: number, way: THREE.Vector3, long: number, r: number, n: number): void => {
    const to = new THREE.Vector3(x, y, z).addScaledVector(way, long);
    kit.lay('wood', rod([x, y, z], [to.x, to.y, to.z], r, [0.12, 0.1, 0.1], 5));
    if (n > 0) for (let i = 0; i < 3; i++) branch(to.x, to.y, to.z, way.clone().add(new THREE.Vector3(rng() - 0.5, (rng() - 0.3) * 0.5, rng() - 0.5).multiplyScalar(1.3)).normalize(), long * (0.6 + 0.2 * rng()), r * 0.6, n - 1);
  };
  for (const [x, z] of [[-7.5, -19], [2.6, -24], [9.5, -20]] as const) branch(x, -8, z, new THREE.Vector3(0.05, 1, 0), 6.2, 0.26, 4);
  kit.lay('slab', slab(-90, 90, -9, -8, -120, -12, [0.16, 0.17, 0.14]));
  kit.build();
  return kit;
}

/** The table he was found at, with its lamps, its books and its chairs: what is left when the room is not. */
function island(root: THREE.Object3D): Kit {
  const kit = createKit();
  root.add(kit.root);
  const [x, z] = TABLES[0];
  readingTable(kit, { x, z });
  for (const [lx, lz] of LAMPS.slice(0, 2)) tableLamp(kit, { x: lx, y: 0.765, z: lz });
  chair(kit, { x: PEASLEE.x, z: PEASLEE.z - 0.06 });
  chair(kit, { x: x - 0.7, z: z + 0.85, yaw: Math.PI - 0.1 });
  chair(kit, { x: x + 0.8, z: z + 0.9, yaw: Math.PI + 0.12 });
  openBook(kit, { x: -2.62, y: 0.765, z: -4.2, yaw: Math.PI + 0.25 });
  openBook(kit, { x: PEASLEE.x + 0.03, y: 0.765, z: -4.42, yaw: Math.PI });
  kit.build();
  return kit;
}

/** What is under it then: a stair that turns down round nothing, out of sight. */
function abyss(root: THREE.Object3D): Kit {
  const kit = createKit();
  root.add(kit.root);
  for (let i = 0; i < 260; i++) {
    const a = i * 0.21;
    const r = 6.5 + 0.02 * i;
    kit.put('stone', { x: Math.cos(a) * r, y: -3 - i * 0.24, z: -Math.sin(a) * r, yaw: a }, slab(-1.5, 1.5, -0.32, 0, -0.78, 0.78, [0.5, 0.52, 0.58]));
  }
  kit.root.position.set(-3.7, 0, -4.7);
  kit.build();
  return kit;
}

/** What is seen of someone only in their shadow: a hat's brim, and limbs that hang on their back, drawn by the shadow maps' cameras and by no other. */
function wrongShadow(f: Figure): { stir(time: number, k: number): void } {
  const limbs = [[-1.25, 0.1], [-0.95, 0.26], [-0.5, 0.42], [0.55, 0.42], [1.0, 0.24], [1.3, 0.08]].map(([lean, up], n) => {
    const joints: THREE.Object3D[] = [];
    let on: THREE.Object3D = f.torso;
    for (let i = 0; i < 9; i++) {
      const j = new THREE.Group();
      j.position.set(i ? 0 : lean * 0.16, i ? 0.12 : up, i ? 0 : -0.06);
      on.add(j);
      const w = 0.15 * (1 - i / 9.8);
      const seg = casts(new THREE.Mesh(box(w, 0.14, w, 0, 0.06, 0, [1, 1, 1]), new THREE.MeshBasicMaterial()));
      seg.layers.disable(0);
      seg.name = 'filmLimb';
      j.add(seg);
      joints.push(j);
      on = j;
    }
    return { joints, lean, n };
  });
  return {
    stir(time, k) {
      for (const { joints, lean, n } of limbs)
        joints.forEach((j, i) => {
          j.visible = k > 0.01;
          j.scale.setScalar(i ? 1 : Math.max(0.01, k));
          j.rotation.set(0.12 * Math.sin(time * 1.3 + n * 2 - i * 0.7), 0, (i ? lean * 0.09 : -lean * 1.1) + 0.24 * Math.sin(time * 0.9 + n * 1.7 - i * 0.62));
        });
    },
  };
}

function room(kit: Kit): void {
  const [w, l] = [WIDE / 2, LONG / 2];
  kit.lay('parquet', slab(-w - 0.4, w + 0.4, -0.2, 0, -l - 0.5, l + 0.4, [0.5, 0.42, 0.33]));
  kit.lay('runner', slab(-1.55, 1.55, 0, 0.012, -7.4, 7.6, [0.6, 0.52, 0.47]));
  kit.put('plaster', { z: BACK }, pierced(WIDE + 0.8, HIGH, 0.55, WINDOWS, PLASTER));
  for (const o of WINDOWS) {
    kit.put('polish', { z: BACK }, ...sash(o, 0.34, 3, 5, DARK, 0.05));
    kit.put('polish', { z: BACK }, slab(o.x - 1.2, o.x + 1.2, o.sill - 0.07, o.sill, -0.3, 0.16, WALNUT)); // the sill
    for (const s of [-1, 1]) kit.put('polish', { z: BACK }, slab(o.x + s * 1.14 - 0.09, o.x + s * 1.14 + 0.09, o.sill, o.head, 0, 0.06, WALNUT));
  }
  kit.put('polish', { z: BACK }, slab(-w, w, 0, 1.0, 0, 0.05, WALNUT), slab(-w, w, 1.0, 1.06, 0, 0.09, DARK), slab(-w, w, 0, 0.16, 0, 0.08, DARK));
  for (const s of [-1, 1]) {
    kit.lay('plaster', slab(s > 0 ? w : -w - 0.4, s > 0 ? w + 0.4 : -w, 0, HIGH, -l - 0.5, l + 0.4, PLASTER));
    cases(kit, { x: s * w, z: -0.1, yaw: -s * (Math.PI / 2) }, 8, 3.7, s > 0 ? 11 : 200, WALNUT);
    kit.lay('polish', slab(s > 0 ? w - 0.5 : -w, s > 0 ? w : -w + 0.5, 3.7, 3.86, -l, l, WALNUT), slab(s > 0 ? w - 0.56 : -w, s > 0 ? w : -w + 0.56, 3.86, 3.92, -l, l, DARK));
  }
  kit.lay('plaster', slab(-w - 0.4, w + 0.4, 0, HIGH, l, l + 0.4, PLASTER));
  kit.lay('plaster', slab(-w - 0.4, w + 0.4, HIGH, HIGH + 0.3, -l - 0.5, l + 0.4, [0.4, 0.37, 0.31]));
  kit.lay('polish', slab(-w, w, 0, 1.0, l - 0.05, l, WALNUT), slab(-w, w, 1.0, 1.06, l - 0.09, l, DARK), slab(-w, w, 0, 0.16, l - 0.08, l, DARK));
  for (const x of [-3.05, -2.05]) kit.lay('polish', slab(x - 0.48, x + 0.48, 0.02, 2.5, l - 0.1, l, WALNUT), slab(x - 0.34, x + 0.34, 0.3, 1.0, l - 0.12, l, DARK), slab(x - 0.34, x + 0.34, 1.25, 2.3, l - 0.12, l, DARK)); // the doors
  kit.lay('polish', slab(-3.72, -3.55, 0, 2.7, l - 0.14, l, DARK), slab(-1.55, -1.38, 0, 2.7, l - 0.14, l, DARK), slab(-3.78, -1.32, 2.55, 2.78, l - 0.16, l, DARK));
  for (let z = -7.5; z <= 7.5; z += 3) kit.lay('polish', slab(-w, w, HIGH - 0.42, HIGH, z - 0.17, z + 0.17, WALNUT));
  for (const x of [-3.5, 3.5]) kit.lay('polish', slab(x - 0.1, x + 0.1, HIGH - 0.24, HIGH, -l, l, DARK));
  for (const [x, z] of TABLES.slice(1)) {
    readingTable(kit, { x, z });
    for (const dx of [-0.75, 0.75]) for (const s of [-1, 1]) chair(kit, { x: x + dx + 0.05 * s, z: z + s * 0.85, yaw: s > 0 ? Math.PI + 0.1 * dx : 0.12 * dx });
  }
  for (const [x, z] of LAMPS.slice(2)) tableLamp(kit, { x, y: 0.765, z });
  openBook(kit, { x: 3.3, y: 0.765, z: -4.35, yaw: 0.3 }, 0.42);
  const rng = createRng(8);
  for (const [x, z] of [[4.7, -4.4], [3.1, -4.9], [-3.4, 3.3], [4.5, 3.5]] as const) {
    let y = 0.765;
    for (let i = 0; i < 2 + Math.floor(rng() * 3); i++) {
      const h = 0.035 + 0.03 * rng();
      const c: Rgb = ([[0.34, 0.12, 0.1], [0.16, 0.2, 0.28], [0.22, 0.26, 0.15], [0.4, 0.3, 0.16]] as const)[Math.floor(rng() * 4)];
      kit.put('leather', { x: x + 0.03 * rng(), z: z + 0.03 * rng(), yaw: rng() * 0.8, y }, slab(-0.13, 0.13, 0, h, -0.095, 0.095, c), slab(-0.122, 0.134, 0.006, h - 0.006, -0.089, 0.089, [0.8, 0.74, 0.6]));
      y += h;
    }
  }
}

export function readingRoom(): FilmSet {
  const all = new THREE.Group();
  const kit = createKit(); // the room and what stands in it...
  all.add(kit.root);
  room(kit);
  bench(kit);
  const [found, under] = [island(all), abyss(all)]; // ...the table that stays when it goes, and what is under that
  const clock = longcase(kit);
  clock.root.position.set(2.15, 0, BACK + 0.28);
  const lamp = handLamp(kit);
  const [sky, beyond, yard] = [filmSky(), town(kit.root), elms(kit.root)];
  all.add(sky.mesh);
  const seat = new THREE.Group(); // the chair somebody sits in by the bench
  kit.root.add(seat);
  const stool = createKit();
  chair(stool, {});
  stool.build();
  seat.add(stool.root);
  const left = createKit(); // the hat on the empty bench
  feltHat(left, { x: -0.62, y: 0.488, z: 0.02, yaw: 0.5 });
  left.build();
  kit.root.add(left.root);
  const key = keyAsh(kit);
  kit.build();

  const cast = createCast(all);
  const me = (): Actor => cast.me();
  const peaslee = (): Actor => cast.on('peaslee', () => actor('peaslee', { table: 0.766 }));
  const armitage = (): Actor => cast.on('armitage', makeArmitage);

  const light = newLight();
  const table3 = new THREE.Vector3();
  const lamps: FilmLamp[] = LAMPS.map(([x, z], i) => ({ at: [x, 0.765 + 0.3, z], range: 7.5, tone: [1.05, 0.74, 0.42], power: 1, flicker: 0.03, shadow: i === 1, halo: 0.32 }));
  const own: FilmLamp = { at: [0, 0.1, 0], range: 6.5, tone: [1.05, 0.68, 0.34], power: 1, flicker: 0.16, shadow: true, flame: { tall: 0.055, form: 'wick' }, halo: 0.5 };
  light.lamps = [own, ...lamps];

  const night = (dream: number): void => { // the college under the moon, or the town that is not Arkham
    light.sun.to = [dream ? 0.05 : -0.32, 0.62, -1];
    light.sun.tone = [1.05 + 0.6 * dream, 1.35 + 0.9 * dream, 2.1 + 0.4 * dream];
    light.air = [0.3 + 0.06 * dream, 0.29 + 0.16 * dream, 0.38 + 0.22 * dream];
    light.hemi = [0.6, 1];
    light.haze = { tone: [0.028 + 0.02 * dream, 0.036 + 0.05 * dream, 0.07 + 0.07 * dream], near: 16, far: dream > 0.5 ? 105 : 80, most: 1 };
    light.grade = dream > 0.5 ? [[0.012, 0.012, 0.03], [0.12, 0.17, 0.27], [0.45, 0.6, 0.6], [0.94, 1, 0.88]] : [[0.016, 0.012, 0.02], [0.22, 0.16, 0.18], [0.66, 0.5, 0.36], [1, 0.93, 0.76]];
    light.graded = 0.4;
    light.bloom = 1.15;
    light.shafts = WINDOWS.map((o) => ({ from: [o.x, 3.7, BACK - 0.2], to: [o.x + (dream ? -0.3 : 1.9), 0.1, BACK + 6.6], wide: 2, ends: 3.1, tone: [0.1 + 0.05 * dream, 0.14 + 0.12 * dream, 0.24 + 0.1 * dream] }));
    light.shine = 0.4 + 0.6 * dream;
    const s = sky.look;
    s.uTop.value.set(0.006 + 0.014 * dream, 0.009 + 0.012 * dream, 0.026 + 0.04 * dream);
    s.uLow.value.set(0.03 + 0.06 * dream, 0.04 + 0.13 * dream, 0.075 + 0.1 * dream);
    s.uMoon.value.set(dream > 0.5 ? 0.05 : -0.2, dream > 0.5 ? 0.27 : 0.4, -1, dream > 0.5 ? 0.12 : 0.022);
    s.uMoonTone.value.set(1.25, 1.35, 1.05);
    s.uStars.value = 1;
    s.uCloud.value = 0.55;
    s.uVeil.value = dream;
  };
  const day = (hour: number, warm = 1, to?: readonly [number, number, number]): void => { // a sun that comes in low and goes over: `hour` 0 (its rising) to 1 (its setting)
    const a = Math.PI * hour;
    const up = Math.max(0, Math.sin(a));
    light.sun.to = to ? [...to] : [Math.cos(a) * 0.8, 0.3 + 0.26 * up, -1];
    const rise = 1 - Math.min(1, up * 1.6);
    const on = Math.min(1, up * 5);
    light.sun.tone = [3.2 * on * warm, (2.5 - 0.9 * rise) * on * warm, (1.8 - 1.1 * rise) * on * warm];
    light.air = [0.17 + 0.22 * on, 0.18 + 0.2 * on, 0.26 + 0.13 * on];
    light.hemi = [0.75, 1];
    light.haze = { tone: [0.22 * on + 0.03, 0.17 * on + 0.03, 0.12 * on + 0.06], near: 16, far: 80, most: 0.6 };
    light.grade = [[0.02, 0.014, 0.018], [0.27, 0.19, 0.16], [0.72, 0.56, 0.4], [1.02, 0.97, 0.84]];
    light.graded = 0.34;
    light.bloom = 1.3;
    const [dx, dy] = [light.sun.to[0], light.sun.to[1]];
    light.shafts = WINDOWS.map((o) => ({ from: [o.x, 3.4, BACK - 0.1], to: [o.x - dx * (3.4 / dy) * 0.98, 0.05, BACK + 3.4 / dy], wide: 2.2, ends: 2.8, tone: [0.95 * on, 0.68 * on, 0.38 * on] }));
    light.shine = 0.4;
    const s = sky.look;
    s.uTop.value.set(0.2 * on + 0.01, 0.24 * on + 0.012, 0.32 * on + 0.03);
    s.uLow.value.set(0.74 * on + 0.03, (0.58 - 0.16 * rise) * on + 0.04, (0.42 - 0.2 * rise) * on + 0.07);
    s.uMoon.value.set(dx, dy * 0.42, -1, 0); // (no disc: a sun behind cloud)
    s.uMoonTone.value.set(2.6 * on, 1.9 * on, 1.1 * on);
    s.uStars.value = 1 - on;
    s.uCloud.value = 0.85;
    s.uVeil.value = 0;
  };
  /** The lantern stood on the floor, lit by `power`, or held in a hand. */
  const setLamp = (x: number, z: number, power: number, y = 0): void => {
    lamp.root.visible = true;
    lamp.root.position.set(x, y, z);
    lamp.root.rotation.set(0, 0.4, 0);
    const f = lamp.flame();
    own.at = [f.x, f.y + 0.03, f.z];
    own.flame!.at = [f.x, f.y, f.z];
    own.power = power;
  };
  const lit = (k: (i: number) => number, gain = 1): void => lamps.forEach((l, i) => (l.power = k(i) * gain));

  /** What a bright room gives back onto a face near the lens: the last of the lamps, stood in the air. */
  const fill = (x: number, y: number, z: number, power: number, tone: [number, number, number] = [0.95, 0.8, 0.66]): void => {
    const l = lamps[lamps.length - 1];
    [l.at, l.power, l.range, l.tone, l.halo] = [[x, y, z], power, 4.5, tone, 0];
  };
  const unfill = (): void => lamps.forEach((l, i) => ([l.at, l.range, l.tone, l.halo, l.aim] = [[LAMPS[i][0], 1.065, LAMPS[i][1]], 7.5, [1.05, 0.74, 0.42], 0.32, undefined]));

  /** Asleep on the bench, the head at -x. */
  const abed = (a: Actor, m: Moment): void => {
    a.place.position.set(0.02, 0, 0);
    a.place.rotation.set(0, Math.PI / 2, 0);
    lie(a, m.time, 0.475);
  };

  let shade: ReturnType<typeof wrongShadow> | null = null;
  const SCENES: Readonly<Record<string, (m: Moment) => void>> = {
    /** Peaslee, as he was found on Monday; then the floor goes from under him; then the two who are left. */
    library(m) {
      const [gone, two] = [m.k('gone'), m.shot >= 3];
      night(0);
      clock.at(11.1 - 8, m.time);
      lit((i) => (i === 0 || i === 1 ? 1.15 : two ? 1.1 : 0.45));
      setLamp(0, 40, 0);
      lamp.root.visible = false;
      const p = peaslee();
      p.place.position.set(PEASLEE.x, 0, PEASLEE.z);
      p.place.rotation.set(0, 0, 0);
      slump(p, m.time, { height: 0.48 }, 0.765);
      const flick = m.k('flick');
      if (flick > 0 && flick < 1) for (const l of lamps) l.power *= Math.abs(Math.sin(flick * 9)) < 0.6 ? 0.04 : 0.8; // the lamps fail, and when they burn again the floor is not there
      if (gone > 0 && !two) {
        kit.root.visible = false;
        under.root.visible = true;
        for (const l of lamps.slice(2)) l.power = 0;
        for (const [i, y] of [[2, -7], [3, -19], [4, -34]] as const) [lamps[i].at, lamps[i].power, lamps[i].range, lamps[i].tone, lamps[i].halo] = [[-3.7, y, -4.7], 2.2, 15 - y * 0.2, [0.34, 1.0, 0.84], 0]; // what light there is comes up the stair
        light.haze = { tone: [0.03, 0.075, 0.09], near: 7, far: 58, most: 1 };
        light.air = [0.26, 0.31, 0.42];
        light.shine = 0;
        light.sun = { to: [0.3, 1, 0.2], tone: [0.12, 0.34, 0.32] };
        sky.look.uRound.value = 1;
        sky.look.uStars.value = 1.5;
        sky.look.uLow.value.set(0.012, 0.03, 0.045);
        sky.look.uMoon.value.w = 0;
      }
      if (!two) return;
      const a = armitage();
      a.place.position.set(-2.3, 0, -5.5);
      const turn = m.k('look');
      a.place.rotation.set(0, 0.95 - 0.95 * turn, 0); // (he turns to him, and does not look over his shoulder)
      stand(a, m.time, { weight: -0.8, seed: 2 });
      lookAt(a, -0.95 - 1.9 * turn, 1.6 - 0.5 * turn, -4.4 - 0.7 * turn, 0.9);
      alive(a, m.time, 2);
      const breast = a.f.torso;
      a.hands.R.shape('loose', 'open', turn); // a hand put out toward the one who sleeps
      hold(a, 'R', { at: spot(breast, -0.2 - 0.1 * turn, 0.17 + 0.02 * turn, 0.26 + 0.06 * turn), palm: way(breast, 0.5, 1, 0.1), along: way(breast, -0.45 * turn, 0.12, 1), elbow: [-0.6, -0.9, -0.2] }, 0.35 + 0.65 * turn);
      const f = me();
      f.place.position.set(-0.82, 0, -4.35);
      f.place.rotation.set(0, -2.2, 0);
      stand(f, m.time, { weight: 0.8, seed: 5 });
      lookAt(f, PEASLEE.x + 1.6 * turn, 1.0 + 0.6 * turn, -5.2, 1);
      alive(f, m.time, 1);
    },
    /** The bench, the clock, the lamps that go out one after another, and what is beyond the windows. */
    bench(m) {
      const dark = m.k('dark');
      const dream = m.k('dream') > 0 ? 1 : 0;
      night(dream);
      clock.at(11.05 + m.t / 3600, m.time);
      lit((i) => (dark <= 0 ? 0.8 : Math.max(0, 0.8 * (1 - Math.max(0, dark * 5.2 - [3, 2.4, 1, 0.4, 3.4, 2.8, 1.6, 1.2][i]) * 2.2))));
      setLamp(-0.62, 0.6, 1.0 * (1 - m.k('own')));
      abed(me(), m);
      lids(me(), 1 - m.k('open'));
      alive(me(), m.time, 1, { head: 0.3, hands: 0.5 });
    },
    /** The morning after the Gate was shut: they wake, sit up, and what was the key runs through their fingers. */
    dawn(m) {
      day(0.12, 1, [0.07, 0.4, -1]);
      clock.at(6.55, m.time);
      lit(() => 0);
      fill(m.shot === 1 ? 0.3 : 0.9, m.shot === 1 ? 1.7 : 1.9, m.shot === 1 ? 1.3 : 1.7, [0, 0.3, 0.7][m.shot] ?? 0.7);
      setLamp(-0.62, 0.6, 0);
      const f = me();
      const up = m.k('rise');
      if (up <= 0.001) {
        abed(f, m);
        lids(f, 1 - m.k('open'));
        alive(f, m.time, 1, { head: 0.3, hands: 0.5 });
        key.hide();
        return;
      }
      f.place.position.set(0.05, 0, 0.12);
      f.place.rotation.set(0, 0.12, 0);
      f.f.root.position.set(0, 0, 0);
      f.f.root.rotation.set(0, 0, 0);
      const taken = m.k('hand');
      sit(f, m.time, { height: 0.475, lean: 0.2, feet: [[-0.15, 0.44], [0.13, 0.36]] });
      const [hx, hy, hz] = [0.05, 0.88 + 0.006 * Math.sin(m.time * 1.55), 0.5];
      lookAt(f, hx, hy, hz + 0.02, 0.4 + 0.5 * taken);
      alive(f, m.time, 1, { head: 1 - 0.6 * taken, hands: 0.6, breath: 1.3 });
      f.hands.L.shape('loose', 'cup', taken); // the left lies open with what is left of it, the right under that
      f.hands.R.shape('loose', 'cup', taken);
      hold(f, 'L', { at: [hx, hy, hz], palm: [-0.16, 1, -0.12], along: [-0.75, 0.06, 0.62], elbow: [-0.7, -0.75, -0.2] }, taken);
      hold(f, 'R', { at: [hx - 0.01, hy - 0.05, hz + 0.01], palm: [0.12, 1, -0.1], along: [0.8, 0.02, 0.55], elbow: [-0.75, -0.75, -0.2] }, taken);
      const gone = m.k('ash');
      f.hands.L.wrist.updateWorldMatrix(true, false);
      table3.copy(f.hands.L.at('palm')).applyMatrix4(f.hands.L.wrist.matrixWorld).y += 0.012;
      if (taken > 0.2) key.at(gone, table3, 0.5, way(f.hands.L.wrist, -0.1, -1, 0));
      else key.hide();
    },
    /** Nine days beside whoever did not come back; the tenth morning. */
    vigil(m) {
      const days = m.k('days') * 9;
      const last = m.shot >= 2;
      day(last ? 0.13 : (days % 1) * 0.98 + 0.01, 0.9, last ? [0.1, 0.4, -1] : undefined);
      if (!last && days % 1 > 0.9) light.sun.tone = [0, 0, 0];
      clock.at(last ? 7.2 : 6 + days * 24, m.time);
      lit(() => 0);
      setLamp(-0.62, 0.6, last ? 0 : 0.85);
      left.root.visible = last;
      if (last) fill(0.1, 1.9, 1.3, 0.55);
      if (!last) abed(me(), m);
      const a = armitage();
      seat.visible = true;
      seat.position.set(1.28, 0, -1.0);
      seat.rotation.set(0, -0.95, 0);
      a.place.position.set(1.28 - 0.06, 0, -1.0 + 0.04);
      a.place.rotation.set(0, -0.95, 0);
      sit(a, m.time, { height: 0.48, lean: 0.12, feet: [[-0.14, 0.5], [0.12, 0.34]] });
      const nod = last ? 1 : 0.35 + 0.35 * Math.sin(Math.floor(days) * 2.4);
      lean(a.f.torso, [0.17 + 0.12 * nod, 0.05, 0.05 * nod], 1);
      lean(a.f.head, [0.22 + 0.36 * nod, 0.12 * Math.sin(Math.floor(days) * 1.7), 0.12 * nod], 1);
      lids(a, last ? 1 : 0.3);
      alive(a, m.time, 2, { breath: last ? 1.6 : 1, head: last ? 0.2 : 1 });
      const lap = a.f.body; // his hands folded in his lap
      a.hands.L.shape('clasp', 'loose', 0.4);
      a.hands.R.shape('clasp');
      leanTo(a, [['L', spot(lap, 0.06, 0.13, 0.25)], ['R', spot(lap, -0.04, 0.14, 0.29)]]);
      hold(a, 'L', { at: spot(lap, 0.03, 0.13, 0.25), palm: way(lap, -0.3, -0.2, -1), along: way(lap, -1, -0.35, 0.1), elbow: [-0.35, -0.9, -0.35] });
      hold(a, 'R', { at: spot(lap, -0.01, 0.14, 0.295), palm: way(lap, 0.2, -0.3, -1), along: way(lap, 1, -0.4, 0), elbow: [-0.35, -0.9, -0.35] });
    },
    /** Rested, and with company: what the investigator's shadow does while Armitage looks out of the window. */
    rested(m) {
      day(0.16, 0.95, [0, m.shot === 2 ? 0.146 : 0.3, -1]); // (low in the last shot: the middle window's light stands on the wall across the room, an arch of it as high as a man)
      clock.at(7.4, m.time);
      const [up, f] = [m.shot === 2, me()];
      if (up) light.sun.tone = light.sun.tone.map((v) => v * 0.62) as [number, number, number];
      if (up) light.shafts = []; // the wall by the sun alone: the light in the air would lie over the shadow
      lit(() => 0);
      if (m.shot < 2) fill(1.3, 1.9, 2.4, 0.2);
      setLamp(-0.62, 0.6, 0);
      f.place.position.set(up ? 0.08 : 0.1, 0, up ? 7.35 : 0.1);
      f.place.rotation.set(0, up ? 0.06 : 0.5 - 0.1 * m.k('look'), 0);
      f.f.root.position.set(0, 0, 0);
      f.f.root.rotation.set(0, 0, 0);
      if (up) stand(f, m.time, { weight: 0.8, seed: 1 });
      else {
        const look = m.k('look');
        sit(f, m.time, { height: 0.475, lean: 0.16 - 0.1 * look });
        lean(f.f.head, [0.3 * (1 - look), 0, 0], 1);
        lookAt(f, 0.3, 1.45, 6, look);
        onThigh(f, 'R', 0.62 + 0.08 * look);
      }
      alive(f, m.time, 1);
      (shade ??= wrongShadow(f.f)).stir(m.time, m.k('shadow'));
      const a = armitage();
      a.place.position.set(-1.9, 0, -6.6);
      a.place.rotation.set(0, Math.PI + 0.22, 0);
      stand(a, m.time, { weight: -0.7, seed: 2 });
      lookAt(a, -1.4, 1.7, 2, 0.55 * m.k('glance'));
      alive(a, m.time, 2);
      const small = a.f.torso; // the hands clasped behind him
      a.hands.L.shape('clasp');
      a.hands.R.shape('loose');
      hold(a, 'R', { at: spot(small, 0.0, 0.07, -0.18), palm: way(small, 0.1, 0.1, -1), along: way(small, 0.9, -0.5, 0), elbow: [-0.45, -0.7, -0.8], wrist: 0.6 });
      hold(a, 'L', { at: spot(small, -0.03, 0.09, -0.215), palm: way(small, 0, 0, 1), along: way(small, -0.9, -0.5, 0), elbow: [-0.45, -0.7, -0.8], wrist: 0.6 });
    },
  };

  return {
    root: all,
    cast,
    light,
    tick(m) {
      cast.begin();
      unfill();
      seat.visible = left.root.visible = false;
      key.hide();
      const dream = m.scene.id === 'bench' && m.k('dream') > 0;
      kit.root.visible = true;
      under.root.visible = false;
      sky.look.uRound.value = 0;
      beyond.root.visible = dream;
      yard.root.visible = !dream;
      (SCENES[m.scene.id] ?? SCENES.bench)(m);
      sky.look.uTime.value = m.time;
    },
    dispose: () => [kit, found, under, beyond, yard, stool, left].forEach((k) => k.dispose()),
  };
}
