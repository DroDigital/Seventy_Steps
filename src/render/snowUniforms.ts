/** 2026-12-23: what the shaders read the snow by (shaders/snow.ts), shared by every world material: nothing pressed and no drifts until render/snow.ts has them. */
import * as THREE from 'three';

const none = new THREE.DataArrayTexture(new Uint8Array([0, 0, 0, 0, 0, 0, 0, 0, 128, 128, 128, 128]), 1, 1, 3);
none.name = 'snow:none';
none.needsUpdate = true;

export const SNOW_NONE = none;

export const snowUniforms = {
  uSnowMap: { value: none as THREE.DataArrayTexture },
  uSnowBox: { value: new THREE.Vector4(0, 0, 0, 0) }, // the window's middle (x, z), how far its near and its far layer reach (metres; 0: none)
};
