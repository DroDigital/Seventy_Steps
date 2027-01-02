import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DARK_DANCERS } from '../src/data/darkDancers';
import { getEntity } from '../src/data/registry';
import * as THREE from 'three';
import { createRing, standsOf } from '../src/render/darkDancers';
import { FAR_ORDER } from '../src/render/far/curtain';
import { parseModel } from '../src/render/models/modelFormat';

describe('the shapes in the dark (data/darkDancers.ts)', () => {
  it.each(Object.entries(DARK_DANCERS))('%s: a horror with that phase, clips to move by, and shapes that stand all round it, facing it', async (id, row) => {
    const def = getEntity(id)!;
    expect(def.bossScript!.phases.length).toBeGreaterThan(row.phase);
    const file = new Uint8Array(readFileSync(new URL(`../public/creatures/models/${row.asset}.s7m`, import.meta.url).pathname));
    const model = await parseModel(file.buffer);
    for (const clip of [row.dances, ...Object.values(row.together)]) expect(model.clips.has(clip), clip).toBe(true);
    expect(model.clips.get(row.dances)!.loop).toBe(true);
    const at = new Float32Array(row.many * 4);
    standsOf(row, 10, 2, -5, 0.7, at);
    for (let i = 0; i < row.many; i++) {
      const [x, y, z, yaw] = at.subarray(i * 4, i * 4 + 4);
      const far = Math.hypot(x - 10, z + 5);
      expect(Math.abs(far - row.ring) / row.ring).toBeLessThan(0.06);
      expect(y).toBeCloseTo(2 + row.lift, 4);
      expect((Math.sin(yaw) * (10 - x) + Math.cos(yaw) * (-5 - z)) / far).toBeGreaterThan(0.999);
    }
    // They stand before the far land, which does not wipe them: after all of it is drawn and before the curtain falls on its depth (render/far/curtain.ts).
    const scene = new THREE.Scene();
    createRing(scene, row, model, {} as never);
    const orders: number[] = [];
    scene.traverse((o) => void (o instanceof THREE.Mesh && orders.push(o.renderOrder)));
    expect(orders).toHaveLength(2);
    for (const order of orders) expect(order > FAR_ORDER.light && order < FAR_ORDER.curtain, String(order)).toBe(true);
  });
});
