/**
 * 2026-12-23, what one place alone is built of (pure; render/builtPaint.ts, beside render/textureBuilt.ts's common stock): twenty-eight dungeons and
 * the horrors' places wore nine textures between them, so the Elder Things' city, the Great Race's archives and Kadath were the one block in three
 * tints. Each of these is what its own tale says of its walls or its floor: field stones in old lime under a château, the dark basalt of the Great
 * Race with its curvilinear figures and its floors of "massive octagonal flagstones", the Elder Things' carved bands of pictures and arabesques with
 * their groups of dots, K'n-yan's bands of serpent and key, the onyx of Kadath, masonry the sea has had, black glass, Yuggoth's black stone with its
 * fungus in it, paper in damask, barn boards, marble, a Paris floor of six-sided tiles, a church's encaustic ones, mosaic; the floors that go with
 * the Elder Things', K'n-yan's and the sea's walls (`rosette`, `keyed`, `wrack`); and the grey-green soapstone the Elder Signs are cut from. Which wears which: data/kits.ts, data/dungeonSkins.ts, render/groundFaces.ts. Each tiles and has its form.
 */

import { hash2 } from '../core/rng';
import { bed, at, builtFace, courses, crack, drip, field, grain, lichen, moss, N, nail, owners, piece, set, shade, split, stain, TAU, type Laid } from './builtPaint';
import { about, blade, cells, clamp01, drawsOf, lerp, power, settle, smooth, stone as boulder, texel, type GroundTile } from './groundPaint';
import { mixRgb, scaleRgb, type Rgb } from './palette';

const MOSS: Rgb = [0.2, 0.25, 0.13];
const pick = <T>(list: readonly T[], x: number): T => list[Math.min(list.length - 1, Math.floor(x * list.length))];
/** How deep a line of half-width `w` is cut at `d` from its middle: 1 along it, 0 past its edge. */
const line = (d: number, w: number): number => 1 - smooth(w - 0.7, w + 0.5, Math.abs(d));
/** Cuts `see(x, y)` (0..1, how deep) into the tile over a box of it, `k` how dark its floor is and `deep` how low; proud of it if `deep` is below 0. */
function carve(t: GroundTile, x0: number, y0: number, w: number, h: number, k: number, deep: number, see: (x: number, y: number) => number): void {
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const c = see(x + 0.5, y + 0.5);
      if (c <= 0) continue;
      const i = texel(x0 + x, y0 + y);
      shade(t, i, lerp(1, k, c));
      t.h[i] -= deep * c;
    }
  }
}

/** Field stones as they came off the land, bedded in lime: great and small fitted to one another, pinned with slivers, the lime smeared over their edges and fallen out of others. */
export const rubble = builtFace('rubble', (seed) => {
  const [fine, mid, broad, wob] = [field(80, 80, 3), field(20, 20, 3), field(4, 4, 3), field(14, 14, 3)];
  const r = drawsOf(seed, 200);
  const own = owners();
  const t = bed((q, i, x, y) => {
    const s = cells((x + 0.5 + 9 * (wob[i] - 0.5)) / N, (y + 0.5 + 8 * (at(wob, i, 80, 60) - 0.5)) / N, 8, seed + 3, 1.05, 12); // wider than they are high
    const [id, gap] = [s.id, s.f2 - s.f1];
    const lime = smooth(0.75, 0.9, at(broad, i, 60, 20));
    if (gap < 0.13 + 0.07 * (fine[i] - 0.5)) {
      set(q, i, mixRgb([0.4, 0.39, 0.35], [0.11, 0.11, 0.1], lime), 0.76 + 0.4 * fine[i], lerp(0.3, 0.04, lime) + 0.05 * mid[i]);
      return;
    }
    own[i] = id + 1;
    const c = pick<Rgb>([[0.31, 0.32, 0.31], [0.34, 0.32, 0.28], [0.28, 0.29, 0.3], [0.37, 0.35, 0.3], [0.3, 0.27, 0.25], [0.33, 0.34, 0.33]], r(id, 1));
    const shoulder = smooth(0.12, 0.38, gap);
    const face = (0.5 - Math.min(0.5, s.f1 * 0.62)) * 0.5;
    const lean = (r(id, 2) - 0.5) * s.dx * 0.7 + (r(id, 3) - 0.5) * s.dy * 0.7;
    const cleave = at(field(10, 26, 3), i, id * 19, id * 7);
    set(q, i, c, (0.76 + 0.44 * r(id, 4)) * (0.8 + 0.24 * (cleave - 0.5) + 0.22 * (fine[i] - 0.5) + 0.3 * lean) * (0.7 + 0.3 * shoulder), 0.32 + 0.34 * shoulder + face + 0.45 * lean + 0.06 * (cleave - 0.5));
  });
  for (let k = 0; k < 70; k++) { // pinnings in the wide joints
    const [x, y] = [r(k, 20) * N, r(k, 21) * N];
    if (!own[texel(x, y)]) boulder(t, x, y, 2 + 2 * r(k, 22), 1.2 + r(k, 23), r(k, 24) - 0.5, k, [0.34, 0.33, 0.3], 0.5);
  }
  for (let i = 0; i < N * N; i++) {
    stain(t, i, [0.15, 0.165, 0.145], 0.42 * smooth(0.68, 0.95, broad[i]));
    stain(t, i, [0.54, 0.54, 0.49], 0.34 * smooth(0.88, 0.99, at(broad, i, 120, 90)) * mid[i]);
  }
  for (let k = 0; k < 12; k++) drip(t, r(k, 30) * N, r(k, 31) * N, 30 + 60 * r(k, 32), 4 + 4 * r(k, 33), [0.14, 0.155, 0.14], 0.42, k + 600);
  moss(t, seed, 201, 1900, [1, 3.4], MOSS, 0.5, (i) => !own[i] && at(broad, i, 30, 200) > 0.5);
  for (let k = 0; k < 14; k++) lichen(t, r(k, 40) * N, r(k, 41) * N, 2 + 5 * r(k, 42) ** 2, [0.45, 0.47, 0.4], k + 900, own);
  return settle(t, [0.29, 0.297, 0.282], 1.25, 0.45);
});

/** The Great Race's: vast blocks of dark basalt, "convex-topped, concave-bottomed" so that one course sits in the next, their faces ground smooth and written over in rows of curvilinear figures, a few split by the ages. */
export const basalt = builtFace('basalt', (seed) => {
  const t = bed((q, i) => set(q, i, [0.06, 0.06, 0.065], 1, 0.08));
  const [fine, mid, broad] = [field(90, 90, 3), field(16, 16, 3), field(4, 4, 3)];
  const r = drawsOf(seed, 210);
  const own = owners();
  const all: Laid[] = [];
  for (let row = 0; row < 4; row++) for (let k = 0; k < 2; k++) all.push({ x: k * 128 + (row % 2) * 64 + (r(row, 1) - 0.5) * 20, y: row * 64, w: 128, h: 64, id: row * 2 + k + 1 });
  const bow = (fx: number): number => 6 * Math.sin(Math.PI * fx); // the curve of a bed joint
  for (const p of all) {
    const tone = 0.84 + 0.3 * r(p.id, 2);
    for (let y = -1; y < p.h + 8; y++) {
      for (let x = 0; x < p.w; x++) {
        const i = texel(p.x + x, p.y + y);
        const fx = (x + 0.5) / p.w;
        const curve = bow(fx);
        const up = y + 0.5 - curve; // its foot is hollowed by the course below's crown
        const e = Math.min(x + 0.5, p.w - x - 0.5, up, p.h - up) - 1.2 - 0.7 * fine[i];
        if (e <= 0) continue;
        const edge = smooth(0, 3, e);
        const pore = 0.55 * smooth(0.95, 0.985, at(fine, i, p.id * 11, 50));
        own[i] = p.id;
        set(t, i, mixRgb([0.17, 0.175, 0.19], [0.19, 0.185, 0.185], r(p.id, 3)), tone * (0.86 + 0.16 * (fine[i] - 0.5) + 0.2 * (at(mid, i, p.id * 9, p.id * 21) - 0.5)) * (0.78 + 0.22 * edge) * (1 - 0.3 * pore), 0.4 + 0.4 * edge - 0.1 * pore);
      }
    }
    if (r(p.id, 4) < 0.68) { // written: rows of figures, each a turn of arcs, hooks and spirals
      const [cols, rows, s] = [7, 2, 15];
      for (let j = 0; j < rows; j++) {
        for (let c = 0; c < cols; c++) {
          const g = p.id * 40 + j * 10 + c;
          if (r(g, 5) < 0.1) continue;
          const [gx, gy] = [p.x + 13 + c * s, p.y + 15 + j * (s + 4) + bow((13 + c * s + s / 2) / p.w)];
          const [turns, ph, kind] = [0.7 + 1.1 * r(g, 6), r(g, 7) * TAU, r(g, 8)];
          carve(t, Math.round(gx), Math.round(gy), s - 2, s - 2, 0.5, 0.2, (x, y) => {
            const [dx, dy] = [x - (s - 2) / 2, y - (s - 2) / 2];
            const [a, q] = [Math.atan2(dy, dx) + ph, Math.hypot(dx, dy)];
            const th = ((a % TAU) + TAU) % TAU;
            if (kind < 0.5) { // a spiral, unwinding into a hook
              const n = Math.round((q / 6.2) * turns - th / TAU);
              const along = th + n * TAU;
              return along >= 0 && along <= turns * TAU ? line(q - (along / TAU / turns) * 6.2, 0.7) : 0;
            }
            if (kind < 0.8) return Math.max(th < 4.4 ? line(q - 5.2, 0.7) : 0, th > 1.2 && th < 5.4 ? line(q - 2.4, 0.7) : 0); // rings broken open
            return Math.max(line(dx * Math.cos(ph) + dy * Math.sin(ph) - 2.4 * Math.sin((dy * Math.cos(ph) - dx * Math.sin(ph)) * 0.75), 0.7) * (q < 6 ? 1 : 0), line(q - 1.2, 0.6) * (th < 3 ? 1 : 0)); // a wave
          });
        }
      }
    }
  }
  for (const p of all) if (r(p.id, 9) < 0.45) crack(t, p.x + p.w * (0.2 + 0.6 * r(p.id, 10)), p.y + p.h, -Math.PI / 2 + (r(p.id, 11) - 0.5) * 1.6, 60, p.id * 3 + 2100, 0.2, own, 0.6, 0.45);
  for (let i = 0; i < N * N; i++) stain(t, i, [0.27, 0.265, 0.25], 0.3 * smooth(0.72, 0.98, broad[i]) * (0.4 + 0.6 * mid[i])); // the dust of the desert over it
  return settle(t, [0.3, 0.32, 0.32], 1.2, 0.5);
});

/**
 * Their floors: "massive octagonal flagstones", two metres across, of the walls' own basalt (they were a metre across, pale and clean: a bathroom's
 * under a giant's masonry), a square block at each meeting of four, the way worn hollow through them, a ring of the walls' curved hand cut round
 * some, the desert's sand in the joints and lying in the hollows.
 */
export const octa = builtFace('octa', (seed) => {
  const [fine, mid, broad, wob] = [field(90, 90, 3), field(16, 16, 3), field(4, 4, 3), field(8, 8, 2)];
  const r = drawsOf(seed, 220);
  const own = owners();
  const [P, D] = [128, 30];
  const t = bed((q, i, x0, y0) => {
    const [x, y] = [x0 + 2 * (wob[i] - 0.5), y0 + 2 * (at(wob, i, 70, 20) - 0.5)];
    const [px, py] = [(((x + 0.5) % P) + P) % P - P / 2, (((y + 0.5) % P) + P) % P - P / 2];
    const [ax, ay] = [Math.abs(px), Math.abs(py)];
    const corner = P - ax - ay;
    const dot = corner < D;
    const id = dot ? 10 + ((Math.floor((x + P / 2) / P) + 2) % 2) + 2 * ((Math.floor((y + P / 2) / P) + 2) % 2) : 1 + ((Math.floor(x / P) + 2) % 2) + 2 * ((Math.floor(y / P) + 2) % 2);
    const chip = 7 * smooth(0.87, 1, at(mid, i, id * 37, id * 11));
    const d = (dot ? (D - corner) * 0.707 : Math.min(P / 2 - ax, P / 2 - ay, (corner - D) * 0.707)) - 1.3 - 1 * fine[i] - chip;
    if (d <= 0) {
      const sand = smooth(0.35, 0.7, at(broad, i, 90, 40));
      set(q, i, mixRgb([0.07, 0.07, 0.072], [0.225, 0.215, 0.188], sand), 0.75 + 0.5 * fine[i], lerp(0.08, 0.3, sand) + 0.06 * fine[i]);
      return;
    }
    own[i] = id;
    const e = smooth(0, 3, d);
    const cloud = at(mid, i, id * 7, id * 13);
    const pore = 0.55 * smooth(0.95, 0.985, at(fine, i, id * 11, 50));
    const worn = smooth(4, 46, d) * (0.55 + 0.45 * at(broad, i, id * 31, id * 17)); // hollowed and smoothed where a hundred and fifty million years went
    const lean = ((r(id, 5) - 0.5) * px + (r(id, 6) - 0.5) * py) / P;
    set(q, i, dot ? [0.13, 0.135, 0.15] : mixRgb([0.175, 0.18, 0.195], [0.19, 0.187, 0.187], r(id, 2)), (0.88 + 0.24 * r(id, 3)) * (0.84 + 0.16 * (fine[i] - 0.5) + 0.22 * (cloud - 0.5) + 0.12 * worn) * (0.74 + 0.26 * e) * (1 - 0.3 * pore), 0.36 + 0.42 * e - 0.1 * worn - 0.1 * pore + 0.16 * lean + 0.06 * (r(id, 4) - 0.5));
  });
  for (let id = 1; id <= 4; id++) { // the curved hand of their walls, in a ring about the flag, worn away on the side that is walked
    const [cx, cy] = [((id - 1) % 2) * P + P / 2, Math.floor((id - 1) / 2) * P + P / 2];
    const worn = r(id, 20) * TAU;
    carve(t, cx - 52, cy - 52, 104, 104, 0.56, 0.16, (x, y) => {
      const [dx, dy] = [x - 52, y - 52];
      const [q, a] = [Math.hypot(dx, dy), Math.atan2(dy, dx)];
      if (q > 51 || q < 30) return 0;
      const left = smooth(-0.75, 0.15, Math.cos(a - worn) + 0.5 * (at(mid, texel(cx + dx, cy + dy), 11, 60) - 0.5));
      const rims = Math.max(line(q - 49.4, 0.8), line(q - 31.6, 0.7));
      const cell = ((a / TAU) * 14 + 14) % 1;
      const n = Math.floor((a / TAU) * 14 + 14) % 14;
      const [u, v] = [(cell - 0.5) * 17.5, q - 40.5]; // one figure of the ring: an arc, a hook, a spiral
      const [z, th] = [Math.hypot(u, v), Math.atan2(v, u) + r(id * 20 + n, 21) * TAU];
      const kind = r(id * 20 + n, 22);
      const wrap = ((th % TAU) + TAU) % TAU;
      const figure = kind < 0.12 ? 0 : kind < 0.55 ? (z < 6.6 ? line(z - (wrap / TAU) * 6, 0.7) : 0) : kind < 0.8 ? Math.max(wrap < 4.4 ? line(z - 5.4, 0.7) : 0, wrap > 1.4 && wrap < 5.6 ? line(z - 2.4, 0.7) : 0) : line(u - 2.6 * Math.sin(v * 0.62), 0.7) * (Math.abs(v) < 7 ? 1 : 0);
      return left * Math.max(rims, figure);
    });
  }
  for (let k = 0; k < 7; k++) { // split by what has fallen on them
    const id = 1 + (k % 4);
    crack(t, ((id - 1) % 2) * P + 24 + 80 * r(k, 11), Math.floor((id - 1) / 2) * P + (r(k, 13) < 0.5 ? 6 : 122), (r(k, 13) < 0.5 ? 1 : -1) * Math.PI / 2 + (r(k, 12) - 0.5) * 1.3, 60 + 60 * r(k, 14), k + 2300, 0.2, own, 0.7, 0.42);
  }
  for (let i = 0; i < N * N; i++) stain(t, i, [0.29, 0.275, 0.24], 0.5 * smooth(0.62, 0.96, broad[i]) * (0.35 + 0.65 * mid[i]) * smooth(0.95, 0.5, t.h[i])); // sand, drifted into what is low
  return settle(t, [0.3, 0.318, 0.315], 1.2, 0.45);
});

/**
 * The Elder Things' walls: bands a yard high from floor to roof, one of pictures (star-headed figures among cartouches of grouped dots) and one of
 * arabesques on their fivefold plan, countersunk half an inch and more, over the faces of great blocks whose joints run on beneath.
 */
export const elder = builtFace('elder', (seed) => {
  const [fine, mid, broad] = [field(80, 80, 3), field(16, 16, 3), field(4, 4, 3)];
  const r = drawsOf(seed, 230);
  const own = owners();
  const t = bed((q, i) => set(q, i, [0.12, 0.13, 0.14], 1, 0.14));
  const all = courses(seed, [64, 64, 64, 64], () => 2, 0.3);
  for (const p of all) {
    const tone = 0.88 + 0.2 * r(p.id, 1);
    piece(p, { gap: 0.8, round: 2.2, wob: 0.6, rough: 0.9, chip: 0.1, deep: 4 }, (i, _fx, _fy, d) => {
      const e = smooth(0, 2, d);
      set(t, i, mixRgb([0.42, 0.45, 0.455], [0.44, 0.44, 0.42], r(p.id, 2)), tone * (0.86 + 0.18 * (fine[i] - 0.5) + 0.2 * (at(mid, i, p.id * 9, 4) - 0.5)) * (0.8 + 0.2 * e), 0.5 + 0.28 * e);
    }, own);
  }
  for (let row = 0; row < 4; row++) {
    const y0 = row * 64;
    carve(t, 0, y0, N, 64, 0.62, 0.16, (_x, y) => Math.max(line(y - 4, 1), line(y - 60, 1), 0.5 * line(y - 7.4, 0.6), 0.5 * line(y - 56.6, 0.6))); // the band's borders
    if (row % 2) {
      for (let k = 0; k < 5; k++) { // arabesque: roses of five lobes locked to one another
        const cx = (k + 0.5) * (N / 5);
        carve(t, Math.round(cx - 26), y0 + 8, 52, 48, 0.56, 0.18, (x, y) => {
          const [dx, dy] = [x - 26, y - 24];
          const [q, a] = [Math.hypot(dx, dy), Math.atan2(dy, dx) + Math.PI / 2 + (k % 2 ? Math.PI / 5 : 0)];
          const five = Math.cos(a * 5);
          if (q > 25) return 0;
          return Math.max(line(q - (17 + 4.5 * five), 0.9), line(q - (10.5 - 3 * five), 0.8), line(q - 3.6, 0.8), line(q - 23.4, 0.7), q > 11 && q < 22 ? line(Math.sin(a * 2.5) * q * 0.42, 0.55) * 0.8 : 0);
        });
      }
      carve(t, 0, y0 + 8, N, 48, 0.6, 0.12, (x, y) => { // and what fills between two
        const k = (x / (N / 5) + 0.5) % 1;
        const [dx, dy] = [(k - 0.5) * (N / 5), y - 24];
        return Math.abs(dy) > 13 ? Math.max(line(Math.hypot(dx, Math.abs(dy) - 23) - 5, 0.7), line(Math.hypot(dx, Math.abs(dy) - 23) - 2, 0.6)) : 0;
      });
      continue;
    }
    let x = Math.floor(r(row, 3) * 40);
    for (let k = 0, end = x + N; x < end - 26; k++) {
      const id = row * 20 + k;
      const w = Math.min(end - x, 30 + Math.floor(26 * r(id, 4)));
      if (r(id, 5) < 0.45) { // a cartouche: dots in their groups, which is how they wrote
        carve(t, x + 3, y0 + 13, w - 6, 38, 0.6, 0.12, (px, py) => {
          const e = Math.min(px, w - 6 - px, py, 38 - py);
          if (e < 2) return line(e - 1, 0.8);
          const [c, l] = [Math.floor((px - 3) / 5), Math.floor((py - 3) / 5)];
          if (r(id * 90 + c + l * 11, 6) < 0.42) return 0;
          return 1.3 * (1 - smooth(1.1, 1.9, Math.hypot(((px - 3) % 5) - 2.5, ((py - 3) % 5) - 2.5)));
        });
      } else { // one of them: a ribbed barrel on its five-armed foot, the star of its head, its folded wings
        const s = 0.92 + 0.12 * r(id, 7);
        carve(t, x, y0 + 9, w, 46, 0.52, 0.2, (px, py) => {
          const [dx, dy] = [(px - w / 2) / s, (py - 23) / s];
          const barrel = 6.4 * Math.sqrt(Math.max(0, 1 - (dy / 12.5) ** 2));
          const star = (cy: number, size: number): number => {
            const [ex, ey] = [dx, dy - cy];
            const a = ((Math.atan2(ex, ey) % (TAU / 5)) + TAU / 5) % (TAU / 5) - TAU / 10;
            return 1 - smooth(-0.6, 0.6, Math.hypot(ex, ey) * (0.62 + Math.abs(a) * 1.15) - size + (0.6 - Math.abs(a)) * -1.2);
          };
          const body = Math.abs(dy) < 12.5 ? Math.max(line(Math.abs(dx) - barrel, 0.8), Math.abs(dx) < barrel ? 0.75 * line(((dx / Math.max(1, barrel)) * 2.4) % 1, 0.16) : 0) : 0;
          const wing = Math.abs(dy - 2) < 9 && Math.abs(dx) > 6 ? line(Math.abs(dx) - 7 - (8 - Math.abs(dy - 2)) * 0.9, 0.8) : 0;
          return Math.max(body, wing, star(17, 4), star(-17, 5) * 0.9);
        });
      }
      x += w;
    }
  }
  for (const p of all) if (r(p.id, 9) < 0.5) crack(t, p.x + p.w * (0.1 + 0.8 * r(p.id, 10)), p.y + p.h - 2, -Math.PI / 2 + (r(p.id, 11) - 0.5) * 1.6, 56, p.id + 2500, 0.2, own, 0.5, 0.5);
  for (let i = 0; i < N * N; i++) { // rime in the cuts, and the ages' stain
    stain(t, i, [0.6, 0.64, 0.67], 0.42 * smooth(0.58, 0.95, broad[i]) * smooth(0.6, 0.4, t.h[i]));
    stain(t, i, [0.27, 0.28, 0.28], 0.34 * smooth(0.72, 0.97, at(broad, i, 100, 30)));
  }
  return settle(t, [0.414, 0.446, 0.438], 1.5, 0.45);
});

/**
 * The floors under them: square flags two metres a side, fitted as closely as the walls are and countersunk like them, a border of double lines and a
 * rose of the fivefold plan in each, trodden nearly out where they went, groups of their dots at its corners, rime in what is cut.
 */
export const rosette = builtFace('rosette', (seed) => {
  const [fine, mid, broad] = [field(80, 80, 3), field(16, 16, 3), field(4, 4, 3)];
  const r = drawsOf(seed, 340);
  const own = owners();
  const P = 128;
  const t = bed((q, i) => set(q, i, [0.12, 0.13, 0.14], 0.8 + 0.4 * fine[i], 0.14));
  for (let id = 1; id <= 4; id++) {
    const p: Laid = { x: ((id - 1) % 2) * P, y: Math.floor((id - 1) / 2) * P, w: P, h: P, id };
    const tone = 0.9 + 0.2 * r(id, 1);
    const [lx, ly] = [(r(id, 5) - 0.5) * 0.14, (r(id, 6) - 0.5) * 0.14];
    piece(p, { gap: 1, round: 2, wob: 0.5, rough: 1, chip: 0.12, deep: 6 }, (i, fx, fy, d) => {
      const e = smooth(0, 2.2, d);
      set(t, i, mixRgb([0.42, 0.45, 0.455], [0.44, 0.44, 0.42], r(id, 2)), tone * (0.84 + 0.18 * (fine[i] - 0.5) + 0.24 * (at(mid, i, id * 29, id * 7) - 0.5)) * (0.78 + 0.22 * e), 0.48 + 0.3 * e + lx * (fx - 0.5) + ly * (fy - 0.5));
    }, own);
    const [spin, way, rose] = [(id % 2) * (Math.PI / 5), r(id, 7) * Math.PI, r(id, 8)];
    carve(t, p.x, p.y, P, P, 0.58, 0.18, (x, y) => {
      const [dx, dy] = [x - P / 2, y - P / 2];
      const [q, a] = [Math.hypot(dx, dy), Math.atan2(dy, dx) + Math.PI / 2 + spin];
      const i = texel(p.x + x, p.y + y);
      const trod = smooth(0.62, 0.95, 1 - Math.abs(dx * Math.sin(way) - dy * Math.cos(way)) / 64 + 0.35 * (at(mid, i, id * 51, 9) - 0.5)); // a way worn over it
      const rim = Math.min(x, P - x, y, P - y);
      const five = Math.cos(a * 5);
      const edge = Math.max(line(rim - 9, 1), 0.7 * line(rim - 13, 0.6));
      let cut = 0;
      if (q < 47) cut = rose < 0.5
        ? Math.max(line(q - 45, 0.9), line(q - (32 + 8 * five), 1), line(q - (20 - 5.5 * five), 0.9), line(q - 7, 0.9), q > 21 && q < 41 ? 0.8 * line(Math.sin(a * 2.5) * q * 0.42, 0.6) : 0)
        : Math.max(line(q - 45, 0.9), q < 42 ? line(q * (0.62 + Math.abs(((a % (TAU / 5)) + TAU / 5) % (TAU / 5) - TAU / 10) * 1.15) - 25, 1) : 0, q < 38 && q > 9 ? 0.8 * line(Math.sin(a * 2.5) * q * 0.5, 0.6) : 0, line(q - 8, 0.8), line(q - 3.4, 0.7));
      else if (Math.abs(dx) > 26 && Math.abs(dy) > 26 && rim > 17) { // dots in their groups
        const [c, l] = [Math.floor(x / 6), Math.floor(y / 6)];
        if (hash2(c + l * 40, id, 3413) > 0.45) cut = 1 - smooth(1.2, 2, Math.hypot((x % 6) - 3, (y % 6) - 3));
      }
      return Math.max(edge * (1 - 0.6 * trod), cut * (1 - 0.8 * trod));
    });
  }
  for (let k = 0; k < 6; k++) crack(t, r(k, 10) * N, r(k, 11) * N, r(k, 12) * TAU, 70 + 60 * r(k, 13), k + 3500, 0.2, own, 0.6, 0.48);
  for (let i = 0; i < N * N; i++) {
    stain(t, i, [0.6, 0.64, 0.67], 0.5 * smooth(0.5, 0.95, broad[i]) * smooth(0.66, 0.42, t.h[i])); // rime, in what is cut
    stain(t, i, [0.27, 0.28, 0.28], 0.4 * smooth(0.66, 0.97, at(broad, i, 100, 30)));
  }
  return settle(t, [0.38, 0.408, 0.402], 1.35, 0.4);
});

/** K'n-yan's: smooth bluish blocks between bands in high relief, the serpent of Yig running through Tulu's stepped key, and thin lines of the red gold they had no use for. */
export const frieze = builtFace('frieze', (seed) => {
  const [fine, mid, broad] = [field(90, 90, 3), field(16, 16, 3), field(4, 4, 3)];
  const r = drawsOf(seed, 240);
  const own = owners();
  const t = bed((q, i) => set(q, i, [0.09, 0.1, 0.12], 1, 0.12));
  const all = courses(seed, [40, 36, 52, 40, 36, 52], () => 3, 0.35);
  for (const p of all) {
    const band = p.h === 52;
    const tone = 0.84 + 0.3 * r(p.id, 1);
    piece(p, { gap: 0.8, round: 2, wob: 0.5, rough: 0.8, chip: 0.08, deep: 3.5 }, (i, _fx, _fy, d) => {
      const e = smooth(0, 1.8, d);
      set(t, i, mixRgb([0.3, 0.32, 0.335], [0.29, 0.305, 0.3], r(p.id, 2)), (band ? 0.9 : tone) * (0.88 + 0.14 * (fine[i] - 0.5) + 0.2 * (at(mid, i, p.id * 9, 4) - 0.5)) * (0.8 + 0.2 * e), 0.42 + 0.28 * e);
    }, own);
  }
  const GOLD: Rgb = [0.5, 0.39, 0.2];
  for (const y0 of [76, 204]) {
    for (let y = 0; y < 52; y++) {
      for (let x = 0; x < N; x++) {
        const i = texel(x, y0 + y);
        if (!own[i]) continue;
        const lace = Math.abs(y - 4) < 1 || Math.abs(y - 47) < 1; // the gold
        const step = 16; // the key, above and below the serpent: a stair up, across, and back into itself
        const [kx, ky] = [x % step, y < 26 ? y - 7 : 45 - y];
        const key = ky >= 0 && ky < 9 && (ky < 2 || (kx < 2 && ky < 9) || (ky >= 7 && kx < 11) || (kx >= 9 && kx < 11 && ky > 3) || (ky >= 4 && ky < 6 && kx >= 5 && kx < 11));
        const mid2 = 26 + 5.5 * Math.sin((x / 64) * TAU); // the serpent, four turns of it
        const body = Math.abs(y - mid2) - (4 + 0.5 * Math.sin((x / 32) * TAU));
        const scale = Math.abs(((x + (y % 4 < 2 ? 0 : 2)) % 4) - 2) < 0.8 || y % 2 === 0;
        if (body < 0) {
          t.h[i] += 0.26 * Math.sqrt(clamp01(-body / 4.5));
          shade(t, i, (scale ? 0.92 : 1.14) * (body > -0.9 ? 0.72 : 1));
        } else if (body < 1.6) { shade(t, i, 0.6); t.h[i] -= 0.1; } else if (key) { t.h[i] += 0.13; shade(t, i, 1.1); } else if (y > 5 && y < 46) { t.h[i] -= 0.08; shade(t, i, 0.78); }
        if (lace && fine[i] > 0.1) { stain(t, i, GOLD, 0.9); t.h[i] += 0.05; }
      }
    }
  }
  for (const p of all) if (r(p.id, 9) < 0.25) crack(t, p.x + p.w * (0.1 + 0.8 * r(p.id, 10)), p.y + p.h - 2, -Math.PI / 2 + (r(p.id, 11) - 0.5) * 1.6, 40, p.id + 2600, 0.18, own, 0.4, 0.5);
  for (let i = 0; i < N * N; i++) stain(t, i, [0.16, 0.18, 0.19], 0.34 * smooth(0.7, 0.97, broad[i]));
  return settle(t, [0.278, 0.294, 0.294], 1.4, 0.5);
});

/**
 * The floors of Tsath and of the vaults over it: long flags of the walls' own blue stone laid in ranks as true as their courses, no moss in them (nothing
 * grows down there that was not planted), a rank with the stepped key cut in it between each two that are plain, its gold trodden out.
 */
export const keyed = builtFace('keyed', (seed) => {
  const [fine, mid, broad] = [field(90, 90, 3), field(16, 16, 3), field(4, 4, 3)];
  const r = drawsOf(seed, 350);
  const own = owners();
  const t = bed((q, i) => set(q, i, [0.085, 0.095, 0.115], 0.8 + 0.4 * fine[i], 0.12));
  const ranks = [48, 48, 32, 48, 48, 32];
  const all = courses(seed, ranks, (k) => (k % 3 === 2 ? 4 : 3), 0.12);
  for (const p of all) {
    const band = p.h === 32;
    const tone = (band ? 0.88 : 0.96) * (0.88 + 0.24 * r(p.id, 1));
    const [lx, ly] = [(r(p.id, 5) - 0.5) * 0.12, (r(p.id, 6) - 0.5) * 0.12];
    piece(p, { gap: 1, round: 2.2, wob: 0.5, rough: 1, chip: 0.1, deep: 5 }, (i, fx, fy, d) => {
      const e = smooth(0, 2.2, d);
      const trod = smooth(3, 18, d) * (0.5 + 0.5 * at(mid, i, p.id * 5, p.id * 9));
      set(t, i, mixRgb([0.3, 0.32, 0.335], [0.29, 0.305, 0.3], r(p.id, 2)), tone * (0.82 + 0.14 * (fine[i] - 0.5) + 0.22 * (at(mid, i, p.id * 9, 4) - 0.5) + 0.12 * trod) * (0.76 + 0.24 * e), 0.44 + 0.3 * e - 0.05 * trod + lx * (fx - 0.5) + ly * (fy - 0.5));
    }, own);
  }
  const GOLD: Rgb = [0.46, 0.37, 0.2];
  for (const y0 of [96, 224]) {
    for (let y = 0; y < 32; y++) {
      for (let x = 0; x < N; x++) {
        const i = texel(x, y0 + y);
        if (!own[i]) continue;
        const left = smooth(0.8, 0.4, at(mid, i, 70, 12)); // what the feet have left of it
        if (Math.abs(y - 3) < 1 || Math.abs(y - 28.5) < 1) { stain(t, i, GOLD, 0.75 * left); t.h[i] -= 0.05; continue; }
        const [kx, ky] = [x % 32, y - 7]; // the walls' key, twice as large: a stair up, across, and back into itself
        if (ky < 0 || ky >= 18) continue;
        const key = ky < 3 || kx < 3 || (ky >= 15 && kx < 23) || (kx >= 20 && kx < 23 && ky > 6) || (ky >= 7 && ky < 10 && kx >= 9 && kx < 23);
        if (key) { t.h[i] += 0.05 * left; shade(t, i, 1 + 0.08 * left); } else { t.h[i] -= 0.15 * (0.4 + 0.6 * left); shade(t, i, 1 - 0.34 * (0.4 + 0.6 * left)); }
      }
    }
  }
  for (const p of all) if (r(p.id, 9) < 0.28) crack(t, p.x + p.w * (0.2 + 0.6 * r(p.id, 10)), p.y + 2, Math.PI / 2 + (r(p.id, 11) - 0.5) * 1.3, 46, p.id + 3600, 0.18, own, 0.5, 0.5);
  for (let i = 0; i < N * N; i++) stain(t, i, [0.17, 0.185, 0.2], 0.4 * smooth(0.64, 0.97, broad[i]));
  return settle(t, [0.29, 0.306, 0.306], 1.3, 0.45);
});

/** The onyx of Kadath: great black blocks fitted without a hair between, polished, the stone's own pale bands bending through each its own way. */
export const onyx = builtFace('onyx', (seed) => {
  const [fine, mid, broad, bend, bend2] = [field(90, 90, 2), field(16, 16, 3), field(4, 4, 3), field(3, 4, 3), field(5, 3, 3)];
  const r = drawsOf(seed, 250);
  const own = owners();
  const t = bed((q, i) => set(q, i, [0.05, 0.05, 0.055], 1, 0.3));
  const all = courses(seed, [72, 56, 72, 56], (k) => 2 + (k % 2), 0.32);
  for (const p of all) {
    const way = r(p.id, 1) * Math.PI;
    const [cw, sw] = [Math.cos(way), Math.sin(way)];
    piece(p, { gap: 0.6, round: 1.2, wob: 0.15, rough: 0.5, chip: 0.05, deep: 3 }, (i, fx, fy, d) => {
      // the bands lie nearly level with one another and bend together; most are a shade apart, one in each block or two is pale
      const f = (fx * p.w * cw + fy * p.h * sw) / 58 + 0.6 * at(bend, i, p.id * 67, p.id * 29) + 0.14 * at(bend2, i, p.id * 13, 9);
      const n = Math.floor(f * 9);
      const within = (f * 9) % 1;
      const shadeOf = (k: number): number => hash2(k & 1023, p.id, 2731);
      const tone = lerp(shadeOf(n), shadeOf(n + 1), smooth(0.75, 1, within));
      const pale = (shadeOf(n) > 0.9 ? 0.62 : shadeOf(n) > 0.8 ? 0.24 : 0) * smooth(0, 0.25, within) * smooth(1, 0.6, within);
      const e = smooth(0, 1.5, d);
      set(t, i, mixRgb(mixRgb([0.27, 0.27, 0.3], [0.32, 0.3, 0.3], tone), [0.6, 0.585, 0.56], pale), (0.86 + 0.22 * r(p.id, 2) + 0.26 * (tone - 0.5)) * (0.94 + 0.08 * (fine[i] - 0.5) + 0.12 * (mid[i] - 0.5)) * (0.72 + 0.28 * e), 0.6 + 0.2 * e + 0.04 * (r(p.id, 3) - 0.5));
    }, own);
  }
  for (const p of all) if (r(p.id, 9) < 0.25) crack(t, p.x + p.w * (0.2 + 0.6 * r(p.id, 10)), p.y + p.h - 2, -Math.PI / 2 + (r(p.id, 11) - 0.5), 50, p.id + 2700, 0.14, own, 0.2, 0.5);
  for (let i = 0; i < N * N; i++) stain(t, i, [0.3, 0.3, 0.31], 0.22 * smooth(0.75, 0.98, broad[i]));
  return settle(t, [0.4, 0.425, 0.42], 0.9, 0.2);
});

/** Masonry the sea has had for a thousand years: blocks half eaten under slime, barnacles in their towns, the tubes of worms, limpets, wrack hanging from every joint. */
export const drowned = builtFace('drowned', (seed) => {
  const [fine, mid, broad] = [field(80, 80, 3), field(18, 18, 3), field(5, 5, 3)];
  const r = drawsOf(seed, 260);
  const own = owners();
  const t = bed((q, i) => set(q, i, [0.075, 0.095, 0.08], 0.8 + 0.4 * fine[i], 0.06 + 0.08 * fine[i]));
  for (const p of courses(seed, [44, 36, 50, 40, 46, 40], (k) => 3 + (k % 2), 0.4)) {
    const tone = 0.8 + 0.34 * r(p.id, 1);
    const [lx, ly] = [(r(p.id, 2) - 0.5) * 0.24, (r(p.id, 3) - 0.5) * 0.18];
    piece(p, { gap: 1.8, round: 6, wob: 2.4, rough: 2.2, chip: 0.3, deep: 7 }, (i, fx, fy, d) => {
      const e = smooth(0, 4, d);
      const eaten = smooth(0.78, 0.9, at(mid, i, p.id * 41, p.id * 23));
      set(t, i, mixRgb([0.25, 0.27, 0.235], [0.27, 0.26, 0.215], r(p.id, 4)), tone * (0.76 + 0.24 * fine[i] + 0.2 * (at(mid, i, p.id * 9, 4) - 0.5)) * (0.7 + 0.3 * e) * (1 - 0.26 * eaten), 0.3 + 0.34 * e + lx * (fx - 0.5) * 2 + ly * (fy - 0.5) * 2 - 0.16 * eaten);
    }, own);
  }
  for (let i = 0; i < N * N; i++) {
    stain(t, i, scaleRgb([0.15, 0.21, 0.13], 0.7 + 0.6 * fine[i]), 0.72 * smooth(0.5, 0.86, at(broad, i, 100, 60)) * (0.4 + 0.6 * mid[i])); // slime
    stain(t, i, [0.4, 0.38, 0.34], 0.36 * smooth(0.86, 0.98, at(broad, i, 30, 160))); // and coralline crust
  }
  const barnacle = (x: number, y: number, s: number, k: number): void => about(x, y, s + 0.7, (i, dx, dy) => {
    const q = Math.hypot(dx, dy) / s;
    if (q >= 1) return;
    const rib = 0.88 + 0.16 * Math.cos(Math.atan2(dy, dx) * 6 + k);
    set(t, i, q < 0.34 ? [0.12, 0.13, 0.11] : [0.5, 0.49, 0.43], q < 0.34 ? 1 : rib * (0.78 + 0.34 * (1 - q)), q < 0.34 ? 0.62 : 0.94 - 0.3 * q);
  });
  for (let k = 0; k < 34; k++) {
    const [cx, cy, n, wide] = [r(k, 10) * N, r(k, 11) * N, 5 + Math.floor(16 * r(k, 12)), 8 + 12 * r(k, 13)];
    for (let s = 0; s < n; s++) {
      const [a, q] = [r(k * 40 + s, 14) * TAU, Math.sqrt(r(k * 40 + s, 15)) * wide];
      barnacle(cx + Math.cos(a) * q, cy + Math.sin(a) * q * 0.7, 1.3 + 2 * r(k * 40 + s, 16) ** 2, k + s);
    }
  }
  for (let k = 0; k < 26; k++) { // worm tubes, looped over one another
    let [x, y, a] = [r(k, 20) * N, r(k, 21) * N, r(k, 22) * TAU];
    for (let s = 0; s < 26 + 30 * r(k, 23); s++) {
      a += 0.32 * Math.sin(s * 0.3 + k) + (r(k * 60 + s, 24) - 0.5) * 0.4;
      x += Math.cos(a);
      y += Math.sin(a);
      about(x, y, 1.6, (i, dx, dy) => { const q = Math.hypot(dx, dy); if (q < 1.25) set(t, i, [0.5, 0.47, 0.4], 0.95 - 0.36 * q + (s % 4 === 0 ? -0.12 : 0), 0.82 - 0.16 * q); });
    }
  }
  for (let k = 0; k < 210; k++) { // wrack, hung from the joints and lying as the water left it
    const [x, y] = [r(k, 30) * N, r(k, 31) * N];
    if (own[texel(x, y)] && r(k, 32) < 0.72) continue;
    const lit = 0.65 + 0.6 * r(k, 33);
    for (let s = 0; s < 3; s++) blade(t, x + s * 1.5, y, -Math.PI / 2 + (r(k, 40 + s) - 0.5) * 0.9, 14 + 24 * r(k, 50 + s), 2.4, (r(k, 60 + s) - 0.5) * 1.3, scaleRgb([0.1, 0.12, 0.07], lit), scaleRgb([0.24, 0.24, 0.125], lit), 0.72, 0.86, 0.94);
  }
  return settle(t, [0.22, 0.225, 0.185], 1.3, 0.5);
});

/**
 * The floors the sea has had: the walls' own stones laid flat, shifted and gapped, silt drifted into what is low until some are lost in it, wrack lying
 * whichever way the last water left it, shells, barnacles on what stands proud.
 */
export const wrack = builtFace('wrack', (seed) => {
  const [fine, mid, broad] = [field(80, 80, 3), field(18, 18, 3), field(5, 5, 3)];
  const r = drawsOf(seed, 360);
  const own = owners();
  const t = bed((q, i) => set(q, i, [0.17, 0.175, 0.14], 0.8 + 0.4 * fine[i], 0.16 + 0.08 * fine[i]));
  for (const p of courses(seed, [68, 56, 72, 60], (k) => 3 + (k % 2), 0.36)) {
    const tone = 0.78 + 0.36 * r(p.id, 1);
    const [lx, ly, sunk] = [(r(p.id, 2) - 0.5) * 0.4, (r(p.id, 3) - 0.5) * 0.36, 0.16 * r(p.id, 5)];
    piece(p, { gap: 2.4, round: 8, wob: 2.8, rough: 2.4, chip: 0.24, deep: 9 }, (i, fx, fy, d) => {
      const e = smooth(0, 4.5, d);
      const eaten = smooth(0.8, 0.92, at(mid, i, p.id * 41, p.id * 23));
      set(t, i, mixRgb([0.25, 0.27, 0.235], [0.27, 0.26, 0.215], r(p.id, 4)), tone * (0.76 + 0.22 * fine[i] + 0.24 * (at(mid, i, p.id * 9, 4) - 0.5)) * (0.68 + 0.32 * e) * (1 - 0.24 * eaten), 0.34 + 0.34 * e - sunk + lx * (fx - 0.5) + ly * (fy - 0.5) - 0.14 * eaten);
    }, own);
  }
  for (let i = 0; i < N * N; i++) {
    stain(t, i, scaleRgb([0.15, 0.21, 0.13], 0.7 + 0.6 * fine[i]), 0.62 * smooth(0.55, 0.9, at(broad, i, 100, 60)) * (0.4 + 0.6 * mid[i])); // slime
    const level = 0.27 + 0.56 * smooth(0.5, 0.98, broad[i]) + 0.08 * (mid[i] - 0.5); // silt, as deep as the hollow it lies in
    const under = smooth(level + 0.04, level - 0.05, t.h[i]);
    if (under > 0) {
      const ripple = 0.5 + 0.5 * Math.sin((((i % N) * 9 + Math.floor(i / N) * 20) / N) * TAU + 5 * at(broad, i, 40, 9));
      stain(t, i, scaleRgb([0.275, 0.272, 0.218], 0.86 + 0.2 * fine[i] + 0.1 * ripple), 0.92 * under);
      t.h[i] = lerp(t.h[i], level + 0.025 * ripple, under);
    }
  }
  const barnacle = (x: number, y: number, s: number, k: number): void => about(x, y, s + 0.7, (i, dx, dy) => {
    const q = Math.hypot(dx, dy) / s;
    if (q >= 1) return;
    set(t, i, q < 0.34 ? [0.12, 0.13, 0.11] : [0.47, 0.46, 0.4], q < 0.34 ? 1 : (0.88 + 0.16 * Math.cos(Math.atan2(dy, dx) * 6 + k)) * (0.78 + 0.34 * (1 - q)), q < 0.34 ? 0.66 : 0.94 - 0.24 * q);
  });
  for (let k = 0; k < 26; k++) {
    const [cx, cy, n, wide] = [r(k, 10) * N, r(k, 11) * N, 4 + Math.floor(12 * r(k, 12)), 6 + 10 * r(k, 13)];
    if (!own[texel(cx, cy)] || t.h[texel(cx, cy)] < 0.5) continue;
    for (let s = 0; s < n; s++) {
      const [a, q] = [r(k * 40 + s, 14) * TAU, Math.sqrt(r(k * 40 + s, 15)) * wide];
      barnacle(cx + Math.cos(a) * q, cy + Math.sin(a) * q, 1.3 + 1.8 * r(k * 40 + s, 16) ** 2, k + s);
    }
  }
  for (let k = 0; k < 24; k++) { // wrack: a plant of it here and there, its straps all trailing one way
    const [x, y, way] = [r(k, 30) * N, r(k, 31) * N, r(k, 32) * TAU];
    const lit = 0.7 + 0.55 * r(k, 33);
    const n = 4 + Math.floor(5 * r(k, 34));
    for (let s = 0; s < n; s++) blade(t, x + 3 * (r(k * 12 + s, 35) - 0.5), y + 3 * (r(k * 12 + s, 36) - 0.5), way + (r(k * 12 + s, 37) - 0.5) * 1.5, 14 + 26 * r(k * 12 + s, 38), 2.2, (r(k * 12 + s, 39) - 0.5) * 1.6, scaleRgb([0.1, 0.12, 0.07], lit), scaleRgb([0.24, 0.24, 0.125], lit), 0.72, 0.86, 0.94);
  }
  for (let k = 0; k < 34; k++) { // shells: the half of a cockle, ribbed, hollow or crown up
    const [x, y, s, way, up] = [r(k, 60) * N, r(k, 61) * N, 2 + 1.8 * r(k, 62), r(k, 63) * TAU, r(k, 64) < 0.7];
    about(x, y, s + 0.6, (i, dx, dy) => {
      const [u, v] = [dx * Math.cos(way) + dy * Math.sin(way), dy * Math.cos(way) - dx * Math.sin(way)];
      const q = Math.hypot(u, v * 1.2) / s;
      if (q >= 1 || u < -0.7 * s) return;
      const rib = Math.cos(Math.atan2(v, u + s) * 16);
      set(t, i, mixRgb([0.52, 0.49, 0.43], [0.46, 0.4, 0.36], r(k, 65)), (up ? 1.02 - 0.3 * q : 0.66 + 0.3 * q) * (0.92 + 0.1 * rib), up ? 0.95 - 0.3 * q : 0.62 + 0.26 * q);
    });
  }
  return settle(t, [0.225, 0.232, 0.19], 1.25, 0.45);
});

/** Black glass that was never cooled in any fire of ours: a few great faces broken in shells, each ripple about where it was struck, its edges thin and pale, and a grain of light here and there far down in it. */
export const obsidian = builtFace('obsidian', (seed) => {
  const [fine, mid, broad, wx, wy] = [field(90, 90, 2), field(14, 14, 3), field(4, 4, 3), field(5, 5, 3), field(6, 6, 3)];
  const r = drawsOf(seed, 270);
  /** A size of break: how its face leans here, its shells' ripple, how near its edge is. */
  const broken = (i: number, x: number, y: number, n: number, what: number): readonly [lean: number, ripple: number, edge: number, id: number] => {
    const s = cells((x + 40 * (wx[i] - 0.5)) / N, (y + 40 * (wy[i] - 0.5)) / N, n, seed + what, 1);
    const strike = r(s.id, what) * TAU; // where on its rim it was struck
    const far = Math.hypot(s.dx + 0.7 * Math.cos(strike), s.dy + 0.7 * Math.sin(strike));
    return [-(s.dx * (r(s.id, what + 1) - 0.5) + s.dy * (r(s.id, what + 2) - 0.45)) * 2, Math.sin(far * 30 + 2 * mid[i]) * smooth(1.35, 0.2, far), s.f2 - s.f1, s.id];
  };
  const t = bed((q, i, x, y) => {
    const [lean, ripple, edge, id] = broken(i, x, y, 3, 3);
    const [lean2, ripple2, edge2, id2] = broken(i, x + 30, y + 11, 8, 13);
    const thin = smooth(0.03, 0.006, edge) * smooth(0.35, 0.6, at(broad, i, 60, 12)); // an edge so thin it lets the light through, along part of its run
    const thin2 = smooth(0.05, 0.01, edge2) * smooth(0.62, 0.82, at(broad, i, 10, 130));
    const c = mixRgb(mixRgb([0.36, 0.38, 0.42], [0.4, 0.375, 0.43], r(id, 4)), [0.72, 0.75, 0.8], 0.55 * thin + 0.3 * thin2);
    set(q, i, c, 0.9 + 0.5 * lean + 0.26 * lean2 + 0.07 * ripple + 0.06 * ripple2 + 0.16 * (r(id, 5) - 0.5) + 0.12 * (r(id2, 6) - 0.5) + 0.06 * (fine[i] - 0.5) + 0.2 * (broad[i] - 0.5), 0.55 + 0.42 * lean + 0.22 * lean2 + 0.04 * ripple + 0.03 * ripple2);
  });
  for (let k = 0; k < 90; k++) {
    const i = texel(r(k, 10) * N, r(k, 11) * N);
    shade(t, i, 1.5 + 1.1 * r(k, 12));
  }
  for (let k = 0; k < 6; k++) crack(t, r(k, 20) * N, r(k, 21) * N, r(k, 22) * TAU, 50 + 40 * r(k, 23), k + 2800, 0.14, undefined, 0.1, 0.55);
  return settle(t, [0.4, 0.43, 0.43], 0.9, 0.35);
});

/** Yuggoth's: courses of its black stone with the garden grown into them, white threads feeling along every joint and out over the faces, shelves of it one over another, buttons in their crowds. */
export const mycel = builtFace('mycel', (seed) => {
  const [fine, mid, broad] = [field(80, 80, 3), field(18, 18, 3), field(4, 4, 3)];
  const r = drawsOf(seed, 280);
  const own = owners();
  const t = bed((q, i) => set(q, i, [0.12, 0.1, 0.1], 0.8 + 0.4 * fine[i], 0.1));
  for (const p of courses(seed, [50, 38, 44, 40, 48, 36], (k) => 3 + (k % 2), 0.4)) {
    const tone = 0.8 + 0.36 * r(p.id, 1);
    piece(p, { gap: 1.4, round: 3.5, wob: 1.2, rough: 1.4, chip: 0.16, deep: 5 }, (i, _fx, _fy, d) => {
      const e = smooth(0, 2.5, d);
      set(t, i, [0.27, 0.25, 0.26], tone * (0.8 + 0.2 * fine[i] + 0.2 * (at(mid, i, p.id * 9, 4) - 0.5)) * (0.74 + 0.26 * e), 0.26 + 0.3 * e);
    }, own);
  }
  for (let i = 0; i < N * N; i++) { // a bloom of it over the stone, felted
    const grown = smooth(0.55, 0.9, at(broad, i, 60, 90)) * (0.35 + 0.65 * mid[i]);
    stain(t, i, scaleRgb([0.6, 0.5, 0.45], 0.7 + 0.5 * fine[i]), 0.7 * grown);
    t.h[i] += 0.07 * grown;
  }
  const thread = (x: number, y: number, a0: number, len: number, w: number, id: number): void => {
    let [px, py, a] = [x, y, a0];
    for (let s = 0; s < len; s++) {
      a += (hash2(id, s, 4101) - 0.5) * 0.55;
      px += Math.cos(a);
      py += Math.sin(a);
      const half = w * (1 - 0.75 * (s / len));
      about(px, py, half + 0.8, (i, dx, dy) => {
        const q = Math.hypot(dx, dy) / (half + 0.35);
        if (q > 1) return;
        const l = 1.05 - 0.4 * q;
        stain(t, i, [0.68 * l, 0.6 * l, 0.54 * l], 0.8);
        t.h[i] = Math.max(t.h[i], 0.6 + 0.1 * (1 - q));
      });
      if (s > 3 && hash2(id, s, 4103) < 0.1 && len > 10) thread(px, py, a + (hash2(id, s, 4107) < 0.5 ? 0.75 : -0.75), (len - s) * 0.68, half * 0.72, id * 5 + s);
    }
  };
  for (let k = 0; k < 13; k++) thread(r(k, 10) * N, r(k, 11) * N, r(k, 12) * TAU, 50 + 60 * r(k, 13), 1.3 + 0.7 * r(k, 14), k + 1);
  for (let k = 0; k < 13; k++) { // shelves, each a lip over its own shadow
    const [x, y, w] = [r(k, 20) * N, r(k, 21) * N, 7 + 12 * r(k, 22)];
    for (let s = 0; s < 2 + Math.floor(3 * r(k, 23)); s++) {
      const [sx, sy, sw] = [x + (r(k * 9 + s, 24) - 0.5) * 9, y - s * 7, w * (0.65 + 0.4 * r(k * 9 + s, 25))];
      about(sx, sy, sw, (i, dx, dy) => {
        const q = Math.hypot(dx / sw, dy / (sw * 0.42));
        if (dy > 1.5) return;
        if (q > 1) { if (q < 1.5 && dy < 0) shade(t, i, 0.78); return; }
        const ring = 0.86 + 0.16 * Math.sin(q * 16 + k);
        set(t, i, mixRgb([0.6, 0.46, 0.41], [0.7, 0.62, 0.53], smooth(0.6, 1, q)), ring * (0.72 + 0.34 * q) * (0.9 + 0.2 * fine[i]), 0.78 + 0.2 * (1 - q * q));
      });
    }
  }
  for (let k = 0; k < 30; k++) {
    const [cx, cy] = [r(k, 30) * N, r(k, 31) * N];
    for (let s = 0; s < 4 + 9 * r(k, 32); s++) boulder(t, cx + (r(k * 20 + s, 33) - 0.5) * 16, cy + (r(k * 20 + s, 34) - 0.5) * 12, 1.4 + 1.8 * r(k * 20 + s, 35), 1.3 + 1.6 * r(k * 20 + s, 35), 0, k * 20 + s, [0.62, 0.5, 0.45], 0.86);
  }
  return settle(t, [0.43, 0.35, 0.32], 1.2, 0.45);
});

/** Paper in stripes of damask, eight drops to the wall, gone brown at its seams and foxed, lifted in long tongues, torn off to the plaster where the wet got behind it. */
export const paper = builtFace('paper', (seed) => {
  const [fine, mid, broad, tear] = [field(100, 100, 2), field(18, 18, 3), field(4, 4, 4), field(9, 6, 4)];
  const r = drawsOf(seed, 290);
  const [W, H] = [32, 64]; // a drop's width, and the pattern's repeat up it
  const own = owners();
  const t = bed((q, i, x, y) => {
    const drop = Math.floor(x / W);
    const [px, py] = [(x % W) + 0.5, y + 0.5];
    const seam = Math.min(px, W - px);
    const torn = tear[i] + 0.08 * (mid[i] - 0.5) + 0.12 * smooth(5, 0, seam) * r(drop, 1);
    if (torn > 0.9) { // gone: its backing first, then the plaster
      const bare = smooth(0.925, 0.94, torn);
      set(q, i, mixRgb([0.5, 0.45, 0.37], [0.66, 0.64, 0.57], bare), 0.86 + 0.14 * (fine[i] - 0.5) + 0.14 * (mid[i] - 0.5), lerp(0.66, 0.52, bare) + 0.04 * fine[i]);
      return;
    }
    own[i] = drop + 1;
    // the figure, mirrored about the drop's middle and set half a repeat on in the next: an ogee, a palmette in it, a sprig between
    const u = Math.abs(px - W / 2) / (W / 2);
    const v = ((py + (drop % 2) * (H / 2)) % H) / H;
    const og = 0.5 + 0.42 * Math.cos(v * TAU);
    const frame = Math.abs(u - og);
    const w1 = v - 0.5;
    const palm = Math.abs(w1) < 0.27 ? u - (0.32 - 1.05 * Math.abs(w1)) * (0.72 + 0.28 * Math.cos(w1 * 66)) : 1;
    const v2 = Math.min(v, 1 - v);
    const sprig = v2 < 0.2 ? (1 - u) - (0.3 - 1.4 * v2) * (0.7 + 0.3 * Math.cos(v2 * 74)) : 1;
    const figure = frame < 0.055 || (palm < 0 && !(palm > -0.075 && palm < -0.035)) || (sprig < 0 && !(sprig > -0.075 && sprig < -0.035)) || (Math.abs(u - og) > 0.1 && Math.abs(u - og) < 0.13 && Math.floor(v * 32) % 2 === 0);
    const lip = smooth(0.86, 0.9, torn);
    const c = mixRgb(figure ? [0.395, 0.38, 0.32] : [0.52, 0.5, 0.42], [0.6, 0.55, 0.45], 0.6 * lip);
    set(q, i, c, (0.93 + 0.08 * (r(drop, 2) - 0.5)) * (0.95 + 0.08 * (fine[i] - 0.5) + 0.1 * (mid[i] - 0.5)) * (seam < 0.8 ? 0.72 : 1), 0.74 + (figure ? 0.025 : 0) + 0.12 * lip - (seam < 0.8 ? 0.05 : 0));
  });
  for (let i = 0; i < N * N; i++) {
    if (!own[i]) continue;
    const x = i & 255;
    const seam = Math.min(x % W, W - 1 - (x % W));
    stain(t, i, [0.34, 0.27, 0.18], 0.3 * smooth(6, 0, seam) * mid[i]);
    for (const [dx, dy, level] of [[50, 90, 0.8], [170, 20, 0.86]] as const) {
      const f = at(broad, i, dx, dy) + 0.05 * (mid[i] - 0.5);
      stain(t, i, [0.36, 0.28, 0.19], 0.22 * smooth(level, level + 0.1, f) + 0.4 * smooth(0.018, 0, Math.abs(f - level)));
    }
    stain(t, i, [0.17, 0.18, 0.15], 0.5 * smooth(0.9, 1, at(broad, i, 90, 170)) * mid[i]);
  }
  for (let k = 0; k < 60; k++) lichen(t, r(k, 20) * N, r(k, 21) * N, 0.8 + 1.4 * r(k, 22), [0.33, 0.25, 0.17], k + 1300, own); // foxing
  for (let k = 0; k < 6; k++) { // a tongue of it lifted at a seam and hanging, its pale back showing, its shadow under it
    const [x0, y0, w, len] = [Math.floor(r(k, 30) * 8) * W + 1, r(k, 31) * N, 7 + 12 * r(k, 32), 24 + 34 * r(k, 33)];
    for (let s = 0; s < len; s++) {
      const half = w * (1 - power(s / len, 1.6));
      for (let o = 0; o < half + 3; o++) {
        const i = texel(x0 + o, y0 - s);
        if (o < half) set(t, i, s < 5 ? [0.45, 0.41, 0.33] : [0.62, 0.58, 0.48], 0.72 + 0.36 * (o / Math.max(1, half)) + 0.08 * (fine[i] - 0.5), 0.82 + 0.14 * (s / len));
        else shade(t, i, 0.72);
      }
    }
  }
  for (let k = 0; k < 6; k++) drip(t, r(k, 40) * N, r(k, 41) * N, 40 + 60 * r(k, 42), 3 + 4 * r(k, 43), [0.32, 0.25, 0.16], 0.4, k + 1400);
  return settle(t, [0.6, 0.585, 0.52], 0.85, 0.2);
});

/** A barn's boards as the saw left them: broad, uneven, shrunk apart so the dark shows between, silvered, their nails weeping black, knots fallen out, ends split. */
export const boards = builtFace('boards', (seed) => {
  const t = bed((q, i) => set(q, i, [0.035, 0.03, 0.028], 1, 0));
  const own = owners();
  const [fine, mid, broad, saw] = [field(90, 90, 2), field(10, 6, 3), field(4, 4, 3), field(5, 90, 2)];
  const r = drawsOf(seed, 300);
  let x = 0;
  const widths = Array.from({ length: 10 }, (_, k) => 18 + 15 * r(k, 1));
  const sum = widths.reduce((a, b) => a + b, 0);
  widths.forEach((w0, k) => {
    const w = (w0 / sum) * N;
    const c = scaleRgb(pick<Rgb>([[0.36, 0.33, 0.3], [0.38, 0.33, 0.285], [0.33, 0.31, 0.295], [0.35, 0.3, 0.26], [0.4, 0.36, 0.32]], r(k, 2)), 0.78 + 0.44 * r(k, 3));
    const hole = r(k, 4) < 0.5 ? [w * (0.3 + 0.4 * r(k, 5)), r(k, 6) * N, 1.8 + 1.4 * r(k, 7)] as const : null;
    piece({ x, y: -40, w, h: N + 80, id: k + 1 }, { gap: 0.7 + 0.7 * r(k, 8), round: 0.5, wob: 0.7, rough: 0.6, chip: 0.1, deep: 2.2 }, (i, fx, _fy, d) => {
      const y = i >> 8;
      const a = fx * w;
      if (hole && Math.hypot(a - hole[0], (y - hole[1]) * 0.8) < hole[2]) return;
      const [knotted, push] = [hole ? Math.exp(-(((a - hole[0]) ** 2 + ((y - hole[1]) * 0.45) ** 2) / 30)) : 0, hole ? Math.sign(a - hole[0] || 1) * 5 * Math.exp(-(((a - hole[0]) ** 2 + ((y - hole[1]) * 0.5) ** 2) / 26)) : 0];
      const g = grain(a + push, y, k + 500, 0.8);
      const e = smooth(0, 1.8, d);
      const ridge = Math.max(0, g - 0.98) * 0.5; // the hard grain left standing by the weather
      set(t, i, mixRgb(c, scaleRgb(c, 0.5), 0.7 * knotted), (0.36 + 0.68 * g) * (0.72 + 0.28 * e) * (0.92 + 0.1 * fine[i] + 0.1 * (saw[i] - 0.5)), 0.6 + 0.24 * (e - 1) + 0.24 * (g - 1) + ridge + 0.12 * (r(k, 9) - 0.5) - 0.06 * (1 - (fx * 2 - 1) ** 2));
    }, own);
    for (const y of [22, 150]) for (const q of [0.25, 0.72]) nail(t, x + w * q, y + 4 * r(k, y), 14 + 34 * r(k * 3 + y, 10), k * 5 + y + (q > 0.5 ? 1 : 0), 0.3);
    for (let s = 0; s < 3; s++) split(t, x + w * (0.2 + 0.6 * r(k * 4 + s, 11)), r(k * 4 + s, 12) * N, 24 + 60 * r(k * 4 + s, 13), r(k * 4 + s, 14) < 0.5 ? 1 : -1, k * 7 + s + 3000, own);
    x += w;
  });
  for (let i = 0; i < N * N; i++) {
    if (!own[i]) continue;
    stain(t, i, [0.42, 0.42, 0.4], 0.34 * smooth(0.6, 0.95, broad[i]) * mid[i]); // silvered
    stain(t, i, [0.13, 0.12, 0.1], 0.5 * smooth(0.74, 0.97, at(broad, i, 128, 70)));
    stain(t, i, [0.24, 0.27, 0.2], 0.3 * smooth(0.86, 0.99, at(broad, i, 40, 170)));
  }
  return settle(t, [0.36, 0.3, 0.262], 1.15, 0.4);
});

/** Marble: broad slabs of it book-matched, clouded, its veins drawn out along the bed and forking, foxed with iron, the polish gone where hands and feet have been. */
export const marble = builtFace('marble', (seed) => {
  const [fine, mid, broad, cloud, warp, warp2] = [field(90, 90, 2), field(18, 18, 3), field(4, 4, 3), field(6, 9, 4), field(3, 4, 2), field(12, 14, 3)];
  const r = drawsOf(seed, 310);
  const own = owners();
  const t = bed((q, i) => set(q, i, [0.28, 0.265, 0.24], 0.8 + 0.4 * fine[i], 0.36));
  const all: Laid[] = [];
  for (let row = 0; row < 3; row++) for (let k = 0; k < 2; k++) all.push({ x: k * 128 + (row % 2) * 64, y: [0, 84, 172][row], w: 128, h: [84, 88, 84][row], id: row * 2 + k + 1 });
  for (const p of all) {
    const flip = p.id % 2 ? 1 : -1; // one slab the mirror of the next
    piece(p, { gap: 0.55, round: 1, wob: 0.15, rough: 0.5, chip: 0.06, deep: 3 }, (i, fx, fy, d) => {
      const a = (flip > 0 ? fx : 1 - fx) * p.w;
      const b = fy * p.h;
      const j = ((Math.floor(b) + p.y) & 255) * N + (Math.floor(a) & 255);
      const [w1, w2] = [at(warp, j, 30, 0), at(warp2, j, 0, 90)];
      const vein = (n: number, off: number, width: number): number => 1 - smooth(0, width, Math.abs((((a * 0.62 + b) / n + 0.9 * w1 + 0.16 * w2 + off) % 1) - 0.5) * (0.6 + 1.2 * at(cloud, j, 90, n)));
      const v = Math.max(0.95 * vein(86, 0, 0.03), 0.62 * vein(53, 0.3, 0.032), 0.36 * vein(31, 0.7, 0.05));
      const halo = Math.max(vein(86, 0, 0.14), 0.6 * vein(53, 0.3, 0.12));
      const e = smooth(0, 1.2, d);
      set(t, i, mixRgb(mixRgb([0.58, 0.57, 0.535], [0.48, 0.49, 0.485], 0.7 * at(cloud, j, 0, 0) * 0.7 + 0.3 * halo), [0.27, 0.275, 0.29], 0.72 * v), (0.95 + 0.1 * (r(p.id, 1) - 0.5)) * (0.97 + 0.05 * (fine[i] - 0.5) + 0.08 * (mid[i] - 0.5)) * (0.84 + 0.16 * e), 0.62 + 0.16 * e + 0.03 * (r(p.id, 2) - 0.5) - 0.02 * v);
    }, own);
  }
  for (const p of all) if (r(p.id, 9) < 0.4) crack(t, p.x + p.w * (0.2 + 0.6 * r(p.id, 10)), p.y + p.h - 2, -Math.PI / 2 + (r(p.id, 11) - 0.5) * 1.4, 70, p.id + 3100, 0.12, own, 0.15, 0.55);
  for (let i = 0; i < N * N; i++) {
    stain(t, i, [0.4, 0.33, 0.25], 0.26 * smooth(0.84, 0.99, at(broad, i, 60, 90)) * mid[i]);
    stain(t, i, [0.33, 0.335, 0.32], 0.34 * smooth(0.7, 0.98, broad[i]));
  }
  return settle(t, [0.44, 0.452, 0.44], 0.75, 0.15);
});

/** A six-sided net over the tile: `cols` across and `rows` up (even): whose cell (x, y) is in, and how far from its edge, in texels. */
function hexes(x: number, y: number, cols: number, rows: number): readonly [id: number, edge: number, dx: number, dy: number] {
  const [w, h] = [N / cols, N / rows];
  let [d1, d2, id, bx, by] = [1e9, 1e9, 0, 0, 0];
  const row0 = Math.floor(y / h);
  for (let j = row0 - 1; j <= row0 + 1; j++) {
    const odd = ((j % 2) + 2) % 2;
    const c0 = Math.round(x / w - odd * 0.5 - 0.5);
    for (let c = c0 - 1; c <= c0 + 1; c++) {
      const [dx, dy] = [x - (c + 0.5 + odd * 0.5) * w, (y - (j + 0.5) * h) * ((w * 0.866) / h)];
      const d = dx * dx + dy * dy;
      if (d < d1) ([d2, d1, id, bx, by] = [d1, d, (((j % rows) + rows) % rows) * cols + (((c % cols) + cols) % cols), dx, dy]);
      else if (d < d2) d2 = d;
    }
  }
  return [id, (d2 - d1) / (2 * w), bx, by];
}

/** A Paris floor: six-sided tiles of red clay, waxed and trodden, no two of a firing, sunk and lifted with the joists, a few cracked, a few replaced. */
export const tomette = builtFace('tomette', (seed) => {
  const [fine, mid, broad] = [field(100, 100, 2), field(16, 16, 3), field(4, 4, 3)];
  const r = drawsOf(seed, 320);
  const t = bed((q, i, x, y) => {
    const [id, edge, dx, dy] = hexes(x + 0.5 + 0.8 * (mid[i] - 0.5), y + 0.5 + 0.8 * (at(mid, i, 40, 9) - 0.5), 18, 20);
    const chip = r(id, 1) < 0.16 ? 4 * smooth(0.8, 1, at(mid, i, id * 37, id * 11)) : 0;
    const d = edge - 0.6 - 0.5 * fine[i] - chip;
    if (d <= 0 || r(id, 2) < 0.005) {
      set(q, i, [0.21, 0.18, 0.155], 0.7 + 0.5 * fine[i], 0.26);
      return;
    }
    const k = r(id, 3);
    const c: Rgb = k < 0.05 ? [0.33, 0.24, 0.215] : k < 0.1 ? [0.62, 0.5, 0.39] : mixRgb([0.585, 0.375, 0.285], [0.52, 0.315, 0.24], r(id, 4));
    const e = smooth(0, 1.5, d);
    const worn = smooth(0.6, 0.95, broad[i]);
    const crackt = r(id, 5) < 0.1 && Math.abs(dx * Math.cos(k * 40) + dy * Math.sin(k * 40) + 1.6 * (at(field(40, 40, 2), i, id * 3, 1) - 0.5)) < 0.55;
    set(q, i, mixRgb(c, [0.6, 0.45, 0.36], 0.4 * worn), (0.82 + 0.34 * r(id, 6)) * (0.9 + 0.14 * (fine[i] - 0.5) + 0.14 * (at(mid, i, id * 7, id * 13) - 0.5)) * (0.8 + 0.2 * e) * (crackt ? 0.55 : 1), 0.54 + 0.24 * e + 0.14 * (r(id, 7) - 0.5) + (dx * (r(id, 8) - 0.5) + dy * (r(id, 9) - 0.5)) * 0.018 - (crackt ? 0.16 : 0));
  });
  for (let i = 0; i < N * N; i++) stain(t, i, [0.2, 0.16, 0.135], 0.4 * smooth(0.7, 1, at(broad, i, 60, 128)));
  return settle(t, [0.53, 0.4, 0.33], 1, 0.3);
});

/** A Victorian church's floor: encaustic tiles, buff inlaid in red and black, a cross of four petals in every other, borders of set squares, scuffed along the aisle, one cracked, one gone. */
export const encaustic = builtFace('encaustic', (seed) => {
  const [fine, mid, broad] = [field(100, 100, 2), field(16, 16, 3), field(4, 4, 3)];
  const r = drawsOf(seed, 330);
  const own = owners();
  const [BUFF, RED, BLACK, SLATE]: Rgb[] = [[0.52, 0.475, 0.375], [0.38, 0.25, 0.21], [0.17, 0.165, 0.17], [0.28, 0.305, 0.325]];
  const T = 16;
  const t = bed((q, i, x, y) => {
    const [col, row] = [Math.floor(x / T), Math.floor(y / T)];
    const id = row * 16 + col + 1;
    const [px, py] = [(x % T) + 0.5 - T / 2, (y % T) + 0.5 - T / 2];
    const [ax, ay] = [Math.abs(px), Math.abs(py)];
    const [mx, my] = [col % 4, row % 4];
    let c: Rgb;
    if (mx === 0 || my === 0) { // the border: set squares, black in buff, and a slate block where two cross
      if (mx === 0 && my === 0) c = ax + ay < 5.5 ? BUFF : SLATE;
      else { const [along, across] = mx === 0 ? [y % 8, ax] : [x % 8, ay]; c = across > 5.6 ? BLACK : Math.abs(along - 3.5) + across * 0.8 < 4 ? RED : BUFF; }
    } else if (mx === 2 && my === 2) { // the middle of nine: a star
      const [a, d] = [Math.atan2(py, px), Math.hypot(px, py)];
      c = d < 2.2 ? RED : d < 4.6 + 2.4 * Math.cos(a * 4) ? BUFF : d < 7.2 ? BLACK : RED;
    } else if ((mx + my) % 2) { // four petals
      const petal = Math.min(Math.hypot(ax - 3.6, ay - 3.6), 9) < 2.7;
      const ringed = Math.abs(Math.hypot(px, py) - 6.6) < 0.8;
      c = petal || ringed || ax + ay < 1.8 ? BUFF : RED;
    } else c = ax + ay < 7.4 ? (ax + ay < 3 ? RED : SLATE) : BUFF; // a square on its point
    const chip = r(id, 1) < 0.14 ? 5 * smooth(0.8, 1, at(mid, i, id * 37, id * 11)) : 0;
    const d = Math.min(T / 2 - ax, T / 2 - ay) - 0.42 - 0.35 * fine[i] - chip;
    if (d <= 0 || r(id, 2) < 0.012) {
      set(q, i, [0.23, 0.215, 0.19], 0.7 + 0.5 * fine[i], 0.24);
      return;
    }
    own[i] = id;
    const e = smooth(0, 1.2, d);
    const scuffed = smooth(0.3, 0.9, broad[i]) * (0.4 + 0.6 * mid[i]); // sixty years of a congregation, and fifty of dust
    set(q, i, mixRgb(c, [0.34, 0.315, 0.275], 0.62 * scuffed), (0.88 + 0.22 * r(id, 3)) * (0.94 + 0.12 * (fine[i] - 0.5)) * (0.86 + 0.14 * e), 0.6 + 0.2 * e + 0.1 * (r(id, 4) - 0.5));
  });
  for (let k = 0; k < 22; k++) crack(t, r(k, 10) * N, r(k, 11) * N, r(k, 12) * TAU, 24, k + 3300, 0.14, own, 0.1, 0.5);
  for (let i = 0; i < N * N; i++) stain(t, i, [0.19, 0.175, 0.16], 0.55 * smooth(0.55, 1, at(broad, i, 60, 128)));
  return settle(t, [0.35, 0.326, 0.288], 0.9, 0.25);
});

/** Mosaic: thumbnail cubes of stone set by hand in fans, scale over scale, each fan's courses following its curve, its colours its own, a bead between the tips, some of the cubes lost to the bed. */
export const mosaic = builtFace('mosaic', (seed) => {
  const [fine, mid, broad] = [field(100, 100, 2), field(20, 20, 3), field(4, 4, 3)];
  const r = drawsOf(seed, 340);
  const [PALE, WARM, DARK, BLUE, RED, GOLD]: Rgb[] = [[0.5, 0.485, 0.435], [0.43, 0.39, 0.325], [0.2, 0.2, 0.215], [0.27, 0.315, 0.345], [0.37, 0.265, 0.23], [0.43, 0.375, 0.26]];
  const [F, H] = [64, 16]; // a fan's width, and the rise from one row to the next
  const C = 4; // a cube, two inches and a half
  const t = bed((q, i, x, y) => {
    const at1 = (row: number): readonly [fx: number, up: number, col: number] => {
      const across = x + 0.5 + (((row % 2) + 2) % 2 ? F / 2 : 0);
      return [(((across % F) + F) % F) - F / 2, y + 0.5 - row * H, Math.floor(((across % N) + N) % N / F)];
    };
    let row = Math.floor(y / H) - 1; // the lower row's fans lie over the upper's, so the lowest that reaches here
    let [fx, up, col] = at1(row);
    if (Math.hypot(fx, up) >= F / 2) ([fx, up, col] = at1(++row));
    const d = Math.hypot(fx, up);
    const fan = (((row % 16) + 16) % 16) * 4 + col + 1;
    const ring = Math.floor(d / C);
    const n = Math.max(3, Math.round(((ring + 0.5) * C * Math.PI) / C)); // cubes to the half turn of this course
    const a = (Math.atan2(fx, up) / Math.PI + 0.5) * n;
    const id = fan * 4096 + ring * 64 + Math.floor(a);
    const across = ((a % 1) + 1) % 1;
    const e = Math.min((d % C) + 0.0, C - (d % C), Math.min(across, 1 - across) * ((ring + 0.5) * C * Math.PI) / n) - 0.35 * mid[i];
    const lost = at(mid, i, 90, 20) > 0.97 || r(id, 1) < 0.012;
    if (e < 0.3 || lost) {
      set(q, i, [0.3, 0.285, 0.25], (lost ? 0.8 : 0.95) * (0.75 + 0.4 * fine[i]), lost ? 0.22 : 0.42);
      return;
    }
    const set1 = r(fan, 3) < 0.5 ? [RED, WARM] : r(fan, 3) < 0.8 ? [BLUE, WARM] : [GOLD, BLUE];
    const c = ring === 7 ? DARK : ring === 6 ? PALE : ring === 5 ? set1[0] : ring === 4 ? PALE : ring === 3 ? set1[1] : ring === 2 ? set1[0] : ring === 1 ? GOLD : DARK;
    set(q, i, c, (0.76 + 0.44 * r(id, 2)) * (0.92 + 0.12 * fine[i]), 0.72 + 0.16 * (r(id, 3) - 0.5));
  });
  for (let k = 0; k < 5; k++) crack(t, r(k, 10) * N, r(k, 11) * N, r(k, 12) * TAU, 60, k + 3400, 0.12, undefined, 0.3, 0.55);
  for (let i = 0; i < N * N; i++) stain(t, i, [0.27, 0.26, 0.23], 0.6 * smooth(0.45, 1, broad[i]) * (0.4 + 0.6 * mid[i]));
  return settle(t, [0.36, 0.348, 0.312], 0.7, 0.2);
});

/** What the Elder Signs are cut from: grey-green soapstone with a mottle of its own, worn round by more hands than ours, set over with small five-pointed stars and the dots that were their maker's writing, veined and furred with lichen. */
export const starstone = builtFace('starstone', (seed) => {
  const [fine, mid, broad, warp] = [field(80, 80, 3), field(22, 22, 3), field(6, 6, 3), field(5, 7, 4)];
  const r = drawsOf(seed, 350);
  const t = bed((q, i, x, y) => {
    const mottle = smooth(0.62, 0.8, mid[i]);
    const vein = 1 - smooth(0, 0.035, Math.abs(((x * 0.4 + y) / 60 + 2.4 * warp[i]) % 1 - 0.5));
    const pit = 0.5 * smooth(0.965, 0.99, at(fine, i, 40, 90));
    set(q, i, mixRgb(mixRgb([0.35, 0.385, 0.36], [0.27, 0.325, 0.3], mottle), [0.5, 0.53, 0.49], 0.6 * vein), (0.86 + 0.24 * (fine[i] - 0.5) + 0.3 * (broad[i] - 0.5)) * (1 - 0.3 * pit), 0.58 + 0.12 * (broad[i] - 0.5) + 0.08 * (mid[i] - 0.5) + 0.04 * (fine[i] - 0.5) - 0.12 * pit);
  });
  const star = (x: number, y: number, s: number, turn: number, k: number): void => about(x, y, s + 1.5, (i, dx, dy) => {
    const q = Math.hypot(dx, dy);
    const a = Math.abs((((Math.atan2(dy, dx) + turn) / TAU * 5) % 1 + 1) % 1 - 0.5) * 2; // 1 along an arm, 0 between two
    const rim = (s * 0.42) / Math.max(0.42, Math.cos((1 - a) * (Math.PI / 5)) - 0 + (0.42 - 1) * power(a, 0.8));
    const cutIn = Math.max(line(q - rim, 1.1), 0.35 * (q < rim ? 1 : 0)); // its outline cut deep, its field sunk a little
    if (cutIn <= 0) return;
    shade(t, i, lerp(1, k, cutIn));
    t.h[i] -= 0.2 * cutIn;
  });
  for (let k = 0; k < 9; k++) { // one to each of nine places, none over another
    const [x, y, s] = [((k % 3) + 0.25 + 0.5 * r(k, 1)) * (N / 3), (Math.floor(k / 3) + 0.25 + 0.5 * r(k, 2)) * (N / 3), 11 + 8 * r(k, 3)];
    star(x, y, s, r(k, 4) * TAU, 0.42);
    for (let g = 0; g < 15; g++) { // the dots about it, in fives
      const [a, q] = [((g % 5) / 5) * TAU + r(k, 4) * TAU + (Math.floor(g / 5) - 1) * 0.16, s + 5 + 3 * Math.floor(g / 5)];
      about(x + Math.cos(a) * q, y + Math.sin(a) * q, 1.4, (i, dx, dy) => { const c = 1 - smooth(0.6, 1.3, Math.hypot(dx, dy)); shade(t, i, 1 - 0.5 * c); t.h[i] -= 0.16 * c; });
    }
  }
  for (let k = 0; k < 6; k++) crack(t, r(k, 20) * N, r(k, 21) * N, r(k, 22) * TAU, 40 + 40 * r(k, 23), k + 3500, 0.16, undefined, 0.4, 0.5);
  for (let i = 0; i < N * N; i++) stain(t, i, [0.17, 0.2, 0.17], 0.4 * smooth(0.7, 0.96, at(broad, i, 100, 20)));
  for (let k = 0; k < 10; k++) drip(t, r(k, 30) * N, r(k, 31) * N, 30 + 60 * r(k, 32), 4 + 4 * r(k, 33), [0.18, 0.21, 0.18], 0.42, k + 1500);
  for (let k = 0; k < 26; k++) lichen(t, r(k, 40) * N, r(k, 41) * N, 2 + 6 * r(k, 42) ** 2, r(k, 43) < 0.65 ? [0.5, 0.53, 0.45] : [0.47, 0.4, 0.21], k + 1600);
  moss(t, seed, 351, 420, [1, 3], MOSS, 0.6, (i) => t.h[i] < 0.46);
  return settle(t, [0.338, 0.357, 0.351], 1.3, 0.5);
});

/** One stone, dressed: a headstone, a pillar's drum, a block of a field wall, no joint in it: the mason's strokes all but one way, a bed of shell or grit showing, corners of it spalled, streaked by rain, grown over. */
export const hewn = builtFace('hewn', (seed) => {
  const [fine, mid, broad, warp] = [field(90, 90, 3), field(20, 20, 3), field(5, 5, 3), field(4, 6, 3)];
  const r = drawsOf(seed, 360);
  const t = bed((q, i, _x, y) => {
    const bedding = smooth(0.7, 1, Math.abs((((y / 21.333333 + 1.6 * warp[i]) % 1) + 1) % 1 - 0.5) * 2); // (12 beds to the tile)
    const spall = smooth(0.86, 0.9, at(mid, i, 60, 30)) * smooth(0.4, 0.7, at(broad, i, 10, 90));
    const pit = 0.6 * smooth(0.955, 0.985, at(fine, i, 40, 90));
    set(q, i, mixRgb([0.285, 0.302, 0.302], [0.3, 0.298, 0.278], broad[i]), (0.92 + 0.26 * (fine[i] - 0.5) + 0.2 * (mid[i] - 0.5)) * (1 - 0.1 * bedding) * (1 - 0.22 * spall) * (1 - 0.35 * pit), 0.62 + 0.1 * (fine[i] - 0.5) + 0.12 * (mid[i] - 0.5) + 0.1 * (broad[i] - 0.5) - 0.05 * bedding - 0.2 * spall - 0.14 * pit);
  });
  for (let s = 0; s < 2600; s++) { // the chisel
    const [x, y, len, l] = [r(s, 1) * N, r(s, 2) * N, 2 + 5 * r(s, 4), r(s, 5) < 0.6 ? 0.87 : 1.12];
    const a = 1.15 + 0.5 * (at(broad, texel(x, y), 40, 40) - 0.5) + (r(s, 3) - 0.5) * 0.5;
    for (let q = 0; q < len; q++) { const i = texel(x + Math.cos(a) * q, y + Math.sin(a) * q); shade(t, i, l); t.h[i] += (l - 1) * 0.4; }
  }
  for (let k = 0; k < 7; k++) crack(t, r(k, 20) * N, r(k, 21) * N, r(k, 22) * TAU, 26 + 40 * r(k, 23), k + 3600, 0.16, undefined, 0.35, 0.45);
  for (let i = 0; i < N * N; i++) {
    stain(t, i, [0.15, 0.17, 0.155], 0.42 * smooth(0.66, 0.95, at(broad, i, 100, 20)));
    stain(t, i, [0.5, 0.52, 0.49], 0.22 * smooth(0.84, 0.99, at(broad, i, 20, 150)) * mid[i]);
  }
  for (let k = 0; k < 16; k++) drip(t, r(k, 30) * N, r(k, 31) * N, 30 + 70 * r(k, 32), 3 + 5 * r(k, 33), [0.14, 0.158, 0.145], 0.42, k + 1700);
  for (let k = 0; k < 34; k++) lichen(t, r(k, 40) * N, r(k, 41) * N, 1.8 + 6 * r(k, 42) ** 2, r(k, 43) < 0.72 ? [0.43, 0.45, 0.385] : [0.43, 0.36, 0.19], k + 1800);
  moss(t, seed, 361, 700, [1, 3], MOSS, 0.6, (i) => at(broad, i, 100, 20) > 0.68);
  return settle(t, [0.278, 0.294, 0.294], 1.2, 0.4);
});

/** Bone: ivory gone brown, its grain drawn long, pored where it is worn through to the honeycomb, checked with hairlines along its length, a wandering seam where two plates knit. */
export const bone = builtFace('bone', (seed) => {
  const [fine, mid, broad, fibre] = [field(100, 100, 2), field(20, 20, 3), field(5, 4, 3), field(56, 7, 3)];
  const r = drawsOf(seed, 370);
  const own = owners();
  const t = bed((q, i, x, y) => {
    const worn = smooth(0.8, 0.92, at(mid, i, 30, 70) * 0.6 + at(broad, i, 70, 10) * 0.4);
    const cell = cells((x + 0.5) / N, (y + 0.5) / N, 56, seed + 5, 0.9);
    const hollow = worn * smooth(0.42, 0.25, cell.f1);
    set(q, i, mixRgb([0.56, 0.53, 0.45], [0.42, 0.36, 0.27], 0.6 * broad[i]), (0.94 + 0.2 * (fibre[i] - 0.5) + 0.1 * (fine[i] - 0.5) + 0.14 * (mid[i] - 0.5)) * (1 - 0.55 * hollow) * (1 - 0.1 * worn), 0.66 + 0.1 * (fibre[i] - 0.5) + 0.16 * (mid[i] - 0.5) - 0.34 * hollow - 0.08 * worn);
    own[i] = 1;
  });
  for (let k = 0; k < 46; k++) split(t, r(k, 1) * N, r(k, 2) * N, 14 + 50 * r(k, 3), r(k, 4) < 0.5 ? 1 : -1, k + 3700, own);
  for (let k = 0; k < 2; k++) { // the seams, a texel wide, toothed
    let was = NaN;
    for (let y = 0; y < N; y++) {
      const x = (0.2 + 0.5 * k + 0.2 * r(k, 10)) * N + 14 * (at(broad, texel(0, y), 40 * k, 0) - 0.5) + 2.6 * Math.sin((y * TAU) / 8 + 2.4 * mid[texel(3, y)] * TAU);
      const from = Number.isNaN(was) ? x : was;
      for (let q = Math.round(Math.min(from, x)); q <= Math.round(Math.max(from, x)); q++) { const i = texel(q, y); shade(t, i, 0.55); t.h[i] -= 0.2; }
      was = x;
    }
  }
  for (let i = 0; i < N * N; i++) stain(t, i, [0.27, 0.22, 0.155], 0.4 * smooth(0.7, 0.97, at(broad, i, 10, 130)));
  return settle(t, [0.448, 0.434, 0.4], 1.1, 0.3);
});
