/**
 * The candles before every Elder Sign (render/signViews.ts, signMeshes.ts) burn with the flame every candle has (2026-12-23: theirs were four eight-sided lumps that
 * jittered in brightness, before the one thing in the game that is come to most).
 */
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { createLooseFires, kindled, putOutLooseFires } from '../src/render/looseFires';
import { createParticles } from '../src/render/particles';
import { shrineGeometry } from '../src/render/signMeshes';
import { createSignViews } from '../src/render/signViews';
import { createWorldLights } from '../src/render/worldLights';
import { createWorldGame } from '../src/systems/game';

function shrine() {
  const [scene, g] = [new THREE.Scene(), createWorldGame()];
  const signs = createSignViews(scene, g, createParticles(scene), createWorldLights(() => g.world));
  const batch = new THREE.Scene();
  const fires = createLooseFires(batch);
  const geo = (batch.children[0] as THREE.Mesh).geometry as THREE.InstancedBufferGeometry;
  const [e, sign] = [...g.ecs.c.sign][0]!;
  const tr = g.ecs.c.transform.get(e)!;
  return {
    g, sign, tr,
    /** The flames drawn as the sign is looked at from `away` metres for `seconds`. */
    seen(away: number, from: number, seconds: number): { x: number; y: number; z: number; h: number }[] {
      const eye = new THREE.Vector3(tr.pos.x, tr.pos.y + 1.6, tr.pos.z + away);
      for (let t = from; t <= from + seconds + 1e-6; t += 0.1) {
        signs.update(t, eye);
        fires.update(eye, t);
      }
      const f = geo.getAttribute('aFlame');
      return Array.from({ length: geo.instanceCount }, (_, i) => ({ x: f.getX(i), y: f.getY(i), z: f.getZ(i), h: f.getW(i) }));
    },
  };
}

describe('the candles before an Elder Sign', () => {
  afterEach(putOutLooseFires);

  it('are out while it sleeps, and burn once it is found: a flame on the wick of each', () => {
    const s = shrine();
    s.g.overworld!.discovered.clear();
    expect(s.seen(6, 0, 2)).toEqual([]);
    s.g.overworld!.discovered.add(s.sign.id);
    const flames = s.seen(6, 2.1, 2);
    expect(flames).toHaveLength(4);
    const wax = shrineGeometry().wax.getAttribute('position');
    for (const f of flames) {
      expect(f.h).toBeGreaterThan(0.05);
      expect(f.h).toBeLessThan(0.16); // (a candle's, not a torch's)
      const [dx, dz] = [f.x - s.tr.pos.x, f.z - s.tr.pos.z];
      const [sin, cos] = [Math.sin(s.tr.yaw), Math.cos(s.tr.yaw)];
      const [u, v] = [dx * cos - dz * sin, dx * sin + dz * cos]; // in the shrine's own frame
      let top = -Infinity;
      for (let i = 0; i < wax.count; i++) if (Math.hypot(wax.getX(i) - u, wax.getZ(i) - v) < 0.05) top = Math.max(top, wax.getY(i));
      expect(Math.abs(f.y - s.tr.pos.y - top), 'its foot on its own wick').toBeLessThan(0.03);
    }
  });

  it('light the step they stand on, near by, and are not drawn from across the land', () => {
    const s = shrine();
    s.g.overworld!.discovered.add(s.sign.id);
    expect(s.seen(6, 0, 2).length).toBe(4);
    expect([...kindled()].some((l) => Math.hypot(l.x - s.tr.pos.x, l.z - s.tr.pos.z) < 1.2)).toBe(true);
    expect(s.seen(90, 2.1, 0.3)).toEqual([]);
    expect([...kindled()]).toEqual([]);
  });
});
