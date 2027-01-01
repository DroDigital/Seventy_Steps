/**
 * What hangs overhead and falls (2026-12-31): each dungeon's own (slabModels.ts). Its dark lies on the floor under it always, as wide as what will fall, and gathers as
 * it means to; grit runs from its edges and draws the same square on the floor; it slips a hand's breadth on what holds it, three times. It lands with its dust driven out
 * along the floor all about it, leaps, lies, and is hauled up again notch by notch. Render only.
 */

import * as THREE from 'three';
import { SLAB_LOOK } from '../../data/trapLooksHeavy';
import { TRAP } from '../../data/tuning';
import { crusherY } from '../../systems/dungeonTraps';
import { scaleRgb, type Rgb } from '../palette';
import type { MakeTrap } from './made';
import { HALF, SLABS, type SlabFrame, type SlabMoment } from './slabModels';
import { shadeUnder, toWall } from './sway';
import { bits, drops, dust, dustOf, often } from './trapFx';

const L = SLAB_LOOK;
const T = TRAP.crusher;
type Form = keyof typeof SLABS;
/** What each sheds: its colours, and whether it comes off long, or wet. */
const SHED: Readonly<Record<Form, { a: Rgb; b: Rgb; wet?: boolean; long?: boolean }>> = {
  press: { a: [0.78, 0.7, 0.54], b: [0.4, 0.27, 0.17], long: true }, fivefold: { a: [0.78, 0.86, 0.92], b: [0.4, 0.5, 0.45] }, cyclopean: { a: [0.3, 0.4, 0.32], b: [0.2, 0.26, 0.2], wet: true },
  portcullis: { a: [0.45, 0.3, 0.18], b: [0.35, 0.22, 0.14], long: true }, plinth: { a: [0.8, 0.78, 0.73], b: [0.62, 0.58, 0.5] },
};

export const makeCrusher: MakeTrap = (l, s) => {
  const { p } = l;
  const form = p.form as Form;
  const root = new THREE.Group();
  const frame = new THREE.Group();
  const high = p.top - p.at.y;
  const reach = (x: number, z: number): number => toWall(l, s, p.at, { x, z }, 2.6);
  const [w, e, n, o] = [reach(-1, 0), reach(1, 0), reach(0, -1), reach(0, 1)];
  const turned = w + e > n + o; // the walls are before and behind, as the world lies
  frame.rotation.y = turned ? -Math.PI / 2 : 0; // (its x from wall to wall; the box it fills is square)
  root.add(frame);
  const [still, body] = [new THREE.Group(), new THREE.Group()];
  frame.add(still, body);
  const hang = high - 0.65;
  const f: SlabFrame = { still, body, high, hang, walls: turned ? [n, o] : [w, e], seed: s.seed % 89 };
  const model = SLABS[form](f);
  const shade = shadeUnder(HALF + 0.03, 0.055);
  root.add(shade.mesh);
  const shed = SHED[form];
  const roof = form === 'press' || form === 'portcullis' ? dustOf(s.kit.wall) : shed.b;
  const now: SlabMoment = { y: hang, state: l.state, warn: 0, fallen: 1, since: 99, haul: 1, tug: 0, time: 0, dt: 0 };
  let notch = 0;
  /** A place on the edge of what will fall; or somewhere under it. */
  const under = (edge: boolean, y: number): { x: number; y: number; z: number } => {
    const [a, b] = [(Math.random() * 2 - 1) * HALF, edge ? (Math.random() < 0.5 ? -HALF : HALF) : (Math.random() * 2 - 1) * HALF];
    return Math.random() < 0.5 ? { x: p.at.x + a, y, z: p.at.z + b } : { x: p.at.x + b, y, z: p.at.z + a };
  };
  const sift = (count: number, y: number, warned = 0): void => {
    for (let i = 0; i < count; i++) {
      const at = under(Math.random() < 0.75 + 0.2 * warned, p.at.y + y - 0.26);
      const caught = warned && i % 2 ? L.sift.caught : 0;
      const size = 0.024 + 0.03 * warned;
      if (shed.wet && i % 3) drops(s.particles, at, { n: 1, r: 0.02, out: 0.05, up: -0.6, size: size * 1.3, color: [0.34, 0.44, 0.38], floor: p.at.y });
      else bits(s.particles, at, { n: 1, r: 0.02, out: 0.06, up: -0.5, size, color: i % 2 ? shed.a : roof, other: roof, floor: p.at.y, life: 1.7, caught });
      if (i % 5 === 0) dust(s.particles, at, { n: 1, r: 0.05, out: 0.05, up: -0.9, size: 0.12 + 0.16 * warned, grow: 2.2, alpha: 0.24 + 0.14 * warned, life: 1.2, sink: 0.7, color: roof, caught: caught * 0.7 });
      if (warned && i % 3 === 0) dust(s.particles, under(true, p.at.y + 0.03), { n: 1, r: 0.03, out: 0.06, up: 0.06, size: 0.24, grow: 1.9, alpha: 0.7 * warned, life: 0.9, color: i % 6 ? roof : shed.a, caught: L.sift.caught * 0.8 }); // (where it lands: the square it will fall on)
    }
  };
  return {
    root,
    step(m) {
      const { state, t } = l;
      const [low, fall] = [crusherY({ p, state: 'on', t: T.fall }), T.fall];
      let y = hang;
      now.tug = Math.max(0, now.tug - m.dt * 5);
      now.fallen = 1;
      now.haul = 1;
      const slipped = (warn: number): number => L.slip.reduce((d, q) => d + (warn > q.at ? q.by * Math.min(1, ((warn - q.at) * T.warn) / 3) : 0), 0);
      if (state === 'warn') {
        y -= slipped(m.warn) + L.strain * m.warn * Math.sin(m.time * 58);
        for (const q of L.slip) if (m.passed('warn', Math.ceil(q.at * T.warn)) && m.near) {
          s.felt(p.at, 0.02, 6);
          sift(14, y, 1);
        }
      } else if (state === 'on' && t <= fall) {
        now.fallen = t / fall;
        const from = hang - slipped(1);
        y = from - (from - low) * now.fallen ** 1.7;
        now.haul = 0;
      } else if (state === 'on' && t <= fall + T.down) {
        now.haul = 0;
        const k = (t - fall) / 60 / L.bounce.for;
        y = low + (k < 1 ? L.bounce.by * 4 * k * (1 - k) : 0);
      } else if (state === 'on') {
        const k = Math.min(1, (t - fall - T.down) / T.rise);
        const step = Math.min(L.notches - 1, Math.floor(k * L.notches));
        const part = k * L.notches - step;
        const pull = Math.min(1, part * 1.9);
        y = low + (hang - low) * ((step + pull * pull * (3 - 2 * pull) + (pull >= 1 ? -0.16 * Math.sin((part - 0.526) * 6.6) * Math.exp(-(part - 0.526) * 5) : 0)) / L.notches);
        now.haul = k;
        if (step !== notch) {
          notch = step;
          now.tug = 1;
          if (m.near) sift(5, y);
        }
      }
      now.since = state === 'warn' ? 99 : m.passed('on', fall) ? 0 : now.since + m.dt;
      Object.assign(now, { y, state, warn: m.warn, time: m.time, dt: m.dt });
      body.position.y = y;
      model.pose(now);
      const near = 1 - Math.min(1, Math.max(0, (y - low) / (hang - low)));
      const gather = state === 'warn' ? m.warn ** 0.6 : state === 'on' ? Math.max(near ** 0.5, t <= fall ? 1 : 0) : 0;
      shade.set(L.shade.still + (L.shade.warned - L.shade.still) * gather, L.shade.wide + (L.shade.tight - L.shade.wide) * Math.max(near, state === 'warn' ? 0.72 * m.warn : 0));
      if (!m.near) return;
      if (state === 'warn') sift(often(L.sift.warned * (0.25 + 0.75 * m.warn), m.dt), y, 0.4 + 0.6 * m.warn);
      else if (state !== 'on') sift(often(L.sift.still, m.dt), y);
      if (model.spots && state === 'warn') for (const [x, h, z] of model.spots) if (Math.random() < 14 * m.dt) {
        const q = frame.localToWorld(new THREE.Vector3(x, h, z));
        bits(s.particles, q, { n: 2, r: 0.05, out: 0.5, up: 0.7, size: 0.02, long: true, color: [0.56, 0.47, 0.32], floor: p.at.y });
      }
      if (m.passed('on', fall)) {
        s.felt(p.at, L.felt.by, L.felt.reach);
        for (let i = 0; i < L.ring.puffs; i++) {
          const at = under(true, p.at.y + 0.05);
          const [dx, dz] = [at.x - p.at.x, at.z - p.at.z];
          const far = Math.hypot(dx, dz);
          const k = (L.ring.out * (0.6 + 0.6 * Math.random())) / far;
          dust(s.particles, at, { n: 1, r: 0.05, out: 0.15, up: 0.28, size: 0.42, grow: 3, alpha: 0.42, life: 1.5, color: i % 4 ? s.dust : scaleRgb(shed.a, 0.8), way: { x: dx * k, y: 0, z: dz * k } });
        }
        for (let i = 0; i < L.ring.chips; i++) {
          const at = under(true, p.at.y + 0.06);
          const [dx, dz] = [at.x - p.at.x, at.z - p.at.z];
          const k = 1.1 + 1.4 * Math.random();
          (shed.wet && i % 2 ? drops : bits)(s.particles, at, { n: 1, r: 0.03, out: 0.4, up: 2.4, size: 0.045, long: shed.long, color: i % 3 ? shed.a : s.dust, other: shed.b, floor: p.at.y, way: { x: dx * k, y: 0, z: dz * k } });
        }
      }
    },
    drop: () => shade.drop(),
  };
};
