/**
 * A small renderer in plain numbers, for looking at how a body moves (tools/motion_strips.mjs): its skin lit from over the lens's shoulder, the
 * ground a metre's grid that stays where it is as the body goes over it, and its shadow straight under it, so that a foot that slides or
 * hangs over the floor is seen to. No browser and no graphics card.
 */

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]; // (a veil is dithered as the game's: shaders/formRibbon.ts)
const SKY = [44, 49, 56];
const GROUND = [58, 63, 70];
const LINE = [84, 92, 102];
const FLOOR_FAR = 60; // metres from the lens at which the grid is gone
const BURIED = -0.04; // metres: what is lower is under the ground, and not seen

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (v) => {
  const l = Math.hypot(...v) || 1;
  return v.map((x) => x / l);
};

/** A lens at `eye` that looks at `at`: `span` metres across a picture without perspective, or `fov` degrees down one with it. */
export function lensOf(eye, at, { span, fov }) {
  const ahead = unit(at.map((v, i) => v - eye[i]));
  const right = unit(cross(ahead, [0, 1, 0]));
  return { eye, ahead, right, up: cross(right, ahead), half: span ? span / 2 : Math.tan((fov * Math.PI) / 360), flat: !!span };
}

/** A picture `w` by `h` of `layers` (each `{ lod, page, veil }`, `points[i]` its vertices as posed, from the place on the ground its body stands on), its colours three bytes a pixel. */
export function paint(w, h, lens, layers, points, ground) {
  const rgb = new Uint8Array(w * h * 3);
  const depth = new Float32Array(w * h).fill(Infinity);
  const under = new Uint8Array(w * h);
  const { eye, ahead, right, up, half, flat } = lens;
  const k = h / 2 / half;
  const onto = (pos, level) => { // where each vertex is in the picture, and how far off; `level`: laid flat on the floor
    const n = pos.length / 3;
    const out = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const [x, y, z] = [pos[i * 3] - eye[0], (level ? 0 : pos[i * 3 + 1]) - eye[1], pos[i * 3 + 2] - eye[2]];
      const d = x * ahead[0] + y * ahead[1] + z * ahead[2];
      const s = flat ? k : d > 0.05 ? k / d : NaN; // (what is behind the lens is not drawn)
      out[i * 3] = w / 2 + (x * right[0] + z * right[2]) * s;
      out[i * 3 + 1] = h / 2 - (x * up[0] + y * up[1] + z * up[2]) * s;
      out[i * 3 + 2] = d;
    }
    return out;
  };
  /** Each pixel of a triangle: `put(o, a, b, c)`, its place in the picture and the shares of the three corners there. */
  const fill = (s, i0, i1, i2, put) => {
    const [ax, ay, bx, by, cx, cy] = [s[i0 * 3], s[i0 * 3 + 1], s[i1 * 3], s[i1 * 3 + 1], s[i2 * 3], s[i2 * 3 + 1]];
    const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    if (!(Math.abs(area) > 1e-9)) return; // (nothing of it, or behind the lens)
    const [x0, x1] = [Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5)), Math.min(w - 1, Math.floor(Math.max(ax, bx, cx) - 0.5))];
    const [y0, y1] = [Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5)), Math.min(h - 1, Math.floor(Math.max(ay, by, cy) - 0.5))];
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const [px, py] = [x + 0.5, y + 0.5];
        const a = ((bx - px) * (cy - py) - (by - py) * (cx - px)) / area;
        const b = ((cx - px) * (ay - py) - (cy - py) * (ax - px)) / area;
        const c = 1 - a - b;
        if (a >= 0 && b >= 0 && c >= 0) put(y * w + x, a, b, c, x, y);
      }
    }
  };

  const sun = unit([0, 1, 2].map((i) => 0.9 * (i === 1 ? 1 : 0) - 0.55 * right[i] - 0.75 * ahead[i]));
  layers.forEach(({ lod, page, veil }, l) => {
    const pos = points[l];
    const s = onto(pos, false);
    const { index, uv, ao } = lod;
    const { rgba, size } = page;
    for (let t = 0; t < index.length; t += 3) {
      const [i0, i1, i2] = [index[t], index[t + 1], index[t + 2]];
      const [p0, p1, p2] = [i0 * 3, i1 * 3, i2 * 3];
      const [ux, uy, uz] = [pos[p1] - pos[p0], pos[p1 + 1] - pos[p0 + 1], pos[p1 + 2] - pos[p0 + 2]];
      const [vx, vy, vz] = [pos[p2] - pos[p0], pos[p2 + 1] - pos[p0 + 1], pos[p2 + 2] - pos[p0 + 2]];
      let [nx, ny, nz] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
      const len = Math.hypot(nx, ny, nz);
      if (len < 1e-12) continue;
      const toward = flat ? -(nx * ahead[0] + ny * ahead[1] + nz * ahead[2]) : nx * (eye[0] - pos[p0]) + ny * (eye[1] - pos[p0 + 1]) + nz * (eye[2] - pos[p0 + 2]);
      if (toward < 0 && !veil) continue; // (the game draws a skin's outer face alone, and a veil's both)
      const side = (toward < 0 ? -1 : 1) / len;
      nx *= side; ny *= side; nz *= side;
      const light = (0.42 + 0.2 * ny + 0.85 * Math.max(0, nx * sun[0] + ny * sun[1] + nz * sun[2])) * (0.45 + (0.55 * (ao[i0] + ao[i1] + ao[i2])) / 765);
      fill(s, i0, i1, i2, (o, a, b, c, x, y) => {
        const d = a * s[p0 + 2] + b * s[p1 + 2] + c * s[p2 + 2];
        if (d >= depth[o] || a * pos[p0 + 1] + b * pos[p1 + 1] + c * pos[p2 + 1] < BURIED) return;
        if (veil) {
          const [keep, along] = [a * veil[p0] + b * veil[p1] + c * veil[p2], a * veil[p0 + 1] + b * veil[p1 + 1] + c * veil[p2 + 1]];
          if (keep * (1 - 0.6 * Math.max(0, (along - 0.62) / 0.38)) < (BAYER[(x & 3) + ((y & 3) << 2)] + 0.5) / 16) return;
        }
        depth[o] = d;
        const u = Math.min(size - 1, (((a * uv[i0 * 2] + b * uv[i1 * 2] + c * uv[i2 * 2]) / 65536) * size) | 0);
        const v = Math.min(size - 1, (((a * uv[i0 * 2 + 1] + b * uv[i1 * 2 + 1] + c * uv[i2 * 2 + 1]) / 65536) * size) | 0);
        const at = (v * size + u) * 4;
        const lit = Math.max(light, veil ? 0.9 : (1.1 * rgba[at + 3]) / 255); // (a texel that is lit of itself)
        for (let ch = 0; ch < 3; ch++) rgb[o * 3 + ch] = Math.min(255, 255 * (rgba[at + ch] / 255) ** 0.72 * lit * 1.12);
      });
    }
    const shade = onto(pos, true);
    if (!veil) for (let t = 0; t < index.length; t += 3) fill(shade, index[t], index[t + 1], index[t + 2], (o) => { under[o] = 1; });
  });

  const cell = flat ? Math.max(1, Math.round(half / 2.5)) : 1; // metres between two lines of the ground
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const o = y * w + x;
      if (depth[o] < Infinity) continue;
      const [a, b] = [(x + 0.5 - w / 2) / k, (h / 2 - y - 0.5) / k];
      const from = flat ? [0, 1, 2].map((i) => eye[i] + right[i] * a + up[i] * b) : eye;
      const way = flat ? ahead : [0, 1, 2].map((i) => ahead[i] + right[i] * a + up[i] * b);
      const d = way[1] < -1e-4 ? -from[1] / way[1] : Infinity;
      let colour = SKY;
      if (d > 0 && d < FLOOR_FAR * (flat ? 1e3 : 1)) {
        const [gx, gz] = [ground.x + from[0] + way[0] * d, ground.z + from[2] + way[2] * d];
        const near = (g) => Math.abs(g / cell - Math.round(g / cell)) * cell;
        const wide = Math.max(0.012 * cell, (flat ? 0.6 : 0.6 * d) / k);
        colour = near(gx) < wide || near(gz) < wide / Math.max(0.15, flat ? Math.abs(ahead[1]) : Math.abs(way[1])) ? LINE : GROUND;
      }
      const dim = under[o] ? 0.45 : 1;
      for (let ch = 0; ch < 3; ch++) rgb[o * 3 + ch] = colour[ch] * dim;
    }
  }
  return { w, h, rgb };
}

/** A picture at half its size, each pixel the mean of four: drawn twice as large, its edges are smooth so. */
export function halved({ w, h, rgb }) {
  const [W, H] = [w >> 1, h >> 1];
  const out = new Uint8Array(W * H * 3);
  for (let i = 0; i < out.length; i++) {
    const [c, x, y] = [i % 3, ((i / 3) | 0) % W, (i / 3 / W) | 0];
    const o = (2 * y * w + 2 * x) * 3 + c;
    out[i] = (rgb[o] + rgb[o + 3] + rgb[o + w * 3] + rgb[o + w * 3 + 3]) >> 2;
  }
  return { w: W, h: H, rgb: out };
}

/** A picture `n` times as large, its pixels kept whole. */
export function enlarged({ w, h, rgb }, n) {
  if (n === 1) return { w, h, rgb };
  const W = w * n;
  const out = new Uint8Array(W * h * n * 3);
  for (let i = 0; i < out.length; i++) {
    const [c, x, y] = [i % 3, ((i / 3) | 0) % W, (i / 3 / W) | 0];
    out[i] = rgb[(((y / n) | 0) * w + ((x / n) | 0)) * 3 + c];
  }
  return { w: W, h: h * n, rgb: out };
}
