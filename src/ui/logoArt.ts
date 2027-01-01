/**
 * The title's wordmark drawn (playtest round 20; logoPlan.ts says when each part takes light). The
 * letters are the period face's capitals, rasterised once at the wordmark's own coarse pixels and
 * cut like stone: a lit lip along their top and left, a dark one along the bottom and right, grain,
 * pits and chipped edges, a shadow thrown down and to the right, a purple halo about each. A small Elder
 * Sign crowns the words (round 38: the flight of treads under them is gone). Each frame is written straight into the pixels.
 * 2026-12-28: it says where in each letter the lights that bring its fire are to go (render/deep/seventy.ts). 2026-12-30: the light that goes by behind it
 * with every beat of what hangs there catches its edges, and it throws a real shadow on that light, so that it is read as easily in front of it.
 */

import { fbm } from '../core/noise';
import { hash2 } from '../core/rng';
import { FELL_SERIF } from './hudKit';
import { LOGO, letterLight, sigilLight } from './logoPlan';

const [W, H] = LOGO.size;
type Rgb = readonly [number, number, number];

const STONE: Rgb = [217, 208, 184]; // the bone of the game's palette
const GLOW: Rgb = [158, 56, 255]; // Cosmic Purple, brightened
const CAUGHT: Rgb = [206, 138, 255]; // the light from behind, where an edge of the stone catches it

interface Px {
  i: number;
  c: Rgb;
}
interface Halo {
  i: number;
  a: number;
}
interface Cut {
  pixels: Px[]; // the stone
  rim: number[]; // its edges
  shadow: number[]; // where it throws its shadow
  halo: Halo[]; // the glow about it
}

/** A box blur of radius `r` over a W×H field, twice: a soft falloff. */
function blur(src: Float32Array, r: number): Float32Array {
  let cur = src;
  for (let pass = 0; pass < 2; pass++) {
    for (const horizontal of [true, false]) {
      const out = new Float32Array(W * H);
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          let sum = 0;
          for (let d = -r; d <= r; d++) {
            const [sx, sy] = horizontal ? [x + d, y] : [x, y + d];
            if (sx >= 0 && sy >= 0 && sx < W && sy < H) sum += cur[sy * W + sx];
          }
          out[y * W + x] = sum / (2 * r + 1);
        }
      }
      cur = out;
    }
  }
  return cur;
}

/** A letter's mask cut into stone: chipped, lit along its top and left, dark along its bottom and right, grained and pitted. */
function carve(mask: Uint8Array, seed: number): Cut {
  const at = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < W && y < H && mask[y * W + x] === 1;
  const rim = (x: number, y: number): boolean => !at(x - 1, y) || !at(x + 1, y) || !at(x, y - 1) || !at(x, y + 1);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (mask[y * W + x] === 1 && rim(x, y) && hash2(x, y, seed) < 0.06) mask[y * W + x] = 2; // chips
  for (let i = 0; i < mask.length; i++) if (mask[i] === 2) mask[i] = 0;
  let [top, bottom]: [number, number] = [H, 0];
  for (let i = 0; i < mask.length; i++) if (mask[i]) [top, bottom] = [Math.min(top, Math.floor(i / W)), Math.max(bottom, Math.floor(i / W))];
  const [pixels, edges, shadow, seen] = [[] as Px[], [] as number[], [] as number[], new Uint8Array(W * H)];
  const field = new Float32Array(W * H);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (!at(x, y)) continue;
      field[y * W + x] = 1;
      if (rim(x, y)) edges.push(y * W + x);
      const grain = 0.72 + 0.32 * fbm(x * 0.4, y * 0.4, seed, 2);
      const [lit, dark] = [!at(x, y - 1) || !at(x - 1, y), !at(x, y + 1) || !at(x + 1, y)];
      const lip = lit && !dark ? 1.28 : dark && !lit ? 0.5 : 1;
      const fall = 1.1 - (0.32 * (y - top)) / Math.max(1, bottom - top); // lighter toward the crown
      const pit = hash2(x * 3, y * 5, seed + 9) < 0.02 ? 0.5 : 1;
      const v = grain * lip * fall * pit * 1.08;
      pixels.push({ i: y * W + x, c: [Math.min(255, STONE[0] * v + (lit ? 8 : 0)), Math.min(255, STONE[1] * v), Math.min(255, STONE[2] * v * (dark ? 1.08 : 1))] });
      for (const s of [2, 3]) {
        const j = (y + s) * W + x + s;
        if (y + s < H && x + s < W && !at(x + s, y + s) && !seen[j]) {
          seen[j] = 1;
          shadow.push(j);
        }
      }
    }
  }
  const soft = blur(field, 2);
  const halo: Halo[] = [];
  for (let i = 0; i < soft.length; i++) if (soft[i] > 0.03 && !at(i % W, Math.floor(i / W))) halo.push({ i, a: Math.min(1, soft[i] * 1.6) });
  return { pixels, rim: edges, shadow, halo };
}

/** The wordmark's letters, word by word: each rasterised alone at its place and carved. */
function letters(): Cut[][] {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [W, H];
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  return LOGO.words.map((word, w) => {
    ctx.font = `bold ${word.size}px ${FELL_SERIF}`;
    ctx.textBaseline = 'alphabetic';
    const widths = [...word.text].map((c) => ctx.measureText(c).width);
    let x = (W - (widths.reduce((a, b) => a + b, 0) + word.track * (word.text.length - 1))) / 2;
    return [...word.text].map((ch, k) => {
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = '#fff';
      ctx.fillText(ch, x, word.baseline);
      x += widths[k] + word.track;
      const data = ctx.getImageData(0, 0, W, H).data;
      const mask = new Uint8Array(W * H);
      for (let i = 0; i < mask.length; i++) mask[i] = data[i * 4 + 3] > 112 ? 1 : 0;
      return carve(mask, 40 + w * 17 + k * 5);
    });
  });
}

/** The Elder Sign above the words: a stem with two pairs of branches and a twig at its crown, its core and its glow. */
function sigil(): { core: number[]; halo: Halo[] } {
  const field = new Float32Array(W * H);
  const core = new Set<number>();
  const [cx, cy] = [W / 2, LOGO.sigil.y];
  const line = (x0: number, y0: number, angle: number, len: number): void => {
    for (let s = 0; s <= len; s += 0.25) {
      const [x, y] = [Math.round(x0 + Math.sin(angle) * s), Math.round(y0 - Math.cos(angle) * s)];
      if (x < 0 || y < 0 || x >= W || y >= H) continue;
      core.add(y * W + x);
      field[y * W + x] = 1;
    }
  };
  line(cx, cy + 7, 0, 14);
  line(cx, cy - 1, 0.65, 6);
  line(cx, cy - 1, -0.65, 6);
  line(cx, cy + 3, 0.8, 5);
  line(cx, cy + 3, -0.8, 5);
  const soft = blur(field, 2);
  const halo: Halo[] = [];
  for (let i = 0; i < soft.length; i++) if (soft[i] > 0.03 && !core.has(i)) halo.push({ i, a: Math.min(1, soft[i] * 2.2) });
  return { core: [...core], halo };
}

/** `n` places in a letter, each as far as can be from those before it: the lights spread over the whole of it, whatever its shape. */
function spread(pixels: readonly Px[], n: number): (readonly [number, number])[] {
  const at = pixels.map(({ i }) => [i % W, Math.floor(i / W)] as const);
  const out = [at[Math.floor(at.length / 2)]];
  const near = at.map(([x, y]) => (x - out[0][0]) ** 2 + (y - out[0][1]) ** 2);
  while (out.length < n) {
    const next = at[near.indexOf(Math.max(...near))];
    out.push(next);
    at.forEach(([x, y], i) => (near[i] = Math.min(near[i], (x - next[0]) ** 2 + (y - next[1]) ** 2)));
  }
  return out;
}

export interface LogoArt {
  /** `n` places spread over letter `k` of word `w`, in the picture's pixels. */
  spots(w: 0 | 1, k: number, n: number): (readonly [number, number])[];
  /** Writes the frame at `t` seconds into RGBA pixels (W × H). `behind`: how much light there is just now behind letter `k` of word `w` (0..1), where it stands in front of one. */
  paint(data: Uint8ClampedArray, t: number, behind?: (w: 0 | 1, k: number) => number): void;
}

export function buildLogoArt(): LogoArt {
  const words = letters();
  const crown = sigil();
  const acc = new Float32Array(W * H * 3);
  const shade = new Float32Array(W * H); // what it keeps of the light behind it
  const set = (i: number, c: Rgb, k: number): void => void ((acc[i * 3] = c[0] * k), (acc[i * 3 + 1] = c[1] * k), (acc[i * 3 + 2] = c[2] * k));
  const add = (i: number, c: Rgb, k: number): void => void ((acc[i * 3] += c[0] * k), (acc[i * 3 + 1] += c[1] * k), (acc[i * 3 + 2] += c[2] * k));
  const dim = (i: number, k: number): void => void ((acc[i * 3] *= k), (acc[i * 3 + 1] *= k), (acc[i * 3 + 2] *= k));
  const cx = W / 2;
  const ambient: Halo[] = []; // the glow behind the words
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const edge = Math.min(x, W - 1 - x, y, H - 1 - y); // the glow dies before the picture's edge, which must not show as a box
      const a = Math.exp(-(((x - cx) / 66) ** 2 + ((y - 44) / 30) ** 2)) * Math.min(1, edge / 40) ** 2;
      if (a > 0.02) ambient.push({ i: y * W + x, a });
    }
  }

  return {
    spots: (w, k, n) => spread(words[w][k].pixels, n),
    paint(data, t, behind) {
      acc.fill(0);
      shade.fill(0);
      const lights = words.map((word, w) => word.map((_, k) => letterLight(w as 0 | 1, k, t)));
      const caught = lights.flat().reduce((sum, L) => sum + Math.min(1, L), 0) / lights.flat().length; // the glow behind the words rises as the letters catch, one by one
      const middle = behind?.(0, 3) ?? 0;
      for (const a of ambient) add(a.i, GLOW, a.a * 0.16 * caught * (1 + 1.2 * middle));
      words.forEach((word, w) =>
        word.forEach((cut, k) => {
          const L = lights[w][k];
          if (L <= 0) return;
          const B = behind?.(w as 0 | 1, k) ?? 0;
          for (const h of cut.halo) {
            add(h.i, GLOW, h.a * (0.55 + 0.6 * B) * Math.min(1, L));
            if (behind) shade[h.i] = Math.max(shade[h.i], Math.min(0.6, h.a) * Math.min(1, L));
          }
          for (const s of cut.shadow) {
            dim(s, 1 - 0.7 * Math.min(1, L));
            if (behind) shade[s] = Math.max(shade[s], 0.72 * Math.min(1, L));
          }
          for (const p of cut.pixels) set(p.i, p.c, Math.min(1.7, L));
          if (B > 0.03) for (const e of cut.rim) add(e, CAUGHT, 0.75 * B);
        }),
      );
      const seal = sigilLight(t);
      if (seal > 0) {
        for (const h of crown.halo) add(h.i, GLOW, h.a * 0.9 * Math.min(1, seal));
        for (const i of crown.core) set(i, STONE, Math.min(1.5, seal * 1.1));
      }
      const flicker = 0.97 + 0.03 * hash2(Math.floor(t * 12), 5, 3);
      for (let i = 0; i < W * H; i++) {
        const [r, g, b] = [Math.min(255, acc[i * 3] * flicker), Math.min(255, acc[i * 3 + 1] * flicker), Math.min(255, acc[i * 3 + 2] * flicker)];
        const alpha = Math.min(255, Math.max(Math.max(r, g, b) * 1.4, shade[i] * 255)); // black is clear: the canvas is no box on the dark (round 38)
        const lift = alpha > 0 ? 255 / alpha : 0; // straight colour, so that over black it is the colour it was
        data[i * 4] = Math.min(255, r * lift);
        data[i * 4 + 1] = Math.min(255, g * lift);
        data[i * 4 + 2] = Math.min(255, b * lift);
        data[i * 4 + 3] = alpha;
      }
    },
  };
}
