/**
 * Worked stone in the secrets' scenes: a stepped dais of worn blocks, a monolith and a leaning slab cut all over by whoever stood them, a
 * runnel for what is let run along it, the tower without a window, and (of wood) boards broken across. (render/scenes/kit.ts;
 * data/sceneKits.ts has their sizes.)
 */

import type { Rng } from '../../core/rng';
import type { FlameHue } from '../flameRamp';
import { ANOMALY, type Rgb } from '../palette';
import type { Piece } from '../propShapes';
import { build, bx, IRON, k, lump, mix, placed, PLANK, plate, ring, rngOf, shaken, sheet, sp, starOf, strand, toneOf, VOID, type G, type ShapeFn } from './kit';

const HUE = { magenta: 'magenta', purple: 'violet', green: 'sickly' } as const satisfies Record<string, FlameHue>;
const TURN = Math.PI * 2;

/** A flat stone laid on its bed: its outline in plan (x, z), from `y` up `tall`, its arrises gone. */
function laid(plan: readonly (readonly [number, number])[], y: number, tall: number, c: Rgb, gap = 0.02): G {
  const mid = plan.reduce((m, q) => [m[0] + q[0] / plan.length, m[1] + q[1] / plan.length] as [number, number], [0, 0] as [number, number]);
  const drawn = plan.map(([x, z]): [number, number] => {
    const far = Math.max(0.01, Math.hypot(x - mid[0], z - mid[1]));
    const s = 1 - Math.min(0.4, (gap * 2.4) / far);
    return [mid[0] + (x - mid[0]) * s, -(mid[1] + (z - mid[1]) * s)];
  });
  return plate(drawn, Math.max(0.01, tall - gap), c, gap * 0.6).rotateX(-Math.PI / 2).translate(0, y + tall / 2, 0);
}

/** Steps of worn blocks about a paved top, some of the lowest gone. `v` 0: eight-sided, 1: square, 2: five-sided; `glow`: a channel cut in the top, lit. */
const dais: ShapeFn = (p) => {
  const [w, d, h] = [p.w, p.d, p.h];
  const rng = rngOf(p);
  const c = toneOf(p, [0.46, 0.45, 0.43]);
  const sides = [8, 4, 5][p.set?.v ?? 0] ?? 8;
  const turn = sides === 4 ? Math.PI / 4 : Math.PI / sides;
  const wide = sides === 4 ? Math.SQRT2 : 1;
  const corner = (i: number, r: number): [number, number] => [Math.sin(turn + (i / sides) * TURN) * r * w * wide, Math.cos(turn + (i / sides) * TURN) * r * d * wide];
  const along = (i: number, t: number, r: number): [number, number] => {
    const [a, b] = [corner(i, r), corner(i + 1, r)];
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  };
  const steps = 3;
  const tall = h / steps;
  const stone: G[] = [];
  const rock: G[] = [];
  for (let s = 0; s < steps; s++) {
    const [out, into] = [1 - s * 0.17, 1 - (s + 1) * 0.17 - 0.05];
    const side = 2 * out * w * Math.sin(Math.PI / sides) * wide;
    const n = Math.max(2, Math.round(side / 0.95));
    for (let i = 0; i < sides; i++) for (let j = 0; j < n; j++) {
      if (s === 0 && rng() < 0.07) {
        const [x, z] = along(i, (j + 0.5) / n, out * 1.04);
        rock.push(placed(shaken(bx(0.5, tall * 0.8, 0.34, 0, 0, 0, k(c, 0.9)), 0.06, rng() * 90), x, tall * 0.3, z, rng() * 6, 0.2, 0.15)); // (heaved out of its place)
        continue;
      }
      const sunk = (rng() - 0.5) * 0.03 - (s === 0 && rng() < 0.15 ? 0.05 : 0);
      const tone = 0.84 + rng() * 0.3 + s * 0.05;
      stone.push(laid([along(i, j / n, out), along(i, (j + 1) / n, out), along(i, (j + 1) / n, into), along(i, j / n, into)], s * tall + sunk, tall, k(c, tone)));
    }
  }
  const inner = 1 - steps * 0.17 - 0.045; // (up to the top step's own slabs, not over them)
  for (let i = 0; i < sides; i++) stone.push(laid([corner(i, inner), corner(i + 1, inner), [0, 0]], h - tall * 0.9, tall * 0.9, k(c, 0.98 + (i % 2) * 0.12), 0.012));
  const rim = Array.from({ length: sides }, (_, i) => { // a moulding under the top step's nosing
    const [a, b] = [corner(i, 0.665), corner(i + 1, 0.665)];
    return placed(bx(Math.hypot(b[0] - a[0], b[1] - a[1]), 0.05, 0.06, 0, 0, 0, k(c, 1.24)), (a[0] + b[0]) / 2, h - tall * 0.16, (a[1] + b[1]) / 2, Math.atan2(-(b[1] - a[1]), b[0] - a[0]));
  });
  const extra: Piece[] = [];
  const glow = p.set?.glow;
  if (glow) {
    const hue = ANOMALY[glow];
    const cut = [ring(w * 0.4, 0.022, 0, 0, 0, k(hue, 0.7), 'y', 40).scale(1, 1, d / w).translate(0, h + 0.012, 0)];
    for (let i = 0; i < sides; i++) cut.push(placed(bx(0.035, 0.012, w * 0.2, 0, 0, w * 0.5, k(hue, 0.55)), 0, h + 0.01, 0, turn + (i / sides) * TURN));
    extra.push({ mat: 'glow', geo: build({ glow: cut })[0]!.geo! });
  }
  return build({ stone: [...stone, ...rim], rock }, extra, { low: 0.6, reach: 0.5, metres: 1.8 });
};

/** Signs in rows on a face, cut or raised: `at` stands a sign at (across, up) of the face. */
function signs(rng: Rng, n: number, rows: number, s: number, c: () => Rgb, at: (u: number, v: number) => readonly [number, number, number], ry = 0): G[] {
  const out: G[] = [];
  for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) {
    if (rng() < 0.14) continue;
    const [x, y, z] = at((i + 0.5) / n, (r + 0.5) / rows);
    const lay = (g: G): G => placed(g, x, y, z, ry, 0, (rng() - 0.5) * 0.25);
    const col = c();
    const kind = Math.floor(rng() * 5);
    if (kind === 0) out.push(lay(ring(s * 0.8, s * 0.15, 0, 0, 0, col, 'z', 12, 4.8)), lay(sp(s * 0.2, 0, 0, 0, col)));
    else if (kind === 1) for (const q of [-1, 0, 1]) out.push(lay(bx(s * 0.2, s * (1.5 - Math.abs(q) * 0.5), 0.03, q * s * 0.55, 0, 0, col)));
    else if (kind === 2) out.push(lay(plate(starOf(3, s * 0.95, 0.35, r), 0.03, col)));
    else if (kind === 3) out.push(lay(strand([[-s * 0.8, -s * 0.5, 0], [-s * 0.1, s * 0.7, 0], [s * 0.4, -s * 0.2, 0], [s * 0.9, s * 0.5, 0]], s * 0.14, s * 0.06, col, 5)));
    else out.push(lay(ring(s * 0.42, s * 0.13, -s * 0.4, 0, 0, col, 'z', 9)), lay(ring(s * 0.42, s * 0.13, s * 0.45, s * 0.1, 0, col, 'z', 9)));
  }
  return out;
}

/** A squared stone run up with a taper: its corners worn, its head broken on a slant, turned about itself by `twist` on the way up. */
function shaft(w: number, d: number, h: number, c: Rgb, salt: number, o: { taper: number; twist: number; slant: number; square: number }): { body: G; cap: G } {
  const at = (u: number, v: number): [number, number, number] => {
    const a = u * TURN;
    const sq = 1 / Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a))) ** o.square;
    const worn = 1 + 0.035 * Math.sin(a * 5 + v * 9 + salt) + 0.025 * Math.sin(a * 11 - v * 23 + salt * 3) - (v > 0.93 ? (v - 0.93) * 2.2 : 0);
    const s = (1 - o.taper * v) * sq * worn * 0.94;
    const [x, z] = [Math.sin(a) * w * s, Math.cos(a) * d * s];
    const t = o.twist * v;
    const y = h * v * (1 - (v > 0.5 ? (v - 0.5) * o.slant * (0.5 + 0.5 * Math.sin(a + salt)) : 0));
    return [x * Math.cos(t) + z * Math.sin(t), y, z * Math.cos(t) - x * Math.sin(t)];
  };
  const body = sheet(36, 24, (u, v) => {
    const vein = Math.abs(Math.sin(u * 19 + Math.sin(v * 9 + salt) * 2)) ** 6;
    const run = 0.12 * Math.sin(u * 61 + salt) * (1 - v * 0.4); // (what has run down it)
    return k(c, 0.82 + 0.22 * v + run + vein * 0.25);
  }, at);
  const cap = sheet(18, 2, k(c, 1.28), (u, v) => {
    const [q, m] = [at(u, 0.998), [0, 1, 2].map((i) => (at(0, 0.998)[i]! + at(0.5, 0.998)[i]!) / 2)];
    return [q[0] + (m[0]! - q[0]) * v, q[1] + (m[1]! - q[1]) * v + 0.05 * Math.sin(v * 9 + u * 20), q[2] + (m[2]! - q[2]) * v];
  });
  return { body, cap };
}

/** A tall stone, squared once: signs in rows down its two broad faces and long things in relief climbing it. `glow`: the signs are lit from in the cuts. */
const monolith: ShapeFn = (p) => {
  const [w, d, h] = [p.w, p.d, p.h];
  const rng = rngOf(p);
  const c = toneOf(p, [0.36, 0.38, 0.38], 0.7);
  const { body, cap } = shaft(w, d, h, c, p.seed % 13, { taper: 0.26, twist: 0, slant: 0.22, square: 0.86 });
  const glow = p.set?.glow;
  const hue = glow ? ANOMALY[glow] : null;
  const face = (v: number): number => d * 0.94 * (1 - 0.26 * v);
  const cuts = [1, -1].flatMap((side) => signs(rng, Math.max(3, Math.round(w * 4)), 9, w * 0.15, () => (hue ? k(hue, 0.5 + rng() * 0.45) : k(c, 0.42 + rng() * 0.14)), (u, v) => {
    const y = 0.18 + v * 0.62;
    return [(u - 0.5) * w * 1.5 * (1 - 0.26 * y), y * h, side * (face(y) + 0.012)];
  }));
  const relief = [0, 1, 2, 3].map((i) => { // arms of something, from behind its foot round to its face
    const [s, up] = [i % 2 ? 1 : -1, 0.28 + rng() * 0.5];
    const pts = Array.from({ length: 7 }, (_, j): [number, number, number] => {
      const v = (j / 6) * up;
      return [s * w * (1.02 - j * 0.13 + 0.1 * Math.sin(j * 1.7 + i)) * (1 - 0.26 * v), 0.05 + v * h, (i < 2 ? 1 : -1) * face(v) * (0.98 + 0.02 * j)];
    });
    return strand(pts, w * 0.14, w * 0.035, k(c, 0.95), 7);
  });
  const foot = Array.from({ length: 7 }, (_, i) => {
    const [a, s] = [i * 0.93 + rng(), 0.16 + rng() * 0.22];
    return placed(lump(s, s * 1.1, rng, k(c, 0.8), k(c, 1.1), 0.4, { seg: 7, rows: 5 }), Math.sin(a) * w * 1.25, -0.05, Math.cos(a) * d * 1.5);
  });
  const extra: Piece[] = hue ? [{ mat: 'glow', geo: build({ glow: cuts })[0]!.geo! }] : [];
  return build({ rock: [body, cap, ...relief, ...foot], ...(!hue && { stone: cuts }) }, extra, { low: 0.55, reach: 1.4, metres: 2 });
};

/** A slab broad as a house's side, turned about itself as it goes up, so that no two of its corners agree; a border of signs, and a face in it if one stands back. */
const slab: ShapeFn = (p) => {
  const [w, d, h] = [p.w, p.d, p.h];
  const rng = rngOf(p);
  const c = toneOf(p, [0.34, 0.37, 0.37], 0.7);
  const twist = 0.34 * (p.seed % 2 ? 1 : -1);
  const { body, cap } = shaft(w, d, h, c, p.seed % 11, { taper: 0.18, twist, slant: 0.5, square: 0.96 });
  const on = (x: number, v: number, side: number, lift = 0.02): readonly [number, number, number] => {
    const t = twist * v;
    const z = side * (d * 0.95 * (1 - 0.18 * v) + lift);
    return [x * Math.cos(t) + z * Math.sin(t), v * h, z * Math.cos(t) - x * Math.sin(t)];
  };
  const dark = (): Rgb => k(c, 0.44 + rng() * 0.12);
  const marks: G[] = [];
  for (const side of [1, -1]) {
    for (const edge of [-1, 1]) marks.push(...signs(rng, 1, 8, w * 0.1, dark, (_, v) => on(edge * w * 0.7 * (1 - 0.18 * v), 0.1 + v * 0.66, side), twist * 0.5));
    const [ex, ev] = [w * 0.24, 0.5];
    for (const s of [-1, 1]) { // two long eyes, and what hangs under them
      const [x, y, z] = on(s * ex, ev, side);
      marks.push(placed(ring(w * 0.13, 0.05, 0, 0, 0, k(c, 1.2), 'z', 16).scale(1, 0.5, 1), x, y, z, twist * ev, 0, s * 0.35), placed(sp(w * 0.06, 0, 0, 0, dark(), 1.3, 0.6, 0.5), x, y, z, twist * ev));
    }
    for (let i = 0; i < 7; i++) {
      const u = (i - 3) / 3;
      marks.push(strand(Array.from({ length: 6 }, (_, j) => on(u * w * (0.16 + j * 0.055) + Math.sin(j * 1.4 + i) * w * 0.035, 0.4 - j * 0.055 - Math.abs(u) * 0.01, side, 0.03)), w * 0.045, w * 0.016, k(c, 1.08), 6));
    }
  }
  const foot = Array.from({ length: 6 }, (_, i) => placed(shaken(bx(0.4 + rng() * 0.5, 0.3 + rng() * 0.3, 0.4, 0, 0, 0, k(c, 0.95)), 0.08, i * 7), (rng() - 0.5) * w * 2, 0.06, (i % 2 ? 1 : -1) * (d * 1.2 + rng() * 0.4), rng() * 6, 0.3, 0.2));
  return build({ rock: [body, cap, ...foot], stone: marks }, [], { low: 0.55, reach: 1.6, metres: 2.4 });
};

/** A gutter of worn kerbs with something running along it. */
const runnel: ShapeFn = (p) => {
  const [w, d, h] = [p.w, p.d, p.h];
  const rng = rngOf(p);
  const c = toneOf(p, [0.42, 0.42, 0.41]);
  const n = Math.max(3, Math.round((w * 2) / 0.62));
  const stone: G[] = [];
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
    const long = (w * 2) / n;
    stone.push(placed(shaken(bx(long - 0.03, h * (0.85 + rng() * 0.25), d * 0.42, 0, 0, 0, k(c, 0.86 + rng() * 0.3)), 0.014, i * 5 + s), -w + (i + 0.5) * long, h * 0.42, s * d * 0.74, (rng() - 0.5) * 0.06, 0, (rng() - 0.5) * 0.04));
  }
  const glow = p.set?.glow;
  const hue: Rgb = glow ? ANOMALY[glow] : [0.05, 0.07, 0.07];
  const run = sheet(28, 4, (u, v) => k(hue, (0.12 + 0.34 * Math.abs(Math.sin(u * 17 + Math.sin(v * 5) * 2)) ** 2) * Math.sin(v * Math.PI) ** 0.5), (u, v) => [-w + u * w * 2, h * 0.56 + 0.012 * Math.sin(u * 40 + v * 6), (v - 0.5) * d * 1.1]);
  return build({ stone }, [{ mat: 'glow', geo: build({ glow: [run] })[0]!.geo! }], { low: 0.6, reach: 0.4 });
};

/** Boards broken across and flung down, their ends in splinters, nails still in some. `v` 1: burnt. */
const boardsDown: ShapeFn = (p) => {
  const [w, d] = [p.w, p.d];
  const rng = rngOf(p);
  const own = toneOf(p, p.set?.v === 1 ? [0.1, 0.09, 0.085] : PLANK, 0.6);
  const wood: G[] = [];
  const metal: G[] = [];
  const ragged = (long: number, half: number): [number, number][] => {
    const end = (x: number, s: number): [number, number][] => Array.from({ length: 6 }, (_, i): [number, number] => [x + s * (i % 2 ? 0.02 : 0.08 + rng() * 0.2), s * (half - (i / 5) * half * 2)]);
    return [...end(long / 2, 1).reverse(), ...end(-long / 2, -1).reverse()];
  };
  for (let i = 0; i < 6; i++) {
    const [long, half] = [0.7 + rng() * 1.1, 0.07 + rng() * 0.05];
    const c = mix(own, k(own, 1.5), rng() * 0.5);
    const lift = i > 3 ? 0.1 + rng() * 0.08 : 0;
    const lay = (g: G): G => placed(g.rotateX(-Math.PI / 2), 0, 0.03 + i * 0.008 + lift, 0, 0, 0, i > 3 ? 0.12 : 0).rotateY(turn).translate(x, 0, z);
    const [turn, x, z] = [rng() * TURN, (rng() - 0.5) * w * 1.3, (rng() - 0.5) * d * 1.3];
    wood.push(lay(plate(ragged(long, half), 0.028, c)));
    if (i % 2) for (const s of [-1, 1]) metal.push(lay(placed(bx(0.012, 0.012, 0.09, 0, 0, 0, IRON), s * long * 0.3, 0, 0.05, 0.2)));
  }
  for (let i = 0; i < 12; i++) wood.push(placed(plate([[-0.1 - rng() * 0.14, 0], [0, 0.012 + rng() * 0.012], [0.1 + rng() * 0.12, 0], [0, -0.012]], 0.012, k(own, 1.3 + rng() * 0.4)).rotateX(-Math.PI / 2), (rng() - 0.5) * w * 2, 0.02, (rng() - 0.5) * d * 2, rng() * TURN, 0, (rng() - 0.5) * 0.3));
  return build({ wood, metal }, [], { low: 0.7, reach: 0.2, metres: 1 });
};

/** The tower that has no window: seven sides of black courses drawn in as they go up, a rib at every corner, a mouth of a door, and a crown broken like teeth. */
const tower: ShapeFn = (p) => {
  const [w, h] = [p.w, p.h];
  const rng = rngOf(p);
  const c = toneOf(p, [0.2, 0.19, 0.24], 0.6);
  const sides = 7;
  const r = (y: number): number => w * (0.94 - 0.42 * (y / h) ** 0.8 + 0.12 * Math.max(0, y / h - 0.86) * 7);
  const at = (i: number, y: number, s = 1): [number, number] => [Math.sin(((i + 0.5) / sides) * TURN) * r(y) * s, Math.cos(((i + 0.5) / sides) * TURN) * r(y) * s];
  const rows = Math.round(h / 0.95);
  const tall = h / rows;
  const door = h * 0.2;
  const stone: G[] = [];
  for (let q = 0; q < rows; q++) for (let i = 0; i < sides; i++) { // each course its own block to a side, in two, their joints crossing
    const y = q * tall;
    const cut = 0.36 + ((q * 5 + i * 3) % 4) * 0.1;
    if (i === sides - 1 && y < door) continue; // (the side its door is in)
    if (q > rows - 4 && rng() < (q - rows + 4) * 0.24) continue; // (its head is broken)
    const [a, b, m, n] = [at(i, y), at(i + 1, y), at(i, y, 0.82), at(i + 1, y, 0.82)];
    const between = (u: readonly [number, number], v: readonly [number, number], t: number): [number, number] => [u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t];
    const out = 1 + (rng() - 0.5) * 0.03;
    const push = (u: [number, number]): [number, number] => [u[0] * out, u[1] * out];
    const tone = (): Rgb => k(c, 0.78 + rng() * 0.42 + (q % 6 === 5 ? 0.35 : 0));
    stone.push(laid([push(a), push(between(a, b, cut)), between(m, n, cut), m], y, tall, tone(), 0.03), laid([push(between(a, b, cut)), push(b), n, between(m, n, cut)], y, tall, tone(), 0.03));
  }
  const rock: G[] = [];
  for (let i = 0; i < sides; i++) { // ribs, thicker at the foot, going on past the head of it as horns
    const pts = Array.from({ length: 9 }, (_, j): [number, number, number] => {
      const y = (j / 8) * h * (1.02 + (i % 3) * 0.05);
      const [x, z] = at(i, Math.min(y, h), j === 0 ? 1.2 : j === 8 ? 1.16 : 1.03);
      return [x, y - 0.2, z];
    });
    rock.push(strand(pts, w * 0.13, w * 0.035, k(c, 1.05), 5, 20));
  }
  const [dw, dz] = [w * 0.24, r(0) * Math.cos(Math.PI / sides)];
  const mouth: G[] = [];
  for (let i = 0; i <= 8; i++) { // its door: a mouth of leaning blocks
    const a = (i / 8) * Math.PI;
    const [x, y] = [Math.cos(a) * dw * 1.25, Math.sin(a) ** 0.7 * door * 0.92];
    mouth.push(placed(shaken(bx(w * 0.13, door * 0.2, w * 0.24, 0, 0, 0, k(c, 1.2 + rng() * 0.3)), 0.03, i), x, y + door * 0.06, dz * 0.97, 0, 0, a - Math.PI / 2));
  }
  const cheeks = [-1, 1].map((s) => placed(shaken(bx(w * 0.42, door * 1.05, w * 0.12, 0, 0, 0, k(c, 0.9)), 0.03, s + 5), s * (dw * 1.25 + w * 0.2), door * 0.52, dz * 0.93));
  const lintel = placed(shaken(bx(w * 1, door * 0.18, w * 0.2, 0, 0, 0, k(c, 1.1)), 0.03, 9), 0, door * 1.06, dz * 0.92);
  const dark = sheet(10, 6, (_, v) => k(VOID, 1 + v), (u, v) => [(u - 0.5) * dw * 2.6, v * door, dz * 0.84]);
  const roof = sheet(sides * 2, 2, k(c, 0.4), (u, v) => {
    const s = r(h * 0.86) * 0.86 * (1 - v);
    return [Math.sin(u * TURN) * s, h * 0.86, Math.cos(u * TURN) * s];
  });
  const rubble = Array.from({ length: 14 }, (_, i) => {
    const a = i * 0.45 + rng() * 0.2 + 0.5;
    const s = 0.25 + rng() * 0.5;
    return placed(shaken(bx(s * 1.4, s, s, 0, 0, 0, k(c, 0.9 + rng() * 0.3)), s * 0.12, i * 3), Math.sin(a) * w * (1.05 + rng() * 0.35), s * 0.3, Math.cos(a) * w * (1.05 + rng() * 0.35), rng() * 6, rng() * 0.5, rng() * 0.4);
  });
  const glow = p.set?.glow;
  const extra: Piece[] = glow ? [{ mat: 'glow', light: 'sigil', hue: HUE[glow], at: [0, door * 0.5, dz + 0.8], haloGain: 0.15, power: 1.2 }, { mat: 'glow', light: 'sigil', hue: HUE[glow], at: [0, h * 0.62, w * 1.5], haloGain: 0, power: 1.8 }] : [];
  return build({ stone: [...stone, ...mouth, ...cheeks, lintel], rock: [...rock, ...rubble], cloth: [dark, roof] }, extra, { low: 0.5, reach: 3, metres: 2.2 });
};

export const SHAPES: Readonly<Record<string, ShapeFn>> = {
  sc_dais: dais, sc_monolith: monolith, sc_slab: slab, sc_runnel: runnel, sc_boards: boardsDown, sc_lightless: tower,
};
