/**
 * What comes down raises the ground it comes down on (docs/IMPACT.md §1; render only): bits of that ground's own matter, powder off snow,
 * leaves, mud, the little dust a floor has, the more the harder the thing struck it and the wider the greater it is; on water a spray and a
 * ring. A body, a limb of it, a stave of a cask: whatever the physics says has struck (physics/knocks.ts).
 */

import { STEPS } from '../data/bodyTuning';
import type { Game } from '../systems/components';
import { groundAt, type GroundKind } from '../world/groundKind';
import { tumblePuffs } from './footPuffs';
import type { ParticleSpec, Particles } from './particles';
import { knockReader, type Knock } from './physics/knocks';
import { addRipple } from './seaRipples';
import { waterOver } from '../systems/wet';
import { wetness } from './wetness';

const F = STEPS.fall;

/** What `k` raises of `ground`, whose face there is at `y`; none where it only touched it, or struck something above it. */
export function raised(k: Knock, ground: GroundKind, y: number, wet: number, rand: () => number): ParticleSpec[] {
  const joules = 0.5 * k.mass * k.speed * k.speed;
  if (joules < F.from) return [];
  const great = Math.min(F.great[1], Math.max(F.great[0], Math.cbrt(k.mass / F.man)));
  if (k.at.y - y > 0.35 + 0.5 * great) return []; // (it met a wall, or another that lay there)
  return tumblePuffs({ x: k.at.x, y, z: k.at.z }, ground, Math.round(Math.sqrt(joules / F.joule)), wet, rand, great);
}

export interface FallenDust {
  /** `clock`: the water shaders' (`uTime`), which a ring's age is told by. */
  update(time: number, clock: number): void;
}

export function createFallenDust(g: Game, fx: Particles): FallenDust {
  const knocks = knockReader();
  const lately: { x: number; z: number; time: number }[] = [];
  return {
    update(time, clock) {
      while (lately.length && time - lately[0].time > F.apart[1]) lately.shift();
      for (const k of knocks(time).sort((a, b) => b.mass * b.speed ** 2 - a.mass * a.speed ** 2)) { // (the hardest first: what else strikes there with it is lost in what that raises)
        if (lately.some((l) => Math.hypot(l.x - k.at.x, l.z - k.at.z) < F.apart[0])) continue;
        const bed = g.world.ground(k.at.x, k.at.z, k.at.y);
        const top = waterOver(g, k.at.x, k.at.z, k.at.y);
        const wet = top !== null && top > bed + 0.05;
        const made = raised(k, wet ? 'water' : groundAt(g, k.at.x, k.at.y, k.at.z), wet ? top : bed, wetness.value, Math.random);
        if (!made.length) continue;
        made.forEach((s) => fx.spawn(s));
        lately.push({ x: k.at.x, z: k.at.z, time });
        if (wet) addRipple(k.at.x, k.at.z, clock, F.ring * Math.min(3, Math.sqrt(made.length)));
      }
    },
  };
}
