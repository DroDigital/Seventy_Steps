/**
 * What a heel kicks up at a run (round 80): snow powder, dust, sand, leaves, flecks of mud, the spray of the shallows, drawn from the
 * ground the foot came down on (data/bodyTuning.ts PUFFS); and what a dodge does (2026-12-24, `tumblePuffs`). Pure: render/atm/steps.ts
 * and render/combatFx.ts hand what it makes to the shared particles.
 */

import type { V3 } from '../core/geom';
import { PUFFS, PUFF_OF, STEPS } from '../data/bodyTuning';
import type { GroundKind } from '../world/groundKind';
import type { Footfall } from './footfalls';
import type { ParticleSpec } from './particles';

const between = (r: readonly [number, number], u: number): number => r[0] + (r[1] - r[0]) * u;

/** One bit of `kind`, thrown up at `at` with (vx, vz) m/s along the ground. `great`: so many times as large, and so much the faster. */
function bit(kind: string, at: V3, vx: number, vz: number, wet: number, rand: () => number, great = 1): ParticleSpec {
  const p = PUFFS[kind];
  const damp = kind === 'dust' || kind === 'sand' || kind === 'brushed' ? 1 - 0.4 * wet : 1;
  return {
    x: at.x, y: at.y + 0.06, z: at.z,
    vx, vy: between(p.up, rand()) * Math.sqrt(great), vz,
    life: between(p.life, rand()) * Math.sqrt(great), size: between(p.size, rand()) * great, grow: p.grow,
    color: [p.color[0] * damp, p.color[1] * damp, p.color[2] * damp], alpha: p.alpha, shape: p.shape,
    gravity: p.gravity, drag: p.drag, spin: p.spin ? (rand() * 2 - 1) * p.spin : undefined, floor: p.settle ? at.y : undefined,
  };
}

/** The specs of one footfall, none below a run (a walk kicks up nothing). `rand` draws 0..1; `wet`, how soaked the ground is (dust turns darker, and heavier, in it). */
export function puffsOf(f: Footfall, wet: number, rand: () => number): ParticleSpec[] {
  const kind = PUFF_OF[f.ground];
  if (!kind || f.speed < STEPS.puffs.speed) return [];
  const p = PUFFS[kind];
  const out: ParticleSpec[] = [];
  const n = Math.round(between(p.n, rand()) * Math.min(1.4, f.speed / 4.5)); // a sprint kicks more than a trot
  for (let i = 0; i < n; i++) {
    const a = rand() * Math.PI * 2;
    const side = between(p.out, rand());
    out.push(bit(kind, f, Math.cos(a) * side - Math.sin(f.yaw) * f.speed * 0.15, Math.sin(a) * side - Math.cos(f.yaw) * f.speed * 0.15, wet, rand)); // (it is left behind the heel)
  }
  return out;
}

/**
 * What a body thrown along the ground kicks up at `at`, a dodge's dive or its coming round: `n` bits of the ground's own matter, and off a
 * floor that gives a heel nothing the little dust a coat brushes from it. They rise from all about the body and never from one point:
 * laid one on another there, beside the lantern, they were a solid disc that glared on the floor. `great`: how much larger a thing than a man
 * it is that comes down (render/fallenDust.ts).
 */
export function tumblePuffs(at: V3, ground: GroundKind, n: number, wet: number, rand: () => number, great = 1): ParticleSpec[] {
  const kind = PUFF_OF[ground] ?? 'brushed';
  return Array.from({ length: n }, (_, i) => {
    const a = ((i + 0.5 * rand()) / n) * Math.PI * 2;
    const r = between(STEPS.tumble.about, rand()) * great;
    const out = between(PUFFS[kind].out, rand()) * great;
    return bit(kind, { x: at.x + Math.cos(a) * r, y: at.y, z: at.z + Math.sin(a) * r }, Math.cos(a) * out, Math.sin(a) * out, wet, rand, great);
  });
}
