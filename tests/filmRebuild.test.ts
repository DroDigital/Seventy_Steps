import { describe, expect, it } from 'vitest';
import { FILM_NET } from '../src/data/filmNet';
import { layersOf } from '../src/render/film/filmRebuild';
import { firstLayer, nextLayer, type NetLayer } from '../src/render/shaders/filmRebuild';

const LATE = [-0.0703125, 0.8671875, 0.2265625, -0.0234375];

/** What the shaders do with a picture's light, here: a layer over `w` × `h` pixels, `from` channels to each. */
function through(l: NetLayer, x: Float32Array, w: number, h: number): Float32Array {
  const out = new Float32Array(w * h * l.to);
  const half = (l.wide - 1) / 2;
  const held = (v: number, most: number): number => Math.min(most, Math.max(0, v));
  for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) for (let o = 0; o < l.to; o++) {
    let sum = l.bias[o];
    for (let ky = 0; ky < l.wide; ky++) for (let kx = 0; kx < l.wide; kx++) {
      const at = (held(py + ky - half, h - 1) * w + held(px + kx - half, w - 1)) * l.from;
      for (let i = 0; i < l.from; i++) sum += l.weights[((o * l.from + i) * l.wide + ky) * l.wide + kx] * x[at + i];
    }
    out[(py * w + px) * l.to + o] = sum;
  }
  return out;
}

/** What lies over nothing, and then what lies under it. */
function both(x: Float32Array, to: number): Float32Array {
  const out = new Float32Array(x.length * 2);
  for (let i = 0; i < x.length; i++) {
    const [p, c] = [Math.floor(i / to), i % to];
    out[p * to * 2 + c] = Math.max(0, x[i]);
    out[p * to * 2 + to + c] = Math.max(0, -x[i]);
  }
  return out;
}

/** A picture's light at twice its size: the smooth enlargement, and on it what the network says. */
function finer(x: Float32Array, w: number, h: number): { smooth: Float32Array; made: Float32Array } {
  const layers = layersOf(FILM_NET);
  let y = x;
  layers.forEach((l, i) => (y = through(l, i ? both(y, l.from / 2) : y, w, h)));
  const [smooth, made] = [new Float32Array(w * h * 4), new Float32Array(w * h * 4)];
  for (let oy = 0; oy < h * 2; oy++) for (let ox = 0; ox < w * 2; ox++) {
    const [qx, qy, ix, iy] = [ox & 1, oy & 1, ox >> 1, oy >> 1];
    let sum = 0;
    for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) {
      const [sx, sy] = [Math.min(w - 1, Math.max(0, ix - 2 + qx + b)), Math.min(h - 1, Math.max(0, iy - 2 + qy + a))];
      sum += x[sy * w + sx] * LATE[qy ? a : 3 - a] * LATE[qx ? b : 3 - b];
    }
    smooth[oy * w * 2 + ox] = sum;
    made[oy * w * 2 + ox] = sum + y[(iy * w + ix) * 4 + qx + 2 * qy];
  }
  return { smooth, made };
}

/** How much light falls on each pixel of a picture `size` wide, by a rule of where it is lit (0 to 1 across, up), each looked at in 6 × 6 points. */
function seen(size: number, lit: (x: number, y: number) => number): Float32Array {
  const out = new Float32Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let sum = 0;
    for (let a = 0; a < 6; a++) for (let b = 0; b < 6; b++) sum += lit((x + (b + 0.5) / 6) / size, (y + (a + 0.5) / 6) / size);
    out[y * size + x] = sum / 36;
  }
  return out;
}

const apart = (a: Float32Array, b: Float32Array, size: number): number => {
  let sum = 0;
  let count = 0;
  for (let y = 8; y < size - 8; y++) for (let x = 8; x < size - 8; x++, count++) sum += (a[y * size + x] - b[y * size + x]) ** 2;
  return Math.sqrt(sum / count);
};

describe('the network that makes a film finer', () => {
  it('has all its numbers, and each layer reads what the one before it makes, twice over', () => {
    const layers = layersOf(FILM_NET);
    layers.forEach((l, i) => {
      expect(l.weights.length).toBe(l.from * l.to * l.wide * l.wide);
      expect(l.bias.length).toBe(l.to);
      expect(l.from).toBe(i ? layers[i - 1].to * 2 : 1);
      expect(l.to % 4).toBe(0);
    });
    expect(layers.at(-1)!.to).toBe(4);
    expect(Math.max(...layers.flatMap((l) => Array.from(l.weights, Math.abs)))).toBeGreaterThan(0.05); // (it was taught)
  });

  it('leaves an even picture as it is', () => {
    for (const tone of [0, 0.05, 0.3, 0.8]) {
      const { made } = finer(new Float32Array(24 * 24).fill(tone), 24, 24);
      for (const v of made) expect(Math.abs(v - tone)).toBeLessThan(0.012);
    }
  });

  it('brings a slanted edge and a fine line nearer to what they are than a smooth enlargement does', () => {
    const edge = (x: number, y: number): number => (x + 0.31 * y > 0.63 ? 0.62 : 0.12);
    const bar = (x: number, y: number): number => (Math.abs(x - 0.4 * y - 0.32) < 0.02 ? 0.55 : 0.15);
    for (const lit of [edge, bar]) {
      const { smooth, made } = finer(seen(48, lit), 48, 48);
      const is = seen(96, lit);
      expect(apart(made, is, 96)).toBeLessThan(0.93 * apart(smooth, is, 96));
    }
  });

  it('writes its numbers into its shaders as they are', () => {
    const [first, second] = layersOf(FILM_NET);
    const src = firstLayer(first);
    expect(src.match(/texelFetch/g)!.length).toBe(25);
    expect(src).toContain(first.weights[0].toFixed(4));
    const next = nextLayer(second);
    expect(next.match(/mat4\(/g)!.length).toBe(9 * 2 * 2 * 2);
    expect(next).not.toMatch(/NaN|undefined/);
  });
});
