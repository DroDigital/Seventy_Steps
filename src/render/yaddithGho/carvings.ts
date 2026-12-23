/** Everything carved in the crypt, cut once and laid out in one picture (carving.ts, reliefs.ts), and the stones it is carved on: slabs whose face is that picture's, broken where they are broken. */

import type { V3 } from '../../core/geom';
import { createRng, type Rng } from '../../core/rng';
import type { Vec3 } from '../../data/tuning';
import { CRYPT } from '../../data/yaddithGho';
import { sheetOf, type Relief } from './carving';
import { add, blend, cross, times, unit, v, type Stonework } from './mason';
import { PICTURES, theDoor, theSigns, wear } from './reliefs';
import { cut, type Cell, type XZ } from './voronoi';
import { frameOf, prismPile } from './walls';

const UNIT = 64; // texels to a unit of UV (render/textures.ts)
const TEXELS = 32; // and to a metre
const CELL = 0.7; // metres: a carved face is laid in pieces about this broad, so that the fire's light falls off along it

export type Sheet = ReturnType<typeof sheetOf<string>>;

const STRIPS = 3;
let made: Sheet | null = null;

/** The picture of all the reliefs, cut once, a relief at a time. */
export function* cutCarvings(): Generator<void, Sheet> {
  if (made) return made;
  const cuts = new Map<string, Relief>();
  const all: Record<string, Relief> = {};
  for (const [i, p] of CRYPT.panels.entries()) {
    const key = `${p.picture}${p.w}x${p.h}`;
    let c = cuts.get(key);
    if (!c) {
      cuts.set(key, (c = PICTURES[p.picture](p.w, p.h, 11 + i)));
      yield;
    }
    all[`panel${i}`] = wear(c, 31 + i);
    yield;
  }
  const door = theDoor(...CRYPT.slab.texels, 4);
  yield;
  all.door = wear(door, 90);
  for (let k = 0; k < STRIPS; k++) {
    yield;
    all[`signs${k}`] = wear(theSigns(...CRYPT.stele.strip, 50 + k), 60 + k);
  }
  return (made = sheetOf(all, 1024));
}

/** A slab's face, `out` toward who looks at it: `right` and `up` are along it, `size` metres; the corners broken off it lie beyond each line of `broken` (its own metres). */
interface FaceOf {
  at: V3; // its lower left corner
  right: V3;
  up: V3;
  size: readonly [number, number];
  place: { x: number; y: number };
  broken?: readonly { at: XZ; out: XZ }[];
  tone: Vec3 | ((x: number, y: number) => Vec3);
}

function broken(c: Cell, lines: FaceOf['broken']): Cell {
  for (const l of lines ?? []) {
    const d = Math.hypot(...l.out);
    c = cut(c, l.at[0], l.at[1], l.out[0] / d, l.out[1] / d, -2);
  }
  return c;
}

/** Lays a carved face on `w` (its UVs in the picture's own texels), and gives its outline. */
function carvedFace(w: Stonework, f: FaceOf): V3[] {
  const [W, H] = f.size;
  const at = ([x, y]: XZ): V3 => add(add(f.at, f.right, x), f.up, y);
  const uv = ([x, y]: XZ): [number, number] => [(f.place.x + x * TEXELS) / UNIT, (f.place.y + y * TEXELS) / UNIT];
  const [n, m] = [Math.max(1, Math.round(W / CELL)), Math.max(1, Math.round(H / CELL))];
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const [x0, x1, y0, y1] = [(i / n) * W, ((i + 1) / n) * W, (j / m) * H, ((j + 1) / m) * H];
    const c = broken({ poly: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], of: [0, 0, 0, 0] }, f.broken);
    if (c.poly.length < 3) continue;
    w.face(c.poly.map(at), c.poly.map((p) => (typeof f.tone === 'function' ? f.tone(p[0], p[1]) : f.tone)), c.poly.map(uv));
  }
  return broken({ poly: [[0, 0], [W, 0], [W, H], [0, H]], of: [0, 0, 0, 0] }, f.broken).poly.map(at);
}

/** The sides of a slab, from its outline back by `deep` metres along `back`, and the far face if it is seen. */
function sides(w: Stonework, outline: readonly V3[], back: V3, deep: number, tone: Vec3, closed = false): void {
  const far = outline.map((p) => add(p, back, deep));
  const n = outline.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    w.face([outline[j], outline[i], far[i], far[j]], times(tone, 0.8));
  }
  if (closed) w.face([...far].reverse(), times(tone, 0.7));
}

/** A corner or two gone from a slab `W` by `H`. */
function breaksOf(W: number, H: number, rng: Rng, most: number): { at: XZ; out: XZ }[] {
  const lines: { at: XZ; out: XZ }[] = [];
  for (const [x, y] of [[0, H], [W, H], [W, 0], [0, 0]]) {
    if (rng() > (y ? 0.75 : 0.3)) continue;
    const [a, b] = [W * (0.08 + most * rng()), H * (0.06 + most * 0.8 * rng())];
    const [sx, sy] = [x ? 1 : -1, y ? 1 : -1];
    lines.push({ at: [x - sx * a, y], out: [sx * b, sy * a] }, { at: [x - sx * a * 0.62, y - sy * b * 0.3], out: [sx * b * (0.5 + rng()), sy * a * (0.6 + rng() * 0.6)] });
  }
  return lines;
}

/** The pictures on the walls. */
export function hangPanels(carved: Stonework, stone: Stonework, sheet: Sheet, half: number, mid: V3, seed: number): void {
  const { panel } = CRYPT;
  CRYPT.panels.forEach((p, i) => {
    const rng = createRng(seed + i * 17);
    const f = frameOf(p.side, mid);
    const [W, H] = [p.w / TEXELS, p.h / TEXELS];
    const inner = half - 0.5;
    const tilt = (rng() - 0.5) * 0.035; // none hangs quite true
    const right = unit(add(f.u, v(0, 1, 0), tilt));
    const up = unit(add(v(0, 1, 0), f.u, -tilt));
    const at = f.at(p.u - W / 2, inner - panel.proud, panel.foot);
    const tone = times(panel.tone, 0.92 + 0.16 * rng());
    const outline = carvedFace(carved, { at, right, up, size: [W, H], place: sheet.at[`panel${i}`], broken: breaksOf(W, H, rng, 0.2), tone });
    sides(stone, outline, f.n, panel.proud + 0.45, tone);
    prismPile(stone, f, p.u, inner, W, rng);
  });
}

/** The trap-door, thrown up from what it lay on and leaning where it fell: its foot's middle at `foot`, `back` the way it leans. */
export function raiseSlab(carved: Stonework, stone: Stonework, sheet: Sheet, foot: V3, back: V3): void {
  const { slab, panel } = CRYPT;
  const [W, H] = [slab.texels[0] / TEXELS, slab.texels[1] / TEXELS];
  const right = unit(cross(v(0, 1, 0), v(-back.x, 0, -back.z)));
  const up = unit(v(back.x * Math.sin(slab.lean), Math.cos(slab.lean), back.z * Math.sin(slab.lean)));
  const roll = 0.05;
  const [r, u] = [unit(add(right, up, roll)), unit(add(up, right, -roll))];
  const into = unit(cross(u, r));
  const at = add(add(foot, v(0, 1, 0), -0.12), r, -W / 2);
  const lines = [{ at: [W * 0.66, H] as XZ, out: [0.62, 1] as XZ }, { at: [W * 0.86, H * 0.8] as XZ, out: [1, 0.35] as XZ }, { at: [0.28, H] as XZ, out: [-1, 0.5] as XZ }, { at: [W, 0.55] as XZ, out: [1, -0.7] as XZ }];
  const outline = carvedFace(carved, { at, right: r, up: u, size: [W, H], place: sheet.at.door, broken: lines, tone: times(panel.tone, 1.04) });
  sides(stone, outline, into, slab.thick, times(panel.tone, 0.8), true);
}

/** One of the stones to hide behind, `wide` by `tall`: signs down its four sides, its top broken; what looks toward `lit` (the way to the hall's middle) bleached by his looks. */
export function steleOf(carved: Stonework, stone: Stonework, sheet: Sheet, at: V3, wide: number, tall: number, lit: V3, rng: Rng): void {
  const { stele, panel } = CRYPT;
  const up = v(0, 1, 0);
  const lean = (rng() - 0.5) * 0.02;
  const shoulder = tall - 0.85; // to here its sides are carved, and over it is broken
  const half = (y: number): number => (wide / 2 - 0.02) * (1 - (1 - stele.taper) * (y / tall));
  const middle = (y: number): V3 => v(at.x + lean * y, at.y + y, at.z);
  const peak = [0, 1, 2, 3].map(() => shoulder + 0.1 + rng() * 0.7);
  const tip = add(middle(tall - 0.1), v(0.3 * (rng() - 0.5), 0, 0.3 * (rng() - 0.5)));
  const first = Math.floor(rng() * STRIPS);
  [v(1, 0, 0), v(0, 0, -1), v(-1, 0, 0), v(0, 0, 1)].forEach((out, i) => {
    const right = cross(up, out); // as one faces it
    const side = (y: number, s: number): V3 => add(add(middle(y), out, half(y)), right, half(y) * s);
    const seen = Math.min(1, Math.max(0, out.x * lit.x + out.z * lit.z) * 1.25);
    const tone = blend([panel.tone[0] * stele.dark[0], panel.tone[1] * stele.dark[1], panel.tone[2] * stele.dark[2]], [panel.tone[0] * stele.bleach[0], panel.tone[1] * stele.bleach[1], panel.tone[2] * stele.bleach[2]], seen);
    const strip = sheet.at[`signs${(first + i) % STRIPS}`];
    const uv = (s: number, y: number): [number, number] => [(strip.x + ((s + 1) / 2) * strip.w) / UNIT, (strip.y + (y / shoulder) * strip.h) / UNIT];
    const ROWS = 9;
    for (let j = 0; j < ROWS; j++) {
      const [y0, y1] = [(j / ROWS) * shoulder, ((j + 1) / ROWS) * shoulder];
      const quad: [number, number][] = [[-1, y0], [1, y0], [1, y1], [-1, y1]];
      carved.face(quad.map(([s, y]) => side(y, s)), tone, quad.map(([s, y]) => uv(s, y)));
    }
    const [l, r] = [side(shoulder, -1), side(shoulder, 1)];
    const [cl, cr] = [add(l, up, peak[(i + 3) % 4] - shoulder), add(r, up, peak[i] - shoulder)]; // (the corner at its right is the next face's left)
    stone.face([l, r, cr, cl], times(tone, 0.92));
    stone.face([cl, cr, tip], times(tone, 1.12));
  });
}
