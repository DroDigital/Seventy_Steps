/**
 * What the light of expedition petrol does to the foe that stands in it (2026-12-28; render/searFx.ts): each time it bites, small tongues spring up
 * on the skin that faces the lantern, stay on the limb they burn, and die down before the next; a great body has more and taller ones; and a body
 * drawn without a model, one that is gone, and one too far away are thought of.
 */
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { SEARED } from '../src/data/lanternSmoke';
import { createLooseFires, putOutLooseFires } from '../src/render/looseFires';
import type { Particles, ParticleSpec } from '../src/render/particles';
import { createSearFx, tongueAt } from '../src/render/searFx';
import type { V3 } from '../src/core/geom';
import { spawnCreature } from '../src/systems/creatures';
import { createWorldGame } from '../src/systems/game';
import { flameAt } from '../src/systems/lanternLight';

const EVERY = 0.5; // seconds between two bites

function stage(what: string, skin: (to: V3) => { spot: { bone: number; rest: readonly [number, number, number] }; now: () => V3 } | null = () => null) {
  const g = createWorldGame();
  const me = g.ecs.c.transform.get(g.player.id)!.pos;
  const id = spawnCreature(g, what, { x: me.x + 2.4, z: me.z + 1.8, yaw: 0 })!;
  const at = g.ecs.c.transform.get(id)!.pos;
  const born: ParticleSpec[] = [];
  const spots = new Map<object, () => V3>();
  const points = {
    skin: (_id: number, to: V3) => { const s = skin(to); if (s) spots.set(s.spot, s.now); return s?.spot; },
    on: (_id: number, spot: object) => spots.get(spot)?.(),
  };
  const sear = createSearFx(g, { spawn: (p: ParticleSpec) => void born.push(p) } as unknown as Particles, points);
  const scene = new THREE.Scene();
  const fires = createLooseFires(scene);
  const geo = (scene.children[0] as THREE.Mesh).geometry as THREE.InstancedBufferGeometry;
  const eye = new THREE.Vector3(me.x, me.y + 1.7, me.z - 3);
  const bite = (light = true): void => void g.events.emit('Hit', { attacker: g.player.id, target: id, outcome: 'hit', damage: 2, lingering: true, ...(light && { light }) } as never);
  const see = (time: number, from = eye): { x: number; y: number; z: number; h: number }[] => {
    sear.update(from, time);
    fires.update(from, time);
    const f = geo.getAttribute('aFlame');
    return Array.from({ length: geo.instanceCount }, (_, i) => ({ x: f.getX(i), y: f.getY(i), z: f.getZ(i), h: f.getW(i) }));
  };
  return { g, me, id, at, born, bite, see, eye };
}

describe('a foe in the light of petrol (2026-12-28)', () => {
  afterEach(putOutLooseFires);

  it('smoulders where it faces the lantern: each bite lights it anew, and by the next it has all but died down', () => {
    const s = stage('ghoul');
    expect(s.see(1)).toEqual([]);
    const { radius, height } = s.g.ecs.c.body.get(s.id)!;
    const flame = flameAt(s.g);
    const [dx, dz] = [flame.x - s.at.x, flame.z - s.at.z], far = Math.hypot(dx, dz);
    for (let k = 0; k < 20; k++) {
      s.bite();
      s.see(2 + k * EVERY);
      const lit = s.see(2 + k * EVERY + 0.2);
      expect(lit.length).toBeGreaterThanOrEqual(SEARED.tongues.each[0]);
      for (const f of lit) {
        expect(((f.x - s.at.x) * dx + (f.z - s.at.z) * dz) / far, 'toward the lantern').toBeGreaterThan(radius * 0.5);
        expect(f.y).toBeGreaterThan(s.at.y);
        expect(f.y).toBeLessThan(s.at.y + height);
        expect(f.h).toBeLessThan(SEARED.tongues.tall[1] * SEARED.tongues.most);
      }
    }
    expect(s.see(2 + 20 * EVERY + 2)).toEqual([]);
    expect(tongueAt(EVERY)).toBeLessThan(0.35);
    expect(tongueAt(SEARED.tongues.rises)).toBe(1);
  });

  it('it stays on the limb it burns, wherever that goes', () => {
    let moved = 0;
    const s = stage('ghoul', (to) => ({ spot: { bone: 3, rest: [0, 0, 0] }, now: () => ({ x: to.x + moved, y: to.y, z: to.z }) }));
    s.bite();
    s.see(1);
    const was = s.see(1.2);
    moved = 0.7;
    const now = s.see(1.25);
    expect(now).toHaveLength(was.length);
    now.forEach((f, i) => expect(f.x - was[i]!.x).toBeCloseTo(0.7, 4));
  });

  it('no other hurt lights it: not his blade, and not a pool of oil', () => {
    const s = stage('ghoul');
    s.bite(false);
    expect(s.see(1)).toEqual([]);
    expect(s.see(1.2)).toEqual([]);
    expect(s.born).toEqual([]);
  });

  it('sparks fall from it and a little black smoke goes up, a handful and no more', () => {
    const s = stage('ghoul');
    s.bite();
    s.see(1);
    const [sparks, smoke] = [s.born.filter((p) => p.glow), s.born.filter((p) => !p.glow)];
    expect(sparks.length).toBeGreaterThan(0);
    expect(sparks.length).toBeLessThanOrEqual(4);
    expect(smoke.length).toBeGreaterThan(0);
    for (const p of smoke) expect(Math.max(...p.color)).toBeLessThan(0.2);
    for (const p of smoke) expect(p.vy).toBeGreaterThan(0);
  });

  it('a great body has more of it, and taller; what is gone or far away has none', () => {
    const count = (what: string): { n: number; tall: number } => {
      const s = stage(what);
      let [n, tall] = [0, 0];
      for (let k = 0; k < 8; k++) {
        s.bite();
        s.see(1 + k * 3);
        const lit = s.see(1.13 + k * 3);
        n += lit.length;
        tall = Math.max(tall, ...lit.map((f) => f.h));
      }
      return { n, tall };
    };
    const [man, great] = [count('ghoul'), count('gug')];
    expect(great.n).toBeGreaterThan(man.n);
    expect(great.tall).toBeGreaterThan(man.tall);
    const s = stage('ghoul');
    s.bite();
    expect(s.see(1, new THREE.Vector3(s.at.x + 200, 0, s.at.z))).toEqual([]);
    s.bite();
    s.see(2);
    expect(s.see(2.2).length).toBeGreaterThan(0);
    s.g.ecs.c.dead.set(s.id, 1 as never);
    expect(s.see(2.22)).toEqual([]);
  });
});
