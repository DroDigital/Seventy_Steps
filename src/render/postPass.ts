/** The single fullscreen post pass: material, fullscreen triangle, per-frame uniform update. Round 16: it reads the scene's depth for the volumetric fog (shaders/fog.ts, volumetricFog.ts). */

import * as THREE from 'three';
import { LOOKS } from '../data/looks';
import { LANTERN_SHAFT, SHAFT } from '../data/mistLight';
import { brightnessGamma, FOG, FX, LIGHT, LIGHTING } from '../data/tuning';
import type { FxParams } from './fx';
import { gazeGrain, gazeRound } from './gazeRound';
import { ANOMALY_HUES } from './palette';
import { ANOMALY_FROM, ANOMALY_TO, buildRealmPalette, gradeTints } from './realmPalette';
import { WAKE_SLOTS } from './shaders/fog';
import { POST_FRAG, POST_VERT } from './shaders/post';
import { LAMP_SLOTS } from './shaders/world';
import { worldUniforms } from './worldMaterial';

function createUniforms(source: THREE.Texture, depth: THREE.Texture | null, palette: Float32Array) {
  const w = worldUniforms; // the lantern and the lamps, shared: they light the mist as they light the world
  const [ink, shade, mid, high] = gradeTints(LOOKS.hub); // until a realm's own is laid (render/realmLook.ts)
  return {
    tScene: { value: source },
    tDepth: { value: depth },
    uProjInv: { value: new THREE.Matrix4() },
    uCamWorld: { value: new THREE.Matrix4() },
    uCamPos: { value: new THREE.Vector3() },
    uFog: { value: new THREE.Vector4(0, 1, 0, 0) }, // none until a frame sets it (volumetricFog.ts)
    uFogAir: { value: new THREE.Vector4(0, 1, 0, 0) },
    uMoonDir: { value: new THREE.Vector3(...LIGHT.nightMoonDir).normalize() }, // the sky's moon (sky.ts)
    uFogColor: { value: new THREE.Vector3() },
    uFogDrift: { value: new THREE.Vector3() },
    uFogFar: { value: FOG.far },
    uFogGlow: { value: FOG.glow },
    uFogLantern: { value: FOG.lantern },
    uFogStart: { value: new THREE.Vector2(FOG.start, FOG.full) },
    uWakeCount: { value: 0 }, // the bodies parting the mist, and where (mistWakes.ts)
    uWakeSeg: { value: Array.from({ length: WAKE_SLOTS }, () => new THREE.Vector4()) },
    uWakeInfo: { value: Array.from({ length: WAKE_SLOTS }, () => new THREE.Vector4()) },
    uLanternPos: w.uLanternPos,
    uLanternColor: w.uLanternColor,
    uLanternRange: w.uLanternRange,
    uLanternDecay: w.uLanternDecay,
    uLamps: w.uLamps,
    uLampColors: w.uLampColors,
    uLampPlane: w.uLampPlane,
    uLampAim: { value: Array.from({ length: LAMP_SLOTS }, () => new THREE.Vector4(0, 0, 0, 0)) }, // where each of those lights throws its glow in the mist (render/lampAim.ts; round 80)
    uShadowMap: w.uShadowMap, // the moon's depth map, which the mist is lit by as the surfaces are (moonShadow.ts fills them; render/moonShafts.ts; round 80)
    uShadowMat: w.uShadowMat,
    uShadow: w.uShadow,
    uShaft: { value: new THREE.Vector4(0, SHAFT.floor, SHAFT.reach, 0) }, // none until a frame sets it
    uLShadowMap: w.uLShadowMap, // round 116: the lantern's depth map, which cuts its glow in the mist into shafts (shaders/fogLantern.ts; lanternShadow.ts fills them)
    uLShadowMat: w.uLShadowMat,
    uLShadowNF: w.uLShadowNF,
    uLShadow: w.uLShadow,
    uLanternShaft: { value: new THREE.Vector4(LANTERN_SHAFT.gain, LANTERN_SHAFT.floor, 0, 0) },
    uBlasts: w.uBlasts, // round 116: the blasts' waves, which throw the mist out of their rings (render/blastWaves.ts, shaders/blast.ts)
    uRes: { value: new THREE.Vector2(1, 1) },
    uTime: { value: 0 },
    uRipple: { value: 0 },
    uChroma: { value: 0 },
    uGhost: { value: 0 }, // a failing mind's double picture, its tears, the surge it comes in and the ring a band lost sends out (round 58)
    uTear: { value: 0 },
    uSurge: { value: 0 },
    uShock: { value: new THREE.Vector2(0, 0) },
    uIsolate: { value: 0 },
    uDesat: { value: 0 },
    uAnomalyProximity: { value: 0 },
    uAnomalyStress: { value: 0 },
    uHueWidth: { value: FX.hueWidth },
    uMinSat: { value: FX.minSaturation },
    uInk: { value: new THREE.Vector3(...ink) },
    uShade: { value: new THREE.Vector3(...shade) },
    uMid: { value: new THREE.Vector3(...mid) },
    uHigh: { value: new THREE.Vector3(...high) },
    uHurt: { value: new THREE.Vector4(0, 0, 0, 0) },
    uFaint: { value: new THREE.Vector2(0, 0) }, // near death (hurtFx.ts; round 23)
    uFade: { value: 0 }, // a fall into the dark (hurtFx.ts; round 54)
    uGaze: { value: new THREE.Vector4(0, 0, 0, 0) }, // a petrifying gaze (2026-12-22: render/stoneGaze.ts lays these): its light, what it leaves pale, its dust, and a stare
    uGazeEye: { value: new THREE.Vector3() },
    uGazeAim: { value: new THREE.Vector4(0, 0, 1, 0) },
    uGazeRound: { value: gazeRound() },
    uGazeGrain: { value: gazeGrain() },
    uGazeMan: { value: new THREE.Vector4(0, 0, 0, 1.85) },
    uGazeBeam: { value: Array.from({ length: 3 }, () => new THREE.Vector4()) },
    uGazeTo: { value: new THREE.Vector4(0, 0, 0, 1) },
    uCrust: { value: 0 }, // and the plates of stone over the edges of sight
    uBlur: { value: 0 }, // a failing mind: the edges of sight lose their focus (round 22)
    uAnomalyHues: { value: new THREE.Vector3(...ANOMALY_HUES) },
    uChar: { value: new THREE.Vector2(FX.charShare, FX.charLevels) }, // what a character keeps (round 34)
    uAo: { value: new THREE.Vector3(LIGHTING.ao.strength, LIGHTING.ao.radius, LIGHTING.ao.reach) },
    uContact: { value: new THREE.Vector4(LIGHTING.contact.strength, LIGHTING.contact.reach, LIGHTING.contact.depth, LIGHTING.contact.far) }, // fine shadows (round 113: shaders/contact.ts); x 0 while the shadows are off
    uWetMirror: { value: new THREE.Vector4(LIGHTING.sheenMirror.strength, LIGHTING.sheenMirror.reach, LIGHTING.sheenMirror.depth, LIGHTING.sheenMirror.ripple) }, // wet ground mirrors (round 113: shaders/wetReflect.ts)
    uProj: { value: new THREE.Matrix4() },
    uView: { value: new THREE.Matrix4() },
    uLightDir: w.uLightDir,
    uLightColor: w.uLightColor,
    uAmbient: w.uAmbient,
    uBloom: { value: new THREE.Vector4(LIGHTING.bloom.strength, LIGHTING.bloom.from, LIGHTING.bloom.knee, LIGHTING.bloom.radius) },
    uVig: { value: LIGHTING.vignette },
    uQuantize: { value: 0 },
    uDither: { value: 0 },
    uGamma: { value: brightnessGamma(1) }, // the default brightness until the first frame
    uPalette: { value: palette },
  };
}

export interface PostPass {
  scene: THREE.Scene;
  camera: THREE.Camera;
  uniforms: ReturnType<typeof createUniforms>;
}

export function createPostPass(source: THREE.Texture, depth: THREE.Texture | null = null): PostPass {
  const palette = buildRealmPalette(LOOKS.hub);
  const uniforms = createUniforms(source, depth, new Float32Array(palette.flat()));
  const material = new THREE.ShaderMaterial({
    defines: { PALETTE_SIZE: palette.length, ANOMALY_FROM, ANOMALY_TO, FOG_STEPS: FOG.steps, SHAFT_STEPS: SHAFT.steps, LANTERN_SHAFT_STEPS: LANTERN_SHAFT.steps, LANTERN_SHAFT_LEAST: LANTERN_SHAFT.least.toFixed(4) },
    uniforms,
    vertexShader: POST_VERT,
    fragmentShader: POST_FRAG,
    depthTest: false,
    depthWrite: false,
  });
  const triangle = new THREE.BufferGeometry();
  triangle.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const mesh = new THREE.Mesh(triangle, material);
  mesh.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(mesh);
  return { scene, camera: new THREE.Camera(), uniforms };
}

export function updatePostUniforms(post: PostPass, fx: FxParams, time: number, res: THREE.Vector2): void {
  const u = post.uniforms;
  u.uRes.value.copy(res);
  u.uTime.value = time;
  u.uRipple.value = fx.ripple;
  u.uChroma.value = fx.chroma;
  u.uGhost.value = fx.ghost;
  u.uTear.value = fx.tear;
  u.uSurge.value = fx.surge;
  u.uShock.value.set(fx.shock, fx.shockAt);
  u.uIsolate.value = fx.isolate ? 1 : 0;
  u.uDesat.value = fx.desaturate;
  u.uAnomalyProximity.value = fx.anomalyProximity;
  u.uAnomalyStress.value = fx.anomalyStress;
  u.uQuantize.value = fx.quantize ? 1 : 0;
  u.uDither.value = fx.ditherSpread;
  u.uBlur.value = fx.blur;
}
