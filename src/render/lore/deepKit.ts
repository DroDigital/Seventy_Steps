/**
 * What the Deep package's builders share (2026-12-12; render/lore/deep*.ts): closed, tinted, tiled solids in a local frame, a seeded
 * draw, and a room's frame, which turns what a builder makes in the room's own axes (`x` metres to the right of the way through it, `y`
 * over its floor, `z` along it from its centre: the far wall at +half) into the world's and carries a motion with it. Every solid here
 * is closed (no open tube, no single-sided sheet), so nothing is seen from behind. Render only: geometry.
 */

import * as THREE from 'three';
import { box, tileUv, tint } from '../meshKit';
import { carryMove, moving, type Move } from '../motion';
import type { HallOut } from '../hallWalls';
import { bowlFire, fireLight } from '../fireSpot';
import type { LightSpot } from '../worldLights';
import type { Rgb } from '../palette';
import type { RoomCtx } from '../roomOwn';
import type { LightKind } from '../../data/tuning';

export type G = THREE.BufferGeometry;
export type Group = keyof HallOut;

/** A block, its middle at (x, y, z). */
export const cube = (w: number, h: number, d: number, x: number, y: number, z: number, c: Rgb): G => tileUv(box(w, h, d, x, y, z, c, 0), Math.max(w, d), h);
/** A drum standing on `y` at (x, z): `r0` at its foot, `r1` at its top. */
export const cyl = (r0: number, r1: number, h: number, x: number, y: number, z: number, c: Rgb, sides = 12): G =>
  tint(tileUv(new THREE.CylinderGeometry(r1, r0, h, sides).translate(x, y + h / 2, z), Math.PI * (r0 + r1), h), c);
/** A ball (an icosahedron of `detail`), scaled, its middle at (x, y, z). */
export const ball = (r: number, x: number, y: number, z: number, c: Rgb, detail = 1, s: readonly [number, number, number] = [1, 1, 1]): G =>
  tint(tileUv(new THREE.IcosahedronGeometry(r, detail).scale(s[0], s[1], s[2]).translate(x, y, z), 6.3 * r * Math.max(s[0], s[2]), 3.1 * r * s[1]), c);
/** A ring lying flat at height `y` about (x, z): `r` its radius, `t` its tube's. */
export const hoop = (r: number, t: number, x: number, y: number, z: number, c: Rgb, sides = 24): G => tint(tileUv(new THREE.TorusGeometry(r, t, 6, sides).rotateX(Math.PI / 2).translate(x, y, z), 6.3 * r, 6.3 * t), c);
/** A limb from a to b, `r0` thick at a and `r1` at b (a closed, tapered drum laid along the line). */
export function limb(a: readonly [number, number, number], b: readonly [number, number, number], r0: number, r1: number, c: Rgb, sides = 8): G {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const len = d.length() || 0.001;
  const g = new THREE.CylinderGeometry(r1, r0, len, sides);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  return tint(tileUv(g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), Math.PI * (r0 + r1), len), c);
}
/** A lathed solid about the upright through (x, z), standing on `y`: `profile` is (radius, height) from its foot up; it is closed at both ends. */
export function lathe(profile: readonly (readonly [number, number])[], x: number, y: number, z: number, c: Rgb, sides = 14): G {
  const pts = [new THREE.Vector2(0, profile[0]![1]), ...profile.map(([r, h]) => new THREE.Vector2(Math.max(r, 0.001), h)), new THREE.Vector2(0, profile[profile.length - 1]![1])];
  const [wide, tall] = [Math.max(...profile.map((q) => q[0])), profile[profile.length - 1]![1] - profile[0]![1]];
  return tint(tileUv(new THREE.LatheGeometry(pts, sides).translate(x, y, z), 6.3 * wide, Math.max(tall, wide)), c);
}
/** A draw in 0..1 from a seed and a count. */
export const rnd = (seed: number, i: number): number => {
  const s = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453;
  return s - Math.floor(s);
};
/** A geometry turned about the upright and moved (a figure built at the origin, stood somewhere). */
export const stand = (g: G, x: number, y: number, z: number, yaw = 0, s = 1): G => (s === 1 ? g : g.scale(s, s, s)).rotateY(yaw).translate(x, y, z);

export interface Frame {
  half: number;
  /** Puts a geometry made in the room's own axes into one of the room's groups; `m`: its motion, in the same axes. */
  put(group: Group, g: G | readonly G[], m?: Move): void;
  /** A light at (x, y, z) of the room's axes, `o` its flame's size or what else it is; it mends no mind (the picture's alone). */
  light(kind: LightKind, x: number, y: number, z: number, o?: number | Partial<Omit<LightSpot, 'x' | 'y' | 'z' | 'kind'>>): void;
  /** A fire that fills a bowl: coals `reach` metres about (x, y, z), level with its rim, and the flames on them (render/fireSpot.ts). */
  bowl(x: number, y: number, z: number, reach: number): void;
}

/** The room's frame. */
export function frame(x: RoomCtx): Frame {
  const [o, a] = [x.at(0, 0), x.at(0, 1)];
  const yaw = Math.atan2(a.x - o.x, a.z - o.z);
  return {
    half: x.half,
    put(group, g, m) {
      for (const one of Array.isArray(g) ? (g as readonly G[]) : [g as G]) {
        if (m) moving(one, m);
        one.rotateY(yaw).translate(o.x, x.floor, o.z);
        if (m) carryMove(one, yaw, o.x, x.floor, o.z);
        x.out[group].push(one);
      }
    },
    light(kind, lx, ly, lz, o) {
      const p = x.at(lx, lz);
      x.light(kind, p.x, x.floor + ly, p.z, { mendsSanity: false, ...(typeof o === 'number' ? { flame: o } : o) });
    },
    bowl(lx, ly, lz, reach) {
      const p = x.at(lx, lz);
      const f = bowlFire('fire', [0, ly, 0], reach);
      x.light('fire', p.x, x.floor + f.at[1], p.z, { mendsSanity: false, ...fireLight(f) });
    },
  };
}
