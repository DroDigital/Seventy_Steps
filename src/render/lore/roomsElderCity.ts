/**
 * The Elder Things' city ("At the Mountains of Madness", 2026-12-12). Every room's walls carved in the bands Dyer read the city's
 * history from: "a continuous band of bas-reliefs" between plain borders, the Elder Things themselves in it, their barrels, star-heads
 * and folded wings, and between the figures the "cartouches" of dots that were their writing; an arabesque band higher. Where no room of
 * the place lies beyond a wall, the dead city rises over it into the open sky: terraced towers five-pointed in plan, cones, a bridge
 * flung between two towers far up. In the abyss's hall, where the tunnel comes up from the sunless sea, the shoggoth's black slime
 * trails from the tunnel's mouth across the floor. Nothing here has a collider. Render only.
 */

import { tint } from '../meshKit';
import type { RoomOwnFn } from '../roomOwn';
import type { Rgb } from '../palette';
import type { Side } from '../roomWalls';
import { trail } from '../spill';
import { star } from './shapesElderCity';
import { ball, bx, dr, hsh, mul, pen, type Geo, type Pen } from './wakingBKit';

const SLATE: Rgb = [0.34, 0.36, 0.4];
const RIME: Rgb = [0.78, 0.82, 0.88];
const SLIME: Rgb = [0.03, 0.035, 0.04];
const SIDES: readonly Side[] = ['u+', 'u-', 'v+', 'v-'];

/** One stretch of the band, `w` wide, built in a wall's frame (x along it, y up, z out of its face) between `y0` and `y1`: an Elder Thing (k even) or a cartouche of dots (k odd). */
function bandModule(w: number, y0: number, y1: number, k: number, c: Rgb, seed: number): Geo[] {
  const g: Geo[] = [];
  const h = y1 - y0;
  const deep = mul(c, 0.72);
  if (k % 2 === 0) {
    const s = h / 1.2; // the figure's scale by the band's height
    g.push(bx(0.26 * s, 0.56 * s, 0.07, 0, y0 + 0.24 * s, 0.035, c)); // the barrel of its body
    for (const e of [-1, 1]) g.push(bx(0.04 * s, 0.56 * s, 0.09, e * 0.1 * s, y0 + 0.24 * s, 0.045, mul(c, 1.12))); // two of its ridges
    g.push(star(0.17 * s, 0.07 * s, 0, 0.06, mul(c, 1.1)).rotateX(Math.PI / 2).translate(0, y0 + 0.92 * s, 0)); // the star of its head
    g.push(bx(0.06 * s, 0.1 * s, 0.06, 0, y0 + 0.8 * s, 0.03, c)); // its neck
    const fold = hsh(seed, k) > 0.5 ? 1 : -1;
    for (const e of [-1, 1]) g.push(bx(0.06 * s, 0.5 * s, 0.04, 0, -0.25 * s, 0.02, deep).rotateZ(e * fold * 0.25).translate(e * 0.24 * s, y0 + 0.55 * s, 0)); // its wings, folded
    g.push(star(0.16 * s, 0.06 * s, 0, 0.05, mul(c, 1.05)).rotateX(Math.PI / 2).translate(0, y0 + 0.12 * s, 0)); // the starfish of its feet
  } else {
    const [cw, ch] = [w * 0.5, h * 0.62];
    const yc = y0 + h / 2;
    g.push(bx(cw, 0.035, 0.05, 0, yc + ch / 2, 0.025, c), bx(cw, 0.035, 0.05, 0, yc - ch / 2 - 0.035, 0.025, c), bx(0.035, ch, 0.05, -cw / 2, yc - ch / 2, 0.025, c), bx(0.035, ch, 0.05, cw / 2, yc - ch / 2, 0.025, c)); // the cartouche's frame
    const rows = 3 + Math.floor(hsh(k, seed) * 2);
    for (let r = 0; r < rows; r++) for (let q = 0; q < 3; q++) if (hsh(r + seed, q + k) > 0.25) g.push(ball(0.028, (q - 1) * cw * 0.28, yc - ch / 2 + ((r + 0.5) / rows) * ch, 0.035, mul(c, 1.15), 0.7, 0)); // its writing in dots
  }
  return g;
}

/** The bands of carving round a room's walls, where they are clear of doorways and of what stands against them. */
function bands(p: Pen, c: Rgb, seed: number): void {
  const rows: [number, number][] = [[1.1, 2.3], [2.85, 4.05]];
  for (const side of SIDES) {
    for (const [i, [y0, y1]] of rows.entries()) { // (2026-12-22: each band over all of its wall that is free at its own height: the higher ran no further than the lower, which the slabs and the buttresses stop)
      for (const [k, { s, w }] of p.bays(side, 1.7, y0 - 0.15, i ? 4.9 : y1 + 0.15).entries()) {
        const g: Geo[] = [bx(w + 0.01, 0.1, 0.1, 0, y0 - 0.12, 0.05, mul(c, 1.08)), bx(w + 0.01, 0.1, 0.1, 0, y1 + 0.02, 0.05, mul(c, 1.08))]; // the plain borders
        g.push(...bandModule(w, y0, y1, k + i, mul(c, 0.95 + 0.1 * hsh(k, i)), seed + i * 17));
        if (i) for (let q = 0; q < 4; q++) g.push(bx(0.24, 0.24, 0.05, 0, -0.12, 0.025, mul(c, 1.05)).rotateZ(Math.PI / 4).translate(-w / 2 + (q + 0.5) * (w / 4), 4.67, 0)); // the arabesque's lozenges, higher
        p.put('trim', ...g.map((q) => p.onWall(side, q, s)));
      }
    }
  }
}

/** Whether a point (u, v) of this room's frame lies in no room of the place (with a margin). */
function open(p: Pen, u: number, v: number, margin: number): boolean {
  const q = p.x.at(u, v);
  return p.x.d.rooms.every((r) => q.x < r.rect.x0 - margin || q.x > r.rect.x1 + margin || q.z < r.rect.z0 - margin || q.z > r.rect.z1 + margin);
}

/** A tower of the city: terraces five-pointed in plan, each smaller and turned, a cone or a flat crown; its foot well below the floor (it rises from the city's lower ground). */
function tower(u: number, v: number, r: number, h: number, seed: number, c: Rgb): Geo[] {
  const g: Geo[] = [];
  let [y, rr, turn] = [-6, r, hsh(seed, 1) * Math.PI];
  const tiers = 3 + Math.floor(hsh(seed, 2) * 3);
  for (let t = 0; t < tiers; t++) {
    const th = (h / tiers) * (0.8 + 0.4 * hsh(seed, t));
    g.push(star(rr, rr * 0.55, y, y + th, mul(c, 0.85 + 0.25 * hsh(t, seed)), turn, rr * 0.93, rr * 0.51));
    g.push(star(rr * 0.97, rr * 0.53, y + th - 0.03, y + th + 0.25, RIME, turn)); // rime on the terrace
    y += th + 0.22;
    rr *= 0.72;
    turn += Math.PI / 5;
  }
  if (hsh(seed, 7) < 0.55) g.push(dr(rr * 1.1, 0.05, rr * 2.4, 0, y, 0, mul(c, 0.9), 10)); // a cone for its crown
  return g.map((q) => q.translate(u, 0, v));
}

/** The dead city over the walls on the side `side`: `n` towers and cones, `from`..`to` metres beyond the wall, where no room of the place is; a bridge between the two nearest. */
function city(p: Pen, side: Side, n: number, from: number, to: number, seed: number): void {
  const c = mul(SLATE, 0.8);
  const spots: [number, number, number][] = [];
  for (let k = 0; k < n * 3 && spots.length < n; k++) {
    const s = (hsh(seed, k) * 2 - 1) * (p.inner + 6);
    const d = from + hsh(k, seed) * (to - from);
    const [u, v] = p.wallAt(side, s, -d);
    const r = 2.2 + hsh(k + 9, seed) * 3.2;
    if (!open(p, u, v, r + 2) || spots.some(([a, b, q]) => Math.hypot(a - u, b - v) < q + r + 3)) continue;
    spots.push([u, v, r]);
  }
  const g: Geo[] = [];
  for (const [i, [u, v, r]] of spots.entries()) {
    const cone = hsh(seed, i + 40) < 0.3;
    const h = 14 + hsh(i, seed) * 26;
    if (cone) g.push(dr(r * 1.3, 0.1, h * 0.8, u, -6, v, mul(c, 0.9), 12), dr(r * 1.32, r * 1.2, 0.3, u, h * 0.25, v, RIME, 12));
    else g.push(...tower(u, v, r, h, seed + i * 31, c));
  }
  if (spots.length >= 2) { // a bridge flung far up between the first two
    const [[u0, v0], [u1, v1]] = spots;
    const len = Math.hypot(u1 - u0, v1 - v0);
    const yaw = Math.atan2(u1 - u0, v1 - v0);
    g.push(bx(1.6, 0.6, len, 0, 0, 0, mul(c, 0.95)).translate(0, 12, 0).rotateY(yaw).translate((u0 + u1) / 2, 0, (v0 + v1) / 2), bx(1.62, 0.12, len, 0, 0, 0, RIME).translate(0, 12.6, 0).rotateY(yaw).translate((u0 + u1) / 2, 0, (v0 + v1) / 2));
  }
  if (g.length) p.put('wall', ...g);
}

/** The shoggoth's trail: black slime spread from (u0, v0) to (u1, v1), narrowing as it goes, glistening: one skin of it over the floor and its inlays (2026-12-22: render/spill.ts; its discs lay in the inlays' face and in one another's). */
function slimeTrail(p: Pen, u0: number, v0: number, u1: number, v1: number, seed: number): void {
  const len = Math.hypot(u1 - u0, v1 - v0);
  const [du, dv] = [(u1 - u0) / len, (v1 - v0) / len];
  const line: [number, number, number][] = [];
  for (let t = 0; t <= len; t += 0.7) {
    const off = 0.6 * Math.sin(t * 0.55 + seed * 1.7); // it wanders
    line.push([u0 + du * t - dv * off, v0 + dv * t + du * off, (2.6 - (1.6 * t) / len + 0.6 * hsh(Math.round(t), seed)) / 2]);
  }
  p.put('shine', tint(trail(line, 0.055), SLIME));
}

/** The hall of the abyss: the bands round its walls, the city over three of them, the slime from the tunnel's mouth. */
const abyss: RoomOwnFn = (x) => {
  const p = pen(x);
  bands(p, mul(x.c, 1.05), 3);
  city(p, 'v+', 7, 5, 40, 11);
  city(p, 'u+', 4, 5, 30, 23);
  city(p, 'u-', 4, 5, 30, 37);
  slimeTrail(p, 11.6, 0, 4, 3.2, 5); // from the black tunnel's mouth (data/hallSetsEarth.ts: 90 degrees from the way in) toward the middle
  slimeTrail(p, 11.6, -1, 15, -12, 9);
};

/** A room of the city: its bands, the city over it where nothing of the place lies beyond. */
const carved = (n: number, seed: number): RoomOwnFn => (x) => {
  const p = pen(x);
  const lane = x.r.def.kind === 'corridor';
  if (!lane) bands(p, mul(x.c, 1.05), seed); // (a corridor's walls are not sure: pen's `inner`)
  for (const [i, side] of SIDES.entries()) city(p, side, n, lane ? 12 : 6, lane ? 30 : 26, seed + i * 101);
};

export const EC_ROOMS: Readonly<Record<string, RoomOwnFn>> = {
  'elder_city/abyss': abyss,
  'elder_city/plaza': carved(3, 1),
  'elder_city/observatory': carved(4, 2),
  'elder_city/murals': carved(3, 4),
  'elder_city/sketches': carved(3, 5),
  'elder_city/hatchery': carved(3, 6),
  'elder_city/arcade': carved(2, 7),
  'elder_city/tunnels': carved(2, 8),
  'elder_city/warren': carved(2, 9),
  'elder_city/gallery': carved(2, 10),
  'elder_city/frieze': carved(2, 12),
  'elder_city/gate': carved(3, 13),
};
