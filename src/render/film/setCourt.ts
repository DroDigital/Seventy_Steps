/**
 * Where the third way ends (2026-12-25; data/film.ts): the black floor, where the tall man gives his hand to whoever has knelt, and what is folded in his coat is let be seen. Render only.
 */

import * as THREE from 'three';
import type { V3 } from '../../data/film';
import { createRng } from '../../core/rng';
import { attachGrowth, type Growth } from '../finaleGrowth';
import { voidSun } from './cosmos';
import { createCast } from './filmCast';
import { alive } from './filmLife';
import { during } from './filmMotion';
import { bend, kneel, lean, lookAt, onThigh, stand } from './filmPoses';
import { hold, leanTo, spot, way } from './filmReach';
import { fineMaterial } from './fine';
import { newLight, type FilmLamp } from './filmLight';
import type { FilmSet } from './filmSet';
import { cracked, hewn, rubble } from './masonry';
import { createKit, slab } from './setKit';

/** Where the black sun is, by the shot: behind the two of them as they are seen from the side, and behind the tall man when he is looked at. */
const SUN: readonly V3[] = [[-0.95, 0.31, -0.27], [-0.95, 0.24, -0.26], [-0.62, 0.36, -0.72]];
const BROAD = 0.096; // radians: the half of it
const TILT: V3 = [0.16, 0.96, -0.2]; // what its disc goes round

export function court(): FilmSet {
  const kit = createKit();
  const rng = createRng(9);
  const floor = cracked(rng, 26, 1.5, 0.03, 0, [0.34, 0.3, 0.33]);
  kit.lay('onyx', ...floor);
  kit.lay('basalt', slab(-160, 160, -0.5, -0.16, -160, 160, [0.1, 0.07, 0.08]));
  for (let i = 0; i < 58; i++) { // what stands about it, that was put up by nobody: shafts and slabs, none quite upright, some down
    const [far, about] = [9 + 66 * rng() ** 1.3, -1 + 2.9 * rng()]; // (from where the sun of the first shot is, round to that of the last)
    const [x, z] = [-Math.cos(about) * far, -Math.sin(about) * far];
    const [w, d, h] = [0.5 + 1.1 * rng(), 0.4 + 0.8 * rng(), (2.2 + 9 * rng() ** 2) * (0.6 + far / 60)];
    const l = 0.7 + 0.5 * rng();
    const stone = hewn(rng, [-w, -0.4, -d], [w, h, d], [0.42 * l, 0.38 * l, 0.41 * l], { ease: 0.05, chips: 0.35, deep: 0.5 });
    kit.lay('basalt', rng() < 0.16 ? stone.rotateZ(1.42 + 0.2 * rng()).rotateY(6 * rng()).translate(x, w * 0.7, z) : stone.rotateZ(0.13 * (rng() - 0.5)).rotateY(6 * rng()).translate(x, 0, z));
  }
  for (let i = 0; i < 40; i++) {
    const [far, about] = [3.4 + 14 * rng(), 6.283 * rng()];
    const size = 0.1 + 0.5 * rng() ** 2;
    kit.lay('basalt', rubble(rng, size, [0.36, 0.32, 0.35]).translate(Math.sin(about) * far, size * 0.2, Math.cos(about) * far));
  }
  kit.build();
  const sky = voidSun([...SUN[0], BROAD], TILT);
  kit.root.add(sky.mesh);
  const cast = createCast(kit.root);
  let growth: Growth | null = null;
  const hidden: THREE.Object3D[] = []; // what is folded in his coat
  const lamps: FilmLamp[] = [
    { at: [0.95, 5.6, -0.15], range: 9.5, tone: [0.92, 0.8, 0.84], power: 2.5, shadow: true, aim: [-0.17, -1, 0.01], wide: 56, hood: [17, 26, 0], air: 0.4 }, // it has no fixture: a light that stands on the two of them alone
    { at: [3.4, 1.6, 2.4], range: 7.5, tone: [0.72, 0.4, 0.44], power: 0.75 },
  ];
  const light = newLight({
    sun: { to: [...SUN[0]], tone: [1.5, 0.52, 0.46] },
    air: [0.1, 0.05, 0.07],
    mist: [0.0011, 0.42, 0.85, 18],
    haze: { tone: [0.085, 0.014, 0.02], near: 9, far: 120, most: 0.8 },
    grade: [[0.012, 0.004, 0.01], [0.21, 0.09, 0.12], [0.68, 0.44, 0.4], [1.04, 0.94, 0.86]],
    graded: 0.22,
    bloom: 1.25,
    lamps,
  });
  return {
    root: kit.root,
    cast,
    light,
    tick(m) {
      cast.begin(m);
      const to = SUN[Math.min(m.shot, SUN.length - 1)];
      sky.uniforms.uTime.value = 20 + m.t;
      sky.uniforms.uHole.value.set(...to, BROAD);
      light.sun.to = [...to];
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
      const gives: V3 = [at[0], at[1] - 0.1 * (1 - reach), at[2] - 0.1 * (1 - reach)];
      leanTo(man, [['L', gives]], 0.3 * reach);
      hold(man, 'L', { at: gives, palm: [-0.35, 1, 0.25], along: [-0.12, -0.2, 1] }, reach);
      const low = 1 - up; // on the one knee: the left arm over the thigh that is up, the right hanging by the other
      onThigh(me, 'L', 0.86, 1 - during(up, 0.02, 0.5));
      hold(me, 'R', { at: spot(me.f.legR, -0.13, -0.07, 0.03), palm: way(me.f.legR, 1, 0, 0), along: way(me.place, 0.1, -1, 0.25) }, low); // (and from there it goes up to his)
      for (const [arm, elbow, hand, s] of [[me.f.armR, me.f.elbowR, me.f.handR, -1], [me.f.armL, me.f.elbowL, me.f.handL, 1]] as const) { // and by his sides as he stands
        lean(arm, [0.05, s * 0.12, s * 0.1], up);
        lean(elbow, [-0.3, 0, 0], up);
        lean(hand, [0.02, -s * 0.28, 0], up);
      }
      me.hands.R.shape('loose', 'clasp', 0.3 + 0.7 * shut);
      hold(me, 'R', { at: [at[0], at[1] + 0.03, at[2]], palm: [0.35, -1, -0.25], along: [-0.12, 0.1, -1] }, takes);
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
      light.sun.tone = [1.5 + 0.5 * open, 0.52, 0.46];
    },
    dispose() {
      sky.dispose();
      kit.dispose();
    },
  };
}
