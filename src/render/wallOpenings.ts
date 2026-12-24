/**
 * A wall with its openings cut in it (2026-12-12, asked for: "authentic wall recesses"). A house's walls were one box, and every window
 * and doorway a thing fastened to its face: a casing a hand proud of the wall with the glass before it, so a window stood out of the
 * house where a real one is set into it. Here the box's four faces are laid as panels about their openings, each opening has its
 * reveal (the wall's own thickness seen in its head, sill and jambs, shaded as a hollow is) and a dark back a little behind where its
 * glass or leaf stands, so nothing is seen through it whatever is set in it. The box's outline is unchanged: it is still what the
 * collider holds.
 *
 * Every face is cut by the same rows, and the top and bottom by the faces' own columns, so no panel's corner lies along another's
 * edge: the PS1's vertex snapping opens a crack at such a joint. UVs run in metres along each face (the texture repeats every two, as
 * `tileUv` lays it). Pure geometry: position, normal, uv, colour.
 */

import * as THREE from 'three';
import { scaleRgb, type Rgb } from './palette';

/** The four faces of a wall box, by the way each looks. */
export type WallFace = '+z' | '-z' | '+x' | '-x';

/** An opening in a face: its middle along the wall (x on a front or back, z on a side, in the box's own frame) and up it, its size, and how deep the wall is cut. */
export interface Opening {
  face: WallFace;
  at: number;
  y: number;
  w: number;
  h: number;
  deep: number;
}

type V3 = readonly [number, number, number];

/** Each face's outward normal and the way its `s` runs (so that s, up and the normal are right-handed, and a panel's corners run anticlockwise from outside). */
const FACES: Record<WallFace, { n: V3; u: V3; sign: number }> = {
  '+z': { n: [0, 0, 1], u: [1, 0, 0], sign: 1 },
  '-z': { n: [0, 0, -1], u: [-1, 0, 0], sign: -1 },
  '+x': { n: [1, 0, 0], u: [0, 0, -1], sign: -1 },
  '-x': { n: [-1, 0, 0], u: [0, 0, 1], sign: 1 },
};

const SHADE = 0.62; // a reveal's share of the wall's colour: a hollow is darker than the face it is cut in
const BACK = 0.1; // what an opening's back is, of the wall's colour: the dark of a room
const BEHIND = 0.12; // metres the back lies behind the opening's depth, clear of the glass or leaf that stands there

/** How a wall is cut, where it is not a house's (a dungeon's niches). */
export interface Pierce {
  cell?: number; // metres: the faces are cut besides into equal parts no longer than this (a dungeon's walls are, for the affine mapping's sake)
  behind?: number; // metres the back lies behind the opening's depth: 0 where nothing is set in it (a niche: its back is the wall's own)
  back?: number; // the back's share of the wall's colour
  reveals?: boolean; // false: the opening's sides are what is built through the wall about it (a niche's frame), and none are made here
}

class Mesh {
  readonly pos: number[] = [];
  readonly nor: number[] = [];
  readonly uv: number[] = [];
  readonly col: number[] = [];

  /** A quad by its corners, anticlockwise as seen from the side `n` looks out of, with each corner's UV. */
  quad(p: readonly V3[], n: V3, uv: readonly (readonly [number, number])[], c: Rgb): void {
    for (const k of [0, 1, 2, 0, 2, 3]) {
      this.pos.push(...p[k]!);
      this.nor.push(...n);
      this.uv.push(uv[k]![0] / 2, uv[k]![1] / 2);
      this.col.push(...c);
    }
  }

  geometry(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setIndex(Array.from({ length: this.pos.length / 3 }, (_, i) => i)); // indexed, as the boxes it is merged with are
    return g;
  }
}

/** Sorted cuts with no two nearer than a millimetre. */
const cuts = (list: number[]): number[] => [...list].sort((a, b) => a - b).filter((v, i, a) => i === 0 || v - a[i - 1]! > 1e-3);

/**
 * A wall box, half-sizes `hx` by `hz`, from `y0` up `h`, its middle at (cx, cz), with `openings` cut in its faces. An opening is kept
 * within its face (a hand from each corner and from the top); one that reaches the wall's foot has no sill (a doorway: its floor is the
 * footing the wall stands on).
 */
export function piercedBox(hx: number, hz: number, y0: number, h: number, cx: number, cz: number, openings: readonly Opening[], c: Rgb, how: Pierce = {}): THREE.BufferGeometry {
  const m = new Mesh();
  const y1 = y0 + h;
  const shade = scaleRgb(c, SHADE);
  const dark = scaleRgb(c, how.back ?? BACK);
  const behind = how.behind ?? BEHIND;
  const grid = (a: number, b: number): number[] => { // the cuts a cell apart between a and b, from a
    const out: number[] = [];
    const n = how.cell ? Math.max(1, Math.ceil((b - a) / how.cell - 1e-9)) : 1; // (equal parts, as meshKit's box cuts a face: a wall's rows are its neighbours')
    for (let i = 1; i < n; i++) out.push(a + ((b - a) * i) / n);
    return out;
  };
  // Each opening as a rectangle in its face's own frame: s along the face, v up.
  const rects = openings.map((o) => {
    const f = FACES[o.face];
    const half = o.face === '+z' || o.face === '-z' ? hx : hz;
    const mid = o.at * f.sign;
    const s0 = Math.max(-half + 0.1, mid - o.w / 2);
    const s1 = Math.min(half - 0.1, mid + o.w / 2);
    const v0 = Math.max(y0, o.y - o.h / 2);
    const v1 = Math.min(y1 - 0.1, o.y + o.h / 2);
    return { face: o.face, s0, s1, v0, v1, deep: o.deep };
  }).filter((r) => r.s1 - r.s0 > 0.05 && r.v1 - r.v0 > 0.05);
  const rows = cuts([y0, y1, ...grid(y0, y1), ...rects.flatMap((r) => [r.v0, r.v1])]); // the same rows on every face
  const cols: Record<WallFace, number[]> = { '+z': [], '-z': [], '+x': [], '-x': [] };
  for (const face of Object.keys(FACES) as WallFace[]) {
    const f = FACES[face];
    const along = face === '+z' || face === '-z';
    const [half, out] = along ? [hx, hz] : [hz, hx];
    const mine = rects.filter((r) => r.face === face);
    const ss = cuts([-half, half, ...grid(-half, half), ...mine.flatMap((r) => [r.s0, r.s1])]);
    cols[face] = ss;
    const at = (s: number, v: number, back = 0): V3 => [cx + f.n[0] * (out - back) + f.u[0] * s, v, cz + f.n[2] * (out - back) + f.u[2] * s];
    for (let i = 0; i + 1 < ss.length; i++) for (let j = 0; j + 1 < rows.length; j++) {
      const [a, b, lo, hi] = [ss[i]!, ss[i + 1]!, rows[j]!, rows[j + 1]!];
      const [ms, mv] = [(a + b) / 2, (lo + hi) / 2];
      if (mine.some((r) => ms > r.s0 && ms < r.s1 && mv > r.v0 && mv < r.v1)) continue; // cut away
      m.quad([at(a, lo), at(b, lo), at(b, hi), at(a, hi)], f.n, [[a + half, lo - y0], [b + half, lo - y0], [b + half, hi - y0], [a + half, hi - y0]], c);
    }
    for (const r of mine) {
      const d = r.deep;
      const inU: V3 = [f.u[0], 0, f.u[2]];
      const outU: V3 = [-f.u[0], 0, -f.u[2]];
      if (how.reveals !== false) {
      // The jambs, looking across the opening at each other.
      m.quad([at(r.s0, r.v0), at(r.s0, r.v0, d), at(r.s0, r.v1, d), at(r.s0, r.v1)], inU, [[0, r.v0 - y0], [d, r.v0 - y0], [d, r.v1 - y0], [0, r.v1 - y0]], shade);
      m.quad([at(r.s1, r.v0, d), at(r.s1, r.v0), at(r.s1, r.v1), at(r.s1, r.v1, d)], outU, [[0, r.v0 - y0], [d, r.v0 - y0], [d, r.v1 - y0], [0, r.v1 - y0]], shade);
      // The head, looking down, and the sill, looking up (none where the opening reaches the wall's foot).
      m.quad([at(r.s0, r.v1), at(r.s0, r.v1, d), at(r.s1, r.v1, d), at(r.s1, r.v1)], [0, -1, 0], [[r.s0 + half, 0], [r.s0 + half, d], [r.s1 + half, d], [r.s1 + half, 0]], scaleRgb(c, SHADE * 0.8));
      if (r.v0 > y0 + 1e-3) m.quad([at(r.s0, r.v0, d), at(r.s0, r.v0), at(r.s1, r.v0), at(r.s1, r.v0, d)], [0, 1, 0], [[r.s0 + half, d], [r.s0 + half, 0], [r.s1 + half, 0], [r.s1 + half, d]], shade);
      }
      // The back, a little behind what is set in the opening and a little larger than it, so that nothing is seen past its edges.
      const [e, b] = [behind > 0 ? 0.02 : 0, d + behind];
      m.quad([at(r.s0 - e, r.v0 - e, b), at(r.s1 + e, r.v0 - e, b), at(r.s1 + e, r.v1 + e, b), at(r.s0 - e, r.v1 + e, b)], f.n, [[r.s0 + half, r.v0 - y0], [r.s1 + half, r.v0 - y0], [r.s1 + half, r.v1 - y0], [r.s0 + half, r.v1 - y0]], dark);
    }
  }
  // The top and the bottom, cut by the columns of the faces that meet them.
  const xs = cuts([...cols['+z'], ...cols['-z'].map((s) => -s)]);
  const zs = cuts([...cols['-x'], ...cols['+x'].map((s) => -s)]);
  for (let i = 0; i + 1 < xs.length; i++) for (let j = 0; j + 1 < zs.length; j++) {
    const [xa, xb, za, zb] = [cx + xs[i]!, cx + xs[i + 1]!, cz + zs[j]!, cz + zs[j + 1]!];
    const uv: [number, number][] = [[xs[i]! + hx, zs[j]! + hz], [xs[i + 1]! + hx, zs[j]! + hz], [xs[i + 1]! + hx, zs[j + 1]! + hz], [xs[i]! + hx, zs[j + 1]! + hz]];
    m.quad([[xa, y1, zb], [xb, y1, zb], [xb, y1, za], [xa, y1, za]], [0, 1, 0], [uv[3]!, uv[2]!, uv[1]!, uv[0]!], c);
    m.quad([[xa, y0, za], [xb, y0, za], [xb, y0, zb], [xa, y0, zb]], [0, -1, 0], uv, c);
  }
  return m.geometry();
}
