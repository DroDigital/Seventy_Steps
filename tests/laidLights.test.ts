/**
 * The window lit once a thing is put under a door (2026-12-28; render/laidLights.ts): it is one of the house's own that was dark, where the house
 * draws its windows; it is lit a moment after the thing is taken in, stays so after a load, and is not made before anybody has been there.
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { laidKey } from '../src/data/outsideKeys';
import { QUESTS } from '../src/data/quests';
import { REGIONS } from '../src/data/regions';
import { housePieces } from '../src/render/houseMesh';
import { houseShape } from '../src/render/houseShape';
import { createLaidLights, darkWindow, litWindow } from '../src/render/laidLights';
import { regionStone } from '../src/render/propMeshes';
import type { LightSpot, WorldLights } from '../src/render/worldLights';
import { createWorldGame } from '../src/systems/game';
import { layDoor } from '../src/world/layDoors';
import { basePropsOf } from '../src/world/regionPlan';
import { goTo } from './worldHelpers';

const LIGHTS = Object.values(QUESTS).flatMap((q) => q.stages.flatMap(({ goal }) => (goal.kind === 'lay' ? goal.at.flatMap((l) => (l.kind === 'door' && l.lights ? [{ thing: goal.thing, l }] : [])) : [])));

describe('the window lit behind a door a thing was put under', () => {
  it('is where the house has a dark window: the row is the one that is drawn', () => {
    const def = REGIONS.find((r) => r.id === 'arkham')!;
    const c = regionStone(def);
    let [rows, dark] = [0, 0];
    for (const p of basePropsOf(def).filter((x) => x.kind === 'house' && !x.shutIn).slice(0, 60)) {
      const { h, wx, wd } = houseShape(p, c, def.id);
      const front = housePieces(p, c, def.id).flatMap((q) => (q.pane !== undefined && q.glass && Math.abs(q.glass[2] - wd) < 0.1 && Math.abs(q.glass[0]) < wx ? [q.glass] : []));
      const w = darkWindow(p, def.id);
      if (w) {
        dark++;
        expect(front.some((l) => Math.abs(l[0] - w.x) < 0.5 && Math.abs(l[1] - w.y) < 0.5), 'not one that is lit').toBe(false);
      }
      const top = Math.max(...front.map((l) => l[1]), 0);
      const y = 0.4 + h * (h > 9.2 ? 0.74 : h > 4.6 ? 0.72 : 0.42);
      for (const l of front.filter((q) => Math.abs(q[1] - top) < 0.01 && Math.abs(top - y) < 0.05)) {
        rows++;
        const k = (l[0] + wx - 1.3) / 2.3;
        expect(Math.abs(k - Math.round(k)), 'the row steps as the house has it').toBeLessThan(0.001);
      }
    }
    expect(rows).toBeGreaterThan(10);
    expect(dark).toBeGreaterThan(30);
  });

  it('every such door has one, at its front, over it', () => {
    expect(LIGHTS.length).toBeGreaterThan(0);
    for (const [n, { thing, l }] of LIGHTS.entries()) {
      const door = layDoor(l.region, thing, l.id)!;
      const lit = litWindow(door.house, l.region, n)!;
      expect(lit, l.id).not.toBeNull();
      const { spot } = lit;
      const out = (spot.x - door.house.x) * Math.sin(door.yaw) + (spot.z - door.house.z) * Math.cos(door.yaw);
      expect(out, 'before the front wall').toBeGreaterThan(1);
      expect(Math.hypot(spot.x - door.step.x, spot.z - door.step.z), 'near the door').toBeLessThan(5);
      lit.geo.computeBoundingBox();
      const mid = lit.geo.boundingBox!.getCenter(new THREE.Vector3());
      expect(Math.hypot(mid.x - spot.glass!.x, mid.y - spot.glass!.y, mid.z - spot.glass!.z), 'its light is at its glass').toBeLessThan(0.3);
    }
  });

  it('comes on a moment after the thing is taken in, and is there after a load', () => {
    const { thing, l } = LIGHTS[0]!;
    const door = layDoor(l.region, thing, l.id)!;
    const put = new Map<symbol | number, readonly LightSpot[]>();
    const lights = { add: (k: symbol | number, s: readonly LightSpot[]) => void put.set(k, s), remove: (k: symbol | number) => void put.delete(k) } as unknown as WorldLights;
    const scene = new THREE.Scene();
    const g = createWorldGame();
    goTo(g, door.step.x, door.step.z);
    const lit = createLaidLights(scene, g, lights);
    lit.update(10);
    expect(scene.children, 'nothing is made before').toHaveLength(0);
    g.overworld!.told.add(laidKey(thing, l.id));
    g.events.emit('Laid', { thing, spot: l.id, at: { ...door.step, y: 0 } });
    lit.update(10.5);
    expect(put.size, 'not at once').toBe(0);
    lit.update(12);
    expect(put.size).toBe(1);
    expect(scene.children[0]!.visible).toBe(true);
    goTo(g, door.step.x + 400, door.step.z);
    lit.update(13);
    expect(put.size, 'nobody near: put away').toBe(0);
    const again = createLaidLights(new THREE.Scene(), g, lights);
    goTo(g, door.step.x, door.step.z);
    again.update(0.1);
    expect(put.size, 'as it was left').toBe(1);
  });
});
