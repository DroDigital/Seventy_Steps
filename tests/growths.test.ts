/**
 * What grows along the halls' walls and in the spawning pools (2026-12-23). Until then a fungus was a lump of twenty faces on a black post, in the two anomalies' own teal and violet, and the
 * eggs of Y'ha-nthlei hung apart from one another before the wall: flat hexagons in the dark, all of them.
 */
import * as THREE from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng';
import { FX } from '../src/data/tuning';
import { place, type Out } from '../src/render/dungeonFurniture';
import { SET_KITS } from '../src/data/setKits';
import { bracket, clump, eggClutch, reef, troop, TROOP, tuft, type Growth } from '../src/render/growths';
import { loadModels } from '../src/render/modelKit';
import type { Rgb } from '../src/render/palette';
import { setPieces } from '../src/render/setShapes';
import { anomalyNear } from '../src/render/shaders/lightKeep';
import { dungeonPieces } from '../src/render/siteMeshes';
import type { LightSpot } from '../src/render/worldLights';
import { worldLayout } from '../src/world/placements';
import { bodies, lump } from './glowBodies';

const LIT = /^(glow|faint)/;
const sat = (c: Rgb): number => { const mx = Math.max(...c); return mx > 0 ? (mx - Math.min(...c)) / mx : 0; };
const odd = (c: Rgb): boolean => sat(c) > FX.minSaturation && anomalyNear(c) > 0;

const SEEDS = Array.from({ length: 24 }, (_, i) => i * 131 + 7);
const each = (make: (seed: number) => Growth[]): Growth[] => SEEDS.flatMap(make);

describe('what grows along the walls', () => {
  it('shines pale, in no anomaly\'s hue', () => {
    const few = SEEDS.flatMap((s) => [bracket(0.2, [0.72, 0.9, 0.95], s), ...tuft(0, 0, 9, s, [0.82, 0.82, 0.72])]).map((geo): Growth => ({ kind: 'glow', geo }));
    for (const g of [...few, ...each((s) => clump(s)), ...each((s) => troop(s)), ...each((s) => reef(s)), ...each((s) => eggClutch(s))]) for (const b of bodies(g.geo)) for (const c of b.colours) expect(odd(c), `${g.kind} ${c.map((v) => v.toFixed(2))}`).toBe(false);
  });

  it('is round: nothing of it that is thicker than three fingers is a lump of a few faces', () => {
    for (const g of [...each((s) => clump(s)), ...each((s) => troop(s)), ...each((s) => reef(s)), ...each((s) => eggClutch(s))]) for (const b of bodies(g.geo)) if (lump(b, 0.06)) expect(b.faces, g.kind).toBeGreaterThanOrEqual(80);
  });

  it.each([['clump', clump], ['troop', troop]] as const)('a %s has its light and its shade: a cap is darker at its crown than under its rim, and its stalk dies into the dark', (_what, make) => {
    for (const seed of SEEDS) {
      const made = make(seed);
      const luma = (c: Rgb): number => c[0] * 0.3 + c[1] * 0.5 + c[2] * 0.2;
      for (const b of made.filter((g) => g.kind === 'glow').flatMap((g) => bodies(g.geo))) expect(Math.max(...b.colours.map(luma))).toBeGreaterThan(1.5 * Math.min(...b.colours.map(luma)));
      for (const g of made.filter((x) => x.kind === 'faint')) for (const b of bodies(g.geo)) expect(Math.max(...b.colours.map(luma))).toBeGreaterThan(1.8 * Math.min(...b.colours.map(luma)));
    }
  });

  it.each([['clump', clump], ['troop', troop]] as const)('no cap of a %s grows through another, and every cap has its stalk under it', (_what, make) => {
    for (const seed of SEEDS) {
      const made = make(seed);
      const caps = made.filter((g) => g.kind === 'glow').flatMap((g) => bodies(g.geo)).map((b) => b.box);
      const stalks = made.filter((g) => g.kind === 'faint').flatMap((g) => bodies(g.geo)).map((b) => b.box);
      expect(caps.length).toBeGreaterThanOrEqual(8);
      for (const [i, a] of caps.entries()) {
        const [m, s] = [a.getCenter(new THREE.Vector3()), a.getSize(new THREE.Vector3())];
        expect(stalks.some((t) => t.max.y > a.min.y - 0.01 && t.max.y < a.max.y && t.max.x > m.x - s.x / 2 && t.min.x < m.x + s.x / 2 && t.max.z > m.z - s.z / 2 && t.min.z < m.z + s.z / 2), `seed ${seed}: a cap with no stalk`).toBe(true);
        for (const b of caps.slice(i + 1)) {
          const [n, q] = [b.getCenter(new THREE.Vector3()), b.getSize(new THREE.Vector3())];
          const flat = Math.hypot(m.x - n.x, m.z - n.z) - 0.23 * (s.x + s.z + q.x + q.z); // (each cap's mean radius, a little less: they are not quite round)
          const over = Math.abs(m.y - n.y) - 0.5 * (s.y + q.y);
          expect(Math.max(flat, over), `seed ${seed}: two caps in one another`).toBeGreaterThan(-0.02);
        }
      }
    }
  });

  it('the Shunned House\'s toadstools stand clear of one another too, on their floor and no further along a step than its depth', () => {
    for (const seed of SEEDS) {
      const made = tuft(3, 4, 14, seed, [0.82, 0.82, 0.72], 0.5, 1, 0.12).flatMap(bodies);
      expect(made.length).toBeGreaterThanOrEqual(10);
      for (const b of made) {
        expect(b.box.min.y).toBeGreaterThan(0.44);
        expect(b.box.max.y).toBeLessThan(1);
        expect(Math.max(b.box.max.z - 4, 4 - b.box.min.z)).toBeLessThan(0.25);
      }
    }
  });

  it('a troop stands free: to every side of its root, within the breadth and the height it says, taller than a man\'s knee and the tallest at its heart', () => {
    for (const seed of SEEDS) {
      const caps = troop(seed).filter((g) => g.kind === 'glow').map((g) => new THREE.Box3().setFromBufferAttribute(g.geo.getAttribute('position') as THREE.BufferAttribute));
      const all = troop(seed).reduce((b, g) => b.union(new THREE.Box3().setFromBufferAttribute(g.geo.getAttribute('position') as THREE.BufferAttribute)), new THREE.Box3());
      expect(Math.max(-all.min.x, all.max.x, -all.min.z, all.max.z), `seed ${seed}`).toBeLessThanOrEqual(TROOP.r + 0.02);
      for (const side of [-all.min.x, all.max.x, -all.min.z, all.max.z]) expect(side, `seed ${seed}: a side bare`).toBeGreaterThan(0.5 * TROOP.r);
      expect(all.max.y).toBeLessThanOrEqual(TROOP.h);
      expect(all.max.y).toBeGreaterThan(0.75 * TROOP.h);
      const tallest = caps.reduce((a, b) => (a.max.y > b.max.y ? a : b)).getCenter(new THREE.Vector3());
      expect(Math.hypot(tallest.x, tallest.z)).toBeLessThan(0.35 * TROOP.r);
    }
  });

  it('it is what shines in the toad-god\'s hall, its size its kit\'s, and a body goes round its root and not through', () => {
    const d = worldLayout().dungeons.find((x) => x.layout.def.id === 'tsath')!;
    const stood = d.decor.filter((p) => p.set?.id === 'nk_fungus');
    expect(stood.length).toBeGreaterThanOrEqual(3);
    const kit = SET_KITS.nk_fungus!;
    expect([kit.w, kit.h, kit.round]).toEqual([TROOP.r, TROOP.h, true]);
    expect(kit.foot).toBeLessThan(0.5 * TROOP.r);
    for (const p of stood) {
      const box = setPieces(p, [0.5, 0.5, 0.5]).reduce((b, q) => b.union(new THREE.Box3().setFromBufferAttribute(q.geo!.getAttribute('position') as THREE.BufferAttribute)), new THREE.Box3());
      expect(Math.max(-box.min.x, box.max.x, -box.min.z, box.max.z)).toBeLessThanOrEqual(p.w + 0.03);
      expect(box.max.y).toBeLessThanOrEqual(p.h + 0.01);
    }
  });

  it('takes as many of the room\'s random numbers as it ever did, so nothing else in the room has moved', () => {
    for (const item of ['growth', 'coral'] as const) {
      const rng = createRng(77);
      let n = 0;
      const out: Out = { wall: [], wood: [], beam: [], trim: [], glow: [], shine: [], faint: [] };
      place(item, { wall: { at: (s, d) => ({ x: s, z: d }), alongX: true }, s: 0, y: 0, c: [0.6, 0.6, 0.6], rng: () => { n++; return rng(); }, out });
      expect(n, item).toBe(43);
    }
  });
});

describe('the spawning pools', () => {
  beforeAll(async () => void (await loadModels()));

  it('an egg lies against its fellows, its back in the slime they are laid in, with a dark thing curled in it', () => {
    const ray = new THREE.Raycaster();
    for (const seed of SEEDS) {
      const made = eggClutch(seed);
      const slime = new THREE.Mesh(made.find((g) => g.kind === 'faint')!.geo);
      const eggs = made.filter((g) => g.kind === 'glow').flatMap((g) => bodies(g.geo));
      expect(eggs.length).toBeGreaterThan(18);
      const mid = eggs.map((e) => { const size = e.box.getSize(new THREE.Vector3()); return { m: e.box.getCenter(new THREE.Vector3()), r: Math.max(size.x, size.y) / 2 }; });
      for (const [i, a] of mid.entries()) {
        const near = Math.min(...mid.filter((_, j) => j !== i).map((b) => a.m.distanceTo(b.m) - a.r - b.r));
        expect(near, `seed ${seed}: an egg alone`).toBeLessThan(0.02);
        expect(near, `seed ${seed}: an egg in an egg`).toBeGreaterThan(-0.45 * a.r);
        ray.set(new THREE.Vector3(a.m.x, a.m.y, 2), new THREE.Vector3(0, 0, -1));
        const face = ray.intersectObject(slime)[0]?.point.z ?? -1;
        expect(face - (a.m.z - a.r), `seed ${seed}: an egg off its bed`).toBeGreaterThan(0.2 * a.r);
      }
      for (const e of eggs) { const l = e.colours.map((c) => c[0] + c[1] + c[2]); expect(Math.max(...l)).toBeGreaterThan(3 * Math.min(...l)); }
    }
  });

  it('no room of any dungeon holds a glowing lump of a few faces, but what is cut so', () => {
    const CUT = new Set(['ultimate_void', 'witch_house', 'tsath', 'ulthar_kadath']); // (the void's shards, the garret's shapes of no geometry, far windows)
    const coarse: string[] = [];
    for (const d of worldLayout().dungeons) {
      if (CUT.has(d.layout.def.id)) continue;
      const spots: LightSpot[] = [];
      const gen = dungeonPieces(d, spots);
      let made = gen.next();
      while (!made.done) made = gen.next();
      for (const [group, geos] of made.value as ReadonlyMap<string, THREE.BufferGeometry[]>) if (LIT.test(group)) for (const g of geos) for (const b of bodies(g)) {
        const s = b.box.getSize(new THREE.Vector3());
        if (b.faces < 64 && lump(b, 0.08) && Math.max(s.x, s.y, s.z) < 2) coarse.push(`${d.layout.def.id}: ${b.faces} faces, ${s.x.toFixed(1)} x ${s.y.toFixed(1)} x ${s.z.toFixed(1)}`);
      }
    }
    expect([...new Set(coarse)].slice(0, 40)).toEqual([]);
  }, 120_000);
});
