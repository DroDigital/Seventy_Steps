/** Standing water on the ground (2026-12-31; docs/RAIN.md): where it stands, by which ground, and that only an open sheet of it moves. The shader's own answer: tests/rainWebGL.test.ts. */
import { describe, expect, it } from 'vitest';
import { PUDDLE } from '../src/data/rainTuning';
import { MATERIAL } from '../src/data/fxTuning';
import { groundCover } from '../src/render/groundCover';
import { WORLD_FRAG } from '../src/render/shaders/world';
import { createWorldGame } from '../src/systems/game';
import { chunkContent } from '../src/world/chunks';
import { groundAt, type GroundKind } from '../src/world/groundKind';
import { basinAt, holdOf, puddleLevel, puddleUnder, uprightAt } from '../src/world/puddles';
import { cellHash } from '../src/world/shaderNoise';

/** The share of a field of places that lies under one sheet of water, and under any. */
function shares(wet: number, hold: number, up = 1): { sheet: number; any: number } {
  let [sheet, any, n] = [0, 0, 0];
  for (let x = -300; x < 300; x += 3.7) {
    for (let z = -300; z < 300; z += 3.7) {
      const level = puddleLevel(x, z, wet, hold, up);
      if (level > PUDDLE.open[1]) sheet++;
      if (level > 0) any++;
      n++;
    }
  }
  return { sheet: sheet / n, any: any / n };
}

describe('where the rain stands', () => {
  it('is in the hollows of level ground: a part of the paving, less of what drinks it, none of sand or snow', () => {
    const paving = shares(1, holdOf('road'));
    expect(paving.any).toBeGreaterThan(0.08);
    expect(paving.any).toBeLessThan(0.4);
    expect(paving.sheet).toBeGreaterThan(0.02); // (real pools, not wet joints alone)
    const turf = shares(1, holdOf('grass'));
    expect(turf.any).toBeGreaterThan(0.005);
    expect(turf.any).toBeLessThan(paving.any * 0.7);
    for (const kind of ['sand', 'snow'] as GroundKind[]) expect(holdOf(kind), kind).toBe(0);
    expect(shares(1, 0).any).toBe(0);
  });

  it('is nowhere on a slope, and sinks away as the ground dries, the last of it before the ground is dry', () => {
    expect(shares(1, 1, PUDDLE.steep[0] - 1e-6).any).toBe(0);
    expect(shares(1, 1, 0.99).any).toBeLessThan(shares(1, 1).any);
    const drying = [1, 0.7, 0.4, 0.2, 0.05, 0].map((wet) => shares(wet, 1).any);
    for (let i = 1; i < drying.length; i++) expect(drying[i]!).toBeLessThanOrEqual(drying[i - 1]!);
    expect(drying[1]).toBeGreaterThan(0);
    expect(drying[5]).toBe(0);
  });

  it('knows how level the land lies: a floor stands upright, a bank does not', () => {
    expect(uprightAt(() => 3, 5, 5)).toBe(1);
    expect(uprightAt((x) => x * 0.05, 5, 5)).toBeCloseTo(1 / Math.hypot(1, 0.05), 6);
    expect(uprightAt((x) => x * 0.4, 5, 5)).toBeLessThan(PUDDLE.steep[0]);
  });

  it('is found under a boot where the picture shows it, on soaked ground alone', () => {
    const g = createWorldGame();
    const found: { x: number; z: number }[] = [];
    for (let x = -120; x < 120 && found.length < 30; x += 1.9) {
      for (let z = 60; z < 300 && found.length < 30; z += 1.9) {
        const y = g.world.ground(x, z);
        if (puddleUnder(g, x, y, z, 1) > 0.99) found.push({ x, z });
      }
    }
    expect(found.length).toBeGreaterThan(5);
    for (const { x, z } of found) {
      const y = g.world.ground(x, z);
      expect(holdOf(groundAt(g, x, y, z))).toBeGreaterThan(0);
      expect(uprightAt((a, b) => g.world.ground(a, b), x, z)).toBeGreaterThanOrEqual(PUDDLE.steep[0]);
      expect(basinAt(x, z)).toBeGreaterThan(PUDDLE.from - PUDDLE.wet);
      if (!Object.keys(MATERIAL.soak).length) expect(puddleUnder(g, x, y, z, 0)).toBe(0);
    }
  });

  it('is laid out by whole numbers: the same cell gives the same share, evenly between 0 and 1', () => {
    const all = Array.from({ length: 4000 }, (_, i) => cellHash(i % 63 - 31, Math.floor(i / 63) - 31));
    expect(Math.min(...all)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...all)).toBeLessThan(1);
    expect(all.reduce((a, b) => a + b) / all.length).toBeCloseTo(0.5, 1);
    expect(new Set(all).size).toBeGreaterThan(3990);
    expect(cellHash(-4, 9, 2)).toBe(cellHash(-4, 9, 2));
    expect(cellHash(-4, 9, 2)).not.toBe(cellHash(-4, 9, 3));
  });
});

describe('what moves on it', () => {
  it('moves on one sheet of water, never in a joint between stones or over merely soaked ground', () => {
    const from = WORLD_FRAG.indexOf('if (sheet > 0.01) {');
    expect(from).toBeGreaterThan(0);
    const calls = [...WORLD_FRAG.matchAll(/(?<!vec2 )\b(puddleFace|footRings)\(/g)].map((m) => m.index!);
    expect(calls).toHaveLength(2); // (each asked for once, both within the sheet)
    for (const at of calls) {
      expect(at).toBeGreaterThan(from);
      expect(at - from).toBeLessThan(400);
    }
  });
});

describe('the grass in it', () => {
  it('is marked to go under on level ground, and never on a bank', () => {
    let [level, marked, steep] = [0, 0, 0];
    for (let cz = 1; cz < 7; cz++) {
      const [cx, c] = [-3, chunkContent(-3, cz)];
      if (!c.region) continue;
      const leaf = groundCover(cx, cz, c.region, c.roads, c.props).foliage;
      const [sway, at] = [leaf?.getAttribute('aSway'), leaf?.getAttribute('position')];
      if (!sway || !at) continue;
      const g = createWorldGame();
      for (let i = 0; i < sway.count; i++) {
        if (sway.getX(i) >= 0) continue;
        marked++;
        // (a blade's corner is within a pace of its foot)
        const up = uprightAt((a, b) => g.world.ground(a, b), at.getX(i), at.getZ(i));
        if (up > PUDDLE.steep[0]) level++;
        else steep++;
      }
    }
    expect(marked).toBeGreaterThan(50);
    expect(steep).toBeLessThan(marked * 0.05);
    expect(level).toBeGreaterThan(0);
  });
});
