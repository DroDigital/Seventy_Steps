/** The single fullscreen post pass: material, fullscreen triangle, per-frame uniform update. Round 16: it reads the scene's depth for the volumetric fog (shaders/fog.ts, volumetricFog.ts). */

import * as THREE from 'three';
import { mistNoise } from './mistNoise';
import { flowTexture } from './mistCurrent';
import { LOOKS } from '../data/looks';
import { LANTERN_TRUE } from '../data/lanternLook';
import { LANTERN_SHAFT, SHAFT } from '../data/mistLight';
import { brightnessGamma, FOG, FX, HDR, LIGHT, LIGHTING } from '../data/tuning';
import type { FxParams } from './fx';
import { gazeGrain, gazeRound } from './gazeRound';
import { ANOMALY_HUES } from './palette';
import type { Rgb } from './palette';
import { buildRealmPalette, gradeTints, PALETTE_DEFINES } from './realmPalette';
import { WAKE_SLOTS } from './shaders/fog';
import { POST_FRAG, POST_VERT } from './shaders/post';
import { LAMP_SLOTS } from './shaders/world';
import { ROOF_MAP } from './roofMap';
import { SKY_MAP } from './skyMap';
import { WATER_MAP } from './waterMap';
import { worldUniforms } from './worldMaterial';

function createUniforms(source: THREE.Texture, depth: THREE.Texture | null, palette: THREE.DataTexture) {
  const w = worldUniforms; // the lantern and the lamps, shared: they light the mist as they light the world
  const [ink, shade, mid, high] = gradeTints(LOOKS.hub); // until a realm's own is laid (render/realmLook.ts)
  return {
    tScene: { value: source },
    tRain: { value: null as THREE.Texture | null }, // the rain, laid over the mist (render/rainPass.ts)
    uRainLaid: { value: 0 },
    uRain: w.uRain, // whose rings break what a puddle mirrors (shaders/wetReflect.ts)
    tDepth: { value: depth },
    tMist: { value: mistNoise() },
    tFlow: { value: flowTexture() },
    uFlow: { value: new THREE.Vector4(0, 0, 0, 0) },
    tWaterMap: { value: WATER_MAP.texture }, // where water lies, which the mist is thin over (render/waterMap.ts; 2026-12-23)
    uWaterMap: WATER_MAP.window,
    tRoofMap: { value: ROOF_MAP.texture }, // what is under a roof, whose mist is its own (render/roofMap.ts; 2026-12-30)
    uRoofMap: ROOF_MAP.window,
    ...SKY_MAP, // how much of the sky each place sees, and the clouds' shadows (render/skyMap.ts; 2026-12-31)
    uCrypt: { value: new THREE.Vector4(0, 1, 0, 0) }, // that mist, as uFog and uFogAir are the open air's: none until a frame sets it (volumetricFog.ts)
    uCryptColor: { value: new THREE.Vector4() },
    uCryptFloor: { value: new THREE.Vector2(1, 1) },
    uProjInv: { value: new THREE.Matrix4() },
    uCamWorld: { value: new THREE.Matrix4() },
    uCamPos: { value: new THREE.Vector3() },
    uFog: { value: new THREE.Vector4(0, 1, 0, 0) }, // none until a frame sets it (volumetricFog.ts)
    uFogAir: { value: new THREE.Vector4(0, 1, 0, 0) },
    uMoonDir: { value: new THREE.Vector3(...LIGHT.nightMoonDir).normalize() }, // the sky's moon (sky.ts)
    uFogColor: { value: new THREE.Vector3() },
    uFogDrift: { value: new THREE.Vector3() },
    uFlameCavern: { value: new THREE.Vector3() },
    uFogGlow: { value: FOG.glow },
    uFogLantern: { value: FOG.lantern },
    uFogStart: { value: new THREE.Vector2(FOG.start, FOG.full) },
    uBank: { value: new THREE.Vector4(0, 1, 1, 1 / 60) }, // the mist's banks and ceiling (data/fogBanks.ts; volumetricFog.ts sets them): none until a frame does
    uDeck: { value: new THREE.Vector4(0, 30, 10, 1) },
    uBankDrift: { value: new THREE.Vector4() },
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
    uLampSlot: w.uLampSlot, // 2026-12-31: which of the lamps' shadow maps is each one's, and those: their glow in the mist is cut by them (shaders/fogLamps.ts)
    uLSAtlas: w.uLSAtlas,
    uLSAt: w.uLSAt,
    uLSInfo: w.uLSInfo,
    uLSBias: w.uLSBias,
    uLampAim: { value: Array.from({ length: LAMP_SLOTS }, () => new THREE.Vector4(0, 0, 0, 0)) }, // where each of those lights throws its glow in the mist (render/lampAim.ts; round 80)
    uShadowMap: w.uShadowMap, // the moon's depth map, which the mist is lit by as the surfaces are (moonShadow.ts fills them; render/moonShafts.ts; round 80)
    uShadowMat: w.uShadowMat,
    uShadow: w.uShadow,
    uShadowFarMap: w.uShadowFarMap,
    uShadowFarMat: w.uShadowFarMat,
    uShadowFar: w.uShadowFar,
    uShaft: { value: new THREE.Vector4(0, SHAFT.floor, SHAFT.reach, 0) }, // none until a frame sets it
    uLShadowMap: w.uLShadowMap, // round 116: the lantern's depth map, which cuts its glow in the mist into shafts (shaders/fogLantern.ts; lanternShadow.ts fills them)
    uLShadowMat: w.uLShadowMat,
    uLShadowNF: w.uLShadowNF,
    uLShadow: w.uLShadow,
    uLanternShaft: { value: new THREE.Vector4(LANTERN_SHAFT.gain, LANTERN_SHAFT.floor, LANTERN_SHAFT.brass, 0) },
    uCageWay: w.uCageWay, // 2026-12-28: and the shadow of the lantern's own brass (render/lanternCast.ts fills them)
    uCage: w.uCage,
    uBlastCount: w.uBlastCount,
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
    uAilWarp: { value: new THREE.Vector4(0, 0, 0, 0) }, // what ails the investigator: how it moves the picture, and what it does to its colours (data/ailPicture.ts; 2027-01-02)
    uAilTone: { value: new THREE.Vector3(0, 0, 0) },
    uHurt: { value: new THREE.Vector4(0, 0, 0, 0) },
    uFaint: { value: new THREE.Vector2(0, 0) }, // near death (hurtFx.ts; round 23)
    uFade: { value: 0 }, // a fall into the dark (hurtFx.ts; round 54)
    uGaze: { value: new THREE.Vector4(0, 0, 0, 0) }, // a petrifying gaze (2026-12-22: render/stoneGaze.ts lays these): its light, what it leaves pale, its dust, and a stare
    uGazeEye: { value: new THREE.Vector3() },
    uGazeAim: { value: new THREE.Vector4(0, 0, 1, 0) },
    uGazeRound: { value: gazeRound() },
    uGazeMan: { value: new THREE.Vector4(0, 0, 0, 1.85) },
    uGazeBeam: { value: Array.from({ length: 3 }, () => new THREE.Vector4()) },
    uGazeTo: { value: new THREE.Vector4(0, 0, 0, 1) },
    uCrust: { value: 0 }, // and the plates of stone over the edges of sight
    uBlur: { value: 0 }, // a failing mind: the edges of sight lose their focus (round 22)
    uAnomalyHues: { value: new THREE.Vector3(...ANOMALY_HUES) },
    uChar: { value: new THREE.Vector2(FX.charShare, FX.charLevels) }, // what a character keeps (round 34)
    uWetMirror: { value: new THREE.Vector4(LIGHTING.sheenMirror.strength, LIGHTING.sheenMirror.reach, LIGHTING.sheenMirror.depth, LIGHTING.sheenMirror.ripple) }, // wet ground mirrors (round 113: shaders/wetReflect.ts)
    uProj: { value: new THREE.Matrix4() },
    uView: { value: new THREE.Matrix4() },
    uBloom: { value: new THREE.Vector4(LIGHTING.bloom.strength, LIGHTING.bloom.from, LIGHTING.bloom.knee, LIGHTING.bloom.wide) },
    tBloom: { value: null as THREE.Texture | null }, // what shines, gathered over several scales (render/bloom.ts; the pipeline sets it)
    tBloomWide: { value: null as THREE.Texture | null }, // its wider scales alone (render/bloom.ts wide): what the mist scatters a far light into (2026-12-15)
    uVig: { value: LIGHTING.vignette },
    uQuantize: { value: 0 },
    uDither: { value: 0 },
    uGamma: { value: brightnessGamma(1) }, // the default brightness until the first frame
    tPalette: { value: palette },
    uTones: { value: 0 },
  };
}

/** A palette as the post shader reads it: its colours in a row, in bytes, as the screen has them (2026-12-23: they were floats, four times as much to fetch for each colour a pixel asks about). */
export function paletteTexture(palette: readonly Rgb[]): THREE.DataTexture {
  const t = new THREE.DataTexture(new Uint8Array(palette.length * 4), palette.length, 1); // (nearest, and no smaller copies: a DataTexture's own ways)
  layPalette(t, palette);
  return t;
}

/** Lays another palette of as many colours in its place. */
export function layPalette(t: THREE.DataTexture, palette: readonly Rgb[]): void {
  const data = t.image.data as unknown as Uint8Array;
  palette.forEach((c, i) => data.set([Math.round(c[0] * 255), Math.round(c[1] * 255), Math.round(c[2] * 255)], i * 4)); // (its alpha is another's: `keepPalette`)
  t.needsUpdate = true;
}

/**
 * The palette as the post pass keeps it (2026-12-31): in the first row of the soft noise that breaks the dust of a petrifying gaze (gazeRound.ts), which is grey and
 * needs the alpha alone. A picture may read sixteen textures at the least any card promises, and the rain and the map of the sky together made it seventeen.
 */
function keepPalette(palette: readonly Rgb[]): THREE.DataTexture {
  const t = gazeGrain();
  if (palette.length > t.image.width) throw new Error(`a palette of ${palette.length} colours is wider than the noise it lies in (${t.image.width})`);
  layPalette(t, palette);
  return t;
}

export interface PostPass {
  scene: THREE.Scene;
  camera: THREE.Camera;
  uniforms: ReturnType<typeof createUniforms>;
}

export function createPostPass(source: THREE.Texture, depth: THREE.Texture | null = null): PostPass {
  const palette = buildRealmPalette(LOOKS.hub);
  const uniforms = createUniforms(source, depth, keepPalette(palette));
  const material = new THREE.ShaderMaterial({
    defines: { PALETTE_SIZE: palette.length, ...PALETTE_DEFINES, OWN_RIM: LANTERN_TRUE.rim.toFixed(3), OWN_FROM: LANTERN_TRUE.from.toFixed(2), OWN_STEPS: LANTERN_TRUE.steps.toFixed(1), OWN_GRAIN: LANTERN_TRUE.grain.toFixed(1), KEEP_MOST: HDR.keepMost.toFixed(2), FOG_STEPS: FOG.steps, FOG_TAIL_STEPS: FOG.tailSteps, SHAFT_STEPS: SHAFT.steps, SHAFT_LOOKS: SHAFT.looks, LANTERN_SHAFT_STEPS: LANTERN_SHAFT.steps, LANTERN_SHAFT_LEAST: LANTERN_SHAFT.least.toFixed(4) },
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
  worldUniforms.uGradeShare.value = fx.isolate ? fx.desaturate : 0; // what a lamp's light is written proof against (shaders/lightKeep.ts)
  u.uAnomalyProximity.value = fx.anomalyProximity;
  u.uAnomalyStress.value = fx.anomalyStress;
  u.uQuantize.value = fx.quantize ? 1 : 0;
  u.uDither.value = fx.ditherSpread;
  u.uBlur.value = fx.blur;
  u.uAilWarp.value.set(fx.shimmer, fx.swim, fx.lean, fx.throb);
  u.uAilTone.value.set(fx.sick, fx.pale, fx.cold);
}
