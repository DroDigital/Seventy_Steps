/**
 * The fire that has a body (2027-01-02): it wraps the whole of it and climbs off it, one field of heat about its own skin (shaders/ailLayers.ts). Drawn as every fire of the world is (render/flames.ts): what is behind it
 * is put out, then its light is laid, then its depth, and its pixels are marked a flame's own. Render only.
 */

import * as THREE from 'three';
import { FLAME_MARK } from '../flames';
import { flameRampValues } from '../flameRamp';
import { FIRE_DEPTH, FIRE_LIGHT, FIRE_SHADE, FIRE_VERT } from '../shaders/ailLayers';
import { worldUniforms } from '../worldMaterial';
import { createLayers, type AilSkin, type Layers } from './layers';

const LAYERS = 16;

/** Fire on the bodies of `skin`. */
export function createFireMantle(parent: THREE.Object3D, skin: AilSkin): Layers {
  const uniforms = { ...worldUniforms, ...skin.uniforms, uFlameRamp: { value: flameRampValues() } };
  const defines = { ...skin.defines };
  const made = (fragmentShader: string, own: THREE.ShaderMaterialParameters): THREE.ShaderMaterial => new THREE.ShaderMaterial({ uniforms, defines, vertexShader: FIRE_VERT, fragmentShader, side: THREE.DoubleSide, transparent: true, forceSinglePass: true, depthWrite: false, ...own });
  return createLayers(parent, skin, LAYERS, [
    made(FIRE_SHADE(FLAME_MARK), { blending: THREE.NoBlending }),
    made(FIRE_LIGHT, { blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor }),
    made(FIRE_DEPTH, { depthWrite: true, colorWrite: false }),
  ], [1.9, 2, 3], 'fire');
}
