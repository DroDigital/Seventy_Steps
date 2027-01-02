/** What the fallen raise of the ground they come down on (docs/IMPACT.md §1; render/fallenDust.ts). */

import { beforeEach, describe, expect, it } from 'vitest';
import { WORLD } from '../src/data/tuning';
import { createFallenDust, raised } from '../src/render/fallenDust';
import type { ParticleSpec, Particles } from '../src/render/particles';
import { knock, KNOCKS, type Knock } from '../src/render/physics/knocks';
import { RIPPLES } from '../src/render/seaRipples';
import { scriptedGame } from './helpers';

const struck = (o: Partial<Knock> = {}): Knock => ({ n: 1, time: 1, at: { x: 0, y: 0.2, z: 0 }, speed: 3, mass: 35, matter: 'flesh', whole: true, ...o });
const of = (o: Partial<Knock>, ground: Parameters<typeof raised>[1] = 'leaves'): ParticleSpec[] => raised(struck(o), ground, 0, 0, () => 0.5);

describe('what a thing raises where it strikes', () => {
  beforeEach(() => void (KNOCKS.last.length = 0));

  it('more the harder and the heavier it is, wider and larger for a great one, and nothing for a splinter or a touch', () => {
    const [man, arm, beast] = [of({}), of({ mass: 5, speed: 4 }), of({ mass: 600, speed: 4 })];
    expect(man.length).toBeGreaterThan(arm.length);
    expect(arm.length).toBeGreaterThan(0);
    expect(beast.length).toBeGreaterThan(3 * man.length);
    const wide = (all: ParticleSpec[]): number => Math.max(...all.map((p) => Math.hypot(p.x, p.z)));
    expect(wide(beast)).toBeGreaterThan(1.8 * wide(man));
    expect(beast[0].size).toBeGreaterThan(1.8 * man[0].size);
    expect(of({ mass: 0.3, speed: 5 })).toEqual([]);
    expect(of({ speed: 0.5 })).toEqual([]);
  });

  it('of the ground it is: leaves from leaves, and from a floor that gives nothing the little that lies on it', () => {
    expect(of({})[0].shape).toBe('shard');
    expect(of({}, 'stone')[0]).toMatchObject({ shape: 'wisp', alpha: 0.2 });
  });

  it('nothing where it struck a wall, or another that lay there', () => {
    expect(of({ at: { x: 0, y: 1.6, z: 0 } })).toEqual([]);
  });

  it('reads the physics’ word once, and one place strikes once for all that comes down on it together', () => {
    const { g } = scriptedGame();
    const made: ParticleSpec[] = [];
    const dust = createFallenDust(g, { spawn: (p: ParticleSpec) => void made.push(p), update: () => undefined } as unknown as Particles);
    dust.update(1, 0);
    expect(made).toEqual([]);
    const { n: _, ...k } = struck();
    knock(k);
    knock({ ...k, mass: 6 });
    knock({ ...k, at: { x: 2, y: 0.2, z: 0 } });
    dust.update(1.01, 0);
    const both = made.length;
    expect(both).toBe(2 * raised(struck(), 'stone', 0, 0, () => 0.5).length);
    dust.update(1.03, 0);
    expect(made).toHaveLength(both);
  });

  it('on water a spray and a ring', () => {
    const { g } = scriptedGame();
    (g as { overworld: unknown }).overworld = {}; // (out of doors: render/wading.ts)
    g.world.ground = () => WORLD.seaLevel - 0.4;
    const made: ParticleSpec[] = [];
    const dust = createFallenDust(g, { spawn: (p: ParticleSpec) => void made.push(p), update: () => undefined } as unknown as Particles);
    const { n: _, ...k } = struck({ at: { x: 7, y: WORLD.seaLevel - 0.3, z: 7 } });
    knock(k);
    dust.update(1.01, 3);
    expect(made.length).toBeGreaterThan(0);
    expect(made.every((p) => p.y >= WORLD.seaLevel)).toBe(true);
    expect(RIPPLES.value.some((q) => q.x === 7 && q.y === 7 && q.z === 3 && q.w > 0)).toBe(true);
  });
});
