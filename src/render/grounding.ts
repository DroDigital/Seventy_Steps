/**
 * What seats every thing on its ground (2026-12-27, asked: walls, props and all else stood detached; docs/DECISIONS.md): the dark where two
 * things meet and the shadow at a thing's foot, from every light there is. It was worked out within the post pass, twelve points about each
 * pixel for the first and the moon and the lantern alone for the second: in a hall lit by its own great lights the shadow was none at all, and
 * the dark one part in a hundred. It has passes of its own now (shaders/grounding.ts), read off the world as it was just drawn, smoothed, and
 * laid on that same picture before the halos and the particles: so the bloom, the realm's grade and the mist all come after, as they do
 * after every other shadow, and nothing that floats in the air is darkened by what lies behind it. Render only.
 */

import * as THREE from 'three';
import { GROUNDING, LIGHTING } from '../data/tuning';
import { GROUNDING_VERT, HOLLOW_FRAG, LAY_FRAG, REACHED_FRAG, SEAT_FRAG } from './shaders/grounding';
import { SKY_MAP } from './skyMap';
import { worldUniforms as w } from './worldMaterial';

export interface Grounding {
  /** What the passes are told: `uHollow` (metres, most pixels, metres it is gone by, light given back), `uReached` (strength, metres, thickness, metres it is gone by) and `uSeat` (of the light from all round, of a light's, the power). */
  readonly uniforms: ReturnType<typeof createUniforms>;
  /** Darkens what was drawn into `target` through `camera`; `shadows`: whether anything throws a shadow now (render/pipeline.ts). Leaves the renderer's target changed. */
  render(renderer: THREE.WebGLRenderer, target: THREE.WebGLRenderTarget, camera: THREE.Camera, shadows: boolean): void;
  setSize(width: number, height: number): void;
  /** Each pass on its own, for its shader to be compiled ahead. */
  readonly scenes: readonly THREE.Scene[];
}

function createUniforms() {
  const { ao, gi, contact } = LIGHTING;
  return {
    tScene: { value: null as THREE.Texture | null },
    tDepth: { value: null as THREE.Texture | null },
    tHollow: { value: null as THREE.Texture | null },
    tReached: { value: null as THREE.Texture | null },
    tSeat: { value: null as THREE.Texture | null },
    uRes: { value: new THREE.Vector2(1, 1) },
    uProj: { value: new THREE.Matrix4() },
    uProjInv: { value: new THREE.Matrix4() },
    uView: { value: new THREE.Matrix4() },
    uCamWorld: { value: new THREE.Matrix4() },
    uHollow: { value: new THREE.Vector4(ao.radius, 1, ao.reach, gi.strength) },
    uReached: { value: new THREE.Vector4(contact.strength, contact.reach, contact.depth, contact.far) },
    uReachedGreat: { value: contact.lamps },
    uSeat: { value: new THREE.Vector3(ao.strength, ao.direct, ao.power) },
    // the world's own lights and their maps (render/worldMaterial.ts): one set of objects, so what is told the walls is told here
    uLightDir: w.uLightDir, uLightColor: w.uLightColor, uMoonRound: w.uMoonRound, uAmbient: w.uAmbient, uHemi: w.uHemi, uFill: w.uFill,
    uShadowMap: w.uShadowMap, uShadowMat: w.uShadowMat, uShadow: w.uShadow,
    uShadowFarMap: w.uShadowFarMap, uShadowFarMat: w.uShadowFarMat, uShadowFar: w.uShadowFar,
    uLanternPos: w.uLanternPos, uLanternColor: w.uLanternColor, uLanternRange: w.uLanternRange, uLanternDecay: w.uLanternDecay, uLanternFacing: w.uLanternFacing,
    uLShadowMap: w.uLShadowMap, uLShadowView: w.uLShadowView, uLShadowProj: w.uLShadowProj, uLShadowNF: w.uLShadowNF, uLShadow: w.uLShadow, uLSlab: w.uLSlab, uLSlabInv: w.uLSlabInv,
    uCageWay: w.uCageWay, uCage: w.uCage, uCastLegs: w.uCastLegs,
    uLamps: w.uLamps, uLampColors: w.uLampColors, uLampPlane: w.uLampPlane, uLampWindows: w.uLampWindows, uLampBounds: w.uLampBounds, uLampSlot: w.uLampSlot,
    ...SKY_MAP, // 2026-12-31: how much of the sky a place sees, and what the clouds let through of the moon (render/skyMap.ts)
    uLSAtlas: w.uLSAtlas, uLSAt: w.uLSAt, uLSInfo: w.uLSInfo, uLSBias: w.uLSBias,
  };
}

export function createGrounding(width: number, height: number, type: THREE.TextureDataType): Grounding {
  const uniforms = createUniforms();
  const make = (): THREE.WebGLRenderTarget => new THREE.WebGLRenderTarget(width, height, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false, depthBuffer: false, type });
  const [hollow, reached, seat] = [make(), make(), make()];
  uniforms.tHollow.value = hollow.texture;
  uniforms.tReached.value = reached.texture;
  uniforms.tSeat.value = seat.texture;
  const triangle = new THREE.BufferGeometry();
  triangle.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const pass = (fragmentShader: string, laid: Partial<THREE.ShaderMaterialParameters> = {}): THREE.Scene => {
    const mesh = new THREE.Mesh(triangle, new THREE.ShaderMaterial({ uniforms, vertexShader: GROUNDING_VERT, fragmentShader, depthTest: false, depthWrite: false, ...laid }));
    mesh.frustumCulled = false;
    return new THREE.Scene().add(mesh);
  };
  const scenes = [
    pass(HOLLOW_FRAG),
    pass(REACHED_FRAG),
    pass(SEAT_FRAG),
    // what was drawn × alpha + the light thrown back; its own alpha, which says what each pixel is, stays
    pass(LAY_FRAG, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.SrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }),
  ];
  const flat = new THREE.Camera();
  const setSize = (across: number, down: number): void => {
    for (const t of [hollow, reached, seat]) t.setSize(across, down);
    uniforms.uRes.value.set(across, down);
    uniforms.uHollow.value.y = GROUNDING.widest * down;
  };
  setSize(width, height);
  return {
    uniforms,
    scenes,
    setSize,
    render(renderer, target, camera, shadows) {
      if (type === THREE.UnsignedByteType) return; // (a card that draws into bytes alone holds neither the marks over 1, a leaf's and a flame's, nor the metres these passes hand one another: it does without them)
      uniforms.tScene.value = target.texture;
      uniforms.tDepth.value = target.depthTexture;
      uniforms.uProj.value.copy(camera.projectionMatrix);
      uniforms.uProjInv.value.copy(camera.projectionMatrixInverse);
      uniforms.uView.value.copy(camera.matrixWorldInverse);
      uniforms.uCamWorld.value.copy(camera.matrixWorld);
      uniforms.uReached.value.x = shadows ? LIGHTING.contact.strength : 0;
      for (const [i, to] of [hollow, reached, seat].entries()) {
        renderer.setRenderTarget(to);
        renderer.render(scenes[i]!, flat);
      }
      const clear = renderer.autoClear;
      renderer.autoClear = false;
      renderer.setRenderTarget(target);
      renderer.render(scenes[3]!, flat);
      renderer.autoClear = clear;
    },
  };
}
