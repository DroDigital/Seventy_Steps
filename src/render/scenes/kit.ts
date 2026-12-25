/**
 * What the pieces of the secrets' scenes share (render/scenes/*.ts; world/sceneKit.ts stands them): the lore pass's little solids
 * (render/lore/lairsAKit.ts), and a gathering that lays every stuff's texture at one size over the whole piece and darkens its foot, so
 * that a thing stands in its ground and no two of its boards are out of scale. Every piece is drawn in its own frame, feet at the origin,
 * its length along x, its front toward +z, and fits the box `p.w`, `p.d`, `p.h` that is its collider. Render only.
 */

import * as THREE from 'three';
import { createRng, type Rng } from '../../core/rng';
import type { Prop } from '../../world/props';
import { merged, type G } from '../lore/lairsAKit';
import { groundShade, tint, worldUv } from '../meshKit';
import type { Move } from '../motion';
import { moving } from '../motion';
import type { Rgb } from '../palette';
import { lump, stem } from '../propKit';
import type { Piece, PropMat } from '../propShapes';

export { bx, BONE, BRASS, chain, cone, cy, disc, GILT, IRON, k, lathe, lit, lying, merged, mix, OAK, ring, RUST, SOOT, sp, spike, tube, turned, type G, type V3 } from '../lore/lairsAKit';
export type { ShapeFn } from '../lore/types';
export { lump, stem };

export const EARTH: Rgb = [0.27, 0.22, 0.18];
export const VOID: Rgb = [0.012, 0.012, 0.016];
export const LINEN: Rgb = [0.72, 0.69, 0.6];
export const PLANK: Rgb = [0.42, 0.35, 0.28];
export const rngOf = (p: Prop, salt = 7): Rng => createRng(p.seed * 31 + salt);
/** The colour a piece's stone leans toward, or its own. */
export const toneOf = (p: Prop, own: Rgb, share = 0.55): Rgb => {
  const t = p.set?.tint;
  return t ? [own[0] + (t[0] - own[0]) * share, own[1] + (t[1] - own[1]) * share, own[2] + (t[2] - own[2]) * share] : own;
};

const PLAIN: ReadonlySet<PropMat> = new Set(['glow', 'glass', 'glassware', 'mirror', 'liquid']);
export interface Look {
  low?: number; // how dark its foot is (0.5), over how many metres (1.1)
  reach?: number;
  metres?: number; // the texture's repeat (1.6)
}
const finish = (mat: PropMat, geos: readonly G[], o: Look): G => {
  const geo = merged(geos);
  if (PLAIN.has(mat)) return geo;
  return groundShade(worldUv(geo, { x: 0, z: 0 }, o.metres ?? 1.6), o.low ?? 0.5, o.reach ?? 1.1);
};
/** A piece's solids by stuff, each laid with its texture; `extra`: its lights, and what of it moves. */
export function build(groups: Partial<Record<PropMat, readonly G[]>>, extra: readonly Piece[] = [], o: Look = {}): Piece[] {
  const out: Piece[] = [];
  for (const [mat, geos] of Object.entries(groups) as [PropMat, G[]][]) if (geos.length) out.push({ mat, geo: finish(mat, geos, o) });
  return [...out, ...extra];
}
/** Solids that move as one. */
export const swayed = (mat: PropMat, geos: readonly G[], m: Move, o: Look = {}): Piece => ({ mat, geo: moving(finish(mat, geos, o), m) });

/** Shaken out of true: every point moved up to `by` metres, the same wherever two points are one. */
export function shaken(g: G, by: number, salt: number): G {
  const at = g.getAttribute('position');
  const n = (x: number, y: number, z: number, s: number): number => {
    const v = Math.sin(Math.round(x * 1e3) * 12.9898 + Math.round(y * 1e3) * 78.233 + Math.round(z * 1e3) * 37.719 + s) * 43758.5453;
    return (v - Math.floor(v) - 0.5) * 2 * by;
  };
  for (let i = 0; i < at.count; i++) {
    const [x, y, z] = [at.getX(i), at.getY(i), at.getZ(i)];
    at.setXYZ(i, x + n(x, y, z, salt), y + n(x, y, z, salt + 1), z + n(x, y, z, salt + 2));
  }
  g.computeVertexNormals();
  return g;
}

/** A solid turned about the origin (radians, x then y then z) and moved to its place. */
export const placed = (g: G, x: number, y: number, z: number, ry = 0, rx = 0, rz = 0): G => g.rotateX(rx).rotateZ(rz).rotateY(ry).translate(x, y, z);

/** A sheet of cells drawn through `at(u, v)`, u and v from 0 to 1: a cloth, a net, a wing, a drift. */
export function sheet(nu: number, nv: number, c: Rgb | ((u: number, v: number) => Rgb), at: (u: number, v: number) => readonly [number, number, number]): G {
  const pos: number[] = [];
  const uv: number[] = [];
  const col: number[] = [];
  const index: number[] = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const [u, v] = [i / nu, j / nv];
    pos.push(...at(u, v));
    uv.push(u, v);
    col.push(...(typeof c === 'function' ? c(u, v) : c));
    if (i < nu && j < nv) {
      const a = j * (nu + 1) + i;
      index.push(a, a + 1, a + nu + 1, a + 1, a + nu + 2, a + nu + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
/** Both sides of a sheet. */
export function twoSided(g: G): G {
  const back = g.clone();
  const index = back.getIndex()!;
  for (let i = 0; i < index.count; i += 3) {
    const b = index.getX(i + 1);
    index.setX(i + 1, index.getX(i + 2));
    index.setX(i + 2, b);
  }
  back.computeVertexNormals();
  return merged([g, back]);
}

/** Boards side by side over `w` along x, `h` high, their faces at `z`: each of its own tone and a little out of line; `gap`: one in so many is gone. */
export function boards(w: number, h: number, z: number, y: number, c: Rgb, rng: Rng, o: { board?: number; thick?: number; gap?: number; ragged?: number; x?: number } = {}): G[] {
  const n = Math.max(1, Math.round(w / (o.board ?? 0.22)));
  const out: G[] = [];
  for (let i = 0; i < n; i++) {
    if (o.gap && rng() < o.gap) continue;
    const tall = h * (1 - rng() * (o.ragged ?? 0));
    const tone = 0.78 + rng() * 0.4;
    const b = tint(new THREE.BoxGeometry(w / n - 0.012, tall, (o.thick ?? 0.045) * (0.8 + rng() * 0.5)), [c[0] * tone, c[1] * tone, c[2] * tone]);
    out.push(b.rotateZ((rng() - 0.5) * 0.02).translate((o.x ?? 0) - w / 2 + (i + 0.5) * (w / n), y + tall / 2, z));
  }
  return out;
}

/** A star's outline: `n` points of radius `r`, its hollows at `inner` of that. */
export const starOf = (n: number, r: number, inner: number, turn = 0): [number, number][] =>
  Array.from({ length: n * 2 }, (_, i) => {
    const a = (i / (n * 2)) * Math.PI * 2 + turn;
    const d = i % 2 ? r * inner : r;
    return [Math.sin(a) * d, Math.cos(a) * d];
  });

/** An outline (x, y) given thickness along z, its middle at the origin. */
export function plate(outline: readonly (readonly [number, number])[], thick: number, c: Rgb, bevel = 0): G {
  const shape = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1, steps: 1, curveSegments: 6 }).translate(0, 0, -thick / 2);
  return tint(g, c);
}

/** A tube through a run of points, thinning from `r0` to `r1`: a root, a tentacle, a cable. */
export function strand(points: readonly (readonly [number, number, number])[], r0: number, r1: number, c: Rgb, seg = 6, along = 0): G {
  const curve = new THREE.CatmullRomCurve3(points.map((q) => new THREE.Vector3(...q)));
  const n = along || points.length * 3;
  const g = new THREE.TubeGeometry(curve, n, r0, seg, false);
  const at = g.getAttribute('position');
  const o = new THREE.Vector3();
  for (let i = 0; i <= n; i++) {
    curve.getPointAt(i / n, o);
    const s = 1 + (r1 / r0 - 1) * (i / n);
    for (let j = 0; j <= seg; j++) {
      const v = i * (seg + 1) + j;
      at.setXYZ(v, o.x + (at.getX(v) - o.x) * s, o.y + (at.getY(v) - o.y) * s, o.z + (at.getZ(v) - o.z) * s);
    }
  }
  g.computeVertexNormals();
  return tint(g, c);
}
