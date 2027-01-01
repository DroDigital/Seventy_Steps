/**
 * What the loot on the ground is built with (2026-12-10, docs/DECISIONS.md): pieces merged whatever their kind, forms turned on a lathe,
 * gems, motes, rings and rivets, light baked toward the ground, the named groups a pose moves, and the materials of a find: wood, iron and
 * brass, cloth, stone, light, and glass with what it holds. Render only; every shape is made in code.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { skeleton, type Figure } from './figures';
import { groundShade, tint } from './meshKit';
import { scaleRgb, type Rgb } from './palette';
import { trueUv } from './trueUv';
import { casting } from './moonShadow';
import { createWorldMaterial, type WorldMaterialOptions } from './worldMaterial';

/** A figure with no limbs: a thing that lies where it is put. */
export const lootSkeleton = (): Figure => skeleton('prop', { hip: 0, shoulder: [0, 0], hipX: 0, neck: [0, 0] });

/** Merges pieces, indexed or not (a box is indexed, a gem is not). */
export function merge(geos: readonly THREE.BufferGeometry[]): THREE.BufferGeometry {
  const mixed = geos.some((g) => g.index) && geos.some((g) => !g.index);
  const out = mergeGeometries(mixed ? geos.map((g) => (g.index ? g.toNonIndexed() : g)) : [...geos]);
  if (!out) throw new Error('lootKit: pieces that do not merge');
  return out;
}

/** A form turned about y from its profile, `[radius, height]` from the foot up (its faces outward). */
export const lathe = (profile: readonly (readonly [number, number])[], c: Rgb, sides = 10): THREE.BufferGeometry =>
  tint(new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(Math.max(1e-4, r), y)), sides), c);

/** A cylinder centred on its middle. */
export const cyl = (r0: number, r1: number, h: number, c: Rgb, sides = 8): THREE.BufferGeometry => tint(new THREE.CylinderGeometry(r0, r1, h, sides), c);

/** A cut gem drawn out along y. */
export const gem = (r: number, stretch: number, c: Rgb): THREE.BufferGeometry => tint(new THREE.OctahedronGeometry(r, 0).scale(0.7, stretch, 0.7), c);

/** A flat ring lying on the ground. */
export const ring = (r: number, tube: number, c: Rgb, segments = 24): THREE.BufferGeometry => tint(new THREE.TorusGeometry(r, tube, 4, segments).rotateX(Math.PI / 2), c);

/** A rivet's round head. */
export const rivet = (r: number, c: Rgb): THREE.BufferGeometry => tint(new THREE.SphereGeometry(r, 5, 3), c);

/** A handle's loop: half a ring standing in the xy plane, its feet at y 0. */
export const loop = (r: number, tube: number, c: Rgb): THREE.BufferGeometry => tint(new THREE.TorusGeometry(r, tube, 4, 8, Math.PI), c);

/** The light baked toward the ground: dark at the foot, whole `reach` metres up (a thing a hand high is shaded over its own height). */
export const shadeLow = (geo: THREE.BufferGeometry, low = 0.55, reach = 0.3): THREE.BufferGeometry => groundShade(geo, low, reach);

/** The same colour a little lighter or darker for the `i`th piece of a set, the same every time: planks are not all one board. */
export const jitter = (c: Rgb, i: number, k = 0.12): Rgb => scaleRgb(c, 1 + k * Math.sin(i * 12.9898 + 4.1414));

/** A named group under `parent` at height `y`: what a pose finds and moves. */
export function named(parent: THREE.Object3D, name: string, y = 0, x = 0, z = 0): THREE.Group {
  const g = new THREE.Group();
  g.name = name;
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}

export type LootMat = 'wood' | 'metal' | 'cloth' | 'stone' | 'smooth' | 'glow' | 'glass' | 'liquid';
const MATS: Record<LootMat, WorldMaterialOptions> = {
  wood: { texture: 'wood' },
  metal: { texture: 'cloth', finish: 'metal', neutralCloth: true },
  cloth: { texture: 'cloth' },
  stone: { texture: 'hewn' },
  smooth: { texture: 'cloth', finish: 'polished', neutralCloth: true }, // jade, marble, wax: no grain of its own
  glow: { texture: 'cloth', emissive: 1 },
  glass: { texture: 'cloth', emissive: 0.12, opacity: 0.3, surface: 'glass' },
  liquid: { texture: 'cloth', emissive: 0.55, opacity: 0.7, surface: 'liquid' },
};

/** Adds a piece of `mat` to the figure; `emissive` lifts a solid one toward its own light (a catch of brass, a faint glow). */
export function put(f: Figure, parent: THREE.Object3D, geo: THREE.BufferGeometry, mat: LootMat, emissive?: number): THREE.Mesh {
  const o = MATS[mat];
  const true1 = mat === 'wood' || mat === 'stone'; // their texture at its size, a chest's boards each out of one plank (render/trueUv.ts)
  if (true1) trueUv(geo, mat === 'wood' ? 1 : undefined);
  const material = createWorldMaterial({ ...o, ...(!true1 && { uvScale: [0.5, 0.5] as const }), vertexColors: true, emissive: emissive ?? o.emissive ?? 0 });
  f.materials.push(material);
  const mesh = new THREE.Mesh(geo, material);
  if (mat === 'wood' || mat === 'metal' || mat === 'cloth' || mat === 'stone') casting(mesh);
  if (mat === 'liquid' || mat === 'glass') mesh.renderOrder = mat === 'liquid' ? 1 : 2; // the glass over what it holds
  parent.add(mesh);
  return mesh;
}

/** Motes about a centre: `n` gems on a ring `r` wide (every other `wide` further out), climbing by `step` in threes, two colours by turns. */
export function motes(n: number, r: number, wide: number, step: number, size: number, a: Rgb, b: Rgb): THREE.BufferGeometry {
  const out: THREE.BufferGeometry[] = [];
  for (let i = 0; i < n; i++) {
    const t = (i * Math.PI * 2) / n + 0.3;
    const rr = r + (i % 2) * wide;
    out.push(gem(size * (i % 3 === 0 ? 1.4 : 1), 1.8, i % 2 ? a : b).translate(Math.cos(t) * rr, (i % 3) * step, Math.sin(t) * rr));
  }
  return merge(out);
}
