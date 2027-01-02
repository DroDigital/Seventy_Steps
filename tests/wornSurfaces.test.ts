/**
 * The surfaces painted before the menu opens (render/wornSurfaces.ts, 2026-12-28) are the ones the world wears: one that is worn and not listed is
 * painted where it is first seen, and that frame stands still for a tenth of a second or two. 2026-12-31: the photographed grounds (data/groundScans.ts)
 * are all read with them, in the one seed there is of a photograph (tests/madeAhead.test.ts).
 */
import { readdirSync, readFileSync } from 'node:fs';
import type * as THREE from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { SCAN_KINDS } from '../src/data/groundScans';
import { START_SIGN } from '../src/data/sites';
import { GRAIN, OF_STONE } from '../src/render/gulf/statues';
import { TEXTURE_KINDS } from '../src/render/textures';
import { WORN } from '../src/render/wornSurfaces';
import { createWorldScene, type WorldScene } from '../src/render/worldScene';
import { signPlace } from '../src/systems/checkpoints';
import { worldLayout } from '../src/world/placements';

vi.mock('../src/render/textures', async (from) => { // (what is worn is asked here, not how it looks: nothing is painted)
  const real = await from<typeof import('../src/render/textures')>();
  return { ...real, generateTexture: (kind: Parameters<typeof real.texelsOf>[0]) => new Uint8Array(real.texelsOf(kind) ** 2 * 4) };
});
vi.mock('../src/render/relief', async (from) => ({ ...await from<typeof import('../src/render/relief')>(), packHeight: () => undefined }));

const listed = new Set([...WORN.flatMap(([surface, ...seeds]) => seeds.map((seed) => `${surface}:${seed}`)), ...SCAN_KINDS.map((kind) => `${kind}:1`)]);

describe('the list', () => {
  it('names each surface once, with its seeds in order, and no surface that is not one', () => {
    expect(new Set(WORN.map(([surface]) => surface)).size).toBe(WORN.length);
    for (const [surface, ...seeds] of WORN) {
      expect(TEXTURE_KINDS, surface).toContain(surface);
      expect(seeds.length, surface).toBeGreaterThan(0);
      expect(seeds, surface).toEqual([...new Set(seeds)].sort((a, b) => a - b));
    }
  });

  it('has every surface that a material in the code names with its seed', () => {
    const files = readdirSync('src/render', { recursive: true }).filter((f) => f.endsWith('.ts'));
    const missing: string[] = [];
    for (const file of files) {
      for (const [spec, kind] of readFileSync(`src/render/${file}`, 'utf8').matchAll(/\{[^{}]*?\btexture: '(\w+)'[^{}]*\}/g)) {
        if (![...TEXTURE_KINDS, ...SCAN_KINDS].some((k) => k === kind) || /foliage: true/.test(spec)) continue;
        if (kind === 'cloth' && /neutralCloth|surface:|emissive|panes|opacity/.test(spec)) continue; // (plain cloth, a millisecond's work)
        const worn = `${kind}:${/\bseed: (\d+)/.exec(spec)?.[1] ?? 1}`;
        if (!listed.has(worn)) missing.push(`${worn} in ${file}`);
      }
    }
    expect(missing).toEqual([]);
  });

  it('has every surface that is asked for outright, and the stone and the bark that the sculptures of the stairs are cut of (2027-01-02: the bark of the gate\'s oaks was painted in the frame their file came in)', () => {
    const wanted = new Map<string, string>([OF_STONE, ...Object.values(GRAIN)].flatMap((cut) => (cut ? [[`${cut[0]}:1`, 'gulf/statues.ts'] as const] : []))); // (the seed that statues.ts and grain.ts ask for)
    for (const file of readdirSync('src/render', { recursive: true }).filter((f): f is string => String(f).endsWith('.ts'))) {
      for (const [, kind, seed] of readFileSync(`src/render/${file}`, 'utf8').matchAll(/\bcreateTexture\('(\w+)', (\d+)\)/g)) wanted.set(`${kind}:${seed}`, file);
    }
    expect([...wanted.keys()]).toEqual(expect.arrayContaining(['rock:1', 'bark:1', 'hewn:8']));
    expect([...wanted].filter(([name]) => !listed.has(name))).toEqual([]);
  });
});

describe('the world', () => {
  let world: WorldScene;
  beforeAll(() => {
    world = createWorldScene();
  });
  const dungeon = (id: string): readonly [number, number] => {
    const { rect } = worldLayout().dungeons.find((d) => d.layout.def.id === id)!.layout;
    return [(rect.x0 + rect.x1) / 2, (rect.z0 + rect.z1) / 2];
  };

  it.each([
    ['where the dream begins', () => ((p) => [p.x, p.z] as const)(signPlace(START_SIGN)!.rest)],
    ['a house of timber', () => dungeon('witch_house')],
    ['a tomb in the marsh', () => dungeon('swamp_tomb')],
    ['the risen city', () => dungeon('risen_rlyeh')],
  ] as const)('wears none that is not on it: %s', (_, where) => {
    world.ensureNear(...where());
    const worn = new Set<string>();
    world.scene.traverse((o) => {
      for (const m of [(o as THREE.Mesh).material ?? []].flat()) {
        for (const u of Object.values((m as THREE.ShaderMaterial).uniforms ?? {})) {
          const name = (u?.value as THREE.Texture | null)?.isTexture ? (u.value as THREE.Texture).name : '';
          const [, kinds, seed] = /^(\w+(?:\+\w+)*):(\d+)$/.exec(name) ?? []; // (two grounds in one picture: render/worldMaterial.ts pairTexture)
          for (const kind of kinds?.split('+') ?? []) worn.add(`${kind}:${seed}`);
        }
      }
    });
    expect(worn.size).toBeGreaterThan(8);
    expect([...worn].filter((name) => !listed.has(name))).toEqual([]);
  }, 60_000);
});
