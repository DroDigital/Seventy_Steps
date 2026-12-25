/**
 * What a bolt's body is built of (round 69; made anew 2026-12-25, docs/FX_FIDELITY.md "The projectiles"; render/shotShapes*.ts). A body is
 * sculpted (render/sculpt.ts) or, where it is thinner than a net can hold (a javelin's shaft, a page, a wire of light), laid out here as tubes,
 * lathe-work and sheets, in a frame where it flies toward +z and is about two units long. Every vertex carries its paint: what it is made of
 * (`STUFF`: shaders/shotMatter.ts has a surface for each), its own colour, how much of its caster's light is in it, its gloss and its glow;
 * and it may move in the vertex shader (`aMove`). Render only: geometry.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { sculpt, weight, type Mass, type SculptOpts, type V3 } from './sculpt';

/** What a thing is made of: each has its own surface in shaders/shotMatter.ts. */
export const STUFF = { stone: 0, earth: 1, bone: 2, wood: 3, iron: 4, gold: 5, clay: 6, glass: 7, paper: 8, flesh: 9, slime: 10, water: 11, ice: 12, light: 13, air: 14, fungus: 15, scale: 16, petal: 17, film: 18 } as const;
export type Stuff = keyof typeof STUFF;

export interface Paint {
  stuff: number;
  rgb: readonly [number, number, number]; // its own colour, display sRGB
  tint: number; // 0..1: how much of its caster's light is in it
  gloss: number; // 0..1: how wet or polished it is
  glow: number; // the light it gives of itself
}

const p = (stuff: Stuff, hex: number, tint = 0.1, gloss = 0, glow = 0): Paint => ({ stuff: STUFF[stuff], rgb: [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255], tint, gloss, glow });

/** The paints: a thing's own colours first, its caster's only where it is light, slime or breath. */
export const PAINT = {
  granite: p('stone', 0x8d8a82), slate: p('stone', 0x6a6d72), sand: p('stone', 0xb8935c, 0.08), sandDark: p('stone', 0x8a673c, 0.08), basalt: p('stone', 0x5a5f66, 0.15), mortar: p('stone', 0xb9b2a0, 0.05), lichen: p('fungus', 0x9aa67a, 0.05),
  soapstone: p('stone', 0x5f8a70, 0.15, 0.45), broken: p('stone', 0xb4aea0, 0.08),
  earth: p('earth', 0x4b3826, 0.05), loam: p('earth', 0x5c4328, 0.05), mud: p('earth', 0x35291f, 0.05, 0.5), ash: p('earth', 0x77726a, 0.1),
  bone: p('bone', 0xd9cba4, 0.04, 0.1), oldBone: p('bone', 0xb79f70, 0.04, 0.05), tooth: p('bone', 0xeadfbe, 0.04, 0.6), marrow: p('flesh', 0x4a241a, 0.05, 0.2), claw: p('bone', 0x4b4136, 0.1, 0.7),
  wood: p('wood', 0x7b5a37, 0.03), darkWood: p('wood', 0x4d3825, 0.03), cork: p('wood', 0xa07a4c, 0.03), cord: p('wood', 0xb39c70, 0.03), char: p('wood', 0x1f1a17, 0.02),
  iron: p('iron', 0x70737a, 0.08, 0.7), rust: p('iron', 0x7a5139, 0.05, 0.3), brass: p('gold', 0xa07b39, 0.03, 0.75), gold: p('gold', 0xe0ac3e, 0.05, 0.95),
  clay: p('clay', 0xa8683f, 0.06, 0.12), clayDark: p('clay', 0x4a3024, 0.06, 0.1), plaster: p('clay', 0xcfc09a, 0.05, 0.08), lapis: p('clay', 0x2c4f8a, 0.05, 0.6),
  glass: p('glass', 0xa9c4c2, 0.15, 1), film: p('film', 0xb8cfd0, 0.35, 1), globe: p('film', 0xc8d8d0, 0.7, 1, 0.45),
  paper: p('paper', 0xd8c594, 0.02),
  flesh: p('flesh', 0x9b6a58, 0.15, 0.55), gore: p('flesh', 0x6c1f1c, 0.05, 0.85), darkFlesh: p('flesh', 0x3c3338, 0.45, 0.6), white: p('flesh', 0xe6ddc9, 0.03, 0.95), nerve: p('flesh', 0xa85a4c, 0.05, 0.8),
  slime: p('slime', 0x5a6650, 0.6, 1, 0.06), tar: p('slime', 0x16161a, 0.22, 1, 0.02), pale: p('slime', 0xa6a68e, 0.35, 0.95, 0.04), venom: p('slime', 0x8fae3a, 0.45, 1, 0.12),
  water: p('water', 0x35606c, 0.2, 1, 0.05), foam: p('water', 0xbfd4d6, 0.15, 0.4, 0.05),
  ice: p('ice', 0x9fc3d6, 0.2, 0.9, 0.08), rime: p('ice', 0xd3e4ec, 0.15, 0.4, 0.05), salt: p('ice', 0xb9c4b0, 0.45, 0.6, 0.35), crystal: p('ice', 0x8a9aa8, 0.85, 0.9, 0.4),
  light: p('light', 0xffffff, 1, 0, 1), spark: p('light', 0xffffff, 0.45, 0, 1.6), ember: p('light', 0xff9a3c, 0.3, 0, 1),
  breath: p('air', 0xb9c2c4, 0.35, 0, 0.18), dread: p('air', 0x2a2830, 0.3, 0, 0.02), chill: p('air', 0xc9d8e0, 0.5, 0, 0.35),
  spore: p('fungus', 0xc0798f, 0.45, 0.15, 0.06), pore: p('light', 0xffc4d2, 0.5, 0, 0.7), weed: p('petal', 0x4c5a30, 0.1, 0.6),
  scales: p('scale', 0x8f7a3a, 0.25, 0.6), belly: p('scale', 0xcdb983, 0.15, 0.5),
  petal: p('petal', 0xc23a20, 0.4, 0.15, 0.12), feather: p('petal', 0x1d1b20, 0.05, 0.4), silk: p('petal', 0xd8d2c0, 0.2, 0.4),
  black: p('flesh', 0x0b0a0c, 0.02, 0.95), ink: p('clay', 0x17120f, 0.05, 0.1),
} as const satisfies Record<string, Paint>;

/** How a part moves (shader). */
export const STILL = 0;
export const SNAKE = 1; // sways sideways along its length, the tail more than the head
export const BREATHE = 2; // swells and shrinks, each part out of step
export const FLAP = 3; // rises and falls along its width

export type { Field, V3 } from './sculpt';
export { block, both, broken, egg, either, hoop, less, limbOf, placed, rope, rough, turned } from './sculpt';

/** A mass of a sculpted body: its field, its paint, how far it melts into the rest. */
export const mass = (d: Mass['d'], paint: Paint, melt = 0.08, move = STILL): Mass => ({ d, paint, melt, move });
/** A hollow cut into it. */
export const cut = (d: Mass['d'], paint: Paint, melt = 0.03): Mass => ({ d, paint, melt, cut: true });
export const body = (masses: Mass[], o?: SculptOpts): THREE.BufferGeometry => sculpt(masses, o);

export interface PartOpts {
  at?: V3;
  rot?: V3; // Euler, radians
  aim?: V3; // turns the part's z axis along this direction instead
  sc?: V3;
  move?: number;
}

/** `geo` placed and painted. */
export function part(geo: THREE.BufferGeometry, paint: Paint, o: PartOpts = {}): THREE.BufferGeometry {
  if (!geo.getAttribute('normal')) geo.computeVertexNormals();
  const g = geo.clone();
  if (!g.index) g.setIndex(Array.from({ length: g.getAttribute('position').count }, (_, i) => i));
  for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal') g.deleteAttribute(name);
  const turn = o.aim ? new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(...o.aim).normalize()) : new THREE.Quaternion().setFromEuler(new THREE.Euler(...(o.rot ?? [0, 0, 0])));
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...(o.at ?? [0, 0, 0])), turn, new THREE.Vector3(...(o.sc ?? [1, 1, 1]))));
  const pos = g.getAttribute('position');
  const [paints, stuffs, moves] = [new Float32Array(pos.count * 4), new Float32Array(pos.count * 4), new Float32Array(pos.count * 2)];
  const move = o.move ?? STILL;
  for (let i = 0; i < pos.count; i++) {
    paints.set([...paint.rgb, paint.tint], i * 4);
    stuffs.set([paint.stuff, paint.gloss, paint.glow, 1], i * 4);
    moves.set([weight(move, pos.getX(i), pos.getZ(i)), move], i * 2);
  }
  g.setAttribute('aPaint', new THREE.BufferAttribute(paints, 4));
  g.setAttribute('aStuff', new THREE.BufferAttribute(stuffs, 4));
  g.setAttribute('aMove', new THREE.BufferAttribute(moves, 2));
  return g;
}

/** The parts as one body. */
export const solid = (parts: THREE.BufferGeometry[]): THREE.BufferGeometry => mergeGeometries(parts)!;

export const ball = (r: number, paint: Paint, at: V3 = [0, 0, 0], sc: V3 = [1, 1, 1], move = STILL): THREE.BufferGeometry => part(new THREE.SphereGeometry(r, r < 0.2 ? 8 : 18, r < 0.2 ? 6 : 12), paint, { at, sc, move });
/** What is turned on a lathe about z: [z, r] from its back to its front. */
export const lathe = (profile: readonly (readonly [number, number])[], paint: Paint, o: PartOpts = {}, sides = 12): THREE.BufferGeometry =>
  part(new THREE.LatheGeometry(profile.map(([z, r]) => new THREE.Vector2(Math.max(r, 1e-4), z)), sides).rotateX(Math.PI / 2), paint, o);

/** A wire through `points`, `r0` thick at its first and `r1` at its last, its bends rounded unless it is `sharp`. */
export function wire(points: readonly V3[], r0: number, r1: number, paint: Paint, move = STILL, sharp = false, sides = 6): THREE.BufferGeometry {
  const v = points.map((q) => new THREE.Vector3(...q));
  const curve = sharp ? new THREE.CurvePath<THREE.Vector3>() : new THREE.CatmullRomCurve3(v);
  if (curve instanceof THREE.CurvePath) for (let i = 1; i < v.length; i++) curve.add(new THREE.LineCurve3(v[i - 1]!, v[i]!));
  const n = sharp ? v.length - 1 : Math.max(6, (v.length - 1) * 5);
  const pos: number[] = [];
  const index: number[] = [];
  const up = new THREE.Vector3(0.31, 0.91, 0.27).normalize();
  const [side, other, dir] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  for (let i = 0; i <= n; i++) {
    const at = sharp ? v[i]! : curve.getPointAt(i / n);
    if (sharp) dir.copy(v[Math.min(n, i + 1)]!).sub(v[Math.max(0, i - 1)]!).normalize();
    else dir.copy(curve.getTangentAt(i / n));
    side.crossVectors(dir, up).normalize();
    other.crossVectors(side, dir);
    const r = r0 + (r1 - r0) * (i / n);
    for (let k = 0; k < sides; k++) {
      const a = (k / sides) * Math.PI * 2;
      pos.push(at.x + (side.x * Math.cos(a) + other.x * Math.sin(a)) * r, at.y + (side.y * Math.cos(a) + other.y * Math.sin(a)) * r, at.z + (side.z * Math.cos(a) + other.z * Math.sin(a)) * r);
      if (i < n) {
        const [a0, a1] = [i * sides + k, i * sides + ((k + 1) % sides)];
        index.push(a0, a1, a0 + sides, a1, a1 + sides, a0 + sides);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return part(g, paint, { move });
}

/** A sheet: `at(u, v)` for u and v from 0 to 1. Both its faces are seen. */
export function sheet(at: (u: number, v: number) => V3, nu: number, nv: number, paint: Paint, move = STILL): THREE.BufferGeometry {
  const pos: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
    pos.push(...at(i / nu, j / nv));
    if (i < nu && j < nv) {
      const o = i * (nv + 1) + j;
      index.push(o, o + nv + 1, o + 1, o + 1, o + nv + 1, o + nv + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return part(g, paint, { move });
}

/** A circle of `n` of a thing about the z axis, each made by `make(angle, i)`. */
export const around = <T>(n: number, make: (a: number, i: number) => T): T[] => Array.from({ length: n }, (_, i) => make((i / n) * Math.PI * 2, i));
/** A number of its own for `i`, 0..1, the same each time. */
export const own = (i: number, of = 0): number => {
  const s = Math.sin(i * 78.233 + of * 37.719 + 4.581) * 43758.5453;
  return s - Math.floor(s);
};
