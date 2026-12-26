/**
 * Where the two other ways end (2026-12-25; data/film.ts). Beyond the Gate: a road of pale stones over nothing, arch within arch, and
 * the Guide going before in its veils. And the black floor, where the tall man gives his hand to whoever has knelt, and what is folded in
 * his coat is let be seen. Render only.
 */

import * as THREE from 'three';
import { createRng } from '../../core/rng';
import { tint } from '../meshKit';
import { attachGrowth, type Growth } from '../finaleGrowth';
import type { Rgb } from '../palette';
import { createCast } from './filmCast';
import { alive } from './filmLife';
import { bend, kneel, lean, lookAt, onThigh, stand, walk } from './filmPoses';
import { hold, spot, way } from './filmReach';
import { fineMaterial } from './fine';
import { newLight, type FilmLamp } from './filmLight';
import type { FilmSet } from './filmSet';
import { filmSky } from './filmSky';
import { createKit, sheet, slab } from './setKit';

const PALE: Rgb = [0.72, 0.7, 0.8];

/** An arch of the endless row: two shafts and a round head, `w` wide between them. */
function arch(w: number, h: number, t: number, c: Rgb): THREE.BufferGeometry[] {
  const r = w / 2 + t / 2;
  const out = [-1, 1].flatMap((s) => [
    slab(s * r - t / 2, s * r + t / 2, -14, h, -t / 2, t / 2, c), slab(s * r - t * 0.68, s * r + t * 0.68, h - t * 0.5, h, -t * 0.68, t * 0.68, c), slab(s * r - t * 0.72, s * r + t * 0.72, -0.4, 0.5, -t * 0.72, t * 0.72, c),
  ]);
  out.push(tint(new THREE.TorusGeometry(r, t / 2, 12, 36, Math.PI).translate(0, h, 0), c), tint(new THREE.TorusGeometry(r + t * 0.72, t * 0.16, 12, 36, Math.PI).translate(0, h, 0), c));
  return out;
}

/** The Guide's veils: a bowed shape under cloth, from the crown to the ground, its folds to be moved. Faces +z. */
function veils(): { geo: THREE.BufferGeometry; stir(time: number): void } {
  const [nu, nv] = [56, 26];
  const fold = (u: number, v: number, time: number): [number, number, number] => {
    const a = u * Math.PI * 2;
    const y = v * 2.35;
    const k = v; // 0 at the hem, 1 at the crown
    const body = k > 0.8 ? 0.2 * Math.sqrt(Math.max(0, 1 - ((k - 0.8) / 0.2) ** 2)) + 0.004 : k > 0.62 ? 0.2 + 0.13 * Math.sin(((0.8 - k) / 0.18) * Math.PI * 0.5) : 0.33 + 0.2 * ((0.62 - k) / 0.62) ** 1.3;
    const deep = 0.075 * (1 - k) ** 0.8;
    const ripple = deep * Math.sin(a * 9 + 2.2 * Math.sin(k * 3 + time * 0.5)) + deep * 0.5 * Math.sin(a * 5 - time * 0.9 + k * 4);
    const r = body + ripple;
    const bow = k > 0.6 ? (k - 0.6) * 0.42 : 0;
    const trail = -0.75 * (1 - k) ** 2.4 * (0.5 + 0.5 * Math.cos(a + Math.PI));
    return [Math.sin(a) * r + 0.03 * Math.sin(time * 0.7 + k * 3) * (1 - k), y - 0.05 * (1 - k) * Math.sin(a * 3 + time), Math.cos(a) * r + bow + trail + 0.05 * Math.sin(time * 0.6 - k * 3.5) * (1 - k)];
  };
  const geo = sheet(nu, nv, (u, v) => fold(u, v, 0), (_u, v) => {
    const l = 0.74 + 0.26 * v;
    return [l, l * 0.95, l * 1.08];
  });
  return {
    geo,
    stir(time) {
      const pos = geo.getAttribute('position');
      let i = 0;
      for (let j = 0; j <= nv; j++) for (let k = 0; k <= nu; k++) pos.setXYZ(i++, ...fold(k / nu, 1 - j / nv, time));
      pos.needsUpdate = true;
      geo.computeVertexNormals();
    },
  };
}

export function gate(): FilmSet {
  const kit = createKit();
  const rng = createRng(17);
  for (let i = 0; i < 62; i++) { // the road: old flags that hang where they are trodden, two or three to a course, their ends broken off
    const z = 6.5 - i * 1.08;
    const seam = (rng() - 0.5) * 1.1;
    const cuts = [-1.3 - 0.35 * rng(), seam, ...(rng() < 0.4 && Math.abs(seam) > 0.2 ? [seam + (seam > 0 ? -0.7 : 0.7)] : []), 1.3 + 0.35 * rng()].sort((a, b) => a - b);
    for (let k = 1; k < cuts.length; k++) {
      const [w, d, h] = [(cuts[k] - cuts[k - 1]) / 2 - 0.02, 0.52, 0.14 + 0.16 * rng()];
      const l = 0.86 + 0.14 * rng();
      const stone = slab(-w, w, -h, 0, -d, d, [PALE[0] * l, PALE[1] * l, PALE[2] * l], 0.028);
      kit.lay('slab', stone.rotateX(0.012 * (rng() - 0.5)).rotateZ(0.014 * (rng() - 0.5)).translate((cuts[k] + cuts[k - 1]) / 2, -0.012 * rng(), z));
    }
    if (rng() < 0.5) kit.lay('stone', tint(new THREE.DodecahedronGeometry(0.16 + 0.3 * rng()).translate((rng() < 0.5 ? -1 : 1) * (2.4 + 3 * rng()), -1.8 + 3.2 * rng(), z), [0.5, 0.48, 0.6]));
  }
  [[4.4, 5], [5.4, 6.4], [6.8, 8], [8.6, 10], [11, 12.5], [14, 15.5], [18, 19]].forEach(([w, h], i) => kit.put('marble', { z: -3 - i * 6.6 - i * i * 0.6 }, ...arch(w, h, 0.62 + i * 0.16, [0.66 - 0.03 * i, 0.63 - 0.03 * i, 0.76 - 0.02 * i])));
  kit.build();
  const cloth = veils();
  const guide = new THREE.Group();
  kit.root.add(guide);
  const robe = new THREE.Mesh(cloth.geo, kit.thing('cloth', slab(0, 0.001, -40, -39.999, 0, 0.001, PALE)).material);
  guide.add(robe);
  const sky = filmSky();
  kit.root.add(sky.mesh);
  const s = sky.look;
  s.uTop.value.set(0.02, 0.012, 0.055);
  s.uLow.value.set(0.13, 0.07, 0.2);
  s.uStars.value = 1.4;
  s.uRound.value = 1;
  s.uVeil.value = 0.9;
  s.uVeilTone.value.set(0.5, 0.36, 0.62);
  s.uMoon.value.set(0, 0.045, -1, 0.1);
  s.uMoonTone.value.set(2.4, 2.0, 1.5);
  const cast = createCast(kit.root);
  const lamps: FilmLamp[] = [
    { at: [0, 3.4, -17], range: 26, tone: [1.05, 0.86, 0.66], power: 1.5, shadow: true, aim: [0, -0.16, 1], wide: 60 },
    { at: [2.4, 2.6, 5], range: 9, tone: [0.62, 0.55, 1.0], power: 0.9 }, // it goes with them
    { at: [1.6, 2.6, 0], range: 6, tone: [0.95, 0.85, 0.95], power: 0.8 }, // and this with the Guide
    { at: [0, 5, -58], range: 1, tone: [1.05, 0.86, 0.66], power: 1, halo: 16 },
  ];
  const light = newLight({
    sun: { to: [0, 0.35, -1], tone: [0.9, 0.74, 0.62] },
    air: [0.28, 0.24, 0.42],
    haze: { tone: [0.2, 0.13, 0.3], near: 14, far: 95, most: 0.92 },
    grade: [[0.02, 0.012, 0.04], [0.23, 0.17, 0.34], [0.7, 0.58, 0.62], [1.05, 0.98, 0.86]],
    graded: 0.32,
    bloom: 1.5,
    lamps,
  });
  return {
    root: kit.root,
    cast,
    windy: true,
    light,
    tick(m) {
      cast.begin();
      s.uTime.value = m.time;
      cloth.stir(m.time);
      guide.position.set(0.05 * Math.sin(m.time * 0.8), 0.08 + 0.04 * Math.sin(m.time * 1.1), -1.6 - 0.95 * m.t);
      guide.rotation.y = Math.PI;
      const a = cast.me();
      const pace = 0.95;
      a.place.position.set(0, 0, 1.9 - pace * m.t);
      a.place.rotation.y = Math.PI;
      walk(a, m.time, pace, pace * m.t);
      lean(a.f.head, [-0.08, 0.1 * Math.sin(m.time * 0.5), 0], 0.7);
      alive(a, m.time, 1, { breath: 1.4 });
      lamps[1].at = [2.1, 2.5, a.place.position.z + 2.0];
      lamps[2].at = [1.5, 2.7, guide.position.z + 1.7];
      const gone = m.k('light');
      lamps[0].power = 1.5 + 2.2 * gone;
      lamps[3].halo = 14 + 12 * gone;
      lamps[3].power = 1 + 1.5 * gone;
      light.bloom = 1.5 + gone;
    },
    dispose() {
      cloth.geo.dispose();
      kit.dispose();
    },
  };
}

export function court(): FilmSet {
  const kit = createKit();
  kit.lay('marble', slab(-40, 40, -0.3, 0, -60, 30, [0.2, 0.17, 0.2]));
  const rng = createRng(9);
  for (let i = 0; i < 34; i++) { // the hall that has no walls: shafts going up out of sight, none quite upright
    const [x, z] = [(rng() < 0.5 ? -1 : 1) * (4.5 + 17 * rng()), 4 - 44 * rng()];
    const r = 0.4 + 0.55 * rng();
    kit.lay('marble', tint(new THREE.CylinderGeometry(r * 0.8, r, 26, 28).translate(0, 13, 0).rotateZ((rng() - 0.5) * 0.12).translate(x, 0, z), [0.24, 0.18, 0.2]), tint(new THREE.CylinderGeometry(r * 1.35, r * 1.5, 0.5, 28).translate(x, 0.25, z), [0.24, 0.18, 0.2]));
  }
  kit.build();
  const sky = filmSky();
  kit.root.add(sky.mesh);
  const s = sky.look;
  s.uTop.value.set(0.006, 0.003, 0.008);
  s.uLow.value.set(0.2, 0.035, 0.03);
  s.uStars.value = 0.35;
  s.uVeil.value = 0.7;
  s.uVeilTone.value.set(0.5, 0.06, 0.05);
  const cast = createCast(kit.root);
  let growth: Growth | null = null;
  const hidden: THREE.Object3D[] = []; // what is folded in his coat
  const lamps: FilmLamp[] = [
    { at: [0.5, 3.3, -3.6], range: 11, tone: [1.15, 0.34, 0.22], power: 2.6, shadow: true, aim: [-0.1, -0.55, 1], wide: 80 },
    { at: [2.2, 2.2, 2.2], range: 7.5, tone: [0.95, 0.72, 0.5], power: 3.4, shadow: true, aim: [-0.6, -0.4, -0.7], wide: 80 },
    { at: [-2.4, 1.4, 0.4], range: 6, tone: [0.4, 0.42, 0.8], power: 1.3 },
    { at: [0, 4.4, -26], range: 1, tone: [1.0, 0.16, 0.1], power: 0.9, halo: 11 },
  ];
  const light = newLight({
    air: [0.17, 0.12, 0.16],
    haze: { tone: [0.1, 0.02, 0.025], near: 7, far: 46, most: 1 },
    grade: [[0.018, 0.006, 0.014], [0.24, 0.1, 0.12], [0.66, 0.42, 0.34], [1.02, 0.9, 0.78]],
    graded: 0.32,
    bloom: 1.3,
    lamps,
  });
  return {
    root: kit.root,
    cast,
    light,
    tick(m) {
      cast.begin();
      s.uTime.value = m.time;
      const [reach, up, open] = [m.k('reach'), m.k('up'), m.k('open')];
      const man = cast.man();
      man.place.position.set(0, 0, -0.62);
      man.place.rotation.y = 0;
      stand(man, m.time * 0.8, { weight: -0.7, apart: 0.3, before: 0.1 * reach });
      const me = cast.me();
      me.place.position.set(0.02, 0, 0.42 + 0.05 * up);
      me.place.rotation.y = Math.PI;
      kneel(me, m.time, 1 - up);
      const takes = Math.min(1, m.k('takes'));
      const bow = 0.34 * reach * (1 - 0.6 * up);
      bend(man.f.body, [bow * 0.45, 0, man.f.body.rotation.z]);
      lean(man.f.torso, [bow * 0.75, -0.1 * reach, 0], 1);
      lookAt(man, 0.02, 0.95 + 0.72 * up, 0.5, 0.9);
      if (up < 1) lean(me.f.head, [0.42 * (1 - up), 0, 0], 1 - takes);
      lookAt(me, 0, 1.85, -0.62, takes);
      alive(man, m.time, 4, { head: 0.4 });
      alive(me, m.time, 1, { breath: 1.5 });
      // his hand held down, palm up; the other's laid in it, and both of them closed and up together
      const at = [0.17, 0.98 + 0.16 * up, -0.08 + 0.02 * up] as const;
      const shut = Math.max(0, Math.min(1, (m.k('takes') - 0.7) / 0.3 + m.k('up') * 3));
      if (reach < 1) man.hands.L.shape('loose', 'open', reach);
      else man.hands.L.shape('open', 'clasp', shut);
      hold(man, 'L', { at: [at[0], at[1] - 0.1 * (1 - reach), at[2] - 0.1 * (1 - reach)], palm: [-0.35, 1, 0.25], along: [-0.12, -0.2, 1], elbow: [-0.8, -0.5, -0.5] }, reach);
      const low = 1 - up; // on the one knee: the left arm over the thigh that is up, the right hanging by the other
      onThigh(me, 'L', 0.86, low);
      hold(me, 'R', { at: spot(me.f.legR, -0.13, -0.07, 0.03), palm: way(me.f.legR, 1, 0, 0), along: way(me.place, 0.1, -1, 0.25), elbow: [-0.7, -0.4, -0.7] }, low);
      for (const [arm, elbow, hand, s] of [[me.f.armR, me.f.elbowR, me.f.handR, -1], [me.f.armL, me.f.elbowL, me.f.handL, 1]] as const) { // and by his sides as he stands
        lean(arm, [0.05, s * 0.12, s * 0.1], up);
        lean(elbow, [-0.3, 0, 0], up);
        lean(hand, [0.02, -s * 0.28, 0], up);
      }
      me.hands.R.shape('loose', 'clasp', 0.3 + 0.7 * shut);
      hold(me, 'R', { at: [at[0], at[1] + 0.03, at[2]], palm: [0.35, -1, -0.25], along: [-0.12, 0.1, -1], elbow: [-0.8, -0.6, -0.3] }, takes);
      if (!growth) {
        const his = new Set<THREE.Object3D>();
        man.f.root.traverse((o) => his.add(o));
        const [scale, at] = [man.place.scale.x, man.place.position.clone()]; // (it is pinned to him where he stands at rest: finaleGrowth.ts)
        man.place.scale.setScalar(1);
        man.place.position.set(0, 0, 0);
        man.place.updateMatrixWorld(true);
        growth = attachGrowth(man.f, { flesh: fineMaterial('hide', { gloss: [0.5, 26, 0.35], metres: 0.3 }), eye: fineMaterial('sheeting', { gloss: [1.1, 90, 0] }), dark: 0.5 });
        man.place.scale.setScalar(scale);
        man.place.position.copy(at);
        man.f.root.traverse((o) => void (his.has(o) || !his.has(o.parent!) || hidden.push(o)));
      }
      for (const o of hidden) o.visible = open > 0.01;
      growth.writhe(m.time, open);
      lamps[0].power = 1.3 + 0.9 * open;
      lamps[3].halo = 11 + 7 * open;
    },
    dispose: () => kit.dispose(),
  };
}
