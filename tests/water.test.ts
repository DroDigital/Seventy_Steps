import { afterEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { SURGE, WADING, WATER_MIST, WAVES_MAP } from '../src/data/waterTuning';
import { WORLD } from '../src/data/tuning';
import { poolMesh, riverMesh } from '../src/render/poolMesh';
import { addRipple, RIPPLE_LIFE, RIPPLES } from '../src/render/seaRipples';
import { createWading } from '../src/render/wading';
import { waterOver } from '../src/systems/wet';
import { createWaterMap, WATER_MAP } from '../src/render/waterMap';
import { waterBlot, waterCross, waterDisc, waterPlane } from '../src/render/waterSheet';
import { allSheets, boxSheet, laySheets, nearestMirror, sheetMeshes } from '../src/render/waterSheets';
import { wavesTile } from '../src/render/waterWaves';
import { surfaceAt } from '../src/render/audio/foley';
import { ROUND_FRAG, ROUND_VERT } from '../src/render/lampRound';
import { SEA_FRAG, SEA_VERT } from '../src/render/shaders/sea';
import { SURGE_FRAG, SURGE_VERT } from '../src/render/shaders/surge';
import { SHEET_FRAG, SHEET_VERT } from '../src/render/shaders/waterSheet';
import { SPAT_FRAG, SPAT_VERT } from '../src/render/shaders/spatPool';
import { createWorldGame } from '../src/systems/game';
import type { Living, Pool } from '../src/world/enclosure';
import { groundAt } from '../src/world/groundKind';
import { inlandWater } from '../src/world/inlandWater';
import { worldLayout } from '../src/world/placements';
import { surface } from '../src/world/terrain';
import { asks, LEAST } from './shaderUniforms';

const livings = worldLayout().arenas.flatMap((a) => a.house?.living ?? []);
const pools = livings.filter((l): l is Pool => l.kind === 'pool');
const river = livings.find((l): l is Extract<Living, { kind: 'river' }> => l.kind === 'river')!;
const waterOf = (geo: THREE.BufferGeometry): { x: number; y: number; z: number; edge: number; depth: number; speed: number }[] => {
  const [p, w] = [geo.getAttribute('position'), geo.getAttribute('aWater')];
  return Array.from({ length: p.count }, (_, i) => ({ x: p.getX(i), y: p.getY(i), z: p.getZ(i), edge: w.getZ(i), depth: w.getW(i), speed: Math.hypot(w.getX(i), w.getY(i)) }));
};
const area = (geo: THREE.BufferGeometry): number => {
  const [p, ix] = [geo.getAttribute('position'), geo.getIndex()!];
  const at = (i: number): THREE.Vector3 => new THREE.Vector3().fromBufferAttribute(p, ix.getX(i));
  let sum = 0;
  for (let i = 0; i < ix.count; i += 3) sum += new THREE.Triangle(at(i), at(i + 1), at(i + 2)).getArea();
  return sum;
};

describe('the small waves every water wears (2026-12-23)', () => {
  it('are a tile with no seam: the step across its edge is no greater than the steps within it', () => {
    const [size, data] = [WAVES_MAP.size, wavesTile()];
    const at = (x: number, y: number, c: number): number => data[(((y + size) % size) * size + ((x + size) % size)) * 4 + c]!;
    for (const c of [0, 1, 2, 3]) {
      let [within, across] = [0, 0];
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
        const step = Math.max(Math.abs(at(x + 1, y, c) - at(x, y, c)), Math.abs(at(x, y + 1, c) - at(x, y, c)));
        if (x === size - 1 || y === size - 1) across = Math.max(across, step);
        else within = Math.max(within, step);
      }
      expect(across, `channel ${c}`).toBeLessThanOrEqual(within + 1);
      expect(within, `channel ${c}`).toBeGreaterThan(0);
    }
  });

  it('lean no way in the mean, or the water would be tilted', () => {
    const [size, data] = [WAVES_MAP.size, wavesTile()];
    for (const c of [0, 1]) {
      let sum = 0;
      for (let i = 0; i < size * size; i++) sum += data[i * 4 + c]! - 128;
      expect(Math.abs(sum / (size * size)), `channel ${c}`).toBeLessThan(0.75);
    }
  });
});

describe('the inland waters', () => {
  it('know at every point which way they run, how far in from the waterline and how deep: the bed is the ground they lie over', () => {
    expect(pools.length).toBeGreaterThan(3);
    for (const p of pools) {
      const mesh = poolMesh(p, surface);
      const all = waterOf(mesh.geometry);
      for (const w of all) {
        expect(w.y).toBeCloseTo(p.y, 3);
        expect(w.depth).toBeCloseTo(p.y - surface(w.x, w.z), 3);
        expect(w.speed).toBeLessThanOrEqual(Math.hypot(p.flow?.x ?? 0, p.flow?.z ?? 0) + 1e-6);
      }
      expect(Math.max(...all.map((w) => w.depth)), 'water over the bed').toBeGreaterThan(0.1);
      expect(all.some((w) => w.depth <= 0 || w.edge <= 0), 'and it runs into its bank').toBe(true);
      mesh.geometry.dispose();
    }
  });

  it('run round the island as a river does, slack along the kerbs', () => {
    const mesh = riverMesh(river, surface);
    const all = waterOf(mesh.geometry);
    const [bank, mid] = [all.filter((w) => w.edge < 0.01), all.filter((w) => w.edge > 3)];
    expect(Math.max(...bank.map((w) => w.speed))).toBeLessThan(Math.min(...mid.map((w) => w.speed)));
    const w = mesh.geometry.getAttribute('aWater');
    for (let i = 0; i < all.length; i += 7) expect(Math.abs(w.getX(i) * (all[i]!.x - river.x) + w.getY(i) * (all[i]!.z - river.z))).toBeLessThan(0.02); // along it, never across
    mesh.geometry.dispose();
  });

  it('of a room are level, whole, and know their edges', () => {
    const tint: [number, number, number] = [0.05, 0.07, 0.08];
    const plane = waterPlane(6, 4, 1, 0.5, -2, tint, 1);
    expect(area(plane)).toBeCloseTo(24, 3);
    const cross = waterCross(4, 16, 0.03, tint, 0.6);
    expect(area(cross)).toBeCloseTo(4 * 16 * 2 - 16, 2); // the crossing is laid once
    const laid = new Set(Array.from(cross.getIndex()!.array));
    waterOf(cross).forEach((w, i) => { if (laid.has(i)) expect(w.edge).toBeGreaterThanOrEqual(-1e-6); });
    expect(waterOf(cross).find((w) => Math.hypot(w.x, w.z) < 1e-6)!.edge).toBeGreaterThan(1.9);
    const blot = waterOf(waterBlot(1.4, 3, 0.03, 2, tint, 5, 0.5));
    expect(Math.min(...blot.map((w) => w.depth))).toBeCloseTo(0, 5);
    expect(Math.max(...blot.map((w) => w.depth))).toBeCloseTo(0.5, 5);
    for (const w of blot) expect(Math.hypot(w.x - 3, w.z - 2)).toBeLessThan(1.4 * 1.3);
    for (const g of [plane, cross, waterDisc(1.2, 0, 0, 0, tint, 2)]) for (const w of waterOf(g)) for (const v of Object.values(w)) expect(Number.isFinite(v)).toBe(true);
  });
});

describe('what knows where the water is', () => {
  const mesh = (): THREE.Mesh => new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial());
  afterEach(() => { for (const m of [...sheetMeshes()] as THREE.Mesh[]) m.geometry.dispose(); });

  it('keeps a water while its mesh stands and forgets it with it', () => {
    const [before, m] = [allSheets().length, mesh()];
    laySheets(m, [boxSheet({ x0: 0, z0: 0, x1: 4, z1: 4 }, 1, true)]);
    expect(allSheets().length).toBe(before + 1);
    m.geometry.dispose();
    expect(allSheets().length).toBe(before);
  });

  it('gives the mirror to the nearest water in sight, and none to a water over the eye or far from it', () => {
    laySheets(mesh(), [boxSheet({ x0: 0, z0: 0, x1: 4, z1: 4 }, 1, true), boxSheet({ x0: 10, z0: 0, x1: 14, z1: 4 }, 2, true), boxSheet({ x0: 5, z0: 0, x1: 6, z1: 4 }, 1, false)]);
    const all = (): boolean => true;
    expect(nearestMirror(5.5, 3, 2, 24, all)?.y).toBe(1);
    expect(nearestMirror(9, 3, 2, 24, all)?.y).toBe(2);
    expect(nearestMirror(9, 3, 2, 24, (s) => s.y === 1)?.y).toBe(1);
    expect(nearestMirror(9, 0, 2, 24, all)).toBeNull();
    expect(nearestMirror(200, 3, 2, 24, all)).toBeNull();
  });

  it('thins the mist over a pool, and leaves it on the land', () => {
    const p = pools[0]!;
    const m = poolMesh(p, surface);
    const map = createWaterMap({ depthAt: () => 0, ready: true } as never);
    map.update(p.x, p.z);
    const { data } = WATER_MAP.texture.image as { data: Uint8Array };
    const [x0, z0, scale] = WATER_MAP.window.value.toArray();
    const at = (x: number, z: number): number => data[Math.floor((z - z0) * scale * WATER_MIST.cells) * WATER_MIST.cells + Math.floor((x - x0) * scale * WATER_MIST.cells)]!;
    expect(at(p.x, p.z)).toBeGreaterThan(200);
    expect(at(p.x + 90, p.z)).toBe(0);
    m.geometry.dispose();
  });

  it('does not stand the mist up before a sea cliff: its face and its foot are over the water, a beach is land', () => {
    // (2026-12-23: they were land, so the mist stood there as high as the cliff, a few metres thick, and ended like a wall)
    const [X, Z] = [-6000, -6000]; // far from every pool
    const shares = (ground: (z: number) => number, zs: readonly number[]): number[] => {
      createWaterMap({ depthAt: (_: number, z: number) => WORLD.seaLevel - ground(z - Z), ready: true } as never).update(X, Z);
      const { data } = WATER_MAP.texture.image as { data: Uint8Array };
      const [x0, z0, scale] = WATER_MAP.window.value.toArray();
      return zs.map((z) => data[Math.floor((Z + z - z0) * scale * WATER_MIST.cells) * WATER_MIST.cells + Math.floor((X - x0) * scale * WATER_MIST.cells)]! / 255);
    };
    const cliff = (z: number): number => (z < 0 ? 12 : z < 2 ? 12 - z * 6.5 : z < 7 ? -1 : -8); // its brink at 0, a shelf a metre over the sea at its foot
    for (const v of shares(cliff, [3, 5, 7, 12, 40])) expect(v, 'its face, its foot and the sea').toBeGreaterThan(0.9);
    for (const v of shares(cliff, [-3, -8, -40])) expect(v, 'its top').toBeLessThan(0.05);
    const beach = (z: number): number => 4 - z / 6; // the sea begins at 36
    for (const v of shares(beach, [0, 12, 24, 32])) expect(v, 'a beach').toBeLessThan(0.05);
    expect(shares(beach, [45])[0], 'the sea before it').toBeGreaterThan(0.9);
  });
});

describe('a body in the water', () => {
  const g = createWorldGame();
  const me = g.ecs.c.transform.get(g.player.id)!;
  const clear = (): void => { for (const q of RIPPLES.value) q.set(0, 0, -100, 0); };
  const rings = (): number => RIPPLES.value.filter((q) => q.w > 0).length;
  const deepest = (p: Pool): { x: number; z: number } => waterOf(poolMesh(p, surface).geometry).reduce((a, b) => (b.depth > a.depth ? b : a));

  it('stands in a pool as in the sea: its steps are wet, and dry on the bank', () => {
    for (const p of pools) {
      const at = deepest(p);
      expect(inlandWater(at.x, at.z)).toBeCloseTo(p.y);
      const y = surface(at.x, at.z);
      expect(groundAt(g, at.x, y, at.z)).toBe('water');
      expect(surfaceAt(g, at.x, y, at.z)).toBe('water');
      expect(groundAt(g, at.x, p.y + 0.3, at.z), 'on what stands out of it').not.toBe('water');
    }
    const a = worldLayout().arenas.find((x) => x.house?.living?.includes(pools[0]!))!;
    expect(inlandWater(a.x, a.z), 'the fight\'s own floor').toBeNull();
    expect(waterOver(g, 0, 0)).toBe(WORLD.seaLevel);
  });

  it('rings it as it goes, and now and then as it stands, and leaves nothing on dry land', () => {
    clear();
    const w = createWading(g);
    const at = deepest(pools[0]!);
    const go = (x: number, y: number, z: number): void => { me.pos.x = x; me.pos.y = y; me.pos.z = z; };
    go(at.x, surface(at.x, at.z), at.z);
    let t = 100;
    w.update(me.pos, t, t);
    expect(rings()).toBe(1);
    for (let i = 0; i < 10; i++) w.update(me.pos, (t += 0.05), t);
    expect(rings(), 'standing').toBe(1);
    for (let i = 0; i < 20; i++) { go(at.x + (i % 2) * WADING.every * 1.2, me.pos.y, at.z); w.update(me.pos, (t += 0.35), t); }
    expect(rings()).toBeGreaterThan(8);
    clear();
    go(at.x, pools[0]!.y + 0.5, at.z);
    w.update(me.pos, (t += 5), t);
    expect(rings()).toBe(0);
  });

  it('does not put out a splash with its strides', () => {
    clear();
    addRipple(1, 2, 50, 1.8);
    for (let i = 0; i < 40; i++) addRipple(9, 9, 50 + i * 0.05, 0.2);
    expect(RIPPLES.value.some((q) => q.w === 1.8)).toBe(true);
    addRipple(3, 3, 50 + RIPPLE_LIFE + 3, 0.2);
    clear();
  });
});

it('no shader of the water, nor of a guarding lamp\'s round, declares a uniform or a varying twice: it would not compile, and nothing would be there', () => {
  for (const [name, src] of Object.entries({ ROUND_VERT, ROUND_FRAG, SEA_VERT, SEA_FRAG, SHEET_VERT, SHEET_FRAG, SPAT_VERT, SPAT_FRAG, SURGE_VERT, SURGE_FRAG })) {
    const names = [...src.matchAll(/^\s*(?:uniform|varying|attribute)\s+(?:\w+\s+)+?(\w+)\s*(?:\[[^\]]*\])?\s*;/gm)].map((m) => m[1]!);
    expect(names.length, name).toBeGreaterThan(3);
    expect(names.filter((n, i) => names.indexOf(n) !== i), name).toEqual([]);
  }
});

it('no water, and no pool a blow leaves, asks more of a graphics card than every card gives, with all the maps of shadows it is lit by', () => {
  for (const [name, src, set] of [['sea', SEA_FRAG, []], ['sheet', SHEET_FRAG, []], ['pool', SPAT_FRAG, []], ['surge', SURGE_FRAG, ['NO_MIRROR']]] as const) {
    const { vectors, samplers } = asks(src, new Set(set));
    expect(vectors, name).toBeLessThanOrEqual(LEAST.fragmentVectors);
    expect(samplers, name).toBeLessThanOrEqual(LEAST.samplers);
    expect(src, name).toContain('lanternReaches(');
  }
});

it('a surge is seen coming: it gives light of itself, and its lip is paler than its foot', () => {
  expect(SURGE.glow).toBeGreaterThan(0.2);
  SURGE.thin.forEach((v, i) => expect(v).toBeGreaterThan(SURGE.deep[i]!));
});
