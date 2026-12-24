/**
 * Procedural offscreen-baked tileable textures for the vitals reliquary:
 * organic fluid caustics, tarnished corrosion/arterial decay mottle, exhausted smoky frost,
 * and subtle antique-brass micro-grain. Baked once per session via periodic fBm so horizontal
 * animations tile seamlessly with zero seam pops and zero per-frame canvas work.
 */

import { fbm } from '../core/noise';

export interface VitalsTextures {
  readonly fluid: string;
  readonly corrosion: string;
  readonly frost: string;
  readonly patina: string;
}

const smooth = (a: number, b: number, x: number): number => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function bake(
  w: number,
  h: number,
  paint: (u: number, v: number, x: number, y: number) => readonly [number, number, number, number],
): string {
  if (typeof document === 'undefined') return '';
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext?.('2d');
  if (!ctx) return '';
  const img = ctx.createImageData(w, h);
  const d = img.data;
  for (let y = 0; y < h; y++) {
    const v = y / h;
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const [r, g, b, a] = paint(u, v, x, y);
      const i = (y * w + x) * 4;
      d[i] = r;
      d[i + 1] = g;
      d[i + 2] = b;
      d[i + 3] = Math.max(0, Math.min(255, Math.round(a * 255)));
    }
  }
  ctx.putImageData(img, 0, 0);
  try {
    return c.toDataURL('image/png');
  } catch {
    return '';
  }
}

let cached: VitalsTextures | null = null;

/** Returns cached procedural data-URI textures (empty strings in non-canvas environments). */
export function vitalsTextures(): VitalsTextures {
  if (cached) return cached;

  // 1. Domain-warped organic fluid caustics & suspended alchemical wisps (tiles seamlessly in X)
  const fluid = bake(128, 24, (u, v) => {
    const px = 6;
    const py = 2;
    const wx = fbm(u * px, v * py, 17, 3, px, py);
    const wy = fbm(u * px + 3.1, v * py + 1.7, 31, 3, px, py);
    const n = fbm(u * px + (wx - 0.5) * 1.4, v * py + (wy - 0.5) * 0.9, 53, 4, px, py);
    const ridge = 1 - Math.abs(n * 2 - 1);
    const wisp = smooth(0.56, 0.94, ridge);
    const shade = smooth(0.42, 0.14, n);
    if (wisp > shade) return [255, 246, 228, wisp * 0.44];
    return [12, 6, 14, shade * 0.42];
  });

  // 2. Organic corrosion, dried patina & creeping capillary mottle for wounded/fractured vials
  const corrosion = bake(144, 24, (u, v) => {
    const px = 8;
    const py = 2;
    const warp = fbm(u * px, v * py, 71, 3, px, py);
    const base = fbm(u * px + (warp - 0.5) * 1.6, v * py + (warp - 0.5) * 0.7, 97, 4, px, py);
    const pit = fbm(u * 16, v * 4, 131, 3, 16, 4);
    const edgeWeight = 0.45 + 0.55 * Math.pow(Math.abs(v - 0.5) * 2, 1.35);
    const blotch = smooth(0.46, 0.82, base) * edgeWeight;
    const fleck = smooth(0.68, 0.9, pit);
    const dark = Math.min(1, blotch * 0.85 + fleck * 0.45);
    return [24, 10, 18, dark * 0.72];
  });

  // 3. Fine smoky condensation / ash grain for exhausted stamina troughs
  const frost = bake(128, 20, (u, v) => {
    const n = fbm(u * 10, v * 3, 163, 4, 10, 3);
    const grain = fbm(u * 24, v * 6, 199, 2, 24, 6);
    const haze = smooth(0.36, 0.84, n * 0.75 + grain * 0.25);
    const rim = 0.55 + 0.45 * Math.abs(v - 0.5) * 2;
    return [205, 198, 178, haze * rim * 0.26];
  });

  // 4. Smooth brushed antique-brass metallic sheen for sculpted bezels
  const patina = bake(96, 16, (u, v) => {
    const brush = fbm(u * 3, v * 10, 227, 3, 3, 10);
    const fine = fbm(u * 12, v * 4, 251, 2, 12, 4);
    const shift = brush * 0.72 + fine * 0.28 - 0.5;
    if (shift < -0.08) return [42, 31, 14, Math.min(0.24, (-shift - 0.08) * 0.65)];
    if (shift > 0.08) return [255, 242, 206, Math.min(0.28, (shift - 0.08) * 0.78)];
    return [0, 0, 0, 0];
  });

  cached = { fluid, corrosion, frost, patina };
  return cached;
}
