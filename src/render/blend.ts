/**
 * How what shines, and what is only partly there, is laid over the picture (2026-12-23). The picture's alpha says what each pixel is: a person (0.75), a damp surface (0.92 to 1), a flame's own (2: render/flames.ts), and the
 * post pass draws it by that (shaders/post.ts). Three's `AdditiveBlending` adds alpha to alpha as it adds light to light, so one glow over a wall made 2 of it, and the Elder Signs, the
 * beacons, the secrets and the horrors' auras were drawn in the colours of fire; and one over a person took their mark from them. This adds the light and leaves the alpha as it is.
 */

import * as THREE from 'three';

/** What is partly there and gives no light: as much of it as its alpha says, over what is behind, whose mark stays (2027-01-02: the tracks of blows were sieved by the dither, and a thin one fell apart into dots). */
export const OVER = {
  blending: THREE.CustomBlending, blendEquation: THREE.AddEquation,
  blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
} as const;

export const ADDED = {
  blending: THREE.CustomBlending, blendEquation: THREE.AddEquation,
  blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor,
  blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
} as const;
