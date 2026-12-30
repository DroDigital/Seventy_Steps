/**
 * What the light of the oil of Ibn Ghazi makes of the unseen in the picture (2026-12-28; render/baredDust.ts, render/unseenFade.ts `baredShown`,
 * render/creatureLook.ts): a stalker that was a shimmer in the air stands plain in it, eased in and out; the powder flashes over it in a grey
 * cloud as the light finds it, the whole of it and no more, and grains sift off it for as long as it is bared; and what was thrown at the
 * Dunwich Horror flashes the same.
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { UNSEEN } from '../src/data/creatureFx';
import { UNSEEN_FADE } from '../src/data/fxTuning';
import { BARED_DUST } from '../src/data/lanternMotes';
import { createBaredDust } from '../src/render/baredDust';
import { lookOf } from '../src/render/creatureLook';
import type { Particles, ParticleSpec } from '../src/render/particles';
import { spawnCreature } from '../src/systems/creatures';
import { createWorldGame } from '../src/systems/game';

const EYE = new THREE.Vector3(0, 2, 0);

function stage(what: string) {
  const g = createWorldGame();
  const born: ParticleSpec[] = [];
  const dust = createBaredDust(g, { spawn: (p: ParticleSpec) => void born.push(p) } as unknown as Particles);
  const id = spawnCreature(g, what, { x: 3, z: 4, yaw: 0 })!;
  const at = g.ecs.c.transform.get(id)!.pos;
  const eye = new THREE.Vector3(at.x, at.y + 1.6, at.z - 5);
  return { g, born, dust, id, at, eye };
}

describe('a stalker in the light of the oil of Ibn Ghazi', () => {
  it('is a shimmer out of it, stands plain in it, eased in, and goes back to a shimmer more slowly', () => {
    const { g, id } = stage('flying_polyp');
    const plain = (time: number): number => lookOf(g, id, time)!.opacity;
    expect(plain(1)).toBeCloseTo(UNSEEN.shimmer, 6);
    g.ecs.c.bared.set(id, g.frame + 60);
    const half = plain(1 + UNSEEN_FADE.in / 2);
    expect(half).toBeGreaterThan(0.45);
    expect(half).toBeLessThan(0.75);
    expect(plain(1 + UNSEEN_FADE.in)).toBeCloseTo(1, 6);
    g.ecs.c.bared.set(id, g.frame - 1);
    expect(plain(1 + UNSEEN_FADE.in + UNSEEN_FADE.out / 2)).toBeCloseTo(0.6, 5);
    expect(plain(9)).toBeCloseTo(UNSEEN.shimmer, 6);
  });

  it('is of no concern to one that was plain all along', () => {
    const { g, id } = stage('ghoul');
    expect(lookOf(g, id, 1)!.opacity).toBe(1);
    g.ecs.c.bared.set(id, g.frame + 60);
    expect(lookOf(g, id, 2)!.opacity).toBe(1);
  });
});

describe('the powder', () => {
  it('flashes in a grey cloud over the whole of what the light finds, once, and sifts off it while it is bared', () => {
    const { g, born, dust, id, at, eye } = stage('flying_polyp');
    const { height, radius } = g.ecs.c.body.get(id)!;
    dust.update(eye, 1);
    expect(born).toHaveLength(0);
    g.ecs.c.bared.set(id, g.frame + 600);
    g.events.emit('Bared', { entity: id, flushed: false });
    dust.update(eye, 1.02);
    const puffs = born.filter((p) => p.shape === 'puff'), grains = born.filter((p) => p.shape === 'disc');
    expect(puffs.length).toBeGreaterThanOrEqual(BARED_DUST.cloud.puffs);
    expect(grains.length).toBeGreaterThanOrEqual(BARED_DUST.grains.flash);
    for (const p of born) {
      expect(Math.hypot(p.x - at.x, p.z - at.z), 'on its skin').toBeLessThanOrEqual(radius + 1e-6);
      expect(p.y).toBeGreaterThanOrEqual(at.y);
      expect(p.y).toBeLessThanOrEqual(at.y + height * 1.6);
    }
    const heights = puffs.map((p) => p.y);
    expect(Math.max(...heights) - Math.min(...heights), 'over the whole of it').toBeGreaterThan(height * 0.4);
    born.length = 0;
    for (let f = 1; f <= 60; f++) dust.update(eye, 1.02 + f / 60);
    expect(born.every((p) => p.shape === 'disc'), 'one cloud to a finding').toBe(true);
    expect(born.length).toBeGreaterThan(BARED_DUST.grains.rate * 0.4);
    born.length = 0;
    g.ecs.c.bared.set(id, g.frame - 1); // out of the light
    for (let f = 1; f <= 60; f++) dust.update(eye, 2.1 + f / 60);
    expect(born).toHaveLength(0);
  });

  it('is thrown at the Dunwich Horror the same, and none of it where nobody sees', () => {
    const { g, born, dust, id, eye } = stage('ghoul');
    dust.update(eye, 1);
    g.events.emit('Revealed', { entity: id, doses: 2 });
    dust.update(eye, 1.02);
    expect(born.some((p) => p.shape === 'puff')).toBe(true);
    born.length = 0;
    dust.update(eye, 2); // no light, no grains
    expect(born).toHaveLength(0);
    g.events.emit('Revealed', { entity: id, doses: 1 });
    dust.update(EYE.clone().add(new THREE.Vector3(500, 0, 500)), 2.02);
    expect(born).toHaveLength(0);
  });

  it('is more on a greater body, within reason', () => {
    const count = (what: string): number => {
      const { g, born, dust, id, eye } = stage(what);
      dust.update(eye, 1);
      g.events.emit('Bared', { entity: id, flushed: true });
      dust.update(eye, 1.02);
      return born.length;
    };
    const [man, polyp] = [count('ghoul'), count('flying_polyp')];
    expect(polyp).toBeGreaterThan(man);
    expect(polyp).toBeLessThanOrEqual((BARED_DUST.cloud.puffs + BARED_DUST.grains.flash) * BARED_DUST.most + 1);
  });
});
