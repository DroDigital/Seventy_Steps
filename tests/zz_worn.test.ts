import { appendFileSync } from 'node:fs';
import type * as THREE from 'three';
import { surface } from '../src/world/terrain';
import { roadShare } from '../src/world/regionPlan';
import { chunkContent } from '../src/world/chunks';
import { chunkOf } from '../src/world/worldMap';
import { it, vi } from 'vitest';
import { REGIONS } from '../src/data/regions';
import { WORN } from '../src/render/wornSurfaces';
import { createWorldScene } from '../src/render/worldScene';
import { worldLayout } from '../src/world/placements';
import { monumentGrounds } from '../src/world/monumentPlan';
import { sceneGrounds } from '../src/world/scenePlan';
import { regionRect } from '../src/world/worldMap';
vi.mock('../src/render/textures', async (from) => {
  const real = await from<typeof import('../src/render/textures')>();
  return { ...real, generateTexture: (kind: Parameters<typeof real.texelsOf>[0]) => new Uint8Array(real.texelsOf(kind) ** 2 * 4) };
});
vi.mock('../src/render/relief', async (from) => ({ ...await from<typeof import('../src/render/relief')>(), packHeight: () => undefined }));
const say = (...a: unknown[]): void => appendFileSync('/tmp/claude-0/s/642189531854/scratchpad/ground/worn.txt', `${a.join(' ')}\n`);
it('worn', () => {
  void roadShare; void chunkContent; void chunkOf;
  for (const r of REGIONS) { const b = regionRect(r); const n = [0, 0, 0, 0]; let k = 0; for (let x = b.x0 + 3; x < b.x1; x += 3.7) for (let z = b.z0 + 3; z < b.z1; z += 3.7) { const s = Math.hypot(surface(x + 0.5, z) - surface(x - 0.5, z), surface(x, z + 0.5) - surface(x, z - 0.5)); k++; if (s > 0.5) n[0]!++; if (s > 0.8) n[1]!++; if (s > 1.2) n[2]!++; if (s > 2) n[3]!++; } say('STEEP', r.id, n.map((v) => (100 * v / k).toFixed(2)).join(' ')); }
  const world = createWorldScene();
  const worn = new Map<string, string>();
  const see = (where: string): void => world.scene.traverse((o) => {
    for (const m of [(o as THREE.Mesh).material ?? []].flat()) for (const [k, u] of Object.entries((m as THREE.ShaderMaterial).uniforms ?? {})) {
      const t = u?.value as THREE.Texture | null;
      if (t?.isTexture && /:\d+$/.test(t.name) && !worn.has(t.name)) worn.set(t.name, `${where} ${o.name} ${k}`);
    }
  });
  const places: [string, number, number][] = [];
  for (const r of REGIONS) { const b = regionRect(r); places.push([r.id, (b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2], [`${r.id} edge`, b.x0 + 8, b.z0 + 8]); }
  for (const a of worldLayout().arenas) places.push([`arena ${a.bosses[0]}`, a.x, a.z]);
  for (const [name, x, z] of places) { world.ensureNear(x, z); see(name); }
  const listed = new Set(WORN.flatMap(([s, ...seeds]) => seeds.map((n) => `${s}:${n}`)));
  const land = new Set(['grass', 'dirt', 'mud', 'rot', 'sand', 'snow', 'gravel', 'leaves', 'flag', 'setts', 'crag', 'cyclops', 'lattice', 'lava', 'fungus', 'sinew', 'mere', 'slab', 'rock', 'cobble', 'stone', 'wood'].map((k) => `${k}:1`));
  const text = [...worn].map(([k, v]) => `${k}\t${v}`).sort().join('\n');
  say(text);
  say('NEVER', [...land].filter((k) => !worn.has(k)).join(' '));
  say('UNLISTED', [...worn.keys()].filter((k) => !listed.has(k)).join(' '));
  const spec = new Map<string, number>();
  for (const r of REGIONS) { const b = regionRect(r); for (const of of [monumentGrounds, sceneGrounds]) for (const g of of((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2, 400)) spec.set(String(g.spec.texture), (spec.get(String(g.spec.texture)) ?? 0) + 1); }
  for (const a of worldLayout().arenas) if (a.ground) spec.set(`arena ${a.ground.texture}`, 1);
  say('FLOORS', JSON.stringify([...spec]));
}, 560_000);
