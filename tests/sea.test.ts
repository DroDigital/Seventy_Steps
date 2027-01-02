import type { BufferGeometry, Mesh } from 'three';
import { describe, expect, it } from 'vitest';
import { WORLD } from '../src/data/tuning';
import { createSea, SEA } from '../src/render/sea';
import { AMP_SUM, seaHeight, WAVES, WAVES_GLSL } from '../src/render/seaWaves';
import { emptyInput } from '../src/core/input';
import { easeSeaChop, seaChop, seaChopNow } from '../src/systems/seaChop';
import { createWorldGame, stepGame } from '../src/systems/game';

/** The near sea's rings: what else is in its group is the sea beyond them, out to the horizon (2026-12-31), a disc of its own with the far land. */
const ringsOf = (sea: ReturnType<typeof createSea>): Mesh<BufferGeometry>[] => (sea.group.children as Mesh<BufferGeometry>[]).filter((m) => m.name !== 'the far sea');

describe('the sea (round 30)', () => {
  it('has waves of several lengths, heights bounded by their amplitudes, that move', () => {
    expect(WAVES.length).toBeGreaterThanOrEqual(4);
    expect(new Set(WAVES.map((w) => w.length)).size).toBe(WAVES.length);
    let lo = Infinity;
    let hi = -Infinity;
    for (let i = 0; i < 400; i++) {
      const h = seaHeight(i * 3.7, i * 1.3, i * 0.21);
      lo = Math.min(lo, h);
      hi = Math.max(hi, h);
    }
    expect(hi - lo).toBeGreaterThan(0.3); // it rises and falls
    expect(hi - lo).toBeLessThan(AMP_SUM * 1.2); // and never past what its waves can raise
    expect(seaHeight(10, 20, 0)).not.toBeCloseTo(seaHeight(10, 20, 3), 2); // the same place at another time
    expect(seaHeight(10, 20, 5, 2) - seaHeight(10, 20, 5, 1)).not.toBe(0); // a stronger wind lifts it differently
  });

  it('writes the same waves into the shader', () => {
    expect((WAVES_GLSL.match(/exp\(sin\(phi\)/g) ?? []).length).toBe(WAVES.length);
    for (const w of WAVES) expect(WAVES_GLSL).toContain(w.amp.toFixed(5));
  });

  it('is four rings of grid, the finest whole and the others with the middle left to the finer, kept on whole cells', () => {
    const sea = createSea();
    const rings = ringsOf(sea);
    expect(rings.length).toBe(4);
    const counts = rings.map((m) => (m as unknown as { geometry: { index: { count: number } } }).geometry.index.count);
    expect(counts[0]).toBeGreaterThan(counts[1]); // a whole square, then squares with their middles out
    sea.update(103.7, -58.2);
    rings.forEach((m, k) => {
      const at = (m as Mesh<BufferGeometry>).geometry.getAttribute('position');
      const step = (at.getX(1) - at.getX(0)) * 2; // two of its cells
      expect(step).toBeCloseTo(3.25 * 2 ** k, 6);
      expect(m.position.x / step).toBe(Math.round(m.position.x / step));
      expect(m.position.y).toBe(0); // the shader lifts the water to the sea level
    });
    expect(WORLD.seaLevel).toBeLessThan(0);
  });

  // 2026-12-23: the hole in a ring ended just where the finer ring does whenever the two stood a step apart (half of all places, either way), and there the finer's edge had a
  // corner in the middle of each of the coarser's: a broken dark line lay on the water, opening and closing with the waves; where they overlapped, the shallows were laid twice.
  it('is one surface wherever it is carried, its rings joined corner for corner: no crack between two, and nothing of it drawn twice', () => {
    const sea = createSea();
    const rings = ringsOf(sea);
    const places = Array.from({ length: 27 }, (_, i) => [i * 0.97, i * 7.3]);
    for (const [x, z] of [...places, [295.1, 1059.4], [8224.2, 3741.9], [-3411.7, -6120.3]]) {
      sea.update(x, z);
      const ids = [new Map<number, number>(), new Map<number, number>()]; // each number a corner has in the shader (32 bits), across and along
      const idOf = (axis: number, v: number): number => ids[axis].get(v) ?? (ids[axis].set(v, ids[axis].size), ids[axis].size - 1);
      const edges = new Map<number, number>(); // an edge, the way it is gone along: how many faces have it so
      let area = 0;
      for (const m of rings) {
        const at = m.geometry.getAttribute('position');
        const index = m.geometry.getIndex()!;
        const px = Array.from({ length: at.count }, (_, i) => Math.fround(at.getX(i) + Math.fround(m.position.x)));
        const pz = Array.from({ length: at.count }, (_, i) => Math.fround(at.getZ(i) + Math.fround(m.position.z)));
        const corner = px.map((v, i) => idOf(0, v) * 1024 + idOf(1, pz[i]));
        for (let t = 0; t < index.count; t += 3) {
          const [a, b, c] = [index.getX(t), index.getX(t + 1), index.getX(t + 2)];
          const twice = (px[c] - px[a]) * (pz[b] - pz[a]) - (px[b] - px[a]) * (pz[c] - pz[a]);
          expect(twice).toBeGreaterThanOrEqual(0); // (every face looks up)
          area += twice / 2;
          for (const [i, j] of [[a, b], [b, c], [c, a]]) {
            const e = corner[i] * 2 ** 20 + corner[j];
            edges.set(e, (edges.get(e) ?? 0) + 1);
          }
        }
      }
      const open = [...edges].filter(([e, n]) => n !== 1 || edges.get((e % 2 ** 20) * 2 ** 20 + Math.floor(e / 2 ** 20)) !== 1).map(([e]) => e);
      const side = 2 * rings[3].geometry.getAttribute('position').getX(48);
      const rim = [rings[3].position.x - side / 2, rings[3].position.x + side / 2, rings[3].position.z - side / 2, rings[3].position.z + side / 2];
      const [xs, zs] = ids.map((m) => [...m.keys()]);
      const ends = (e: number): number[][] => [Math.floor(e / 2 ** 20), e % 2 ** 20].map((c) => [xs[Math.floor(c / 1024)], zs[c % 1024]]);
      const within = open.filter((e) => { // an edge with nothing on its other side must be of the sea's own rim
        const [p, q] = ends(e);
        return !rim.some((r, k) => p[k >> 1] === r && q[k >> 1] === r);
      });
      expect(within.length, `${within.length} open edges within the sea at ${x}, ${z}: ${within.slice(0, 2).map((e) => JSON.stringify(ends(e))).join(' ')}`).toBe(0);
      expect(area).toBeCloseTo(side * side, 3); // the whole square, once
    }
  });

  it('is driven harder by a gale, by rain, and in R\'lyeh', () => {
    const g = createWorldGame();
    const wx = g.overworld!.weather;
    Object.assign(wx, { kind: 'clear', amount: 0 });
    const calm = seaChop(g);
    Object.assign(wx, { kind: 'gale', amount: 1 });
    expect(seaChop(g)).toBeGreaterThan(calm * 1.5);
    Object.assign(wx, { kind: 'rain', amount: 1 });
    expect(seaChop(g)).toBeGreaterThan(calm);
    Object.assign(wx, { kind: 'clear', amount: 0 });
    g.overworld!.region = 'rlyeh';
    expect(seaChop(g)).toBeGreaterThan(calm);
    expect(SEA.chop.value).toBeGreaterThan(0);
  });

  it('comes up to the wind a little each step, the one value the picture and a body in the water both read (round 55)', () => {
    const g = createWorldGame();
    Object.assign(g.overworld!.weather, { kind: 'clear', amount: 0 });
    expect(seaChopNow(g)).toBeCloseTo(seaChop(g), 6); // before any step, where the wind would have it
    easeSeaChop(g); // the first step: it begins there
    g.overworld!.region = 'rlyeh';
    const [from, to] = [seaChopNow(g), seaChop(g)];
    expect(to).toBeGreaterThan(from);
    easeSeaChop(g);
    expect(seaChopNow(g)).toBeGreaterThan(from);
    expect(seaChopNow(g)).toBeLessThan(from + (to - from) * 0.05); // slowly
    const before = seaChopNow(g);
    stepGame(g, emptyInput()); // and the game's step is what eases it
    expect(seaChopNow(g)).toBeGreaterThan(before);
    for (let i = 0; i < 600; i++) easeSeaChop(g);
    expect(seaChopNow(g)).toBeCloseTo(to, 3);
  });
});
