/**
 * A quill on a page (2026-12-27): strokes as a broad nib makes them, wide or thin by the way they go, laid on a sheet of their own; and then that ink soaked into the paper under it, darkest along its edges,
 * brown where the pen ran dry, and with a rusty breath about it, as iron gall ink has after some centuries. Render only.
 */

import { createRng } from '../../core/rng';

export type P2 = readonly [x: number, y: number];

const NIB = { turned: -0.62, thin: 0.36 }; // how it is held, radians from the line; and what is left of its breadth where it goes the way it is turned
const [GALL, PALE, RED] = [[24, 16, 12], [92, 56, 28], [118, 27, 16]] as const; // ink that lies thick, ink that hardly lies, and what a scribe picks out
const EDGE = 3; // pixels: how far in from its rim ink dries darker

/** A curve through all of its points. */
export function curved(points: readonly P2[], each = 8): P2[] {
  if (points.length < 3) return [...points];
  const at = (i: number): P2 => points[Math.min(points.length - 1, Math.max(0, i))];
  const out: P2[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < each; k++) {
      const t = k / each;
      const on = (j: 0 | 1): number => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3);
      out.push([on(0), on(1)]);
    }
  }
  out.push(at(points.length - 1));
  return out;
}

export interface Quill {
  /** A stroke through `way`, `wide` pixels at its broadest; `press`: how hard, from its beginning (0) to its end (1). */
  stroke(way: readonly P2[], wide: number, press?: (k: number) => number): void;
  /** A stroke as wide whichever way it goes: what a ruler, a pair of compasses or a reed makes. */
  line(way: readonly P2[], wide: number, press?: (k: number) => number): void;
  dot(x: number, y: number, r: number): void;
  /** All that lies within `rim`. */
  fill(rim: readonly P2[]): void;
  /** How much ink there is in it, 1 when it has just been dipped; and whether that is the red. */
  dip(wet: number, red?: boolean): void;
  /** What was drawn soaks into the page. */
  soak(into: CanvasRenderingContext2D): void;
}

/** A pen for a page of `w` by `h` pixels. */
export function quill(w: number, h: number, seed: number): Quill {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [w, h];
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  const rng = createRng(seed);
  const grain = Float32Array.from({ length: 65536 }, rng);
  /** Smooth noise about .5, one bump to a step. */
  const noise = (x: number, y: number): number => {
    const [i, j] = [Math.floor(x), Math.floor(y)];
    const [u, v] = [x - i, y - j];
    const g = (a: number, b: number): number => grain[((b & 255) << 8) | (a & 255)];
    const [s, t] = [u * u * (3 - 2 * u), v * v * (3 - 2 * v)];
    return (g(i, j) * (1 - s) + g(i + 1, j) * s) * (1 - t) + (g(i, j + 1) * (1 - s) + g(i + 1, j + 1) * s) * t;
  };
  ctx.lineCap = ctx.lineJoin = 'round';
  let ink = 'rgb(255,0,0)'; // (the red channel keeps how wet it was, the green whether it was the red ink)

  const drawn = (way: readonly P2[], breadth: (dx: number, dy: number) => number, press: (k: number) => number): void => {
    if (way.length < 2) return;
    ctx.strokeStyle = ink;
    const [lean, shake] = [rng() * 40, rng() * 40];
    /** A hand is never quite steady. */
    const off = (p: P2, i: number): P2 => [p[0] + (noise(i * 0.31 + shake, lean) - 0.5) * 1.5, p[1] + (noise(lean, i * 0.31 + shake) - 0.5) * 1.5];
    let from = off(way[0], 0);
    for (let i = 1; i < way.length; i++) {
      const to = off(way[i], i);
      const k = (i - 0.5) / (way.length - 1);
      const wide = breadth(to[0] - from[0], to[1] - from[1]) * press(k) * (0.9 + 0.2 * noise(i * 0.5 + lean, shake));
      ctx.lineWidth = Math.max(0.7, wide);
      ctx.beginPath();
      ctx.moveTo(from[0], from[1]);
      ctx.lineTo(to[0], to[1]);
      ctx.stroke();
      from = to;
    }
  };
  /** Set down, drawn, and lifted. */
  const written = (k: number): number => 0.62 + 0.38 * Math.min(1, k * 7) * Math.min(1, (1 - k) * 3.4 + 0.12);

  return {
    stroke: (way, wide, press = written) => drawn(way, (dx, dy) => {
      const across = Math.atan2(dy, dx) - NIB.turned;
      return wide * Math.sqrt(Math.sin(across) ** 2 + (NIB.thin * Math.cos(across)) ** 2);
    }, press),
    line: (way, wide, press = () => 1) => drawn(way, () => wide, press),
    dot(x, y, r) {
      ctx.fillStyle = ink;
      ctx.beginPath();
      for (let i = 0; i < 9; i++) ctx.lineTo(x + Math.cos(i * 0.7) * r * (0.86 + 0.28 * rng()), y + Math.sin(i * 0.7) * r * (0.86 + 0.28 * rng()));
      ctx.fill();
    },
    fill(rim) {
      ctx.fillStyle = ink;
      ctx.beginPath();
      for (const [x, y] of rim) ctx.lineTo(x, y);
      ctx.fill();
    },
    dip: (wet, red = false) => void (ink = `rgb(${Math.round(255 * wet)},${red ? 255 : 0},0)`),
    soak(into) {
      const page = ctx.getImageData(0, 0, w, h);
      const { data } = page;
      // how much ink lies about each place: at the rim of a stroke, less than on it
      const about = new Float32Array(w * h);
      const row = new Float32Array(w * h);
      const span = 2 * EDGE + 1;
      for (let y = 0; y < h; y++) {
        let sum = 0;
        for (let x = -EDGE; x < w; x++) {
          if (x + EDGE < w) sum += data[(y * w + x + EDGE) * 4 + 3];
          if (x - EDGE - 1 >= 0) sum -= data[(y * w + x - EDGE - 1) * 4 + 3];
          if (x >= 0) row[y * w + x] = sum / (span * 255);
        }
      }
      for (let x = 0; x < w; x++) {
        let sum = 0;
        for (let y = -EDGE; y < h; y++) {
          if (y + EDGE < h) sum += row[(y + EDGE) * w + x];
          if (y - EDGE - 1 >= 0) sum -= row[(y - EDGE - 1) * w + x];
          if (y >= 0) about[y * w + x] = sum / span;
        }
      }
      for (let i = 0; i < w * h; i++) {
        const lies = data[i * 4 + 3] / 255;
        if (!lies) continue;
        const [x, y] = [i % w, Math.floor(i / w)];
        const [wet, red] = [data[i * 4] / 255, data[i * 4 + 1] / 255];
        const rim = Math.min(1, Math.max(0, 1 - about[i]) * 1.7);
        const mottled = 0.5 * noise(x * 0.017 + y * 0.011, y * 0.017 - x * 0.011) + 0.32 * noise(x * 0.05 - y * 0.034, y * 0.05 + x * 0.034) + 0.18 * noise(x * 0.31 + y * 0.12, y * 0.31 - x * 0.12); // (each turned another way, or their squares would show)
        const fibre = noise(x * 0.5 + y * 0.23, y * 0.2 - x * 0.11) * (1 - wet); // (where the pen runs dry the paper's own grain shows)
        const thick = Math.min(1, Math.max(0.12, 0.74 + 0.36 * rim + 0.62 * (mottled - 0.5) - 0.62 * (1 - wet) - 0.75 * fibre));
        for (let k = 0; k < 3; k++) {
          const gall = PALE[k] + (GALL[k] - PALE[k]) * thick;
          data[i * 4 + k] = gall + (RED[k] - gall) * red;
        }
        data[i * 4 + 3] = 255 * lies * (0.42 + 0.56 * thick);
      }
      ctx.putImageData(page, 0, 0);
      into.save();
      into.globalCompositeOperation = 'multiply';
      into.filter = `blur(${Math.max(2, w / 420)}px)`;
      into.globalAlpha = 0.34;
      into.drawImage(canvas, 0, 0);
      into.filter = 'none';
      into.globalAlpha = 1;
      into.drawImage(canvas, 0, 0);
      into.restore();
    },
  };
}
