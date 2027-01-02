/**
 * The material of every inland water, and the shapes a room's is built of (2026-12-23; shaders/waterSheet.ts, docs/WATER.md). Its geometry
 * carries the water's tint (`color`) and `aWater`: which way it runs, how far in from the waterline and how deep. Render only.
 */

import * as THREE from 'three';
import { hash2 } from '../core/rng';
import { SHEET } from '../data/waterTuning';
import type { Rgb } from './palette';
import { RIPPLES } from './seaRipples';
import { SHEET_FRAG, SHEET_VERT } from './shaders/waterSheet';
import { wavesTexture } from './waterWaves';
import { worldUniforms } from './worldMaterial';

export interface SheetLook {
  foam?: Rgb;
  glow?: number; // the light it gives of itself (0)...
  flow?: { x: number; z: number }; // ...and which way that light goes along in it, with its current (m/s; it stirs a little in still water)
  open?: boolean; // under the sky (true): the moon and the rain reach it
  cover?: number; // the most it hides of what lies under it (1)
  murk?: number; // how quickly it hides its bed, by the metre (SHEET.murk)
  /** Black water that bodies go into (data/marsh.ts). A body's mark in the picture's alpha (0.75), laid under a sheet that hides most of it, came out as a wet floor's (0.9 to 1), and the post pass mirrored the
   * sky in it: a seal under the ice was a pale shape, and so were his own shins in a marsh. Here the mark is kept until the water hides it whole. */
  keeps?: boolean;
}

export function createSheetMaterial(o: SheetLook = {}): THREE.ShaderMaterial {
  const cover = o.cover ?? 1;
  const pace = Math.hypot(o.flow?.x ?? 0, o.flow?.z ?? 0);
  const [x, z] = pace > 0.01 ? [o.flow!.x / pace, o.flow!.z / pace] : [0.94, 0.34];
  const drift = SHEET.drift[0] + SHEET.drift[1] * pace;
  return new THREE.ShaderMaterial({
    uniforms: {
      ...worldUniforms,
      uWaves: { value: wavesTexture() },
      uRipples: RIPPLES,
      uFoam: { value: new THREE.Vector3(...(o.foam ?? [0.5, 0.56, 0.56])) },
      uGlow: { value: o.glow ?? 0 },
      uDrift: { value: new THREE.Vector2(x * drift, z * drift) },
      uOpen: { value: o.open === false ? 0 : 1 },
      uMurk: { value: o.murk ?? SHEET.murk },
      uCover: { value: cover },
      uWhole: { value: o.keeps ? 1 : 0 },
    },
    vertexShader: SHEET_VERT,
    fragmentShader: SHEET_FRAG,
    vertexColors: true,
    side: THREE.DoubleSide,
    transparent: true, // (thin at its bank, where the bed shows; the picture's alpha is kept as the sea keeps it)
    depthWrite: cover >= 1,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.SrcAlphaFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    blendSrcAlpha: THREE.OneFactor,
    blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    blendEquationAlpha: o.keeps ? THREE.MaxEquation : THREE.AddEquation,
  });
}

/** Lays the water's own numbers on a level geometry: `at` gives, for a point of it, the way it runs, metres in from the waterline and metres deep. */
export function asWater(geo: THREE.BufferGeometry, tint: Rgb, at: (x: number, z: number) => readonly [fx: number, fz: number, edge: number, depth: number]): THREE.BufferGeometry {
  const p = geo.getAttribute('position');
  const [water, col] = [new Float32Array(p.count * 4), new Float32Array(p.count * 3)];
  for (let i = 0; i < p.count; i++) {
    water.set(at(p.getX(i), p.getZ(i)), i * 4);
    col.set(tint, i * 3);
  }
  geo.setAttribute('aWater', new THREE.BufferAttribute(water, 4));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}

/** Water standing between walls: `w` by `d` metres, its surface at (x, y, z), `deep` metres of it. In cells, so its edges are known within it. */
export function waterPlane(w: number, d: number, x: number, y: number, z: number, tint: Rgb, deep: number): THREE.BufferGeometry {
  const cells = (m: number): number => Math.max(2, Math.ceil(m / 0.8));
  const geo = new THREE.PlaneGeometry(w, d, cells(w), cells(d)).rotateX(-Math.PI / 2);
  return asWater(geo, tint, (px, pz) => [0, 0, Math.min(w / 2 - Math.abs(px), d / 2 - Math.abs(pz)), deep]).translate(x, y, z);
}

/** Water over a cross of two lanes, each `wide` and `long` metres, about (0, y, 0): one sheet, so no shore runs across the crossing. */
export function waterCross(wide: number, long: number, y: number, tint: Rgb, deep: number): THREE.BufferGeometry {
  const [w, l] = [wide / 2, long / 2];
  const geo = new THREE.PlaneGeometry(long, long, 24, 24).rotateX(-Math.PI / 2);
  const p = geo.getAttribute('position');
  const grid = (v: number): number => { // the grid's lines drawn in to the lanes' sides, and the rest shared out beyond them
    const [s, a] = [Math.sign(v), Math.abs(v) / l];
    return s * (a <= 0.25 ? (a / 0.25) * w : w + ((a - 0.25) / 0.75) * (l - w));
  };
  for (let i = 0; i < p.count; i++) p.setXYZ(i, grid(p.getX(i)), 0, grid(p.getZ(i)));
  const index = geo.getIndex()!;
  const kept: number[] = [];
  for (let i = 0; i < index.count; i += 3) {
    const t = [0, 1, 2].map((k) => index.getX(i + k));
    const [x, z] = [t.reduce((s, k) => s + p.getX(k), 0) / 3, t.reduce((s, k) => s + p.getZ(k), 0) / 3];
    if (Math.min(Math.abs(x), Math.abs(z)) < w) kept.push(...t);
  }
  geo.setIndex(kept);
  return asWater(geo, tint, (x, z) => [0, 0, Math.max(Math.min(w - Math.abs(x), l - Math.abs(z)), Math.min(l - Math.abs(x), w - Math.abs(z))), deep]).translate(0, y, 0);
}

/** Water standing on a floor: a ragged round about (x, z), some `r` metres, `deep` at its middle and gone at its rim. */
export function waterBlot(r: number, x: number, y: number, z: number, tint: Rgb, seed: number, deep: number, sx = 1, sz = 1): THREE.BufferGeometry {
  const around = 28;
  const geo = new THREE.RingGeometry(0, 1, around, 4).rotateX(-Math.PI / 2);
  const p = geo.getAttribute('position');
  const rim = (th: number): number => { // two turns of noise about it: a shore, not a star
    const u = ((th / (Math.PI * 2) + 1) % 1) * 9;
    const [a, b] = [hash2(Math.floor(u) % 9, 1, Math.round(seed * 37)), hash2((Math.floor(u) + 1) % 9, 1, Math.round(seed * 37))];
    const t = u - Math.floor(u);
    return 0.7 + 0.55 * (a + (b - a) * t * t * (3 - 2 * t));
  };
  const share = new Map<number, number>();
  for (let i = 0; i < p.count; i++) {
    const [px, pz] = [p.getX(i), p.getZ(i)];
    share.set(i, Math.hypot(px, pz));
    const k = r * rim(Math.atan2(pz, px));
    p.setXYZ(i, px * k * sx, 0, pz * k * sz);
  }
  let i = 0;
  return asWater(geo, tint, () => {
    const s = share.get(i++)!;
    return [0, 0, (1 - s) * r, deep * (1 - s * s)];
  }).translate(x, y, z);
}

/** Water in the round: a disc of `radius`, `deep` metres, its edge a wall's. */
export function waterDisc(radius: number, x: number, y: number, z: number, tint: Rgb, deep: number, segments = 24): THREE.BufferGeometry {
  const geo = new THREE.RingGeometry(0, radius, segments, Math.max(2, Math.ceil(radius / 1.5))).rotateX(-Math.PI / 2);
  return asWater(geo, tint, (px, pz) => [0, 0, radius - Math.hypot(px, pz), deep]).translate(x, y, z);
}
