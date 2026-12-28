import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { SPAT } from '../src/data/fxTuning';
import { ROSTER_IDS } from '../src/data/roster';
import { DANGER_FLOOR, lookOf } from '../src/render/attackLook';
import { createFightViews } from '../src/render/fightViews';
import { luma } from '../src/render/palette';
import type { Particles } from '../src/render/particles';
import { rimOf, runPool, spatPool, stuffOf } from '../src/render/spatPools';
import { createGame } from '../src/systems/game';
import { hazardSystem, spawnPool } from '../src/systems/hazards';

const POOL = { radius: 1.5, life: 120, tick: 30, damage: 5 };

// 2026-12-28: what a horror spat lay on the dark floor as a flat bright round, like a sheet of paper
describe('the pools a blow leaves', () => {
  it('leave next to nothing bare of the round they hurt on, reach a step beyond it at the most, and close without a seam', () => {
    for (const radius of [0.85, 1.5, 2.4, 6]) {
      let sum = 0;
      for (let s = 0; s < 60; s++) {
        for (let i = 0; i < 64; i++) {
          const rim = rimOf(s / 60, (i / 64) * Math.PI * 2, radius);
          expect(rim, 'nobody is hurt on clean ground').toBeGreaterThanOrEqual(0.92);
          expect((rim - 1) * radius, 'metres').toBeLessThanOrEqual(0.6);
          expect(rim).toBeLessThanOrEqual(1.3);
          sum += rim;
        }
        expect(rimOf(s / 60, Math.PI * 2 - 1e-6, radius)).toBeCloseTo(rimOf(s / 60, 0, radius), 3);
      }
      expect(sum / (60 * 64), `${radius} m: the round itself, taken all in all`).toBeGreaterThan(0.97);
      expect(sum / (60 * 64)).toBeLessThan(1.1);
    }
    const pool = spatPool(1.5, stuffOf(undefined, lookOf(undefined)), 0.4, true);
    const [at, edge] = [pool.geometry.getAttribute('position'), pool.geometry.getAttribute('aEdge')];
    for (let i = 0; i < at.count; i++) {
      const [x, z] = [at.getX(i), at.getZ(i)];
      expect(Math.hypot(x, z) + edge.getX(i), 'the edge as the shader is told of it').toBeCloseTo(Math.hypot(x, z) < 1e-6 ? 1.5 : 1.5 * rimOf(0.4, Math.atan2(x, z), 1.5), 4);
    }
  });

  it("are their maker's own stuff, darker than the flags they lie on, with light enough of their own to be seen in the dark", () => {
    expect(ROSTER_IDS.length).toBeGreaterThan(80);
    for (const id of ROSTER_IDS) {
      const { ink, shine, dust } = stuffOf(id, lookOf(id));
      expect(luma(ink), `${id}: what it is`).toBeLessThanOrEqual((dust ? SPAT.dust : SPAT.palest) + 1e-6);
      expect(luma(shine), `${id}: the light in it`).toBeGreaterThanOrEqual(DANGER_FLOOR - 0.02);
    }
    expect(stuffOf('yig', lookOf('yig')).ink).not.toEqual(stuffOf('nug', lookOf('nug')).ink);
  });

  it('are whole in a quarter of a second and stay so until the last third of one', () => {
    const pool = spatPool(2, stuffOf('yig', lookOf('yig')), 0, true);
    const now = (age: number, left: number): THREE.Vector4 => (runPool(pool, age, left), pool.material.uniforms.uPool!.value as THREE.Vector4);
    expect(now(0, 300).x).toBeGreaterThan(1);
    for (const [age, left] of [[15, 285], [150, 150], [280, 20]] as const) expect(now(age, left).toArray()).toEqual([0, 1, 0, 1]);
    expect(now(290, 9).y).toBeCloseTo(0.5);
    expect(now(290, 9).x, 'it draws in a little as it goes').toBeLessThan(0.2);
  });

  it('lie where they fell for as long as they hurt; what burns is no pool of this', () => {
    const g = createGame({ creature: 'yig' });
    const scene = new THREE.Scene();
    const views = createFightViews(scene, g, { spawn: () => undefined } as unknown as Particles);
    const pools = (): THREE.Mesh[] => scene.children.filter((o): o is THREE.Mesh => o.name === 'spat' && o.visible) as THREE.Mesh[];
    views.update(1, 0);
    expect(pools()).toHaveLength(0);
    const boss = [...g.ecs.c.fight.keys()][0]!;
    const id = spawnPool(g, boss, 'enemy', { x: 3, z: 4 }, POOL as never);
    spawnPool(g, boss, 'enemy', { x: 6, z: 4 }, { ...POOL, fire: true } as never);
    views.update(1, 0);
    const [pool, ...others] = pools();
    expect(others).toHaveLength(0);
    expect([pool!.position.x, pool!.position.z]).toEqual([3, 4]);
    expect((pool!.material as THREE.ShaderMaterial).uniforms.uInk!.value.toArray()).toEqual([...stuffOf('yig', lookOf('yig')).ink]);
    for (let f = 0; f < POOL.life - 1; f++) hazardSystem(g);
    views.update(1, 2);
    expect(pools()).toHaveLength(1);
    hazardSystem(g);
    expect(g.ecs.c.hazard.has(id)).toBe(false);
    views.update(1, 2);
    expect(pools()).toHaveLength(0);
  });
});
