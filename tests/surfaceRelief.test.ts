/**
 * 2026-12-20, surface relief (docs/SURFACE_MAPS.md): the sets made beside every kind's colour (render/reliefMaps.ts) wrap about their
 * tile's edges, are the same every time, mean the same slope at any texture size, keep a wall's light on average, and read the form,
 * not the paint.
 */
import { describe, expect, it } from 'vitest';
import { SURFACE_RELIEF } from '../src/data/surfaceRelief';
import { formField, hasForm, patternForm, unpaint } from '../src/render/reliefForm';
import { deriveRelief, reliefSet, slopesOf, type ReliefSet } from '../src/render/reliefMaps';
import { generateTexture, psxPattern, texelsOf, TEXTURE_KINDS, TEXTURE_SIZE, type TextureKind } from '../src/render/textures';
import { PSX_SIZE } from '../src/data/psxDetail';

const KINDS = Object.keys(SURFACE_RELIEF.kinds) as TextureKind[];
const NONE: TextureKind[] = ['hide', 'water', 'cloth']; // a horse's coat, the water's surface, a figure's cloth: not this work's
const SEEDS = [1, 7, 42];
const set = (kind: TextureKind, seed: number, size = TEXTURE_SIZE): ReliefSet => reliefSet(kind, seed, size === TEXTURE_SIZE ? generateTexture(kind, seed) : undefined, size)!;

/** The mean step between neighbours along x across each column boundary inside the tile (the largest of them), and across its wrap. */
function steps(field: Float32Array, n: number): { inside: number; seam: number } {
  let inside = 0;
  for (let x = 1; x < n; x++) {
    let sum = 0;
    for (let y = 0; y < n; y++) sum += Math.abs(field[y * n + x] - field[y * n + x - 1]);
    inside = Math.max(inside, sum / n);
  }
  let seam = 0;
  for (let y = 0; y < n; y++) seam += Math.abs(field[y * n] - field[y * n + n - 1]);
  return { inside, seam: seam / n };
}

const transpose = (f: Float32Array, n: number): Float32Array => f.map((_, i) => f[(i % n) * n + Math.floor(i / n)]);

describe('surface relief sets (2026-12-20)', () => {
  it('every kind has a set but hide, water and cloth, and every kind with a set has a form to read', () => {
    expect([...KINDS, ...NONE].sort()).toEqual([...TEXTURE_KINDS].sort());
    for (const kind of NONE) expect(reliefSet(kind, 1), kind).toBeNull();
    for (const kind of KINDS) expect(hasForm(kind), kind).toBe(true);
  });

  it('is the same every time it is made', () => {
    for (const kind of KINDS) expect(set(kind, 7).data, kind).toEqual(set(kind, 7).data);
  });

  it('runs on across the tile edges: the form steps no more across the wrap than across any line inside (a joint may fall on it)', () => {
    for (const kind of KINDS) {
      for (const seed of SEEDS) {
        const h = formField(kind, seed)!;
        for (const [axis, g] of [['across', h], ['down', transpose(h, TEXTURE_SIZE)]] as const) {
          const s = steps(g, TEXTURE_SIZE);
          expect(s.seam, `${kind} ${seed} ${axis}`).toBeLessThanOrEqual(s.inside * 1.1 + 1e-3);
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
    for (const kind of KINDS) {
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
    for (const kind of KINDS) {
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

  it('reads joints as low and faces as high, where the colour draws its joints dark', () => {
    for (const kind of ['cobble', 'shingle', 'tile', 'gravel', 'slab'] as TextureKind[]) { // (brick's mortar is drawn pale)
      const colour = generateTexture(kind, 3, false);
      const h = formField(kind, 3)!;
      const fine = texelsOf(kind) / TEXTURE_SIZE; // (2026-12-23: a ground is painted at twice the form's texels)
      const at = (x: number, y: number): number => (y * TEXTURE_SIZE * fine + x) * 4;
      const lum = (i: number): number => {
        const k = at((i % TEXTURE_SIZE) * fine, Math.floor(i / TEXTURE_SIZE) * fine);
        return colour[k] + colour[k + 1] + colour[k + 2];
      };
      const order = [...h.keys()].sort((a, b) => h[a] - h[b]);
      const tenth = Math.floor(order.length / 10);
      const avg = (ids: number[]): number => ids.reduce((a, i) => a + lum(i), 0) / ids.length;
      expect(avg(order.slice(0, tenth)), kind).toBeLessThan(avg(order.slice(-tenth)) * 0.85); // the lowest tenth is the dark joints
    }
  });

  it("lays mud's standing water level: no slope where the colour shows it", () => {
    for (const seed of SEEDS) {
      const s = set('mud', seed);
      const { u, v } = slopesOf(s);
      const h = formField('mud', seed)!;
      const counts = new Map<number, number>();
      for (const x of h) counts.set(x, (counts.get(x) ?? 0) + 1);
      const sheet = [...counts].sort((a, b) => b[1] - a[1])[0][0]; // the water's level: the one height the form holds over a whole sheet
      const level = [...h.keys()].filter((i) => h[i] === sheet);
      expect(level.length, `${seed}`).toBeGreaterThan(200); // (there is standing water)
      const inside = level.filter((i) => [1, -1, TEXTURE_SIZE, -TEXTURE_SIZE].every((d) => h[(i + d + h.length) % h.length] === sheet));
      const steep = inside.reduce((m, i) => Math.max(m, Math.hypot(u[i], v[i])), 0);
      expect(steep, `${seed}`).toBeLessThan(s.scale * 0.6); // only the blur's reach from its bank tilts it
    }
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

  // timed against the colour on the same machine, not in milliseconds: a CI runner under the audit's load is slower than any bound set here
  // (2026-12-21: tile's 47 ms here was 69 there). A set takes 0.6–2.2 times its colour (the PS1 kinds the most: their colour is quick).
  it('is quick to make: a set in no more than three times the time its colour takes', () => {
    const colourMs = (kind: TextureKind, seed: number): number => {
      const start = performance.now();
      generateTexture(kind, seed);
      return performance.now() - start;
    };
    for (const kind of KINDS) {
      set(kind, 1);
      const ms = Math.min(...[2, 3, 4].map((seed) => set(kind, seed).ms));
      const colour = Math.min(...[2, 3, 4].map((seed) => colourMs(kind, seed)));
      expect(ms, kind).toBeLessThan(3 * colour + 8); // (a few milliseconds over, for the kinds whose colour is quickest)
    }
  });
});
