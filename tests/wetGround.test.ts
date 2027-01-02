/**
 * The ground takes the wet of the rain (round 34): `uWet` rises as it falls, hangs on after it has passed and
 * dries over about a minute, is none deep under a roof (it leaves the view as one steps in at the door), and a gale does not wet it. The shader (shaders/world.ts)
 * darkens what is soaked and lays puddles on flat ground in the heaviest.
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { REGIONS } from '../src/data/regions';
import { WEATHER } from '../src/data/tuning';
import { WORLD_FRAG } from '../src/render/shaders/world';
import { createWeatherFx } from '../src/render/weather';
import { wetness } from '../src/render/wetness';
import type { Particles } from '../src/render/particles';
import { rainState } from '../src/render/rainState';
import { worldUniforms } from '../src/render/worldMaterial';
import { createWorldGame } from '../src/systems/game';
import { puddleUnder } from '../src/world/puddles';
import { regionRect } from '../src/world/worldMap';

function sky() {
  const g = createWorldGame();
  const drops: unknown[] = [];
  const fx = createWeatherFx(new THREE.Scene(), g, { spawn: (p: unknown) => drops.push(p) } as unknown as Particles);
  const camera = new THREE.PerspectiveCamera();
  let t = 0;
  const run = (seconds: number, hidden = false): number => {
    for (let i = 0; i < seconds * 60; i++) fx.update(camera, (t += 1 / 60), hidden);
    return worldUniforms.uWet.value;
  };
  /** One frame, the lens `under` a roof or not, `hidden` from all of the open air or not. */
  const step = (hidden: boolean, under: boolean): number => {
    fx.update(camera, (t += 1 / 60), hidden, under);
    return worldUniforms.uWet.value;
  };
  const weather = (kind: 'clear' | 'rain' | 'gale', amount: number): void => void Object.assign(g.overworld!.weather, { kind, want: kind, amount });
  /** Walks the investigator `metres` along x over `seconds`, the sky stepped as they go. */
  const walk = (metres: number, seconds: number, hidden = false): void => {
    const at = g.ecs.c.transform.get(g.player.id)!.pos;
    const n = Math.round(seconds * 60);
    for (let i = 0; i < n; i++) {
      at.x += metres / n;
      run(1 / 60, hidden);
    }
  };
  /** The drops thrown by a stride (the rain's own splashes on the ground about the lens, round 52, are another size and shape). */
  const strides = (): number => drops.filter((p) => (p as { size: number }).size === 0.07).length;
  return { run, step, weather, walk, drops: { get length(): number { return strides(); } }, all: drops as readonly { size: number; alpha: number }[], g };
}

describe('wet ground', () => {
  it('soaks as the rain falls, hangs on when it has passed and dries in about a minute', () => {
    const { run, weather } = sky();
    expect(run(1)).toBe(0);
    weather('rain', 1);
    expect(run(10)).toBeGreaterThan(0.95);
    weather('clear', 0);
    expect(run(5)).toBeGreaterThan(0.7);
    expect(run(55)).toBeLessThan(0.15);
  });

  it('is wetted in step with a lighter rain, which does not soak it through', () => {
    const { run, weather } = sky();
    weather('rain', 0.3);
    const wet = run(20);
    expect(wet).toBeGreaterThan(0.3);
    expect(wet).toBeLessThan(0.6);
  });

  it('is dry deep under a roof, stays wet on the land the while, and a gale does not wet it', () => {
    const { run, weather } = sky();
    weather('rain', 1);
    expect(run(10)).toBeGreaterThan(0.9);
    expect(run(0.1, true)).toBe(0);
    expect(wetness.land).toBeGreaterThan(0.9); // it rains there still (2026-12-30)
    weather('gale', 1);
    run(20);
    expect(run(1)).toBeLessThan(wetness.land + 1e-9);
    expect(run(200)).toBeLessThan(0.1);
  });

  it('leaves the view by little and little as one steps in at a door, not in one frame (2026-12-30)', () => {
    const { step, weather } = sky();
    weather('rain', 1);
    for (let i = 0; i < 600; i++) step(false, false);
    let was = step(false, false);
    expect(was).toBeGreaterThan(0.9);
    for (let i = 0; i < 180; i++) {
      const now = step(false, true); // under the roof, with the way out before it
      expect(was - now, `frame ${i}`).toBeLessThan(0.08);
      was = now;
    }
    expect(was).toBeLessThan(0.02);
  });

  it('splashes under a walk on soaked ground, and not on dry ground, standing still or after a leap', () => {
    const { run, weather, walk, drops, g } = sky();
    walk(6, 4); // dry
    expect(drops).toHaveLength(0);
    weather('rain', 1);
    run(10);
    const before = drops.length;
    run(2); // soaked, standing still
    expect(drops.length).toBe(before);
    walk(9, 6);
    expect(drops.length - before).toBeGreaterThanOrEqual(5 * 8); // a stride is under a metre: about ten of them, five drops each
    const walked = drops.length;
    g.ecs.c.transform.get(g.player.id)!.pos.x += 500; // a leap
    run(1 / 60);
    expect(drops.length).toBe(walked);
    walk(5, 3, true); // under a roof
    expect(drops.length).toBe(walked);
  });

  it('splashes where no rain has fallen, in what stands in R\'lyeh, and is seen to', () => { // (2027-01-02: the drops were thrown, as faint as the rain was: not there)
    const { run, walk, all, g } = sky();
    const rect = regionRect(REGIONS.find((r) => r.id === 'rlyeh')!);
    const deep = (x: number, z: number): number => puddleUnder(g, x, g.world.ground(x, z), z, 0);
    const place = (ok: (d: number) => boolean): { x: number; z: number } => {
      for (let x = rect.x0 + 40; x < rect.x1 - 40; x += 2.3) for (let z = rect.z0 + 40; z < rect.z1 - 40; z += 2.3) if (g.world.ground(x, z) > 2 && [0, 0.25, 0.5, 0.75, 1].every((k) => ok(deep(x + k, z)))) return { x, z };
      throw new Error('no such place');
    };
    const paced = ({ x, z }: { x: number; z: number }): readonly { size: number; alpha: number }[] => {
      g.ecs.c.transform.get(g.player.id)!.pos = { x, y: g.world.ground(x, z), z };
      run(1 / 60);
      const from = all.length;
      for (let k = 0; k < 8; k++) walk(k % 2 ? -1 : 1, 0.6);
      return all.slice(from).filter((p) => p.size === 0.07);
    };
    const thrown = paced(place((d) => d > 0.95));
    expect(wetness.value).toBe(0);
    expect(thrown.length).toBeGreaterThan(30);
    for (const p of thrown) expect(p.alpha).toBeGreaterThan(0.6);
    expect(paced(place((d) => d === 0))).toEqual([]);
  });

  it('the rain falls and lands about the lens: more in a thunderstorm than in rain, none in clear skies, a gale or under a roof (round 52; 2026-12-31: what leaps up is the rain\'s own picture\'s, tests/rain.test.ts, and it raises no puffs, which lay on dark ground as chequered squares)', () => {
    const spawned = (kind: 'clear' | 'rain' | 'storm' | 'gale', hidden = false): { puffs: number; falls: number; rings: number } => {
      const g = createWorldGame();
      const specs: { shape?: string }[] = [];
      const fx = createWeatherFx(new THREE.Scene(), g, { spawn: (p: { shape?: string }) => specs.push(p) } as unknown as Particles);
      Object.assign(g.overworld!.weather, { kind, want: kind, amount: kind === 'clear' ? 0 : 1 });
      const camera = new THREE.PerspectiveCamera();
      for (let i = 0; i < 240; i++) fx.update(camera, i / 60, hidden);
      return { puffs: specs.filter((p) => p.shape === 'wisp').length, falls: rainState.fall, rings: worldUniforms.uRain.value };
    };
    const [rain, storm] = [spawned('rain'), spawned('storm')];
    expect(rain.falls).toBe(1);
    expect(rain.rings).toBeCloseTo(1, 5);
    expect(storm.falls).toBeGreaterThan(1.5);
    expect(storm.rings).toBeGreaterThan(1.5);
    expect(rain.puffs).toBe(0);
    expect(spawned('clear')).toEqual({ puffs: 0, falls: 0, rings: 0 });
    expect(spawned('gale')).toMatchObject({ falls: 0, rings: 0 });
    expect(spawned('rain', true)).toEqual({ puffs: 0, falls: 0, rings: 0 });
  });

  it('is eased at the rates the tuning names', () => {
    expect(WEATHER.soak).toBeGreaterThan(WEATHER.dry * 4); // it soaks in seconds and takes much longer to dry
    expect(WEATHER.dry).toBeGreaterThan(0);
  });

  it('is read by the world shader, which keeps puddles to flat ground and out of the lit and the living', () => {
    expect(WORLD_FRAG).toContain('uniform float uWet');
    expect(WORLD_FRAG).toContain('bool floored = uEmissive < 0.5 && uCharacter < 0.5;');
    expect(WORLD_FRAG).toMatch(/if \(floored && \(n\.y > 0\.9 \|\| rim\)\) \{\s*level = puddleLevel\(vWorld\.xz, rim \? 1\.0 : n\.y, relPool, rut\);/); // (2026-12-31: by how level it lies and what the ground holds: tests/puddles.test.ts)
    expect(WORLD_FRAG).toContain('bool rim = floored && relPool > 1.5 && n.y > 0.5 && n.y <= 0.9;'); // (and no slope but the worn edge of a stone laid by itself: drawn in tests/rainWebGL.test.ts, its wall dry)
    expect(WORLD_FRAG).toMatch(/wet \+ uDamp \+ rut > 0\.01 && floored/);
    expect(WORLD_FRAG).toContain('smoothstep(0.86, 0.97, n.y)');
  });
});
