/** How far a sight goes through a shaft of light (render/shaders/coneSpan.ts): the shader's own text, run here, against the same sight walked in small steps. */

import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng';
import type { V3 } from '../src/core/geom';
import { STAGE_LIGHTS } from '../src/data/keyLights';
import { CONE_SPAN_GLSL } from '../src/render/shaders/coneSpan';
import { bossStages } from '../src/world/bossStages';

type Span = (a: number, b: number, c: number, grow: number, t0: number, t1: number) => [number, number];

/** The function as the shader has it: its few words of GLSL are said as JavaScript's. */
const coneSpan = ((): Span => {
  const text = CONE_SPAN_GLSL.replace(/\/\/.*$/gm, '')
    .replace(/vec2 coneSpan\(([^)]*)\)/, (_, given: string) => `return function coneSpan(${given.replace(/float /g, '')})`)
    .replace(/\bfloat /g, 'let ')
    .replace(/\bvec2\(/g, 'pair(');
  return new Function('abs', 'sqrt', 'min', 'max', 'pair', text)(Math.abs, Math.sqrt, Math.min, Math.max, (x: number, y: number) => [x, y]) as Span;
})();

const dot = (a: V3, b: V3): number => a.x * b.x + a.y * b.y + a.z * b.z;
const add = (a: V3, b: V3, k = 1): V3 => ({ x: a.x + b.x * k, y: a.y + b.y * k, z: a.z + b.z * k });
const unit = (a: V3): V3 => add({ x: 0, y: 0, z: 0 }, a, 1 / Math.sqrt(dot(a, a)));

interface Cone { from: V3; axis: V3; len: number; wide: number; k: number }

/** Metres of the sight in the cone, as render/lightShafts.ts asks for them. */
function through(cone: Cone, eye: V3, way: V3): number {
  const w = add(eye, cone.from, -1);
  const [along, off] = [dot(way, cone.axis), dot(w, cone.axis)];
  const [wp, dp] = [add(w, cone.axis, -off), add(way, cone.axis, -along)];
  const r = cone.wide + cone.k * off;
  const [e0, e1] = [-off / along, (cone.len - off) / along];
  const [t0, t1] = coneSpan(dot(dp, dp) - cone.k ** 2 * along ** 2, dot(wp, dp) - cone.k * along * r, dot(wp, wp) - r * r, cone.k * along, Math.max(0, Math.min(e0, e1)), Math.max(e0, e1));
  return Math.max(0, t1 - t0);
}

/** The same, walked. */
function walked(cone: Cone, eye: V3, way: V3, step = 0.02): number {
  const w = add(eye, cone.from, -1);
  let sum = 0;
  for (let t = step / 2; t < 90; t += step) {
    const p = add(w, way, t);
    const y = dot(p, cone.axis);
    if (y <= 0 || y >= cone.len) continue;
    const q = add(p, cone.axis, -y);
    if (dot(q, q) < (cone.wide + cone.k * y) ** 2) sum += step;
  }
  return sum;
}

const cones: { name: string; cone: Cone }[] = bossStages().flatMap((stage) => (STAGE_LIGHTS[stage.boss]?.shafts ?? []).map((s, n) => {
  const [from, to] = [stage.at(...s.from), stage.at(...s.to)];
  const way = add(to, from, -1);
  const len = Math.sqrt(dot(way, way));
  return { name: `${stage.boss} ${n}`, cone: { from, axis: unit(way), len, wide: s.wide / 2, k: (s.ends - s.wide) / 2 / len } };
}));

describe('a sight through a shaft of light', () => {
  it('has the whole of it to look through, from its foot up to where it comes in', () => {
    expect(cones.length).toBeGreaterThan(40);
    for (const { name, cone } of cones) for (const back of [0, 1.5, 5]) {
      const eye = add(cone.from, cone.axis, cone.len + back);
      expect(through(cone, eye, add({ x: 0, y: 0, z: 0 }, cone.axis, -1)), `${name}, from ${back} m under it`).toBeCloseTo(cone.len, 3);
    }
  });

  it('is as long as the same sight walked, wherever the eye stands and whichever way it looks', () => {
    const rnd = createRng(494);
    const any = (): V3 => unit({ x: rnd() - 0.5, y: rnd() - 0.5, z: rnd() - 0.5 });
    for (const { name, cone } of cones) for (let n = 0; n < 60; n++) {
      const eye = add(add(cone.from, cone.axis, (rnd() * 1.4 - 0.2) * cone.len), any(), rnd() * 4);
      const near = n % 3 === 0 ? any() : unit(add(add({ x: 0, y: 0, z: 0 }, cone.axis, n % 3 === 1 ? 1 : -1), any(), rnd() * 0.2)); // (two in three look along it, about as steeply as its walls stand)
      if (Math.abs(dot(near, cone.axis)) < 1e-4) continue;
      expect(Math.abs(through(cone, eye, near) - walked(cone, eye, near)), `${name}, sight ${n}`).toBeLessThan(0.06);
    }
  }, 30_000);
});
