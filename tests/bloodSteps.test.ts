/**
 * Blood carried on under his boots (docs/IMPACT.md §3; src/render/bloodSteps.ts, bloodPools.ts `wetAt`): out of a pool each sole prints what
 * it took up, less at every step; none before it, none in it, none where there was too little, and water washes them.
 */

import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { BLOOD_STEPS } from '../src/data/gore';
import { GORE_SETTING } from '../src/render/blood';
import { createBloodPools, type BloodMark, type BloodPools } from '../src/render/bloodPools';
import { createBloodSteps } from '../src/render/bloodSteps';
import { scriptedGame } from './helpers';

const RED: [number, number, number] = [0.36, 0.06, 0.03];
const pool = (o: Partial<BloodMark> = {}): BloodMark => ({ x: 0, z: 4, size: 2, color: RED, wet: true, kind: 0, yaw: 0, grow: 1, life: 75, ...o });

/** He walks along +z from the origin at `speed`, over what `lay` has put there: the boots' prints, as they were laid. */
function walk(lay: (p: BloodPools) => void, { speed = 3, metres = 30, from = 5 } = {}): BloodMark[] {
  const { g, player } = scriptedGame();
  const pools = createBloodPools(new THREE.Scene(), () => 0);
  lay(pools);
  const prints: BloodMark[] = [];
  const steps = createBloodSteps(g, { wetAt: pools.wetAt, lay: (m, t) => { prints.push(m); pools.lay(m, t); } });
  const tr = g.ecs.c.transform.get(player)!;
  Object.assign(tr.pos, { x: 0, z: 0 });
  for (let t = 0; t * speed < metres; t += 1 / 60) {
    tr.pos.z = t * speed;
    steps.update(from + t);
  }
  return prints;
}

afterEach(() => { GORE_SETTING.on = true; });

describe('the blood he carries on under his boots', () => {
  it('prints from where he leaves the pool, one boot after the other, each fainter than the one before it, and then no more', () => {
    const prints = walk((p) => p.lay(pool({ size: 3.4 }), 0)); // (wide enough for both his boots)
    expect(prints.length).toBeGreaterThan(8);
    expect(prints.length).toBeLessThan(24);
    for (const m of prints) {
      expect(m.kind).toBe(3);
      expect(m.color.map((v) => +v.toFixed(3))).toEqual(RED);
      expect(m.z, 'none before the pool, and none in it').toBeGreaterThan(5);
      expect(Math.sin(m.yaw)).toBeCloseTo(0, 3);
    }
    prints.slice(1).forEach((m, i) => expect(Math.sign(m.sole!), 'left, right').toBe(-Math.sign(prints[i].sole!)));
    for (const foot of [1, -1]) {
      const his = prints.filter((m) => Math.sign(m.sole!) === foot);
      his.slice(1).forEach((m, i) => expect(Math.abs(m.sole!)).toBeLessThan(Math.abs(his[i].sole!)));
      expect(Math.abs(his[0].sole!)).toBeGreaterThan(0.7);
      expect(Math.abs(his.at(-1)!.sole!)).toBeGreaterThanOrEqual(BLOOD_STEPS.gone);
      for (const m of his) expect(Math.sign(m.x), 'the right boot at his right hand').toBe(-foot);
    }
    expect(prints.at(-1)!.z, 'he has given it all').toBeLessThan(24);
  });

  it('not out of a few drops, nor out of what has dried, nor off a wall, nor with the gore turned off', () => {
    expect(walk((p) => [3.4, 3.8, 4.2, 4.6].forEach((z) => p.lay(pool({ z, size: 0.2 }), 0)))).toEqual([]);
    expect(walk((p) => p.lay(pool({ life: 8 }), 0))).toEqual([]);
    expect(walk((p) => p.lay(pool({ kind: 1, y: 1, normal: { x: 0, y: 0, z: -1 } }), 0))).toEqual([]);
    GORE_SETTING.on = false;
    expect(walk((p) => p.lay(pool(), 0))).toEqual([]);
  });

  it('a pool that has only begun to spread is as small as it is seen to be', () => {
    const pools = createBloodPools(new THREE.Scene(), () => 0);
    pools.lay(pool({ grow: 10 }), 0);
    expect(pools.wetAt(0.55, 4, 0.5)).toBeNull();
    expect(pools.wetAt(0.55, 4, 9)?.fresh).toBeGreaterThan(0.5);
    expect(pools.wetAt(1.2, 4, 9)).toBeNull();
  });
});
