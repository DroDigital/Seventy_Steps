/**
 * Blood carried on under his boots (2026-12-28, docs/IMPACT.md §3): where the investigator walks out of a pool, each sole prints what it
 * took up, less at every step, until it has given it all, it has dried on it, or he has waded. Render only: reads the simulation, writes nothing to it.
 */

import { BLOOD_STEPS } from '../data/gore';
import type { Game } from '../systems/components';
import { GORE_SETTING } from './blood';
import type { BloodPools } from './bloodPools';
import { createStrideClock } from './footfalls';
import type { Rgb } from './palette';

interface Sole { full: number; color: Rgb; at: number }

export interface BloodSteps {
  update(time: number): void;
}

export function createBloodSteps(g: Game, marks: Pick<BloodPools, 'lay' | 'wetAt'>): BloodSteps {
  const clock = createStrideClock(g);
  const soles = new Map<1 | -1, Sole>();
  return {
    update(time) {
      const f = clock.step(time);
      if (!GORE_SETTING.on || f?.ground === 'water') soles.clear();
      if (!GORE_SETTING.on || !f || f.ground === 'water') return;
      const under = marks.wetAt(f.x, f.z, time, f.y);
      if (under) return void soles.set(f.foot, { full: under.fresh, color: under.color, at: time }); // (in the pool itself no print is seen)
      const s = soles.get(f.foot);
      if (!s) return;
      const full = s.full * Math.max(0, 1 - (time - s.at) / BLOOD_STEPS.dries);
      if (full < BLOOD_STEPS.gone) return void soles.delete(f.foot);
      marks.lay({ x: f.x, z: f.z, from: f.y, size: BLOOD_STEPS.size, color: s.color, wet: true, kind: 3, sole: full * f.foot, yaw: f.yaw, grow: 0.01, life: BLOOD_STEPS.life }, time);
      s.full *= BLOOD_STEPS.keeps;
    },
  };
}
