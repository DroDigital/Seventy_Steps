/**
 * How the small black one walks with him (render/company/kitten.ts; docs/OUTSIDENESS.md 8.4), walked through without a picture: it is before him and not behind his back, it is not between
 * his boots, no two of them are in one place, and its feet are on the ground or on a wall. A look at single pictures did not tell this: it ran ten metres behind the lens, unseen.
 */

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { wrapAngle } from '../src/core/geom';
import { CLAIM } from '../src/data/claimScene';
import type { Standing } from '../src/data/standing';
import { CLAIM_STILL } from '../src/render/claimQuiet';
import { createKitten } from '../src/render/company/kitten';
import { loadLifeModels } from '../src/render/models/lifeLoad';
import { comes } from '../src/systems/company';
import { createGame } from '../src/systems/game';
import { createOverworld } from '../src/systems/overworld';
import { setStanding } from '../src/systems/standingLever';
import { createWorldCollision } from '../src/world/worldCollision';

const HZ = 60;
const PUBLIC = fileURLToPath(new URL('../public/', import.meta.url));

interface Seen { s: number; front: number; side: number; far: number; x: number; y: number; z: number; floor: number; on: boolean; still: boolean; yaw: number; doing: string }

/** He walks for `seconds` from a place, the lens behind him; where each of them is, ten times a second. */
function walk(land: string, step: Standing, x: number, z: number, yaw: number, pace: number, seconds: number, each: (g: ReturnType<typeof createGame>, s: number) => void = () => {}): Seen[][] {
  const g = createGame({ luck: false, seed: 5 } as Parameters<typeof createGame>[0]);
  g.world = createWorldCollision();
  g.overworld = createOverworld(land as Parameters<typeof createOverworld>[0]);
  setStanding(g, step);
  for (const e of [...g.ecs.c.brain.keys()]) g.ecs.despawn(e);
  const t = g.ecs.c.transform.get(g.player.id)!;
  const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
  Object.assign(t.pos, { x, z, y: g.world.ground(x, z) });
  t.yaw = yaw;
  const kitten = createKitten(new THREE.Scene(), g, () => {});
  const lens = new THREE.PerspectiveCamera(55, 16 / 9, 0.1, 300);
  expect(comes(g, 'walk', {}, 'cats')).not.toBeNull();
  const rows: Seen[][] = [];
  for (let i = 0; i < seconds * HZ; i++) {
    g.frame++;
    t.pos.x += (s * pace) / HZ;
    t.pos.z += (c * pace) / HZ;
    t.pos.y = g.world.ground(t.pos.x, t.pos.z);
    lens.position.set(t.pos.x - s * 3.6, t.pos.y + 2.1, t.pos.z - c * 3.6);
    lens.lookAt(t.pos.x + s * 4, t.pos.y + 1.1, t.pos.z + c * 4);
    lens.updateMatrixWorld(true);
    each(g, i / HZ);
    kitten.update(lens, 1 + i / HZ, true);
    if (i % 6) continue;
    rows.push(kitten.mates().map(({ w }) => {
      const [dx, dz] = [w.x - t.pos.x, w.z - t.pos.z];
      return { s: i / HZ, front: dx * s + dz * c, side: dx * c - dz * s, far: Math.hypot(dx, dz), x: w.x, y: w.y, z: w.z, floor: g.world.ground(w.x, w.z), on: !!w.on || w.inAir, still: !w.moving, yaw: w.yaw, doing: w.doing ?? w.pause };
    }));
  }
  return rows;
}

describe('the small black one walks with him', () => {
  beforeAll(async () => {
    vi.stubGlobal('fetch', async (url: string) => new Response(new Uint8Array(readFileSync(PUBLIC + url.replace(/^\//, '')))));
    await loadLifeModels(['cat', 'cat_company']);
  });
  afterAll(() => void vi.unstubAllGlobals());

  it('goes before him along a street, and keeps from under his feet', () => {
    for (const step of [2, 3] as const) {
      const late = walk('arkham', step, -10, 294, -Math.PI / 2, 4.2, 14).slice(50).map((r) => r[0]!);
      expect(late.length).toBeGreaterThan(80);
      expect(late.filter((r) => r.front > 0.3).length / late.length, `step ${step}`).toBeGreaterThan(0.85);
      for (const r of late) {
        expect(r.far, `step ${step}, ${r.s} s`).toBeGreaterThan(0.8);
        expect(r.front, `step ${step}, ${r.s} s`).toBeLessThan(11);
      }
    }
  });

  it('comes with others at the last step, each in a place of its own', () => {
    const rows = walk('dunwich', 5, -196.9, 542.5, (-133 * Math.PI) / 180, 4.2, 12).slice(10);
    expect(Math.max(...rows.map((r) => r.length))).toBeGreaterThan(1);
    const stacked = rows.filter((r) => r.some((a, i) => r.some((b, k) => k > i && Math.hypot(a.x - b.x, a.z - b.z) < 0.25)));
    expect(stacked.length / rows.length).toBeLessThan(0.05);
    const under = rows.flat().filter((r) => !r.on && r.far < 0.45);
    expect(under.length / rows.flat().length, 'under his boots').toBeLessThan(0.02);
  });

  it('sits about him where he stands, no two in one place', () => {
    const rows = walk('arkham', 5, -74.9, 246.4, Math.PI / 3, 0, 30).slice(150);
    expect(Math.max(...rows.map((r) => r.length))).toBeGreaterThan(1);
    const stacked = rows.filter((r) => r.some((a, i) => r.some((b, k) => k > i && a.still && b.still && Math.hypot(a.x - b.x, a.z - b.z) < 0.3)));
    expect(stacked.length / rows.length).toBeLessThan(0.05);
  });

  it('stops where it is when everything holds still for the thing in the night sky, sits down and looks at it, and is on its way again afterwards (4.3)', () => {
    const [from, until] = [6, 16];
    const rows = walk('arkham', 4, -10, 294, -Math.PI / 2, 2, 24, (g, s) => {
      CLAIM_STILL.on = s >= from && s < until;
      if (CLAIM_STILL.on) g.overworld!.claiming = {} as NonNullable<typeof g.overworld>['claiming'];
      else delete g.overworld!.claiming;
    });
    const at = (a: number, b: number): Seen[] => rows.flat().filter((r) => r.s >= a && r.s < b);
    const held = at(from + 4, until);
    expect(held.length).toBeGreaterThan(50);
    for (const r of held) {
      expect(r.still, `${r.s} s`).toBe(true);
      expect(r.doing, `${r.s} s`).toBe('sit');
      expect(Math.abs(wrapAngle(r.yaw - CLAIM.bearing)), `${r.s} s`).toBeLessThan(0.1);
    }
    expect(Math.hypot(held.at(-1)!.x - held[0]!.x, held.at(-1)!.z - held[0]!.z)).toBeLessThan(0.01);
    expect(at(until + 1, 24).some((r) => !r.still)).toBe(true);
    CLAIM_STILL.on = false;
  });

  it('has its feet on the ground, or on a wall', () => {
    for (const r of walk('dunwich', 4, -196.9, 542.5, (-133 * Math.PI) / 180, 2.5, 12).flat()) if (!r.on) expect(Math.abs(r.y - r.floor), `${r.s} s`).toBeLessThan(0.3);
  });
});
