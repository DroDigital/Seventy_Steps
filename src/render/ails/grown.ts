/** What grows on a body by each affliction but fire (2027-01-02, docs/AFFLICTION_LOOKS.md §4; shaders/ailGrowths.ts draws it), and the second and third of it that one out of their mind is seen with. Render only. */

import * as THREE from 'three';
import { AIL_COLOURS, AIL_LAYERS } from '../../data/ailLook';
import { BOIL_FRAG, BOIL_VERT, CRYSTAL_FRAG, CRYSTAL_VERT, EYE_FRAG, EYE_VERT, GHOST_FRAG, GHOST_VERT, THREAD_FRAG, THREAD_VERT } from '../shaders/ailGrowths';
import { worldUniforms } from '../worldMaterial';
import { createLayers, type AilSkin, type Layers } from './layers';
import { clusterShape, domeShape, lensShape, threadShape } from './shapes';

type Uniforms = Record<string, THREE.IUniform>;
const material = (skin: AilSkin, vertexShader: string, fragmentShader: string, own: Uniforms = {}, how: THREE.ShaderMaterialParameters = {}): THREE.ShaderMaterial =>
  new THREE.ShaderMaterial({ uniforms: { ...worldUniforms, ...skin.uniforms, ...own }, defines: { ...skin.defines }, vertexShader, fragmentShader, side: THREE.DoubleSide, ...how });

const isFigure = (skin: AilSkin): boolean => 'AIL_FIGURE' in skin.defines;
/** How much of a place on a figure is bare skin: the face under the hat, the throat, the hands. */
const bare = (at: THREE.Vector3): number => (at.y > 1.44 && at.y < 1.63 && at.z > -0.03 && Math.hypot(at.x, at.z) < 0.16) || (at.y < 0.9 && Math.hypot(Math.abs(at.x) - 0.18, at.y - 0.83, at.z) < 0.085) ? 1 : 0;
const HAT = 1.62; // metres: where it begins

/** Where they want to be on one in clothes: on the shoulders, the hat and the sleeves' backs, and under the hem; few on the breast and before the face, for one still has to see who it is and what he does. */
function rimed(n: THREE.Vector3, at: THREE.Vector3): number {
  if (bare(at)) return 0.02;
  if (at.y > HAT) return n.y < -0.3 ? 2.4 : 0.15; // (icicles from the brim, and its crown as it is)
  if (at.y > 1.34) return 2.2 * Math.max(0.05, n.y);
  if (at.y < 0.62 && at.y > 0.3) return n.y < 0 ? 2 : 0.1;
  return Math.abs(at.x) > 0.17 ? 0.6 : 0.06;
}

/** Needles and icicles. */
export const createCrystals = (parent: THREE.Object3D, skin: AilSkin): Layers =>
  createLayers(parent, skin, { shape: clusterShape(5), at: isFigure(skin) ? { count: AIL_LAYERS.crystals.his, wants: (n, _, at) => rimed(n, at) } : { count: AIL_LAYERS.crystals.many } }, [material(skin, CRYSTAL_VERT, CRYSTAL_FRAG)], [0], 'crystals');

/** Boils, in clusters; on a figure where there is no cloth over them. */
export const createBoils = (parent: THREE.Object3D, skin: AilSkin): Layers =>
  createLayers(parent, skin, { shape: domeShape(), at: isFigure(skin) ? { count: AIL_LAYERS.boils.his, near: { patches: 7, reach: 0.03 }, wants: (_, __, at) => bare(at) } : { count: AIL_LAYERS.boils.many, near: { patches: 14, reach: 0.09 }, wants: (_, up) => 0.25 + up } }, [material(skin, BOIL_VERT, BOIL_FRAG)], [0], 'boils');

const threads = (parent: THREE.Object3D, skin: AilSkin, colour: THREE.IUniform, how: { many: number; thread: readonly [number, number, number, number] }, name: string): Layers =>
  createLayers(parent, skin, { shape: threadShape(), at: { count: how.many, wants: isFigure(skin) ? (n, _, at) => (at.y > HAT ? 0 : Math.max(0.02, 0.35 - n.y) * (1 + 4 * bare(at))) : (n) => Math.max(0.02, 0.35 - n.y) } }, [material(skin, THREAD_VERT, THREAD_FRAG, { uThread: { value: new THREE.Vector4(...how.thread) }, uThreadColour: colour })], [0], name);

/** Threads of its own blood. */
export const createBloodThreads = (parent: THREE.Object3D, skin: AilSkin): Layers => threads(parent, skin, skin.uniforms.uGore!, AIL_LAYERS.blood, 'blood');
/** Strings of bile. */
export const createBileThreads = (parent: THREE.Object3D, skin: AilSkin): Layers => threads(parent, skin, { value: new THREE.Vector3(...AIL_COLOURS.bile) }, AIL_LAYERS.bile, 'bile');

/** Eyes in its skin. */
export const createEyes = (parent: THREE.Object3D, skin: AilSkin): Layers =>
  createLayers(parent, skin, { shape: lensShape(), at: { count: AIL_LAYERS.eyes.many, wants: (_, up) => 0.3 + up } }, [material(skin, EYE_VERT, EYE_FRAG)], [0], 'eyes');

/** The body again, twice, out of its place. Its light is laid soft over what is behind it and the picture's marks are left as they are (render/blend.ts). */
export const createGhosts = (parent: THREE.Object3D, skin: AilSkin): Layers =>
  createLayers(parent, skin, 2, [material(skin, GHOST_VERT, GHOST_FRAG, { uGhost: { value: AIL_LAYERS.ghosts.seen } }, {
    side: THREE.FrontSide, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  })], [1.5], 'ghosts');
