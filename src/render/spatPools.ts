/**
 * The pools a blow leaves on the ground (2026-12-28; render only): the venom, ichor, slime, muck or dust of whoever spat, threw or raised it.
 * Each is a thin sheet with an edge of its own (it ran out in tongues, and leaves next to none of the round it hurts on bare: `rimOf`), lit by
 * shaders/spatPool.ts; it runs out from its middle as it falls and thins away in its last moment. It lies over a carpet, or it would hurt unseen
 * on one, and under the marks of a coming blow (render/decals.ts `LIFT`), and so it is drawn: after the floor, before the marks. Where one is spilt
 * over another the later lies on top; no pool hides any of another, for all lie at one height and would cut holes in each other. Only when all of
 * them are there is their depth written, where they hide the floor: what darkens the ground about a boot (render/grounding.ts) is to know the pool
 * and not the joints of the stones under it. What burns is none of these (render/poolFire.ts), nor is lava.
 */

import * as THREE from 'three';
import { hash2 } from '../core/rng';
import { SPAT } from '../data/fxTuning';
import type { AttackLook } from './attackLook';
import { LAYERS } from './groundLayers';
import { BASE, luma, mixRgb, scaleRgb, type Rgb } from './palette';
import { SPAT_DEPTH_FRAG, SPAT_FRAG, SPAT_VERT } from './shaders/spatPool';
import { wavesTexture } from './waterWaves';
import { worldUniforms } from './worldMaterial';

/** What a pool is of. */
export interface Stuff {
  ink: Rgb; // its own colour, by the light that falls on it
  shine: Rgb; // the light it gives
  dust?: boolean; // dry: nothing wet about it
}

type Pool = THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;

const AROUND = 112; // points of its edge
const RINGS = [0.3, 0.55, 0.75, 0.9, 1] as const; // of the way out: they lie on the land's slope, each at its own height (and one more beyond them, for the drops)
const DUST: ReadonlySet<string> = new Set(__DEMO__ ? [] : ['hybrid_mummy']); // whose jar holds "tomb-dust" (it is not in the demo)
const PLAIN: Rgb = scaleRgb(mixRgb(BASE.rust, BASE.seaGrey, 0.5), 0.9); // of no known maker's

/** What roster id `who`, whose blows look as `look` says, leaves lying: its own dark, no paler than the floor may be, and its colour lifted for the light in it. */
export function stuffOf(who: string | undefined, look: AttackLook): Stuff {
  const dust = who !== undefined && DUST.has(who);
  const held = (c: Rgb): Rgb => scaleRgb(c, Math.min(1, (dust ? SPAT.dust : SPAT.palest) / Math.max(luma(c), 1e-3)));
  if (!who) return { ink: held(PLAIN), shine: mixRgb(PLAIN, BASE.bone, 0.4) };
  return { ink: held(mixRgb(held(look.ink), held(look.danger), 0.5)), shine: mixRgb(look.danger, look.line, 0.3), dust }; // (half of it the hue its maker's blows are known by: many an ink is all but grey)
}

/** The least of a share of the radius and so many metres. */
const upTo = ([share, most]: readonly [number, number], radius: number): number => Math.min(share * radius, most);

/** How far the edge of a pool of `radius` lies from its middle toward the angle `a`, as a share of that: it ran out in tongues, and leaves next to none of the round bare. */
export function rimOf(seed: number, a: number, radius: number): number {
  const turn = (((a / (Math.PI * 2)) % 1) + 1) % 1;
  const wave = (n: number, k: number): number => { // `n` hills about the round, and no seam where it closes
    const u = turn * n;
    const i = Math.floor(u);
    const t = u - i;
    const [p, q] = [hash2(i % n, k, Math.round(seed * 9973)), hash2((i + 1) % n, k, Math.round(seed * 9973))];
    return p + (q - p) * t * t * (3 - 2 * t);
  };
  return 1 - SPAT.bare + (upTo(SPAT.tongues, radius) / radius) * wave(9, 1) ** 2 + SPAT.creeks * wave(23, 2);
}

function sheet(radius: number, seed: number): THREE.BufferGeometry {
  const [pos, edge, index] = [[0, 0, 0], [radius], [] as number[]];
  [...RINGS, 1.08 + (upTo(SPAT.torn, radius) + upTo(SPAT.flung, radius)) / radius].forEach((share, r) => {
    for (let i = 0; i < AROUND; i++) {
      const a = (i / AROUND) * Math.PI * 2;
      const out = radius * rimOf(seed, a, radius);
      pos.push(Math.sin(a) * out * share, 0, Math.cos(a) * out * share);
      edge.push(out * (1 - share));
      const [here, next] = [1 + r * AROUND + i, 1 + r * AROUND + ((i + 1) % AROUND)];
      if (r === 0) index.push(0, here, next);
      else index.push(here - AROUND, here, next, here - AROUND, next, next - AROUND);
    }
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  geo.setAttribute('aEdge', new THREE.BufferAttribute(new Float32Array(edge), 1));
  geo.setIndex(index);
  return geo;
}

/** A pool that hurts for `radius` metres about its middle; `open`: under the sky, where the moon reaches it. `seed` (0..1): the shape of its edge. */
export function spatPool(radius: number, stuff: Stuff, seed: number, open: boolean): Pool {
  const sheets = {
    uniforms: {
      ...worldUniforms,
      uWaves: { value: wavesTexture() },
      uInk: { value: new THREE.Vector3(...stuff.ink) },
      uShine: { value: new THREE.Vector3(...stuff.shine).multiplyScalar(SPAT.shine) },
      uPool: { value: new THREE.Vector4(0, 1, stuff.dust ? 1 : 0, open ? 1 : 0) },
      uTorn: { value: new THREE.Vector3(upTo(SPAT.torn, radius), upTo(SPAT.flung, radius), Math.round((Math.PI * 2 * radius) / SPAT.drops)) },
      uSeed: { value: seed },
    },
    vertexShader: SPAT_VERT,
    side: THREE.DoubleSide,
    polygonOffset: true, // (over a carpet, which lies as high; under the marks)
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -4,
  };
  const material = new THREE.ShaderMaterial({
    ...sheets,
    fragmentShader: SPAT_FRAG,
    depthWrite: false,
    transparent: false, // (it is blended all the same: render/groundLayers.ts)
    blending: THREE.CustomBlending, // its colour comes laid on by how much of it is there; the picture's alpha is kept, as the water keeps it (render/waterSheet.ts)
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
  });
  const mesh = new THREE.Mesh(sheet(radius, seed), material);
  mesh.renderOrder = LAYERS.pool;
  mesh.userData.radius = radius;
  const depth = new THREE.Mesh(mesh.geometry, new THREE.ShaderMaterial({ ...sheets, fragmentShader: SPAT_DEPTH_FRAG, colorWrite: false }));
  depth.renderOrder = LAYERS.poolDepth;
  mesh.add(depth);
  mesh.name = depth.name = 'spat';
  return mesh;
}

/** The pool as it is `age` frames after it fell, with `left` frames to go. */
export function runPool(mesh: Pool, age: number, left: number): void {
  const out = Math.min(1, Math.max(0, age / SPAT.runs));
  const dries = Math.min(1, Math.max(0, left / SPAT.dries));
  const there = (0.35 + 0.65 * (1 - (1 - out) ** 3)) * (0.9 + 0.1 * dries); // the share of its radius it covers
  const pool = mesh.material.uniforms.uPool!.value as THREE.Vector4;
  pool.x = (1 - there) * (mesh.userData.radius as number);
  pool.y = dries;
}
