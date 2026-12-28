import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { REALITY } from '../src/data/tuning';
import { createFightViews } from '../src/render/fightViews';
import { createLooseFires, kindled, putOutLooseFires } from '../src/render/looseFires';
import { LANTERN_WICK, streetLantern } from '../src/render/streetLantern';
import { lampsOf } from '../src/systems/reality';
import { hookFight } from './bossHelpers';

/** The lamps of a light-bound horror's fight (2026-12-22: each was a box of light on a post, and lit nothing). */
describe('the lamps of a fight', () => {
  afterEach(putOutLooseFires);

  it('each burns on its wick and lights the hall while it is lit, and is dark when it is snuffed', () => {
    const { g, fight } = hookFight(['light_dependency'], 'lamps');
    const scene = new THREE.Scene();
    const [views, fires] = [createFightViews(scene, g, { spawn: () => undefined } as never), createLooseFires(scene)];
    const flames = (scene.children.at(-1) as THREE.Mesh).geometry as THREE.InstancedBufferGeometry;
    const see = (time: number): { x: number; y: number; z: number }[] => {
      views.update(1, time);
      fires.update({ x: 0, y: 1.6, z: 0 }, time);
      const at = flames.getAttribute('aFlame');
      return Array.from({ length: flames.instanceCount }, (_, i) => ({ x: at.getX(i), y: at.getY(i), z: at.getZ(i) }));
    };
    const lamps = lampsOf(g, fight);
    expect(lamps).toHaveLength(REALITY.lamps);
    expect(see(1)).toHaveLength(REALITY.lamps);
    expect([...kindled()]).toHaveLength(REALITY.lamps);
    for (const id of lamps) {
      const p = g.ecs.c.transform.get(id)!.pos;
      const mine = see(1.1).find((f) => Math.hypot(f.x - p.x, f.z - p.z) < 0.01)!;
      expect(mine.y - p.y).toBeCloseTo(REALITY.lampPost + LANTERN_WICK, 3);
    }
    g.ecs.c.prop.get(lamps[0])!.lit = false;
    expect(see(1.2)).toHaveLength(REALITY.lamps - 1);
    expect([...kindled()]).toHaveLength(REALITY.lamps - 1);
  });

  // (2026-12-28: it was a sheet of pale slabs that shone by itself, laid over the hall's own floor)
  it('shows to the metre how far each guards, while it is lit, as light on the floor that is there', () => {
    const { g, fight } = hookFight(['light_dependency'], 'lamps');
    const scene = new THREE.Scene();
    const views = createFightViews(scene, g, { spawn: () => undefined } as never);
    const rounds = (): THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>[] => {
      views.update(1, 1);
      const all: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>[] = [];
      scene.traverse((o) => o.name === 'lit' && o.visible && all.push(o as (typeof all)[number]));
      return all;
    };
    expect(rounds()).toHaveLength(REALITY.lamps);
    for (const { geometry, material } of rounds()) {
      const at = geometry.getAttribute('position');
      expect(Math.max(...Array.from({ length: at.count }, (_, i) => Math.hypot(at.getX(i), at.getZ(i))))).toBeCloseTo(REALITY.lampRadius, 3);
      expect(material.uniforms.uReach!.value).toBe(REALITY.lampRadius);
      expect([material.transparent, material.depthWrite, material.blendDst, material.blendDstAlpha]).toEqual([true, false, THREE.SrcAlphaFactor, THREE.OneFactor]); // the floor times its alpha, and the picture's own marks kept
    }
    g.ecs.c.prop.get(lampsOf(g, fight)[0]!)!.lit = false;
    expect(rounds()).toHaveLength(REALITY.lamps - 1);
  });

  it('nothing of its solid post stands before the flame', () => {
    const { g, fight } = hookFight(['light_dependency'], 'lamps');
    for (const id of lampsOf(g, fight)) for (const c of g.ecs.c.prop.get(id)!.colliders) expect(c.kind === 'cylinder' && c.y1 < g.ecs.c.transform.get(id)!.pos.y + REALITY.lampPost + LANTERN_WICK).toBe(true);
  });

  it('a lantern holds its flame: the wick stands within the glass, with room for the flame under the cap', () => {
    const { glass, iron, wick } = streetLantern(0);
    glass.computeBoundingBox();
    iron.computeBoundingBox();
    const [g, i] = [glass.boundingBox!, iron.boundingBox!];
    expect(wick[1]).toBeGreaterThan(g.min.y);
    expect(wick[1] + 0.27).toBeLessThan(g.max.y);
    expect(i.max.x).toBeGreaterThan(g.max.x); // (its cap throws the rain off it)
  });
});
