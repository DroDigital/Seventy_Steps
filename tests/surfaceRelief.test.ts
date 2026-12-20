/**
 * 2026-12-20, surface relief (docs/SURFACE_MAPS.md): the sets made beside the canaries' colour (render/reliefMaps.ts) wrap about their
 * tile's edges, are the same every time, mean the same slope at any texture size, keep a wall's light on average, and read the form,
 * not the paint.
 */
import { describe, expect, it } from 'vitest';
import { SURFACE_RELIEF } from '../src/data/surfaceRelief';
import { formField, patternForm, unpaint } from '../src/render/reliefForm';
import { deriveRelief, reliefSet, slopesOf, type ReliefSet } from '../src/render/reliefMaps';
import { generateTexture, psxPattern, TEXTURE_SIZE, type TextureKind } from '../src/render/textures';
import { PSX_SIZE } from '../src/data/psxDetail';

const CANARIES = Object.keys(SURFACE_RELIEF.kinds) as TextureKind[];
const SEEDS = [1, 7, 42];
const set = (kind: TextureKind, seed: number, size = TEXTURE_SIZE): ReliefSet => reliefSet(kind, seed, size === TEXTURE_SIZE ? generateTexture(kind, seed) : undefined, size)!;

/** The mean step between neighbours along x inside the tile, and across its wrap (the last column to the first). */
function steps(field: Float32Array, n: number): { inside: number; seam: number } {
  let [inside, seam] = [0, 0];
  for (let y = 0; y < n; y++) {
    for (let x = 1; x < n; x++) inside += Math.abs(field[y * n + x] - field[y * n + x - 1]);
    seam += Math.abs(field[y * n] - field[y * n + n - 1]);
  }
  return { inside: inside / (n * (n - 1)), seam: seam / n };
}

const transpose = (f: Float32Array, n: number): Float32Array => f.map((_, i) => f[(i % n) * n + Math.floor(i / n)]);

describe('surface relief sets (2026-12-20)', () => {
  it('the canaries are the three agreed, and every other kind has none', () => {
    expect(CANARIES.sort()).toEqual(['cobble', 'dirt', 'stone']);
    expect(reliefSet('grass', 1)).toBeNull();
    expect(reliefSet('tile', 1)).toBeNull();
  });

  it('is the same every time it is made', () => {
    for (const kind of CANARIES) expect(set(kind, 7).data, kind).toEqual(set(kind, 7).data);
  });

  it('runs on across the tile edges: the form steps no more across the wrap than inside', () => {
    for (const kind of CANARIES) {
      for (const seed of SEEDS) {
        const h = formField(kind, seed)!;
        for (const [axis, g] of [['across', h], ['down', transpose(h, TEXTURE_SIZE)]] as const) {
          const s = steps(g, TEXTURE_SIZE);
          expect(s.seam, `${kind} ${seed} ${axis}`).toBeLessThan(s.inside * 2.5 + 1e-3);
        }
      }
    }
  });

  it('wraps every step it takes: the set of a tile shifted is the set shifted, to within a rounding of one byte', () => {
    const n = TEXTURE_SIZE;
    const [dx, dy] = [n / 2 + 3, n / 2 + 5];
    const roll = <T extends Float32Array | Uint8Array>(f: T, per: number): T => {
      const out = f.slice() as T;
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (let c = 0; c < per; c++) out[(((y + dy) % n) * n + ((x + dx) % n)) * per + c] = f[(y * n + x) * per + c];
      return out;
    };
    for (const kind of CANARIES) {
      const tune = SURFACE_RELIEF.kinds[kind]!;
      const h = formField(kind, 7)!;
      const colour = generateTexture(kind, 7);
      const a = deriveRelief(h, n, tune, colour);
      const b = deriveRelief(roll(h, 1), n, tune, roll(colour, 4));
      expect(b.scale, kind).toBeCloseTo(a.scale, 9);
      const differ = roll(a.data, 4).reduce((m, v, i) => Math.max(m, Math.abs(v - b.data[i])), 0);
      expect(differ, kind).toBeLessThanOrEqual(1); // (float sums in another order may round a byte the other way)
    }
  });

  it('means the same slope on a texture of half the size (slopes are counted in texels over texels)', () => {
    for (const kind of ['cobble', 'dirt'] as TextureKind[]) {
      const mean = (size: number): number => {
        const { u, v } = slopesOf(set(kind, 7, size));
        return u.reduce((a, x, i) => a + Math.hypot(x, v[i]), 0) / u.length;
      };
      const [full, half] = [mean(128), mean(64)];
      expect(half / full, kind).toBeGreaterThan(0.75);
      expect(half / full, kind).toBeLessThan(1.25);
    }
  });

  it("keeps a wall's light on average: the slopes sum to nothing and the cavity averages 1, never under its floor", () => {
    for (const kind of CANARIES) {
      const tune = SURFACE_RELIEF.kinds[kind]!;
      for (const seed of SEEDS) {
        const s = set(kind, seed);
        const { u, v } = slopesOf(s);
        const mean = (f: Float32Array): number => f.reduce((a, x) => a + x, 0) / f.length;
        expect(Math.abs(mean(u)), `${kind} u`).toBeLessThan(s.scale * 0.01 + 0.002);
        expect(Math.abs(mean(v)), `${kind} v`).toBeLessThan(s.scale * 0.01 + 0.002);
        const cav = Array.from({ length: s.data.length / 4 }, (_, i) => s.data[i * 4 + 2] / 128);
        expect(Math.abs(cav.reduce((a, x) => a + x, 0) / cav.length - 1), kind).toBeLessThan(0.01);
        expect(Math.min(...cav), kind).toBeGreaterThanOrEqual(tune.floor - 0.01);
        expect(Math.min(...cav), kind).toBeLessThan(0.99); // (there are hollows)
      }
    }
  });

  it("reads cobbles' joints as low and their crowns as high, where the colour draws them", () => {
    const colour = generateTexture('cobble', 3, false);
    const h = formField('cobble', 3)!;
    const lum = (i: number): number => colour[i * 4] + colour[i * 4 + 1] + colour[i * 4 + 2];
    const order = [...h.keys()].sort((a, b) => h[a] - h[b]);
    const tenth = Math.floor(order.length / 10);
    const avg = (ids: number[]): number => ids.reduce((a, i) => a + lum(i), 0) / ids.length;
    expect(avg(order.slice(0, tenth))).toBeLessThan(avg(order.slice(-tenth)) * 0.8); // the lowest tenth is the dark joints and earth
  });

  it('takes the painted light out of a PS1 pattern: its joints lean less after than before', () => {
    const lean = (f: Float32Array): number => {
      const sorted = Float32Array.from(f).sort();
      const joint = sorted[Math.floor(sorted.length * 0.2)];
      let [sum, count] = [0, 0];
      for (let y = 0; y < PSX_SIZE; y++) {
        for (let x = 0; x < PSX_SIZE; x++) {
          if (f[y * PSX_SIZE + x] > joint) continue;
          sum += f[((y + 1) % PSX_SIZE) * PSX_SIZE + x] - f[((y + PSX_SIZE - 1) % PSX_SIZE) * PSX_SIZE + x];
          count++;
        }
      }
      return Math.abs(sum / count);
    };
    const raw = Float32Array.from(psxPattern('stone'), (v) => v / 100);
    const { height, k } = unpaint(raw, PSX_SIZE);
    expect(Math.abs(k[1])).toBeGreaterThan(0.01); // (there was a lean to take)
    expect(lean(height)).toBeLessThan(lean(raw) * 0.5);
    expect(patternForm('stone').height.length).toBe(PSX_SIZE * PSX_SIZE);
  });

  it('is quick to make: a set in well under the time its colour takes', () => {
    for (const kind of CANARIES) {
      set(kind, 1);
      const ms = Math.min(...[2, 3, 4].map((seed) => set(kind, seed).ms));
      expect(ms, kind).toBeLessThan(60);
    }
  });
});
