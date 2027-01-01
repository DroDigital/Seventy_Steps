/**
 * What breathes out of a floor (2026-12-31): what it comes out of (ventModels.ts) says so first, by what it does itself, and by what stirs over it; then its cloud lies
 * as wide as it is felt (vapour.ts), and is gone. Render only.
 */

import * as THREE from 'three';
import { TRAP } from '../../data/tuning';
import { VAPOUR, VENT_LOOK } from '../../data/trapLooksBreath';
import type { Rgb } from '../palette';
import type { MakeTrap, TrapMoment } from './made';
import { bits, drops, dust, often } from './trapFx';
import { makeVapour, type VapourForm } from './vapour';
import { VENTS } from './ventModels';

type At = { x: number; y: number; z: number };
type Stir = (from: At, m: TrapMoment, p: Parameters<typeof bits>[0], floor: At) => void;

/** What stirs over each as it draws its breath: called a few times a second, and more as it nears. */
const STIR: Readonly<Record<VapourForm, Stir>> = {
  fissure: (q, m, p) => { // it draws the dust of the floor in, and then lets it out
    const inward = m.warn < 0.55;
    const a = Math.random() * 6.28;
    const far = inward ? 0.9 + 0.6 * Math.random() : 0.05;
    const v = inward ? -1.5 : 0.7;
    p.spawn({ x: q.x + Math.sin(a) * far, y: q.y + 0.05, z: q.z + Math.cos(a) * far, vx: Math.sin(a) * v, vy: inward ? 0 : 0.8, vz: Math.cos(a) * v, life: 0.7, size: 0.16, grow: 1.6, color: [0.36, 0.3, 0.4], alpha: 0.32, drag: 0.8, shape: 'puff', thick: Math.random() * 0.99, rot: a, spin: 0.4 });
  },
  jar: (q, m, p) => bits(p, q, { n: 1 + Math.round(2 * m.warn), r: 0.18, out: 0.12, up: 0.7 + 1.5 * m.warn, size: 0.018, color: [0.78, 0.84, 0.92], other: [0.5, 0.58, 0.7], life: 0.7 }), // the grains leap, and leap higher
  fungi: (q, m, p) => dust(p, { x: q.x, y: q.y + 0.2, z: q.z }, { n: 1, r: 0.06, out: 0.12, up: 0.4 + 0.5 * m.warn, size: 0.09, grow: 2.5, alpha: 0.4, life: 0.9, color: [0.68, 0.6, 0.36] }), // it leaks at the mouth
  bog: (q, m, p) => { // it seethes, and the gas that comes up burns for a moment as marsh gas does: what there is to see of it in a hall with no light
    drops(p, q, { n: 3, r: 0.05, out: 0.35, up: 1.3, size: 0.036, color: [0.42, 0.46, 0.3], caught: Math.random() < 0.5 ? VENT_LOOK.bog.caught : 0 });
    if (Math.random() < VENT_LOOK.bog.lights * (0.4 + 0.6 * m.warn)) p.spawn({ x: q.x, y: q.y + 0.04, z: q.z, vx: 0.2 * (Math.random() - 0.5), vy: 0.3 + 0.3 * Math.random(), vz: 0.2 * (Math.random() - 0.5), life: 0.5 + 0.4 * Math.random(), size: 0.1 + 0.08 * m.warn, grow: 0.5, color: [0.5, 0.6, 0.38], colorEnd: [0.16, 0.24, 0.2], glow: true, alpha: 0.6, drag: 0.5, shape: 'wisp', rot: Math.random() * 6.28, spin: 1.5 - 3 * Math.random() });
  },
  nitre: (q, _m, p) => p.spawn({ x: q.x + 0.3 * (Math.random() - 0.5), y: q.y, z: q.z + 0.3 * (Math.random() - 0.5), vx: 0, vy: 0.25 + 0.5 * Math.random(), vz: 0, life: 1.1, size: 0.24, grow: 1.7, color: [0.7, 0.7, 0.52], alpha: 0.2, drag: 0.6, shape: 'puff', thick: Math.random() * 0.99, rot: Math.random() * 6, spin: 0.5 }),
};
/** What each throws up as it goes. */
const BURST: Readonly<Record<VapourForm, { a: Rgb; b: Rgb; wet?: boolean; n: number; up: number }>> = {
  fissure: { a: [0.3, 0.23, 0.16], b: [0.42, 0.4, 0.34], n: 22, up: 3.4 }, jar: { a: [0.8, 0.86, 0.94], b: [0.4, 0.5, 0.6], n: 40, up: 2.8 }, fungi: { a: [0.62, 0.5, 0.26], b: [0.4, 0.26, 0.2], n: 26, up: 3 },
  bog: { a: [0.36, 0.38, 0.24], b: [0.36, 0.38, 0.24], wet: true, n: 34, up: 3.2 }, nitre: { a: [0.86, 0.85, 0.7], b: [0.5, 0.48, 0.36], n: 18, up: 2.2 },
};

export const makeGas: MakeTrap = (l, s) => {
  const { p } = l;
  const form = p.form as VapourForm;
  const L = VAPOUR[form];
  const root = new THREE.Group();
  const vent = VENTS[form](s);
  const cloud = makeVapour(form, L, { foot: p.at, radius: TRAP.gas.r, seed: s.seed, glitter: form === 'jar' ? VENT_LOOK.jar.glitter : 0, wisp: VENT_LOOK.bog.wisp });
  root.add(vent.root, cloud.mesh);
  let [age, spent] = [0, Number.NaN]; // seconds since it last breathed out: for its cloud (0: there is none), and for the vent
  return {
    root,
    step(m) {
      const out = l.state === 'on';
      age = out ? l.t / 60 : age > 0 && l.state === 'rest' && l.t < L.goes * 60 ? age + m.dt : 0;
      cloud.set(age, out ? 0 : l.t / 60 / L.goes);
      spent = out ? l.t / 60 : spent + m.dt;
      vent.set({ time: m.time, dt: m.dt, warn: m.warn, out, spent });
      if (form === 'bog') { // a light that wanders in it
        const a = m.time * 0.9 + s.seed;
        cloud.wisp(Math.sin(a) * 1.1, 0.45 + 0.15 * Math.sin(m.time * 2.3), Math.cos(a * 0.77) * 1.1, age ? VENT_LOOK.bog.power * Math.min(1, age * 1.5) * (0.75 + 0.25 * Math.sin(m.time * 7)) : 0);
      }
      if (!m.near) return;
      const mouth = (): At => { const q = vent.mouths[Math.floor(Math.random() * vent.mouths.length)]!; return { x: p.at.x + q[0], y: p.at.y + q[1], z: p.at.z + q[2] }; };
      if (l.state === 'warn') for (let k = often(5 + 30 * m.warn, m.dt); k > 0; k--) STIR[form](mouth(), m, s.particles, p.at);
      if (m.passed('on', 1)) {
        const b = BURST[form];
        s.felt(p.at, 0.03, 6);
        for (let k = 0; k < b.n; k++) (b.wet ? drops : bits)(s.particles, mouth(), { n: 1, r: 0.12, out: 1.3, up: b.up, size: b.wet ? 0.05 : 0.03, color: b.a, other: b.b, floor: p.at.y });
      }
    },
    drop: () => { cloud.drop(); vent.drop?.(); },
  };
};
