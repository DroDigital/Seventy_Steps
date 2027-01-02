/**
 * What the gardens of Yuggoth let go of when somebody comes near (2026-12-31; data/wonders.ts SPORES): a breath of spores out from under a cap's rim, that shines as the cap does, goes up a
 * little, is turned about in the air, and sinks and goes out. Render only.
 */

import type { V3 } from '../../core/geom';
import { SPORES } from '../../data/wonders';
import { windDir } from '../windField';
import { FLECK, type Flecks } from './flecks';

interface Spore extends V3 { vx: number; vy: number; vz: number; age: number; life: number; seed: number }

export interface Spores {
  /** A cap of `size` standing at `at` lets go. */
  puff(at: V3, size: number): void;
  update(dt: number, flecks: Flecks, tone: ArrayLike<number>): void;
  clear(): void;
}

export function createSpores(chance: () => number = Math.random): Spores {
  const all: Spore[] = [];
  return {
    puff(at, size) {
      for (let k = 0; k < SPORES.count; k++) {
        const a = chance() * Math.PI * 2;
        const out = size * (0.25 + 0.2 * chance());
        const fast = 0.1 + 0.35 * chance();
        all.push({
          x: at.x + Math.cos(a) * out, y: at.y + size * (0.75 + 0.35 * chance()), z: at.z + Math.sin(a) * out, vx: Math.cos(a) * fast, vy: -0.05 + 0.25 * chance(), vz: Math.sin(a) * fast,
          age: -1.2 * chance(), life: SPORES.life[0] + (SPORES.life[1] - SPORES.life[0]) * chance(), seed: chance(),
        });
      }
    },
    update(dt, flecks, tone) {
      const slow = Math.exp(-dt * 0.9);
      for (let i = all.length - 1; i >= 0; i--) {
        const s = all[i]!;
        s.age += dt;
        if (s.age < 0) continue;
        const t = s.age / s.life;
        if (t >= 1) {
          all.splice(i, 1);
          continue;
        }
        const w = s.age * 1.3 + s.seed * 50;
        const up = SPORES.rise * (1 - 1.5 * t);
        s.vx = s.vx * slow + (windDir.x * 0.1 + 0.16 * Math.sin(w * 1.1)) * dt;
        s.vz = s.vz * slow + (windDir.z * 0.1 + 0.16 * Math.cos(w * 0.9)) * dt;
        s.vy += (up - s.vy) * (1 - slow);
        [s.x, s.y, s.z] = [s.x + s.vx * dt, s.y + s.vy * dt, s.z + s.vz * dt];
        const bright = Math.min(1, s.age / 0.5) * (1 - t) * (0.7 + 0.3 * Math.sin(w * 2.3));
        flecks.put(FLECK.pip, s.x, s.y, s.z, SPORES.size * (0.7 + 0.6 * s.seed), tone, SPORES.strong * bright, s.seed);
      }
    },
    clear() {
      all.length = 0;
    },
  };
}
