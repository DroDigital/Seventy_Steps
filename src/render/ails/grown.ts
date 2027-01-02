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

/** Needles and icicles. */
export const createCrystals = (parent: THREE.Object3D, skin: AilSkin): Layers =>
  createLayers(parent, skin, { shape: clusterShape(5), at: { count: AIL_LAYERS.crystals.many } }, [material(skin, CRYSTAL_VERT, CRYSTAL_FRAG)], [0], 'crystals');

/** Boils, in clusters. */
export const createBoils = (parent: THREE.Object3D, skin: AilSkin): Layers =>
  createLayers(parent, skin, { shape: domeShape(), at: { count: AIL_LAYERS.boils.many, near: { patches: 14, reach: 0.09 }, wants: (_, up) => 0.25 + up } }, [material(skin, BOIL_VERT, BOIL_FRAG)], [0], 'boils');

const threads = (parent: THREE.Object3D, skin: AilSkin, colour: THREE.IUniform, how: { many: number; thread: readonly [number, number, number, number] }, name: string): Layers =>
  createLayers(parent, skin, { shape: threadShape(), at: { count: how.many, wants: (n) => Math.max(0.02, 0.35 - n.y) } }, [material(skin, THREAD_VERT, THREAD_FRAG, { uThread: { value: new THREE.Vector4(...how.thread) }, uThreadColour: colour })], [0], name);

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
