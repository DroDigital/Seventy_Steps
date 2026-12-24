/**
 * What lies on the ground lies on the ground (2026-12-23; render/groundLie.ts): the ring where a storm's bolt will fall, a blow's shock and scar, a body's shadow, a
 * creature's prints and the pools foes spit were level sheets at the height of their middle. On a hillside half of each lay in the hill, the other half hung over the slope.
 */
import { existsSync } from 'node:fs';
import { chromium } from 'playwright-core';
import * as THREE from 'three';
import { build } from 'vite';
import { describe, expect, it } from 'vitest';
import { getRegion } from '../src/data/regions';
import { WORLD } from '../src/data/tuning';
import { createCreatureTracks } from '../src/render/creatureTracks';
import { createDecals } from '../src/render/decals';
import { createFightViews } from '../src/render/fightViews';
import { createGroundLie } from '../src/render/groundLie';
import { createShadows } from '../src/render/shadows';
import { terrainJob } from '../src/render/terrainMesh';
import { spawnCreature } from '../src/systems/creatures';
import { createWorldGame } from '../src/systems/game';
import { spawnPool } from '../src/systems/hazards';
import { worldLayout } from '../src/world/placements';
import { ground, inDungeon, standable, surface } from '../src/world/terrain';
import { chunkOf, regionRect } from '../src/world/worldMap';
import type { renderMark } from './renderMark';

const chrome = process.env.CHROME_BIN || ['/usr/bin/google-chrome', '/usr/bin/chromium', chromium.executablePath()].find((p) => existsSync(p));

/** A place of a realm's open land that lies aslant: the first of 20 to 26 degrees on a walk across it. */
function hillside(id: string): { x: number; z: number } {
  const r = regionRect(getRegion(id)!);
  for (let z = r.z0 + 60; z < r.z1 - 60; z += 7) for (let x = r.x0 + 60; x < r.x1 - 60; x += 7) {
    if (inDungeon(x, z) || !standable(x, z)) continue;
    const steep = (Math.atan(Math.hypot(surface(x + 1.5, z) - surface(x - 1.5, z), surface(x, z + 1.5) - surface(x, z - 1.5)) / 3) * 180) / Math.PI;
    if (steep > 20 && steep < 26) return { x, z };
  }
  throw new Error(`no hillside in ${id}`);
}

/** How far over the ground (under it: less than nothing) the middles of the four sides of the instance nearest (x, z) are drawn. */
function sides(batch: THREE.InstancedMesh, x: number, z: number): number[] {
  const [m, best, p] = [new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Vector3()];
  let near = Infinity;
  for (let i = 0; i < batch.count; i++) {
    batch.getMatrixAt(i, m);
    const d = Math.hypot(m.elements[12]! - x, m.elements[14]! - z);
    if (d < near) [near] = [d, best.copy(m)];
  }
  expect(near).toBeLessThan(2);
  return [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([u, v]) => (p.set(u!, 0, v!).applyMatrix4(best), p.y - ground(p.x, p.z)));
}

describe('what lies on the ground, on a hillside', () => {
  const at = hillside('vermont');

  it('knows the land as it is drawn, metre for metre, the water that stands on it, and that a dungeon has floors of its own', () => {
    const lie = createGroundLie(createWorldGame());
    const meshes: THREE.Mesh[] = [];
    for (const _ of terrainJob(chunkOf(at.x), chunkOf(at.z), (m) => void (m && meshes.push(m)))) void _;
    expect(meshes.length).toBeGreaterThan(0);
    let asked = 0;
    for (const m of meshes) {
      const [pos, index] = [m.geometry.getAttribute('position'), m.geometry.index!];
      for (let t = 0; t < index.count; t += 3 * 37) {
        const c = [0, 1, 2].map((k) => new THREE.Vector3().fromBufferAttribute(pos, index.getX(t + k)).applyMatrix4(m.matrixWorld));
        const mid = c[0]!.clone().multiplyScalar(0.2).addScaledVector(c[1]!, 0.5).addScaledVector(c[2]!, 0.3);
        expect(lie.at(mid.x, mid.z)).toBeCloseTo(mid.y, 3);
        asked++;
      }
    }
    expect(asked).toBeGreaterThan(100);
    const room = worldLayout().dungeons[0]!.layout.rooms[0]!;
    expect(lie.at(room.x, room.z)).toBeNull();
    expect(lie.at(-3000.5, -9000.5) ?? WORLD.seaLevel).toBeGreaterThanOrEqual(WORLD.seaLevel); // (far out: the sea's face, not its bed)
  });

  it('a body\'s shadow lies along the slope', () => {
    const g = createWorldGame();
    const scene = new THREE.Scene();
    const shadows = createShadows(scene, g);
    for (const [k, kind] of ['ghoul', 'gug'].entries()) {
      const here = { x: at.x + 6 * k, z: at.z };
      spawnCreature(g, kind, { ...here, yaw: 0.7 });
      shadows.update(1);
      const off = sides(scene.children[0] as THREE.InstancedMesh, here.x, here.z);
      expect(Math.min(...off), kind).toBeGreaterThan(-0.02);
      expect(Math.max(...off), kind).toBeLessThan(0.1);
    }
  });

  it('and so does a print', () => {
    const sand = hillside('pnakotus'); // (soft; snow is pressed in truth since 2026-12-23)
    const g = createWorldGame();
    g.overworld!.region = 'pnakotus';
    const scene = new THREE.Scene();
    const prints = createCreatureTracks(scene, g);
    const id = spawnCreature(g, 'ghoul', { ...sand, yaw: 0 })!;
    const tr = g.ecs.c.transform.get(id)!;
    for (let step = 0; step <= 8; step++) {
      const [x, z] = [sand.x, sand.z + step * 0.4];
      tr.pos = { x, y: ground(x, z), z };
      tr.prev = { ...tr.pos, z: z - 0.04 };
      prints.update(sand, step * 0.2, 1, false);
    }
    const mesh = scene.children[0] as THREE.InstancedMesh;
    expect(mesh.count).toBeGreaterThan(1);
    const m = new THREE.Matrix4();
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, m);
      const off = sides(mesh, m.elements[12]!, m.elements[14]!);
      expect(Math.min(...off)).toBeGreaterThan(-0.01);
      expect(Math.max(...off)).toBeLessThan(0.07);
    }
  });

  it('and a pool that was spat there', () => {
    const g = createWorldGame();
    spawnPool(g, g.player.id, 'enemy', at, { radius: 1.8, life: 300, tick: 30, damage: 5 } as never);
    const scene = new THREE.Scene();
    createFightViews(scene, g, { spawn: () => undefined } as never).update(1, 0);
    const pool = scene.children.find((o): o is THREE.Mesh => o instanceof THREE.Mesh && Math.hypot(o.position.x - at.x, o.position.z - at.z) < 0.01)!;
    const p = pool.geometry.getAttribute('position');
    const off = Array.from({ length: p.count }, (_, i) => pool.position.y + p.getY(i) - ground(at.x + p.getX(i), at.z + p.getZ(i)));
    expect(Math.min(...off)).toBeGreaterThan(0.02);
    expect(Math.max(...off)).toBeLessThan(0.1);
  });

  it('a mark is laid as it is made and as it moves, and one that stays is not laid again', () => {
    let asked = 0;
    const decals = createDecals(new THREE.Scene(), { at: (x) => (asked++, x * 0.3) });
    const frame = (x: number): number => {
      asked = 0;
      decals.begin();
      decals.disc(x, x * 0.3, 0, 2, 0.5, [1, 0, 0]);
      decals.disc(40, 12, 0, 3, 0.5, [1, 0, 0]);
      decals.end(0);
      return asked;
    };
    const both = frame(0);
    expect(both).toBeGreaterThan(200);
    expect(frame(0)).toBe(0);
    expect(frame(1)).toBe(both / 2);
  });

  it.skipIf(!chrome && !process.env.CI)('and all of a ring is seen, up the hill as down it', async () => {
    const bundle = await build({
      configFile: false, logLevel: 'error', define: { __DEMO__: 'false' },
      build: { write: false, lib: { entry: 'tests/renderMark.ts', name: 'fixture', formats: ['iife'] } },
    });
    const result = Array.isArray(bundle) ? bundle[0] : bundle;
    if (!('output' in result)) throw new Error('Expected the WebGL fixture bundle');
    const browser = await chromium.launch({ executablePath: chrome, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
    try {
      const page = await browser.newPage();
      const errors: string[] = [];
      page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 300)); });
      page.on('pageerror', (e) => errors.push(e.message));
      await page.addScriptTag({ content: result.output[0].code });
      const r = await page.evaluate<ReturnType<typeof renderMark>>('fixture.renderMark()');
      expect(errors).toEqual([]);
      for (const [land, seen] of Object.entries(r)) {
        expect(seen.up, `${land}: of its half uphill`).toBeGreaterThan(0.97);
        expect(seen.down, `${land}: of its half downhill`).toBeGreaterThan(0.97);
      }
    } finally {
      await browser.close();
    }
  }, 60_000);
});
