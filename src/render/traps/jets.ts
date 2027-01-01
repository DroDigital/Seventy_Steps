/**
 * What throws fire out of a wall (2026-12-31; jetModels.ts builds each). It says so long before: the mouth opens, its throat comes up from an ember to white, a flame
 * licks at its lip, and it spits; then the whole of its reach at once, for as long as it hurts, and what it touches is blackened. The fire is the simulated one
 * (render/fireJet.ts); the Outer Ones' is an arc (arcs.ts). Render only.
 */

import * as THREE from 'three';
import { JET_LOOK } from '../../data/trapLooksBreath';
import { TRAP } from '../../data/tuning';
import { raycast } from '../../world/colliders';
import { fireJet } from '../fireJet';
import { flameColour, type FlameHue } from '../flameRamp';
import { flashLight } from '../flashLights';
import { kindle, standFire, throwFire } from '../looseFires';
import { oilSmoke } from '../poolFire';
import { createArcs } from './arcs';
import { JETS } from './jetModels';
import type { MakeTrap } from './made';
import { bits, dustOf, often, sparks } from './trapFx';
import { wallSeat } from './wall';

const J = JET_LOOK;
const HUE: Readonly<Record<keyof typeof JETS, FlameHue>> = { outer: 'cold', baths: 'cold', engine: 'violet', furnace: 'warm' };

export const makeFlames: MakeTrap = (l, s) => {
  const { p } = l;
  const form = p.form as keyof typeof JETS;
  const hue = HUE[form];
  const arc = form === 'outer' ? createArcs(12, 24, [0.95, 1, 1.05], [0.46, 0.7, 1.05]) : null;
  const root = new THREE.Group();
  const seat = wallSeat(l, s);
  const { x, z } = seat.way;
  const mouth = JETS[form](Math.max(0.16, seat.mouth - J.stands));
  seat.mount.add(mouth.root);
  root.add(seat.mount);
  if (arc) root.add(arc.mesh);
  const wall = { x: p.from!.x - x * seat.mouth, y: p.from!.y, z: p.from!.z - z * seat.mouth };
  const lip = { x: wall.x + x * mouth.lip, y: wall.y, z: wall.z + z * mouth.lip };
  const [ember, bright] = [flameColour(hue, 0.35), flameColour(hue, 0.9)];
  const key = {};
  const tip = (v: THREE.Vector3, q: { x: number; y: number; z: number }): THREE.Vector3 => v.set(q.x - p.at.x, q.y - p.at.y, q.z - p.at.z);
  const [a, b] = [new THREE.Vector3(), new THREE.Vector3()];
  let [open, hot, reach, since, shut, next] = [0, 0, 0, 0, 9, 0];
  const light = (along: number, power: number): void => kindle(key, { x: lip.x + x * along, y: lip.y + 0.3, z: lip.z + z * along, kind: 'fire', flame: 0, hue, halo: 1.5, haloGain: 0.4, power });
  mouth.set(0, 0, 0, 0);
  return {
    root,
    step(m) {
      const on = l.state === 'on';
      if (on && !reach) { // as far as it hurts (systems/dungeonTraps.ts)
        const k = Math.min(1, raycast(s.g.world, p.from!, p.to!, (c) => c !== l.collider && !c.fall));
        reach = Math.max(0.3, Math.hypot(p.to!.x - p.from!.x, p.to!.z - p.from!.z) * k);
        since = 0;
        if (m.near) {
          s.felt(p.from!, J.felt.by, J.felt.reach);
          for (const k2 of J.scorch) s.ground.scar({ x: p.from!.x + x * reach * k2, y: p.at.y, z: p.from!.z + z * reach * k2 }, TRAP.flames.width * 0.42, arc ? [0.09, 0.1, 0.13] : [0.05, 0.04, 0.035], undefined, 9);
        }
      } else if (!on && reach) {
        reach = 0;
        shut = 0;
      }
      since += m.dt;
      shut += m.dt;
      const wide = l.state === 'warn' ? Math.min(1, m.warn / J.opens) : on ? 1 : 0;
      open = wide > open ? wide : Math.max(wide, open - m.dt * 1.6);
      const want = on ? 1 : l.state === 'warn' ? 0.12 + 0.7 * m.warn ** 1.4 * (0.85 + 0.15 * Math.sin(m.time * 31)) : 0;
      hot += (want - hot) * (1 - Math.exp(-m.dt * (want > hot ? 14 : 1.9)));
      mouth.set(open, hot, l.state === 'warn' ? m.warn : on ? 0.7 : 0, m.time);
      if (!m.near) {
        kindle(key, null);
        arc?.light(0);
        return;
      }
      if (arc) {
        next -= m.dt;
        if (on) {
          if (next <= 0) {
            next = 0.034;
            arc.throwIt(tip(a, lip), tip(b, { x: p.from!.x + x * reach, y: p.from!.y - 0.25 * Math.random(), z: p.from!.z + z * reach }), TRAP.flames.width, 0.022, 0.02);
            const end = { x: p.from!.x + x * reach, y: p.from!.y - 0.1, z: p.from!.z + z * reach };
            sparks(s.particles, end, 2, 3.4, { x: -x, y: 0.4, z: -z });
          }
          arc.light(1.15 + 0.65 * Math.random());
          flashLight({ x: lip.x + x * reach * 0.45, y: lip.y + 0.2, z: lip.z + z * reach * 0.45 }, [0.55, 0.75, 1], 1.3 + 0.8 * Math.random(), 7.5, 0.12, J.key + s.seed);
        } else if (l.state === 'warn') { // between its claws, quicker and quicker
          if (next <= 0) {
            next = 0.05 + 0.16 * (1 - m.warn) * Math.random();
            const turn = Math.random() * 6.28;
            const r = 0.13;
            const [c, q] = [Math.cos(turn) * r, Math.sin(turn) * r];
            arc.throwIt(tip(a, { x: lip.x + z * c, y: lip.y + q, z: lip.z - x * c }), tip(b, { x: lip.x - z * c, y: lip.y - q, z: lip.z + x * c }), 0.16, 0.006 + 0.004 * m.warn);
            arc.light(0.9 + 0.5 * m.warn);
            flashLight(lip, [0.5, 0.72, 1], 0.3 + 0.7 * m.warn, 4, 0.1, J.key + s.seed);
            if (Math.random() < 0.3 + 0.5 * m.warn) sparks(s.particles, lip, 1, 1.6, { x: x * 0.8, y: 0, z: z * 0.8 });
          } else if (Math.random() < 0.4) arc.light(0);
        } else arc.light(0);
        return;
      }
      if (on) {
        const end = { x: p.from!.x + x * reach, y: p.from!.y, z: p.from!.z + z * reach };
        fireJet({ x: lip.x - x * 0.04, y: lip.y, z: lip.z - z * 0.04 }, end, { width: TRAP.flames.width, hue, seed: s.seed % 97 });
        light(reach * 0.45, 1.2 * Math.min(1, since / 0.1));
        const at = (k: number): { x: number; y: number; z: number } => ({ x: p.from!.x + x * reach * k, y: p.from!.y + 0.15, z: p.from!.z + z * reach * k });
        for (let k = often(J.billows, m.dt); k > 0; k--) { // what it has thrown rolls on and up by itself
          const [q, v] = [at(0.75 + 0.25 * Math.random()), 2.4 + 1.6 * Math.random()];
          throwFire(q.x, q.y + 0.5, q.z, 0.8 + 0.5 * Math.random(), { hue, vx: x * v, vz: z * v, vy: 0.9, drag: 2.4, pace: 1.7, axis: [x * 0.77, 0.64, z * 0.77] });
        }
        for (let k = often(J.sparks, m.dt); k > 0; k--) {
          const q = at(Math.random());
          s.particles.spawn({ ...q, vx: x * (2 + 3 * Math.random()) + Math.random() - 0.5, vy: 0.6 + 1.6 * Math.random(), vz: z * (2 + 3 * Math.random()) + Math.random() - 0.5, life: 0.5 + 0.6 * Math.random(), size: 0.045, grow: 0.5, color: bright, colorEnd: ember, glow: true, shape: 'streak', stretch: 0.2, drag: 1 });
        }
        if (hue === 'warm') for (let k = often(J.smoke, m.dt); k > 0; k--) {
          const q = at(0.7 + 0.3 * Math.random());
          s.particles.spawn(oilSmoke(q.x, q.y + 0.6, q.z, 0.5, 1.6, Math.random));
        }
        return;
      }
      // a flame at its lip that grows as it warns; and what still burns there a moment after
      const after = Math.min(1, shut / J.after);
      const warns = l.state === 'warn' ? 0.1 + 0.36 * m.warn * (0.75 + 0.25 * Math.sin(m.time * 31)) : 0;
      const tall = Math.max(0.44 * (1 - after), warns);
      if (tall > 0.05) standFire(lip.x - x * 0.05, lip.y - 0.05, lip.z - z * 0.05, tall, { hue, full: 0.46, own: 0.3, axis: [x * 0.7, 0.71, z * 0.7] });
      if (warns && Math.random() < m.dt * (3 + 16 * m.warn)) s.particles.spawn({ ...lip, vx: x * (0.8 + Math.random()), vy: 0.5 * Math.random(), vz: z * (0.8 + Math.random()), life: 0.5, size: 0.035, grow: 0.5, color: bright, colorEnd: ember, glow: true, shape: 'streak', stretch: 0.12, gravity: 2 });
      if (m.passed('warn', 4)) bits(s.particles, lip, { n: 6, r: 0.1, out: 0.3, up: 0.3, size: 0.03, color: dustOf(s.kit.wall), way: { x: x * 0.6, y: 0, z: z * 0.6 } });
      if (hue === 'warm' && shut < 2.4) for (let k = often(4 * (1 - shut / 2.4), m.dt); k > 0; k--) s.particles.spawn(oilSmoke(lip.x + x * 0.1, lip.y + 0.15, lip.z + z * 0.1, 0.22, 1.5, Math.random));
      if (after < 1 || warns) light(0.35, Math.max(0.9 * (1 - after) ** 2, warns ? 0.15 + 0.45 * m.warn : 0));
      else if (form === 'furnace') light(0.2, 0.09);
      else kindle(key, null);
    },
    drop: () => { kindle(key, null); mouth.drop(); arc?.drop(); },
  };
};
