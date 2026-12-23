import { describe, expect, it } from 'vitest';
import { SURFACE_RELIEF } from '../src/data/surfaceRelief';
import { reliefSet } from '../src/render/reliefMaps';
import { generateTexture, type TextureKind } from '../src/render/textures';

/**
 * 2026-12-23 (asked: that the relief be applied right to every new texture): what is drawn sunk is sunk where it is drawn. The edges of a texture's
 * colour and those of its relief are laid over one another at every offset of up to four texels: none fits better than none at all.
 */
const n = 128;
const wrap = (a: number): number => (a + n) % n;
function edges(a: Float32Array): Float32Array {
  const out = new Float32Array(n * n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) out[y * n + x] = Math.hypot(a[y * n + wrap(x + 1)] - a[y * n + wrap(x - 1)], a[wrap(y + 1) * n + x] - a[wrap(y - 1) * n + x]);
  const mean = out.reduce((s, v) => s + v, 0) / out.length;
  return out.map((v) => v - mean);
}
function fits(a: Float32Array, b: Float32Array, dx: number, dy: number): number {
  let [s, sa, sb] = [0, 0, 0];
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const [p, q] = [a[y * n + x], b[wrap(y + dy) * n + wrap(x + dx)]];
      s += p * q;
      sa += p * p;
      sb += q * q;
    }
  }
  return s / Math.sqrt(sa * sb || 1);
}

describe('a texture and its relief', () => {
  it.each(Object.keys(SURFACE_RELIEF.kinds) as TextureKind[])('%s is sunk where it is drawn sunk', (kind) => {
    const px = generateTexture(kind, 8);
    const f = Math.sqrt(px.length / 4) / n;
    const light = new Float32Array(n * n);
    for (let y = 0; y < n * f; y++) for (let x = 0; x < n * f; x++) { const i = (y * n * f + x) * 4; light[Math.floor(y / f) * n + Math.floor(x / f)] += (px[i] + 2 * px[i + 1] + px[i + 2]) / 4; }
    const form = reliefSet(kind, 8, px)!.data;
    const [a, b] = [edges(light), edges(Float32Array.from({ length: n * n }, (_, i) => form[i * 4 + 3]))];
    const here = fits(a, b, 0, 0);
    expect(here).toBeGreaterThan(0.1);
    for (let dy = -4; dy <= 4; dy += 1) for (let dx = -4; dx <= 4; dx += 1) expect(fits(a, b, dx, dy), `${dx}, ${dy}`).toBeLessThanOrEqual(here + 1e-6);
  });
});
