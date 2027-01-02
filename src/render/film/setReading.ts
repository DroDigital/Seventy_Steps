/**
 * The reading room of the Miskatonic library (2026-12-25; data/film.ts): where Peaslee was found, where the investigator lies down on a
 * bench a little after eleven and where whoever comes back wakes. The room is readingHall.ts's, with a clock between its windows and the bench in the
 * middle of the floor; its lamps are lit or out, and what lies beyond the glass is the college at night, a town nobody knows (dreamWindow.ts), or a
 * morning, as the scene's marks say. Render only.
 */

import * as THREE from 'three';
import { markAt, type V3 } from '../../data/film';
import type { Figure } from '../figures';
import { CASTER } from '../moonShadow';
import type { Rgb } from '../palette';
import { actor, armitage as makeArmitage, createCast, type Actor } from './filmCast';
import { asks, listens } from './asks';
import { again, cooling, DARK_FROM, failing } from './failing';
import { alive } from './filmLife';
import { during, reach, track } from './filmMotion';
import { lean, lids, lie, lookAt, onThigh, sit, slump, stand } from './filmPoses';
import { hold, leanTo, spot, way } from './filmReach';
import { keyAsh } from './keyAsh';
import { onBench, wakes } from './onBench';
import { DREAM_MOON, DREAM_SILL, dreamWindow } from './dreamWindow';
import { newLight, type FilmLamp } from './filmLight';
import type { FilmSet, Moment } from './filmSet';
import { filmSky } from './filmSky';
import { longcase } from './clock';
import { bench, chair, feltHat } from './furnish';
import { TABLE_HOOD, TABLE_LAMP } from './lamps';
import { handLamp } from './ownLantern';
import { abyss, BACK, elms, hall, island, LAMPS, PEASLEE, shutSash } from './readingHall';
import { createKit } from './setKit';
import { volume } from './shelves';

/** The moon on Peaslee's back while the lamps burn, and when there is nothing else. */
const [LAMPLIT, MOONLIT]: readonly Rgb[] = [[0.4, 0.5, 0.68], [1.1, 1.48, 2.0]];
/** When a finger of his outstretched hand stirs, seconds into the scene; and how far over the leaf of his book is, from when the lamps begin to fail: it lifts, stands, and goes. */
const TWITCHES = [4.35, 6.3, 6.98] as const;
const LEAF = track([[0.5, 0], [0.95, 0.24], [1.2, 0.27], [2.1, 1]]);

/** The limbs of `wrongShadow`: which way each leans out from the back and how high on it, how many joints it has, and how late it stirs (0 the first, 1 the last). */
const LIMBS = [[-1.25, 0.1, 11, 0.1], [-0.95, 0.26, 13, 0.5], [-0.5, 0.42, 12, 1], [0.55, 0.42, 14, 0.7], [1, 0.24, 12, 0], [1.3, 0.08, 11, 0.35]] as const;
/** From joint to joint, and how far past the one they hang on they are, along the light: short of the wall they are seen on; metres. */
const [JOINT, PAST] = [0.084, 0.85];
/**
 * What is seen of someone only in their shadow: limbs that hang on their back, drawn by the sun's map and by no camera. They are not on the back itself but past it, on the light's way to the
 * wall: there they throw the same shadow, and none on the coat of the one they belong to. They come coiled, unfold out and down as a spider's do, and rise about the head.
 */
function wrongShadow(f: Figure): { stir(time: number, k: number, toSun: V3): void; dispose(): void } {
  const past = new THREE.Group();
  f.torso.add(past);
  const own: THREE.BufferGeometry[] = [];
  const limbs = LIMBS.map(([lean, up, long, late]) => {
    const thick = (i: number): number => 0.078 * (1 - i / (long + 0.4)) ** 0.8;
    const joints: THREE.Object3D[] = [];
    let on: THREE.Object3D = past;
    for (let i = 0; i < long; i++) {
      const j = new THREE.Group();
      j.position.set(i ? 0 : lean * 0.16, i ? JOINT : up, i ? 0 : -0.06);
      on.add(j);
      const piece = new THREE.CylinderGeometry(thick(i + 1), thick(i), JOINT * 1.35, 10).translate(0, JOINT * 0.53, 0); // (each a little into the next: no light comes through where it bends)
      own.push(piece);
      const seg = new THREE.Mesh(piece, new THREE.MeshBasicMaterial());
      seg.layers.set(CASTER);
      seg.name = 'filmLimb';
      j.add(seg);
      joints.push(j);
      on = j;
    }
    return { joints, lean, late };
  });
  const turned = new THREE.Quaternion();
  return {
    stir(time, k, toSun) {
      past.visible = k > 0;
      past.position.set(...toSun).normalize().multiplyScalar(-PAST).applyQuaternion(f.torso.getWorldQuaternion(turned).invert());
      limbs.forEach(({ joints, lean, late }, n) => {
        const out = reach(k * 1.4 - 0.4 * late);
        joints[0].scale.setScalar(Math.max(0.01, Math.sqrt(out)));
        joints.forEach((j, i) => {
          const along = i / joints.length;
          const bent = Math.sign(lean) * (0.35 * along + 0.26 * along ** 2 - 0.16 - 0.75 * (1 - out) * Math.sqrt(along));
          j.rotation.z = (i ? bent : -0.7 * lean) + (0.07 + 0.07 * along ** 2) * Math.sin(time * 0.8 + n * 1.7 - i * 0.42);
        });
      });
    },
    dispose: () => own.forEach((g) => g.dispose()),
  };
}

/** How a thing lies that lies flat on an open hand: `face` the way the palm looks, `along` its fingers, turned by `yaw` from across them. */
function lying(face: THREE.Vector3, along: THREE.Vector3, yaw: number): THREE.Quaternion {
  const x = along.clone().cross(face).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, face, x.clone().cross(face))).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw));
}

/** A folio out of the cases: calf gone brown, and a title on its back. */
const FOLIO = { thick: 0.038, tall: 0.33, deep: 0.25, dye: [0.5, 0.27, 0.16] as Rgb, spine: 3 };

export function readingRoom(): FilmSet {
  const all = new THREE.Group();
  const kit = createKit(); // the room and what stands in it...
  all.add(kit.root);
  const shades = hall(kit);
  bench(kit);
  const cast = createCast(all);
  const [found, under] = [island(all), abyss(all, cast)]; // ...the table that stays when it goes, and what is under that
  const clock = longcase(kit);
  clock.root.position.set(2.15, 0, BACK + 0.3);
  const lamp = handLamp(kit.root);
  const [sky, dreamt, yard, shut] = [filmSky(), dreamWindow(kit.root), elms(kit.root), shutSash(kit.root)];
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
  const pillow = createKit(); // the folio he sleeps on, his hat's brim on it
  volume(pillow, { x: -0.9, y: 0.493, z: 0.075, yaw: Math.PI + 0.07 }, FOLIO);
  pillow.build();
  kit.root.add(pillow.root);
  const key = keyAsh(kit);
  kit.build();

  const me = (): Actor => cast.me();
  const peaslee = (): Actor => cast.on('peaslee', () => actor('peaslee', { table: 0.766 }));
  const armitage = (): Actor => cast.on('armitage', makeArmitage);

  const light = newLight();
  const table3 = new THREE.Vector3();
  const lamps: FilmLamp[] = LAMPS.map(([x, z], i) => ({ at: [x, 0.765 + TABLE_LAMP, z], range: 7.5, tone: [1.05, 0.74, 0.42], power: 1, flicker: 0.03, shadow: i < 2, halo: 0.2, hood: TABLE_HOOD }));
  /** The moon once more, for the two who talk: through the window behind them and onto the books in the corner beside it, with the bars of the window in it; nothing else of that wall has any light. */
  const spill: FilmLamp = { at: [-0.56, 5.44, BACK - 2.24], aim: [-2.34, -1.4, 1.4], wide: 44, beam: true, shadow: true, range: 14, tone: [0.5, 0.78, 1.2], power: 0, air: 0.6 };
  const own: FilmLamp = { at: [0, 0.1, 0], range: 6.5, tone: [1.05, 0.68, 0.34], power: 1, shadow: true, halo: 0.5 }; // (the lantern's: its fire is its own)
  const alight = [own, ...lamps, spill];
  light.lamps = alight;

  const night = (dream: number): void => { // the college under the moon, or the town that is not Arkham
    light.sun.to = [dream ? DREAM_MOON[0] : -0.32, dream ? 0.5 : 0.62, -1];
    light.sun.tone = [0.86 + 0.5 * dream, 1.3 + 0.86 * dream, 2.05 + 0.4 * dream];
    light.air = [0.13 - 0.03 * dream, 0.14, 0.215 - 0.015 * dream];
    light.mist = dream ? [0.0032, 0.35, 0.6, 7] : [0.009, 0.3, 0.6]; // (the dream's own air, past the sill, is the picture's: dreamWindow.ts)
    light.hemi = [0.6, 1];
    light.haze = { tone: [0.028 + 0.02 * dream, 0.036 + 0.05 * dream, 0.07 + 0.07 * dream], near: 16, far: dream > 0.5 ? 105 : 80, most: 1 };
    light.grade = dream > 0.5 ? [[0.012, 0.012, 0.03], [0.12, 0.17, 0.27], [0.45, 0.6, 0.6], [0.94, 1, 0.88]] : [[0.014, 0.012, 0.022], [0.19, 0.16, 0.2], [0.62, 0.52, 0.42], [1, 0.94, 0.8]];
    light.graded = 0.2;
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
    light.air = [0.13 + 0.1 * on, 0.15 + 0.12 * on, 0.24 + 0.12 * on]; // (what the sun does not reach is cool, and dark)
    light.hemi = [0.7, 1];
    light.mist = [0.0085, 0.35, 0.7];
    light.haze = { tone: [0.16 * on + 0.03, 0.14 * on + 0.03, 0.12 * on + 0.06], near: 16, far: 80, most: 0.5 };
    light.grade = [[0.012, 0.014, 0.022], [0.2, 0.175, 0.18], [0.7, 0.56, 0.42], [1.03, 0.98, 0.87]];
    light.graded = 0.28;
    const [dx, dy] = [light.sun.to[0], light.sun.to[1]];
    const s = sky.look;
    s.uTop.value.set(0.2 * on + 0.01, 0.24 * on + 0.012, 0.32 * on + 0.03);
    s.uLow.value.set(0.74 * on + 0.03, (0.58 - 0.16 * rise) * on + 0.04, (0.42 - 0.2 * rise) * on + 0.07);
    s.uMoon.value.set(dx, dy * 0.42, -1, 0); // (no disc: a sun behind cloud)
    s.uMoonTone.value.set(2.6 * on, 1.9 * on, 1.1 * on);
    s.uStars.value = 1 - on;
    s.uCloud.value = 0.85;
    s.uVeil.value = 0;
  };
  /** The lantern stood on the floor beside the bench, its wick up so far (0: it is out), now or at any second of the scene. */
  const setLamp = (m: Moment, wick: number | ((t: number) => number)): void => {
    lamp.root.visible = true;
    lamp.root.position.set(-0.62, 0, 0.6);
    lamp.root.rotation.set(0, 0.4, 0);
    const fire = lamp.burn(m, own.tone, (t) => ({ gain: typeof wick === 'number' ? wick : wick(t) }));
    own.at = fire.at.toArray();
    own.power = fire.light;
  };
  const wires = [...found.lamps, ...shades];
  /** What each of the tables' lamps gives the picture, and how brightly it is seen to burn (1: as ever), with which goes what it gives. */
  const lit = (power: (i: number) => number, glow: (i: number) => number = () => 1): void => {
    lamps.forEach((l, i) => {
      const [most, now] = [power(i), glow(i)];
      l.power = most * now;
      wires[i](most > 0 ? now ** 0.6 : 0); // (to the eye: half the light is not half as bright)
    });
  };

  /** What a bright room gives back onto a face near the lens: the last of the lamps, stood in the air. */
  const fill = (x: number, y: number, z: number, power: number, tone: [number, number, number] = [0.95, 0.8, 0.66]): void => {
    const l = lamps[lamps.length - 1];
    [l.at, l.power, l.range, l.tone, l.halo, l.hood] = [[x, y, z], power, 4.5, tone, 0, undefined];
  };
  const unfill = (): void => lamps.forEach((l, i) => ([l.at, l.range, l.tone, l.halo, l.aim, l.wide, l.air, l.hood, l.shadow, l.beam, l.broad] = [[LAMPS[i][0], 0.765 + TABLE_LAMP, LAMPS[i][1]], 7.5, [1.05, 0.74, 0.42], 0.2, undefined, undefined, undefined, TABLE_HOOD, i < 2, false, undefined]));

  /** Asleep on the bench, the head at -x. */
  const abed = (a: Actor, m: Moment): void => {
    a.place.position.set(0.02, 0, 0);
    a.place.rotation.set(0, Math.PI / 2, 0);
    lie(a, m.time, 0.475);
  };

  let shade: ReturnType<typeof wrongShadow> | null = null;
  /** The bench's shots, by what they show. */
  const [CLOCK, FACE] = [1, 3];
  /** What its windows have in them while he is awake: the yard's bare trees on a night sky, and a moon the size a moon is, where the other will stand. (The air is lit as far as the glass, and past it
   *  clear: metres from the lens, shot by shot.) */
  const outside = (shot: number): void => {
    light.mist = [0.009, 0.3, 0.6, [14.4, 3.2, 12, 12][shot] ?? 12];
    sky.look.uLow.value.set(0.055, 0.078, 0.14);
    sky.look.uMoon.value.set(-0.2, 0.125, -1, 0.019);
  };
  /** When each of the tables' lamps goes out there, seconds after the first: those at the far end of the room from both sides in toward him, then those this side of him. */
  const OUT = [0.34, 0.92, 0.66, 0.06, 1.18, 1.4, 1.5, 1.28];
  /** What is left of a lamp `s` seconds after its current went: a wire cools, and is seen to. */
  const burning = (s: number): number => (s <= 0 ? 1 : Math.exp(-s / 0.1));
  /** The clock has its light from one side, and the wall about it none: as far round as leaves the shade of its case beside the dial, and not on it. */
  const onDial = (): void => {
    for (const l of lamps) l.power *= 0.3;
    const key = lamps[0];
    [key.at, key.aim, key.wide, key.beam, key.range, key.power, key.halo, key.hood, key.air] = [[0.2, 2.34, -5.5], [1.95, -0.76, -3.2], 29, true, 9, 1.45, 0, undefined, 0];
  };
  /** His face from near by: the lantern's light along it from the side, low, and when that has gone (`out`) the window's, that comes in under the hat's brim; each stands as a point in his eyes, and lights
   *  nothing but him. */
  const onFace = (out: number): void => {
    own.at = [-0.72, 0.86, 0.72]; // (it burns on the floor, under the bench's edge, and none of it would come to his eyes)
    own.halo = 0;
    own.power *= 0.5;
    const [cold, spark] = [lamps[0], lamps[1]];
    [cold.at, cold.range, cold.tone, cold.halo, cold.hood, cold.power] = [[-0.2, 1.5, -1.5], 4, [0.5, 0.72, 1.1], 0, undefined, 0.3 + 0.9 * out];
    [cold.shadow, cold.aim, cold.wide, cold.beam, cold.broad] = [true, [-0.6, -0.7, 1.55], 34, true, 0.55]; // (as broad from here as the window is that it stands for)
    [spark.at, spark.range, spark.tone, spark.halo, spark.hood, spark.power, spark.shadow] = [[-0.3, 1.83, 0.21], 1.6, [1, 0.52, 0.2], 0, undefined, 0.26 * (1 - out), false]; // (the lantern in his eyes: a point in each, by the iris' lower edge; from where it stands the lids have it)
  };
  /** What is at the window when he opens them: himself, at the sill, both hands on it, with the town's light and the moon's about the edges of him. */
  const atWindow = (m: Moment, f: Actor): void => {
    const [wake, look, past, grip] = [m.k('wake'), m.k('look'), m.k('past'), m.k('grip')];
    light.mist = [0.003 * (1 - past) + 0.00002, 0.25, 0.6, 7]; // (the glow is at the window and in the muslin, and the room is black)
    light.air = [0.066, 0.092, 0.134];
    dreamt.tick(m, light, wake, m.k('stir'));
    const glow = lamps[0]; // what the town's windows lay on the window's own reveal, and on whoever stands there
    [glow.at, glow.range, glow.tone, glow.halo, glow.hood, glow.power] = [[0.1, 1.5, BACK - 0.9], 7, [0.95, 0.62, 0.28], 0, undefined, 0.26 * wake];
    for (const [i, x, y, power, aim] of [[1, -1.05, 3.1, 1.25, [0.3, -0.77, 0.57]], [2, 1.0, 3.5, 1.5, [-0.36, -0.75, 0.56]]] as const) { // the moon round the edges of him, and no more of it once the lens has gone by
      const l = lamps[i];
      [l.at, l.range, l.tone, l.halo, l.hood, l.power] = [[x, y, BACK - 0.5], 4.2, [0.62, 0.95, 1.05], 0, undefined, power * (1 - 0.7 * past)];
      [l.shadow, l.aim, l.wide, l.beam] = [true, [...aim], 82, true]; // (on him, and not on the clock; what its map does not see had its light through the wall)
    }
    f.place.position.set(0.42, 0, BACK + 0.6);
    f.place.rotation.set(0, Math.PI + 0.16, 0);
    f.f.root.position.set(0, 0, 0);
    f.f.root.rotation.set(0, 0, 0);
    stand(f, m.time, { weight: 0.75, seed: 4 });
    lookAt(f, -1.5 + 1.5 * look, -9 + 27 * look, -60, 0.95);
    alive(f, m.time, 1, { breath: 1.25 + 0.5 * grip });
    const on = DREAM_SILL;
    for (const [side, x, z, out, most] of [['R', 0.838, 0.088, 0.1, 0.6], ['L', 0.13, 0.085, -0.1, 1]] as const) { // (the left is the one the lens goes by)
      const tight = most * grip; // as the town wakes the fingers draw in over the wood: their ends stay on it, and the heel of the hand, and the knuckles go up
      const up = 0.05 + 0.31 * tight;
      f.hands[side].shape('flat', 'bears', 0.07 + 0.4 * tight);
      hold(f, side, { at: [x, on + 0.017, BACK + z + 0.022 * tight], palm: [0, -1, -up], along: [out, up, -1], on });
    }
  };
  const SCENES: Readonly<Record<string, (m: Moment) => void>> = {
    /** Peaslee, as he was found on Monday; then the floor goes from under him; then the two who are left. */
    library(m) {
      const [flick, back, two] = [m.since('flick'), m.since('gone'), m.shot >= 2];
      const below = back >= 0 && !two; // (when his lamps burn again the floor is not there)
      night(0);
      found.aside.visible = m.shot > 0;
      if (m.shot === 1) { // (from over his back the lamps draw him, and the moon only his edge; as they go the eye gets used to it. It comes from beside him, through the middle window, and goes along his back: straight down on it, it made a board of it)
        const eye = during(flick, 0.55, DARK_FROM);
        light.sun.to = [0.86, 0.52, -1];
        light.sun.tone = [0, 1, 2].map((i) => LAMPLIT[i] + (MOONLIT[i] - LAMPLIT[i]) * eye) as [number, number, number];
        light.air = [0.15 - 0.045 * eye, 0.154 - 0.035 * eye, 0.18 - 0.005 * eye];
      }
      clock.at(11.1 - 8);
      const burns = (i: number): number => { // the lamps come up out of the black of the tall man's coat, the near one, the other, and what there is of the room; they fail; and two of them burn again
        if (m.shot === 0) return i === 1 ? during(m.t, 0.3, 1.0) : i === 0 ? during(m.t, 0.7, 1.45) : during(m.t, 0.9, 1.9);
        return two ? 1 : below ? again(i, back) : flick > 0 ? failing(i, flick) : 1;
      };
      lit((i) => (i === 0 || i === 1 ? 1.15 : two ? 1.1 : 0.45), burns);
      if (!two) for (const [i, l] of lamps.entries()) l.tone = cooling(l.tone, burns(i));
      if (m.shot === 0) {
        const room = during(m.t, 0.5, 1.9);
        for (const c of [light.sun.tone, light.air]) c.forEach((x, i) => (c[i] = x * (0.03 + 0.97 * room)));
        for (const c of [sky.look.uTop.value, sky.look.uLow.value, sky.look.uMoonTone.value]) c.multiplyScalar(0.02 + 0.98 * room);
      }
      lamp.root.visible = false;
      own.power = 0;
      const p = peaslee();
      p.place.position.set(PEASLEE.x, 0, PEASLEE.z - 0.34);
      p.table = { top: 0.765, x: [PEASLEE.x - 1.5, PEASLEE.x + 1.5], z: [-5.2, -4] };
      p.place.rotation.set(0, 0, 0);
      slump(p, m.time, { height: 0.5 }, 0.765);
      for (const at of TWITCHES) { // (somewhere else he moves it)
        const k = during(m.t, at, at + 0.1) * (1 - during(m.t, at + 0.13, at + 0.55));
        p.hands.L.flex(0, -0.34 * k);
        p.hands.L.flex(1, -0.2 * k);
      }
      found.leaf.turn(m.shot === 0 ? 0 : LEAF(flick)[0]);
      if (below) {
        kit.root.visible = false;
        under.root.visible = true;
        under.tick(back);
        for (const l of lamps.slice(0, 2)) l.range = 4.6; // (they light his table, and nothing under it)
        light.lamps = [...lamps.slice(0, 2), ...under.lamps];
        light.haze = { tone: [0.006, 0.02, 0.021], near: 9, far: 42, most: 0.97 };
        light.air = [0.05, 0.057, 0.067];
        light.sun = { to: [0.3, 1, 0.2], tone: [0.07, 0.1, 0.112] };
        sky.look.uRound.value = 1;
        sky.look.uStars.value = 1.5;
        sky.look.uLow.value.set(0.012, 0.03, 0.045);
        sky.look.uMoon.value.w = 0;
      }
      if (!two) return;
      const near = m.shot === 3;
      // nothing behind him is bright but the window: the wall beside it goes off into the dark, and of the corner there is what the moon finds of its shelves
      light.sun.to = [-0.55, 0.62, -1]; // (so far round that it is on his shoulders)
      light.mist = [near ? 0.004 : 0.007, 0.3, 0.6];
      light.air.forEach((x, i) => (light.air[i] = x * (near ? 0.45 : 0.75)));
      const { uTop, uLow, uMoonTone, uCloud } = sky.look; // (and thin cloud goes by out there, with the moon behind it: the panes are no blue wall either)
      for (const c of [uTop.value, uLow.value]) c.multiplyScalar(near ? 1.38 : 1.3);
      uMoonTone.value.multiplyScalar(near ? 5 : 2);
      uCloud.value = near ? 1.2 : 0.9;
      [spill.power, spill.air] = near ? [24, 0.25] : [5, 0.6];
      if (near) [lamps[0].shadow, lamps[0].range] = [false, 3.2]; // (three may have a shadow: his face and the books need theirs; and it is not to light the wall behind him)
      const edge = lamps[lamps.length - 1]; // what the lit table gives back: along the near sleeve and up under the beard of the one who stands by it; and from near by, at the height of his eyes, into the one half of his face, which keeps it from the other
      asks(armitage(), m.time, m.since('look'));
      Object.assign(edge, { halo: 0, hood: undefined }, near
        ? { at: [-2.56, 1.82, -4.38], aim: [0.24, -0.17, -1.12], wide: 74, beam: true, shadow: true, power: 0.62, range: 2.4, tone: [1.05, 0.78, 0.5] }
        : { at: [-2.7, 0.98, -4.86], power: 0.22, range: 1.3, tone: [1.05, 0.64, 0.32] });
      const f = me();
      f.place.position.set(-0.82, 0, -4.35);
      f.place.rotation.set(0, -2.2, 0);
      stand(f, m.time, { weight: 0.8, seed: 5 });
      lookAt(f, ...listens(m.since('look'), [-0.82, 1.6, -4.35]), 1);
      alive(f, m.time, 1);
    },
    /** The bench, the clock, the lamps that go out one after another, and his eyes that come open on the dark; what he sees from where he lies; and whoever slept there at a window that stands open, before a town that
     *  wakes as it is looked at. */
    bench(m) {
      const dream = m.k('dream') > 0 ? 1 : 0;
      night(dream);
      clock.at(11.05 + m.t / 3600);
      const f = me();
      if (!dream) outside(m.shot);
      if (dream) {
        lit(() => 0);
        setLamp(m, 0);
        atWindow(m, f);
        return;
      }
      const since = m.since('dark');
      lit((i) => (i < 4 ? 0.8 : 0.5), (i) => burning(since - OUT[i]));
      setLamp(m, (t) => 1 - markAt(m.scene, 'own', t));
      onBench(f, m.time, 0.16);
      wakes(f, m.time, m.since('open'), m.k('turn'));
      if (m.shot === CLOCK) onDial();
      if (m.shot === FACE) onFace(m.k('own'));
    },
    /** The morning after the Gate was shut: they wake, sit up, and what was the key runs through their fingers. */
    dawn(m) {
      day(0.12, 1, [0.07, 0.4, -1]);
      clock.at(6.55);
      lit(() => 0);
      const near = [[0, 0, 0, 0], [0.2, 0.95, 1.5, 0.16], [1.3, 0.5, 1.9, 0.3], [0.5, 0.35, 1.4, 0.16]][m.shot] ?? [0, 0, 0, 0];
      fill(near[0], near[1], near[2], near[3], [1.0, 0.8, 0.58]); // (the sun off the boards)
      if (m.shot === 3) { // the hand is in their own shadow: a beam of the sun's kind finds it from behind
        const beam = lamps[0];
        [beam.at, beam.aim, beam.wide, beam.range, beam.tone, beam.power, beam.halo, beam.hood, beam.air] = [[1.15, 1.35, -0.15], [-1.03, -0.65, 0.79], 50, 4.6, [1.15, 0.84, 0.5], 2.6, 0, undefined, 1.2];
      }
      setLamp(m, 0);
      const f = me();
      const up = m.k('rise');
      if (up <= 0.001) {
        abed(f, m);
        lids(f, 1 - m.k('open'));
        alive(f, m.time, 1, { head: 0.3, hands: 0.5 });
        key.hide();
        return;
      }
      f.place.position.set(0.05, 0, 0.12); // they sit on its edge, bent forward, the arms on the thighs; and one hand opens
      f.place.rotation.set(0, 0.12, 0);
      f.f.root.position.set(0, 0, 0);
      f.f.root.rotation.set(0, 0, 0);
      const taken = m.k('hand');
      const breath = Math.sin(m.time * 1.55);
      sit(f, m.time, { height: 0.475, lean: 0.46 + 0.008 * breath, feet: [[-0.16, 0.5], [0.15, 0.4]] });
      const [hx, hy, hz] = [0.12, 0.7 + 0.004 * breath, 0.66];
      lookAt(f, hx - 0.02, hy, hz, 0.55 + 0.4 * taken);
      alive(f, m.time, 1, { head: 1 - 0.6 * taken, hands: 0.5, breath: 1.3 });
      onThigh(f, 'R', 0.86);
      f.hands.L.shape('shut', 'open', taken);
      hold(f, 'L', { at: [hx, hy + 0.012 * (1 - taken), hz], palm: [-0.75 + 0.55 * taken, 0.55 + 0.45 * taken, -0.35 + 0.63 * taken], along: [-0.32, 0.04 - 0.14 * taken, 0.95] });
      const [gone, wrist] = [m.k('ash'), f.hands.L.wrist];
      wrist.updateWorldMatrix(true, false);
      table3.copy(f.hands.L.at('palm')).applyMatrix4(wrist.matrixWorld);
      const [face, along] = [way(wrist, -1, 0, 0), way(wrist, 0, -1, 0)]; // (the left hand's palm looks along its own -x)
      if (taken > 0.35) key.at(gone, table3.addScaledVector(face, 0.0105).addScaledVector(along, 0.012), lying(face, along, 0.6), along);
      else key.hide();
    },
    /** Nine days beside whoever did not come back; the tenth morning. */
    vigil(m) {
      const days = m.k('days') * 9;
      const last = m.shot >= 2;
      day(last ? 0.13 : (days % 1) * 0.98 + 0.01, 0.9, last ? [0.1, 0.4, -1] : undefined);
      if (!last && days % 1 > 0.9) light.sun.tone = [0, 0, 0];
      clock.at(last ? 7.2 : 6 + days * 24);
      lit(() => 0);
      setLamp(m, last ? 0 : 0.85);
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
      const night = Math.max(1, Math.round(days)); // the one nearest
      const gone = reach((days - night + 0.24) / 0.48);
      /** What is so on each of the days: it goes over in the night between. */
      const today = (of: (day: number) => number): number => of(night - 1) + (of(night) - of(night - 1)) * gone;
      const nod = last ? 1 : today((d) => 0.35 + 0.35 * Math.sin(d * 2.4));
      lean(a.f.torso, [0.17 + 0.12 * nod, 0.05, 0.05 * nod], 1);
      lean(a.f.head, [0.22 + 0.36 * nod, 0.12 * today((d) => Math.sin(d * 1.7)), 0.12 * nod], 1);
      lids(a, last ? 1 : 0.3);
      alive(a, m.time, 2, { breath: last ? 1.6 : 1, head: last ? 0.2 : 1 });
      const lap = a.f.body; // his hands folded in his lap
      a.hands.L.shape('clasp', 'loose', 0.4);
      a.hands.R.shape('clasp');
      leanTo(a, [['L', spot(lap, 0.06, 0.13, 0.25)], ['R', spot(lap, -0.04, 0.14, 0.29)]]);
      hold(a, 'L', { at: spot(lap, 0.03, 0.13, 0.25), palm: way(lap, -0.3, -0.2, -1), along: way(lap, -1, -0.35, 0.1) });
      hold(a, 'R', { at: spot(lap, -0.01, 0.145, 0.314), palm: way(lap, 0.2, -0.3, -1), along: way(lap, 1, -0.4, 0) });
    },
    /** Rested, and with company: what the investigator's shadow does while Armitage looks out of the window. */
    rested(m) {
      day(0.16, 0.95, [0, m.shot === 2 ? 0.146 : 0.3, -1]); // (low in the last shot: the middle window's light stands on the wall across the room, an arch of it as high as a man)
      clock.at(7.4);
      const [up, f] = [m.shot === 2, me()];
      if (up) light.sun.tone = light.sun.tone.map((v) => v * 0.62) as [number, number, number];
      light.mist = [[0.0052, 0.0028, 0.0085][m.shot] ?? 0.0085, 0.35, 0.7];
      lit(() => 0);
      if (m.shot < 2) fill(1.3, 1.9, 2.4, 0.2);
      setLamp(m, 0);
      f.place.position.set(up ? 0.08 : 0.1, 0, up ? 7.35 : 0.1);
      f.place.rotation.set(0, up ? 0.06 : 0.5 - 0.1 * m.k('look'), 0);
      f.f.root.position.set(0, 0, 0);
      f.f.root.rotation.set(0, 0, 0);
      if (up) stand(f, m.time, { weight: 0.8, seed: 1 });
      else {
        const look = m.k('look');
        sit(f, m.time, { height: 0.475, lean: 0.24 - 0.14 * look, feet: [[-0.2, 0.52], [0.1, 0.46]] });
        lean(f.f.torso, [0, 0.07, -0.07], 1); // (the weight on the one hand, that lies on the bench beside them)
        lean(f.f.head, [0.3 * (1 - look), 0, 0.05], 1);
        lookAt(f, m.shot ? -0.6 : 0.6, m.shot ? 1.5 : 1.45, m.shot ? -6 : 6, m.shot ? 0.8 : look);
        alive(f, m.time, 1);
        onThigh(f, 'R', 0.7 + 0.06 * look, 1, 0.15);
        f.hands.L.shape('flat', 'rests', 0.6);
        hold(f, 'L', { at: spot(f.place, 0.33, 0.502, -0.02), palm: [0, -1, 0], along: way(f.place, 0.5, 0, 1), on: 0.488 });
      }
      if (up) alive(f, m.time, 1);
      (shade ??= wrongShadow(f.f)).stir(m.time, m.k('shadow'), light.sun.to);
      const a = armitage();
      a.place.position.set(0.12, 0, -6.7);
      a.place.rotation.set(0, Math.PI - 0.24, 0);
      stand(a, m.time, { weight: -0.7, seed: 2 });
      lookAt(a, 0.6, 1.5, 2, 0.5 * m.k('glance'));
      alive(a, m.time, 2);
      const small = a.f.torso; // the hands clasped behind him
      a.hands.L.shape('clasp');
      a.hands.R.shape('loose');
      hold(a, 'R', { at: spot(small, 0.0, 0.185, -0.19), palm: way(small, 0.1, 0.1, -1), along: way(small, 0.9, -0.5, 0), wrist: 0.6 });
      hold(a, 'L', { at: spot(small, -0.03, 0.15, -0.262), palm: way(small, -0.1, 0.1, -1), along: way(small, -0.9, -0.5, 0), wrist: 0.6 });
    },
  };

  return {
    root: all,
    cast,
    light,
    tick(m) {
      cast.begin(m);
      unfill();
      light.lamps = alight;
      spill.power = 0;
      seat.visible = left.root.visible = false;
      pillow.root.visible = m.scene.id === 'bench';
      key.hide();
      const dream = m.scene.id === 'bench' && m.k('dream') > 0;
      kit.root.visible = true;
      under.root.visible = false;
      sky.look.uRound.value = 0;
      dreamt.root.visible = dream;
      yard.root.visible = shut.root.visible = sky.mesh.visible = !dream;
      (SCENES[m.scene.id] ?? SCENES.bench)(m);
      sky.look.uTime.value = m.time;
    },
    dispose: () => [kit, found, under, dreamt, yard, shut, stool, left, pillow, shade].forEach((k) => k?.dispose()),
  };
}
