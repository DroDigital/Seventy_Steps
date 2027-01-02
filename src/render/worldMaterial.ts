/** World materials: one shared uniform set (updated once per frame) + a procedural texture each. */

import * as THREE from 'three';
import { BLAST, BODY_PUSH, FOOT_RINGS } from '../data/groundSkin';
import { isCombed, isScan, LAID_SCANS, SCAN_ANISOTROPY } from '../data/groundScans';
import { CAST_JOINTS } from '../data/lanternLook';
import { FX, LAMP_SHADOWS, LANTERN, LIGHT, LIGHTING, MATERIAL, NEAR_FADE, WORLD, type Vec3 } from '../data/tuning';
import { PATCHES } from '../data/underfoot';
import { BODY_LIGHT } from '../data/bodyLight';
import { NIGHT } from '../systems/clock';
import type { FxParams } from './fx';
import { ANOMALY, ANOMALY_HUES } from './palette';
import { LAMP_SLOTS, WORLD_FRAG, WORLD_VERT } from './shaders/world';
import { pairOf, type PatchKind } from './groundFaces';
import { generateTexture, texelsOf, UV_PER_TEXTURE, type TextureKind } from './textures';
import { FOLIAGE_UV, foliageSheet } from './textureFoliage';
import { packHeight, RELIEF } from './relief';
import { reliefSlot, reliefUniforms } from './reliefAtlas';
import { VEILED } from './blend';
import { nearReach, nearUniforms } from './nearUniforms';
import { snowUniforms } from './snowUniforms';
import { trample } from './trample';
import { wetness } from './wetness';

const v3 = (c: Vec3): THREE.Vector3 => new THREE.Vector3(c[0], c[1], c[2]);

// Each linear tap filters four depth comparisons, never the blocker depths themselves.
export function comparisonMap(size: number): THREE.DepthTexture {
  const map = new THREE.DepthTexture(size, size);
  map.compareFunction = THREE.LessEqualCompare;
  map.minFilter = map.magFilter = THREE.LinearFilter;
  return map;
}

// WebGL validates comparison samplers even when shadowing is off. The bestiary
// uses world materials without a shadow pass and the game can start under a roof.
export const blankMoonMap = comparisonMap(1);
blankMoonMap.needsUpdate = true;

// Where no rain has fallen yet nothing keeps it off.
const openShelterMap = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
openShelterMap.needsUpdate = true;

const lanternPos = new THREE.Vector3();

/** Shared by every world material (same uniform objects), so one update reaches them all. */
export const worldUniforms = {
  uTime: { value: 0 },
  uHurried: { value: 0 }, // the night hurried on by a vigil's place (systems/clock.ts NIGHT): the windows follow (paneLife.ts)
  uShutIn: { value: new THREE.Vector4(-1, 0, 0, 0) }, // which of the shut in the investigator is before, and how they stand behind their curtains (shutPane.ts; render/shutInLife.ts)
  uRes: { value: new THREE.Vector2(1, 1) },
  uSnap: { value: 0 },
  uAffine: { value: 0 },
  uDisplace: { value: 0 },
  uCamPos: { value: new THREE.Vector3() },
  uDispAmp: { value: FX.displaceAmp },
  uDispFreq: { value: FX.displaceFreq },
  uDispSafe: { value: FX.displaceSafe },
  uDispFull: { value: FX.displaceFull },
  uTwist: { value: FX.displaceTwist },
  uLean: { value: FX.displaceLean },
  uLightDir: { value: v3(LIGHT.dir).normalize() },
  uLightColor: { value: v3(LIGHT.color) },
  uMoonRound: { value: 1 }, // 2026-12-31: the share of it that a thing takes which is not told from the side it is lit from (smoke, a spark, the dark side of a body): under the open sky less than all, for the low moon is made strong to fall aslant (data/moonlight.ts gain; render/nightFx.ts)
  uAmbient: { value: v3(LIGHT.ambient) },
  uHemi: { value: new THREE.Vector2(LIGHTING.ground, LIGHTING.sky) }, // the ambient on a surface facing down and facing up (round 39: it was one flat share for all)
  uSheen: { value: new THREE.Vector3(LIGHTING.sheen.stone, LIGHTING.sheen.power, 1) }, // damp stone catches the lights in a streak: strength, tightness; and uMoonRound again, for the world's fragment shader (shaders/world.ts)
  uFill: { value: new THREE.Vector3(...MATERIAL.fill) }, // 2026-12-12: the moon's fill on every face (shaders/material.ts; render/nightFx.ts takes it away under a roof)
  uLeafGlow: { value: new THREE.Vector3() }, // the light a realm's leaves and grass give of themselves (data/looks.ts `leaf`; render/realmLook.ts)
  uSoak: { value: 0 }, // the realm's standing damp (render/realmLook.ts eases it; data MATERIAL.soak)
  uGlowPos: { value: new THREE.Vector3() },
  uGlowColor: { value: v3(ANOMALY.magenta).multiplyScalar(LIGHT.glowIntensity) },
  uGlowRange: { value: LIGHT.glowRange },
  uLanternPos: { value: lanternPos },
  uFlamePos: { value: lanternPos }, // 2026-12-23: the investigator's flame itself, by which he is lit (shaders/playerShade.ts); the lantern's own place where nothing says otherwise
  uLanternColor: { value: new THREE.Vector3() }, // black: off until a scene lights it (lantern.ts)
  uLanternFar: { value: new THREE.Vector3(1, 1, 1) }, // what that is multiplied by at the rim of its pool (2026-12-28; shaders/lanternPool.ts)
  uLanternRange: { value: LANTERN.range },
  uLanternDecay: { value: LANTERN.decay },
  uLanternFacing: { value: LANTERN.facing },
  uLampBounds: { value: new THREE.Vector4(-1e9, -1e9, 1e9, 1e9) }, // unrestricted for standalone scenes
  uLamps: { value: Array.from({ length: LAMP_SLOTS }, () => new THREE.Vector4()) }, // the world's nearest lights (worldLights.ts)
  uLampWindows: { value: Array.from({ length: LAMP_SLOTS }, () => new THREE.Vector4(0, 0, 0, 0)) }, // outward normal (x, z), offset from glass, height over ground; w = 0 (or under it, the moon): ordinary point (said in full: a Vector4's own w is 1, and a lamp of a scene that lays none was a window that lit nothing) light
  uNearFade: { value: new THREE.Vector3(NEAR_FADE.gone, NEAR_FADE.from, NEAR_FADE.flat) }, // a freestanding prop before the lens dithers away (2026-11-03: `nearFade`)
  uClipY: { value: -1e9 }, // nothing below this height is drawn (the mirrored scene under the sea's surface: reflection.ts; round 35)
  uGone: { value: new THREE.Vector4(0, 0, 0, 1) }, // 2026-12-29: nothing past this plane is drawn (which way that lies, and how far off): whoever walks into a gate is in the land beyond it from its pane on (stepThrough.ts, which gives their own materials one of their own); here: there is none
  uReflect: { value: null as THREE.Texture | null }, // the scene mirrored in the sea, and whether it is there
  uReflectOn: { value: 0 },
  uReflectLevel: { value: WORLD.seaLevel }, // 2026-12-23: the height of the water it is mirrored in: the sea's, or an inland water's (reflection.ts)
  uMirrorMap: { value: null as THREE.Texture | null }, // the room drawn from behind the mirror nearest, the matrix to it, its plane, and whether it is drawn (mirrorView.ts; round 79)
  uMirrorMat: { value: new THREE.Matrix4() },
  uMirrorPlane: { value: new THREE.Vector4(0, 1, 0, 0) },
  uMirrorOn: { value: 0 },
  uMirrorGain: { value: 3 }, // a dim room is dimmer still in a mirror, and a mirror that shows nothing reads as a hole: what it shows is lifted
  uTwitch: { value: new THREE.Vector4() }, // the boughs that move with no wind: the yard's middle (x, z), its reach, how hard (shaders/twitch.ts, atm/boughs.ts; 0: none)
  uLampSlot: { value: Array.from({ length: LAMP_SLOTS }, () => -1) }, // the lamp shadow map each lamp has, or -1 (lampShadows.ts; round 35)
  uLSAtlas: { value: null as THREE.Texture | null }, // 2026-12-27: the depths about each of them, six faces to a lamp (lampShadows.ts)
  uLSAt: { value: Array.from({ length: LAMP_SHADOWS.count }, () => new THREE.Vector4()) },
  uLSInfo: { value: Array.from({ length: LAMP_SHADOWS.count }, () => new THREE.Vector4()) },
  uLSBias: { value: new THREE.Vector4() },
  uLampColors: { value: Array.from({ length: LAMP_SLOTS }, () => new THREE.Vector3()) },
  uLampSteps: { value: Array.from({ length: Math.ceil(LAMP_SLOTS / 4) * 4 }, () => 0) }, // (a number to a lamp in one row, which the shader reads four to a vector) in how many dithered steps a lamp's light falls off on the ground (0: smoothly; shaders/common.ts steppedLamp)
  uLampPlane: { value: Array.from({ length: LAMP_SLOTS }, () => new THREE.Vector4()) }, // windows shine out from their glass (x, z, w); zero leaves other lights omnidirectional; y: the share of the falloff a stage's great light is spared (keyLights.ts)
  uCharacterLight: { value: LIGHT.character },
  uEyeRange: { value: new THREE.Vector2(...LIGHT.eyes) },
  uSpriteTints: { value: [new THREE.Vector3(1, 1, 1), new THREE.Vector3(1, 1, 1), new THREE.Vector3(1, 1, 1), new THREE.Vector3(1, 1, 1)] }, // the realm's grade, four stops (render/realmLook.ts), and the share the drawn creatures take of it (round 83: shaders/spriteGrade.ts)
  uSpriteGrade: { value: FX.spriteGrade },
  uGradeShare: { value: 0 }, // 2026-12-12: the share of the picture the post pass grades now, so a lamp's light can be written proof against it (shaders/lightKeep.ts; postPass.ts sets it each frame; 0: nothing is graded, a picture drawn straight to the canvas)
  uRelight: { value: 1 }, // horror relighting: the horrors' bodies lit over their folds (shaders/sprite.ts), always enabled
  uSpriteVivid: { value: new THREE.Vector2(...FX.spriteVivid) },
  uSpriteWarm: { value: FX.spriteWarm }, // how much of the lantern's and the lamps' hue a creature takes (shaders/sprite.ts)
  uSpriteReveal: { value: new THREE.Vector2(...FX.spriteReveal) }, // how much of the lantern's light shows a creature's own colours (shaders/sprite.ts)
  uSpriteRevealMost: { value: FX.spriteRevealMost }, // and the most of its realm's tint it takes back (round 95)
  uBodyLight: { value: new THREE.Vector4(BODY_LIGHT.side, BODY_LIGHT.shape, BODY_LIGHT.bounce, BODY_LIGHT.sky) }, // round 113: how a drawn body takes the light (data/bodyLight.ts, shaders/bodyLight.ts)
  uMind: { value: 0 }, // 0..1: a failing mind's hold on what it sees of the creatures (fx.ts `mind`)
  uSpriteHues: { value: new THREE.Vector3(...ANOMALY_HUES) }, // the anomaly hues a creature keeps whole, and their window and least saturation
  uSpriteHue: { value: new THREE.Vector2(FX.hueWidth, FX.minSaturation) },
  uMarkCharacters: { value: 0 }, // 1: the Colour's sprite marks alpha for the post pass; 0 keeps direct-to-canvas renders opaque
  uFogNear: { value: 0 },
  uFogFar: { value: 1 },
  uFogAmount: { value: 0 },
  uFogColor: { value: v3(FX.fogColor) },
  uSeaLevel: { value: WORLD.seaLevel }, // where the sea lies: the shore's waterline (the world shader's SHORE)
  uWind: { value: 1 }, // how hard the wind blows the leaves and grass (shaders/world.ts SWAY): 1 on a calm night, more in a gale (weather.ts; round 34)
  uWindDir: { value: new THREE.Vector2(0.89, 0.45) }, // round 125: where it blows to, the realm's own (render/windField.ts)
  uDamp: { value: 0 }, // round 113: a drowned hall's wet floor (render/wetSheen.ts)
  uShelterMap: { value: openShelterMap as THREE.Texture }, // 2026-12-31: what stands between the ground and the rain (render/rainShelter.ts draws it; shaders/shelter.ts reads it)...
  uShelterMat: { value: new THREE.Matrix4() },
  uShelter: { value: new THREE.Vector4(0, 0, -1, 0) }, // ...whether there is such a map, and the way the rain falls
  uRain: { value: 0 }, // how hard it is raining now where the lens is: 0 none, 1 rain, more in a thunderstorm (weather.ts; the rings on a puddle: shaders/puddle.ts)
  uWet: wetness, // how soaked the ground is: 0 dry, 1 after hard rain (shaders/world.ts; weather.ts eases it; round 34)
  uShadowMap: { value: blankMoonMap }, // the moon's depth map, its matrix and its numbers (moonShadow.ts; round 34)
  uShadowMat: { value: new THREE.Matrix4() },
  uShadow: { value: new THREE.Vector4() },
  uShadowFarMap: { value: blankMoonMap }, // the far map over a wider ground (round 113)
  uShadowFarMat: { value: new THREE.Matrix4() },
  uShadowFar: { value: new THREE.Vector4() },
  uLShadowMap: { value: null as THREE.Texture | null }, // the lantern's depth map, how it is looked through, and its numbers (lanternShadow.ts; round 34)
  uLShadowView: { value: new THREE.Matrix4() },
  uLShadowProj: { value: new THREE.Matrix4() },
  uLShadowMat: { value: new THREE.Matrix4() }, // round 116: the two in one, world to the map's clip, for the mist's march (shaders/fogLantern.ts)
  uLShadowNF: { value: new THREE.Vector2(0.35, 13) }, // its near and far planes
  uLShadow: { value: new THREE.Vector4() }, // strength (0: none), a texel, the bias, the offset
  uLSlab: { value: new THREE.Vector4() }, // the seat back that hides the driver's lantern from what lies behind it: half-width (0: none), low edge, high edge, the plane's z, in its own frame (round 57: mountViews.ts)
  uLSlabInv: { value: new THREE.Matrix4() }, // and the world to that frame
  uCageWay: { value: new THREE.Matrix3() }, // 2026-12-28: what of the lantern itself, and of whoever carries it, stands in its light (render/lanternCast.ts, shaders/lanternCast.ts)
  uCage: { value: new THREE.Vector4(0, 1, 0, 0) },
  uMarchTurned: { value: 0 },
  uCastLegs: { value: Array.from({ length: CAST_JOINTS }, () => new THREE.Vector4(0, -1e4, 0, 0.1)) },
  uFontGlow: { value: new THREE.Vector3(1, 1, 1) },
  // Round 80, the coats of the land (data/coats.ts, render/coat.ts): what lies on the stones of the realm, in the world shader
  uCoatCol: { value: new THREE.Vector3(1, 1, 1) }, // the matter that lies on what faces up and into the wind (snow, sand, soot, slime)
  uCoatStain: { value: new THREE.Vector3(1, 1, 1) }, // what a stained surface's colour is multiplied by (brine, slime)
  uCoatA: { value: new THREE.Vector4() }, // how much of what faces up, of what faces the wind and of what lies below the line it covers; and the share of the coat there now (0: none, the shader skips it)
  uMoss: { value: new THREE.Vector3(0.62, 0.86, 0.52) }, // what grows on the realm's wet stones: their colour so many times (data/coats.ts MOSS)
  uCoatLine: { value: new THREE.Vector4() }, // the stain's line (metres, absolute), how it thins above it, how the line wanders, how pale the salt on it is
  // Round 80, the ground answers the body (render/bodyPush.ts): the bodies that part the grass, the lane laid down behind them, and the boots ringing a puddle
  uBodies: { value: Array.from({ length: BODY_PUSH.slots }, () => new THREE.Vector4(0, -1e4, 0, 0)) }, // x, y (feet), z, radius; a far one with none parts nothing
  uBlastCount: { value: 0 },
  uBlasts: { value: Array.from({ length: BLAST.slots }, () => new THREE.Vector4(0, 0, -1e4, 0)) }, // round 116: the blasts' waves, x, z, when, how strong (render/blastWaves.ts, shaders/blast.ts)
  uTrample: { value: trample.texture }, // the field of laid-down stems (render/trample.ts)...
  uTrampleBox: { value: new THREE.Vector4(0, 0, 1, 0) }, // ...the cell at its centre, 1 / the cell's metres, the half-width in cells (0: none)
  uEmber: { value: new THREE.Vector3() }, // the fire baked into the stones about it, as it burns now (shaders/emberLight.ts, render/yaddithGho/embers.ts)
  uPit: { value: new THREE.Vector4() }, // and where it is, for the bodies about it
  uPitLight: { value: new THREE.Vector2(1, 0) },
  uStep: { value: Array.from({ length: FOOT_RINGS.slots }, () => new THREE.Vector4(0, 0, -100, 0)) }, // x, z, the time a boot landed, its strength
  ...reliefUniforms, // 2026-12-20: every texture's relief, and whether it is on (render/reliefAtlas.ts)
  ...snowUniforms, // 2026-12-23: what is pressed into the snow, and the wind's drifts (render/snow.ts)
  ...nearUniforms, // 2026-12-21: where the near field's displaced patches stand, and their creases and pins (render/displaceField.ts)
};

export interface WorldMaterialOptions {
  texture: TextureKind;
  seed?: number;
  uvScale?: readonly [number, number];
  uvScroll?: readonly [number, number]; // texture units per second (water)
  emissive?: number; // 0 = vertex-lit, 1 = fully self-lit
  wake?: number; // 2026-12-14: carved glyphs that wake as the investigator nears and pulse (data/fxTuning GLYPH_WAKE): the strength of their own light
  opacity?: number; // transparent lamp glass; defaults to an opaque surface
  vertexColors?: boolean;
  figure?: boolean;
  character?: 'player' | 'creature'; // takes a fixed share of the lantern without N·L, so its values hold as it turns
  faced?: boolean; // 2026-12-23: ...but is lit by the way it faces (the investigator and what he carries: shaders/playerShade.ts)
  vary?: number; // world-space tone variation, 0..1 (ground and walls), so repeats do not show
  bomb?: boolean; // organic textures never repeat: eight shifted, turned copies blended by the world's noise (shaders/world.ts sampleMap)
  patternOffset?: readonly [number, number]; // blend a second sample shifted along a material's pattern, in units of one texture repeat
  texture2?: TextureKind; // a second texture blended in by the geometry's aSplat attribute (roads)
  texture3?: PatchKind; // a third laid over the ground in patches of world-space noise (shaders/patches.ts; round 32); 2026-12-31: or two of them, `a+b`, the second where that noise is low and on slopes
  texture4?: TextureKind; // the ground of the region beside, blended in by the geometry's aEdge toward their border (terrainMesh.ts; round 55)
  texture5?: TextureKind; // its road's, cross-faded with `texture2` by the same share, where the two regions' roads differ
  laid?: { bomb: boolean; patches: number }; // 2026-12-22: `texture2` and `texture5` are no roads but grounds laid over this one by aSplat (a beach, or the region across a corner): organic or not, and how this ground's patches give way to them (-1 as to a beach; 0 or 1 as `patchFade` does)
  patchFade?: boolean; // `texture3`'s patches fade out toward that border (where the region beside has other patches)
  patch?: readonly [begin: number, soft: number, second?: number, slope?: number]; // where those patches begin in the noise (0.5 is the middle of it) and how soft their edge is; and below what of it the second of a pair lies, and how much a slope adds to that
  eldritch?: number; // 0..1: how far the body refuses to hold its shape (shaders/eldritch.ts)
  bodyScale?: number; // metres: the body's height, which that is measured in
  shore?: boolean; // the ground is washed by the sea where it meets it: a wet band and lace of foam, breathing with the swell (round 30)
  panes?: boolean; // lit windows, each lived behind by its aPane seed (paneLife.ts; round 18)
  sway?: boolean; // blown by the wind, by each vertex's aSway (round 34)
  tread?: boolean; // 2026-12-15: a cushion of moss, pressed by a foot by its aTread (render/dungeonGreeble.ts, the shader's TREAD block)
  move?: boolean; // 2026-12-12: its points turn, swing or bob of themselves, by their aPivot, aAxis, aMove and aBob (render/motion.ts)
  foliage?: boolean; // round 125: what grows: the leaf atlas cut out (render/textureFoliage.ts), drawn on both sides, lit as leaves are (shaders/foliage.ts); `texture` is unused
  field?: number; // round 116: an instanced near field (render/nearGrass.ts) whose clumps sink into the ground this many metres from the investigator
  instanced?: boolean; // round 116: drawn as an InstancedMesh whose instances the shader places (a field implies it)
  coat?: boolean | number; // takes the realm's coat, or this share of it (snow, sand, brine, soot: data/coats.ts); by default what is a prop of stone, wood or cloth does (`coatable`), and the ground, the living, the lit and the glass do not
  surface?: 'glass' | 'liquid' | 'wax' | 'mirror' | 'film'; // what the face is made of when not stone (shaders/surfaces.ts; round 79)
  finish?: 'metal' | 'wood' | 'polished'; // where a shared pattern stands in for another material
  neutralCloth?: boolean; // this use of the neutral cloth texture represents metal, wax, or other non-fabric
  form?: boolean; // and of the bodiless plan: its ribbons, both faces, there by their veils (shaders/formRibbon.ts)
  skinned?: boolean; // a creature's model (docs/CREATURE_MODELS.md): placed by its bones from the `uBones` texture, many drawn at once, each with a row of its own state (shaders/skin.ts)
  baked?: boolean; // lit by fires baked into its corners, the `aGlow` attribute (shaders/emberLight.ts; 2026-12-22)
  carving?: THREE.DataTexture; // a relief on its faces: a picture of heights over the whole of its UVs (0..1), and how deep it is cut, in its own texels
  carvedBy?: number;
  sculpted?: boolean; // 2027-01-02: its picture is its own, and its fine form is read out of that (shaders/sculpted.ts)
  gloss?: readonly [strength: number, power: number, own: number]; // 2026-12-12: its highlight (shaders/material.ts); by default its texture's, MATERIAL.gloss, and a metal's where `neutralCloth` says it is one
  stones?: boolean; // 2026-12-31: each of its stones stands by itself on the ground (render/floors/lay.ts), which is what lies between them: water that stands over it stands over their edges too (shaders/world.ts `rim`)
  proud?: number; // 2026-12-21: metres its faces stand out of what they are laid on, less a little: its form goes no deeper (render/displaceField.ts), or what lies behind would show through its joints
  grime?: readonly [streaks: number, moss: number]; // its weathering; by default its texture's, MATERIAL.grime, on what the realm's coat may lie on
  snow?: boolean; // 2026-12-23: open land: whichever of its layers are snow give way to what treads them and are lit as snow is (shaders/snow.ts)
  trails?: boolean; // 2027-01-02: and what went along its roads is pressed into it, one thing after another (render/snowTrail.ts): the shader lays no dents of its own over them
  roadWear?: readonly [number, number, number, number]; // a road's wear, where `texture2` is one (MATERIAL.roads)
  nearFade?: boolean; // a freestanding thing: dithered away right before the lens (NEAR_FADE; 2026-11-03). Never the ground, a dungeon's shell, a body or glass
  vertexSnap?: boolean; // Snap by default. Connected surfaces and thin architectural trim need consistent projected depth.
}

/** Whether a material is something the realm's matter lies on: vertex-coloured, varied in the world, not lit of itself, not a body, not glass (nor a mirror, liquid or wax: `surface`), not the ground, the plants or the flesh. */
export function coatable(o: WorldMaterialOptions): boolean {
  const vary = o.vary ?? 0;
  return !!o.vertexColors && vary > 0 && vary < 0.9 && !o.emissive && !o.character && !o.shore && !o.panes && !o.surface && (o.opacity ?? 1) >= 1 && o.texture !== 'grass' && o.texture !== 'flesh' && o.texture !== 'water';
}

/** A material's highlight: its own, or its texture's; a body takes only leather's, and what is lit of itself, clear or alive none. */
export function glossOf(o: WorldMaterialOptions): readonly [number, number, number] {
  if (o.gloss) return o.gloss;
  if (o.emissive || o.surface || o.foliage || (o.opacity ?? 1) < 1 || o.panes) return [0, 1, 0];
  if (o.texture === 'cloth' && o.neutralCloth && !o.character) return MATERIAL.gloss.metal;
  if (o.character && o.texture !== 'hide') return [0, 1, 0];
  if (o.texture === 'cloth' || o.texture === 'libraryRunner') return MATERIAL.woven;
  return MATERIAL.gloss[o.texture] ?? [0, 1, 0];
}

/** A material's weathering: its own, or its texture's where it is a thing that stands out in the weather (what the realm's coat may lie on, and a dungeon's shell not). */
export function grimeOf(o: WorldMaterialOptions): readonly [number, number] {
  return o.grime ?? (coatable(o) ? (MATERIAL.grime[o.texture] ?? [0, 0]) : [0, 0]);
}

const textures = new Map<string, THREE.DataTexture>();
const painted = new Map<string, Uint8Array>(); // off the page's thread, and not yet worn

/** A surface's picture painted elsewhere (render/madeAhead.ts), its height in it: kept unless it was wanted before it came. */
export function keepTexture(kind: TextureKind, seed: number, pixels: Uint8Array): void {
  const key = `${kind}:${seed}`;
  const worn = textures.get(key);
  if (!worn) return void painted.set(key, pixels);
  if (!isScan(kind)) return;
  (worn.image.data as Uint8Array).set(pixels); // (2026-12-31: a photographed ground wanted before its file was read has worn the painted one that stands in for it)
  worn.needsUpdate = true;
  for (const p of pairs) if (p.seed === seed && (p.a === kind || p.b === kind)) {
    p.again();
    p.tex.needsUpdate = true;
  }
}

/** The pictures of two grounds one above the other, each a tile of its own (2026-12-31; shaders/patches.ts): a realm's two patches, for the price of one slot. */
export function pairTexture(a: TextureKind, b: TextureKind, seed: number): THREE.DataTexture {
  const key = `${a}+${b}:${seed}`;
  const cached = textures.get(key);
  if (cached) return cached;
  const tiles = [a, b].map((kind) => createTexture(kind, seed));
  const both = (into: Uint8Array): Uint8Array => {
    let at = 0;
    for (const t of tiles) {
      const own = t.image.data as Uint8Array;
      if (own.buffer !== into.buffer) into.set(own, at);
      at += own.length;
    }
    return into;
  };
  const sheet = both(new Uint8Array(tiles.reduce((n, t) => n + (t.image.data as Uint8Array).length, 0)));
  let at = 0;
  for (const t of tiles) { // (each of the two by itself is a part of this one from now on, and is not held twice)
    const long = (t.image.data as Uint8Array).length;
    t.image.data = sheet.subarray(at, at + long);
    at += long;
  }
  const size = texelsOf(a);
  if (size !== texelsOf(b)) throw new Error(`${key}: two tiles of different sizes`);
  const tex = smooth(crispTexture(key, sheet, size, 2 * size)); // (only scans come in pairs)
  textures.set(key, tex);
  pairs.push({ a, b, seed, again: () => void both(sheet), tex });
  return tex;
}
const pairs: { a: TextureKind; b: TextureKind; seed: number; again: () => void; tex: THREE.DataTexture }[] = [];

/** How a ground hides that it is a tile (shaders/world.ts `bombed`). */
const bombOf = (organic: boolean | undefined, kind: TextureKind | undefined): number => (organic ? (isCombed(kind) ? 2 : 1) : 0);

/** 2027-01-01: a photographed ground is a photograph, and is read as one: each pixel takes what of it lies under it, between its texels and between its mips, where a painted one is shown texel by texel. */
function smooth(tex: THREE.DataTexture): THREE.DataTexture {
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.anisotropy = SCAN_ANISOTROPY;
  return tex;
}

function crispTexture(name: string, pixels: Uint8Array, width: number, height: number): THREE.DataTexture {
  const tex = new THREE.DataTexture(pixels, width, height);
  tex.name = name; // the glitch hunts name what they find by it
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestMipmapNearestFilter;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

/** Shared by kind, seed and treatment. Nearest mip of nearest texel: crisp up close, no moiré far away; a photographed ground's are blended. */
export function createTexture(kind: TextureKind, seed: number, detail = true): THREE.DataTexture {
  const key = `${kind}:${seed}${detail ? '' : ':plain'}`;
  const cached = textures.get(key);
  if (cached) return cached;
  let pixels = painted.get(key);
  painted.delete(key);
  if (!pixels) {
    pixels = generateTexture(kind, seed, detail);
    packHeight(pixels, kind, seed);
  }
  const size = texelsOf(kind);
  const tex = crispTexture(key, pixels, size, size);
  if (isScan(kind)) smooth(tex);
  textures.set(key, tex);
  return tex;
}

let foliage: THREE.DataTexture | null = null;

/** Round 125: the leaf atlas, with its own mips (each the mean of the covered texels under it; its alpha their share). */
export function foliageTexture(): THREE.DataTexture {
  if (foliage) return foliage;
  const levels = foliageSheet();
  const tex = new THREE.DataTexture(levels[0].data, levels[0].width, levels[0].height);
  tex.name = 'foliage';
  tex.mipmaps = levels as unknown as THREE.CompressedTextureMipmap[];
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestMipmapNearestFilter;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return (foliage = tex);
}

// Maximum fractional change in the existing highlight exponent. Materials
// without a highlight stay matte. Stone and cloth can still catch rain.
const VARIATION: Partial<Record<TextureKind | 'metal', number>> = {
  stone: 0.06, slab: 0.06, rock: 0.06, brick: 0.06, cobble: 0.06, gravel: 0.06, shingle: 0.06,
  wood: 0.08, bark: 0.08, clapboard: 0.08, panel: 0.08, metal: 0.10, cloth: 0.04, libraryRunner: 0.04,
  hewn: 0.06, rubble: 0.06, basalt: 0.06, octa: 0.06, rosette: 0.06, keyed: 0.06, wrack: 0.06, elder: 0.06, frieze: 0.06, drowned: 0.06, bone: 0.06, boards: 0.08, joinery: 0.08, tomette: 0.06, starstone: 0.05, // (marble and onyx are polished: none)
};

// Centre the variation on each actual seeded texture so mip filtering returns
// naturally to the original highlight. Reuse its RGB, leaving relief alpha alone.
const means = new WeakMap<THREE.DataTexture, number>();
function meanValue(map: THREE.DataTexture): number {
  const cached = means.get(map);
  if (cached !== undefined) return cached;
  const pixels = map.image.data!; // createTexture always supplies RGBA8 pixels
  let sum = 0;
  for (let i = 0; i < pixels.length; i += 4) sum += pixels[i]! + pixels[i + 1]! + pixels[i + 2]!;
  const mean = sum / (pixels.length / 4 * 3 * 255);
  means.set(map, mean);
  return mean;
}

const SHEEN = 0.3; // what glows no more than this is stone with a sheen on it (a hidden bridge, a floating step) and keeps its relief; what glows more is a light
/** What is clear and wet: a flask, a jar, a lamp's chimney (round 79; shaders/surfaces.ts). */
export const CLEAR_GLASS = { texture: 'cloth', emissive: 0.1, opacity: 0.28, surface: 'glass' } as const satisfies WorldMaterialOptions;

/** What a floor whose stones each stand by themselves is said to hold of water (surfaceRelief.ts `pool`, 0..1): all of it, and by being more than that, that it is one. */
export const STONES = 2;

/** `userData.emissive` keeps the base emissive level, so hit flashes can add to it and fade back. */
export function createWorldMaterial(o: WorldMaterialOptions): THREE.ShaderMaterial {
  const k = 1 / UV_PER_TEXTURE; // geometry UVs count 64 texels to the unit
  const [su, sv] = o.foliage ? FOLIAGE_UV : (o.uvScale ?? [1, 1]).map((x) => x * k); // (2026-12-23: the leaf atlas is wider than it is high)
  const [du, dv] = (o.uvScroll ?? [0, 0]).map((x) => x * k);
  // Cloth is also the neutral base for glass and self-lit effects. Those uses
  // retain the unpatterned version, while other uses take its soft relief.
  const neutralCloth = !!o.neutralCloth || !!o.surface || !!o.emissive || !!o.panes || (o.opacity ?? 1) < 1;
  const map = (kind: TextureKind): THREE.DataTexture => createTexture(kind, o.seed ?? 1, kind !== 'cloth' || !neutralCloth);
  const solid = !o.foliage && !o.figure && !o.character && !o.surface && !o.panes && (o.emissive ?? 0) <= SHEEN && !o.eldritch && (o.opacity ?? 1) >= 1;
  const patches = pairOf(o.texture3);
  const patchBomb = patches[0] && isScan(patches[0]) ? bombOf(!LAID_SCANS.has(patches[0]), patches[0]) : bombOf(o.bomb, o.texture); // (one patch alone, by its own matter: ribs of sand are not laid across themselves, nor blocks turned about)
  const layers = [o.texture, o.texture2, patches[0], o.texture4, o.texture5, patches[1]] as const; // as the shader's slots stand, and the second of its patches last
  const variation = new Float32Array(10); // (mean, amplitude) for each of the five map slots
  const finish = o.finish;
  if (solid && !o.gloss && !o.wake && !o.tread && finish !== 'polished' && (!o.neutralCloth || finish)) {
    [o.texture, o.texture2, patches[0], o.texture4, o.texture5].forEach((kind, i) => {
      if (!kind) return;
      const amplitude = VARIATION[i === 0 && finish ? finish : kind];
      if (amplitude) variation.set([meanValue(map(kind)), amplitude], i * 2);
    });
  }
  const relief = solid && !o.bomb ? RELIEF[o.texture] ?? 0 : 0;
  // 2026-12-20: each slot's surface relief (render/reliefAtlas.ts): its layer, the slope a byte means and its form's depth, or -1 where it has none
  const reliefSlots = new Float32Array([-1, 0, 0, 0, -1, 0, 0, 0, -1, 0, 0, 0, -1, 0, 0, 0, -1, 0, 0, 0, -1, 0, 0, 0]);
  const blades = o.sway && o.texture === 'grass'; // leaves and grass: a tint and no ground
  if (solid && !o.carving && !o.tread && !o.wake && !blades && !o.gloss && !o.neutralCloth && finish !== 'polished' && finish !== 'metal') { // (a carved face has the carving's relief)
    layers.forEach((kind, i) => {
      const slot = kind && reliefSlot(kind, o.seed ?? 1, () => map(kind).image.data as Uint8Array);
      if (!slot) return;
      reliefSlots.set(slot, i * 4);
      if (o.proud) reliefSlots[i * 4 + 2] = Math.min(slot[2], o.proud);
      if (o.stones) reliefSlots[i * 4 + 3] = STONES;
    });
  }
  // 2026-12-23: a layer of the land that is snow has -2 there: no relief of its own, but the snow's (shaders/snow.ts)
  const snow = !!o.snow && layers.includes('snow');
  if (snow) layers.forEach((kind, i) => kind === 'snow' && reliefSlots.set([-2, 0, 0, 0], i * 4));
  const trodden = snow && o.texture2 === 'snow' && !o.laid && !!o.roadWear?.some((x) => x > 0); // a road through it
  const alone = snow && layers.slice(1).every((kind) => kind === undefined || kind === 'snow') && o.texture === 'snow'; // nothing but snow in any of its layers: the shader leaves out all that other grounds need
  const alike = trodden && o.texture === 'snow' && !o.texture5; // of the land's own snow: nothing of it is looked up again
  const roadRelief = solid && o.texture2 ? RELIEF[o.texture2] ?? 0 : 0;
  // 2026-12-21: a face with a form, drawn by the near field up close as patches displaced by it (render/displaceField.ts): not what moves
  // of itself, is pressed, placed by instance or is a body; what sways (2026-12-22: a tree's bark) goes with the wind as its flat face does
  const placed = !o.move && !o.figure && !o.character && !o.foliage && !o.tread && !o.instanced && !o.field;
  const stands = placed && !o.sway;
  const near = (snow || reliefSlots.some((x, i) => i % 4 === 2 && x > 0)) && placed && !o.panes && !o.wake && !o.surface && !o.baked; // (a fire baked into a stone's corners is not told to the near field)
  const material = new THREE.ShaderMaterial({
    uniforms: {
      ...worldUniforms,
      ...(o.figure && { uBones: { value: null as THREE.Texture | null } }),
      uRelief: { value: new THREE.Vector2(relief, roadRelief) },
      uReliefSlot: { value: reliefSlots },
      uNearReach: { value: nearReach(reliefSlots) },
      uMap: { value: o.foliage ? foliageTexture() : map(o.texture) },
      uMap2: { value: map(o.texture2 ?? o.texture) },
      uHasMap2: { value: o.texture2 && !alike ? 1 : 0 },
      ...(snow && { uSnowRoad: { value: trodden ? (o.trails ? 2 : 1) : 0 } }),
      uMap3: { value: patches[1] ? pairTexture(patches[0]!, patches[1], o.seed ?? 1) : map(patches[0] ?? o.texture) },
      uMap4: { value: map(o.texture4 ?? o.texture) },
      uHasMap4: { value: o.texture4 ? 1 : 0 },
      uMap5: { value: map(o.texture5 ?? o.texture2 ?? o.texture) },
      uHasMap5: { value: o.texture5 ? 1 : 0 },
      uPatchFade: { value: o.patchFade ? 1 : 0 },
      uPatch: { value: new THREE.Vector4(o.texture3 ? o.patch?.[0] ?? PATCHES.one[0] : 2, (o.patch?.[1] ?? (patches[1] ? PATCHES.two : PATCHES.one)[1]) + (patches[1] ? (isCombed(patches[0]) ? 1 : 0) + (isCombed(patches[1]) ? 2 : 0) : 0), patches[1] ? (o.patch?.[2] ?? PATCHES.two[2]) : -2 - patchBomb, o.patch?.[3] ?? 0.7) },
      uVary: { value: o.vary ?? 0 },
      uBomb: { value: bombOf(o.bomb, o.texture) },
      ...(o.laid && { uLaid: { value: new THREE.Vector2(bombOf(o.laid.bomb, o.texture2), o.laid.patches) } }),
      uPatternOffset: { value: new THREE.Vector2(...(o.patternOffset ?? [0, 0])) },
      uUvScale: { value: new THREE.Vector2(su, sv) },
      uUvScroll: { value: new THREE.Vector2(du, dv) },
      uEmissive: { value: o.emissive ?? 0 },
      uOpacity: { value: o.opacity ?? 1 },
      uCharacter: { value: o.character === 'player' ? 2 : o.character ? 1 : 0 },
      uEldritch: { value: o.eldritch ?? 0 },
      uBodyScale: { value: o.bodyScale ?? 1 },
      uGhost: { value: 0 },
      ...(o.skinned && { uBones: { value: null as THREE.Texture | null }, uModelRim: { value: 0 }, uSmoke: { value: 0 }, uBreath: { value: new THREE.Vector3() }, uDeath: { value: -1 }, uFarRead: { value: new THREE.Vector4(1e4, 2e4, 0, 0) }, uFarMarks: { value: 0 }, uNightSky: { value: new THREE.Vector3() }, uNightMoon: { value: new THREE.Vector3() }, uFarGlow: { value: new THREE.Vector3() }, uSkinDual: { value: 1 }, uJoint: { value: [] as THREE.Vector4[] }, uGore: { value: new THREE.Color(0.42, 0.05, 0.05) } }),
      ...(o.carving && { uCarving: { value: o.carving }, uCarvedBy: { value: o.carvedBy ?? 4 } }),
      uCoatOn: { value: Number(o.coat ?? coatable(o)) },
      uGlossVariation: { value: variation },
      uGloss: { value: new THREE.Vector3(...glossOf(o)) },
      uGrime: { value: new THREE.Vector2(...grimeOf(o)) },
      uRoad: { value: new THREE.Vector4(...(o.roadWear ?? [0, 0, 0, 0])) },
      uWakeGlow: { value: o.wake ?? 0 },
      uNearOn: { value: o.nearFade && !o.character && (o.opacity ?? 1) >= 1 && !o.surface ? 1 : 0 },
    },
    vertexShader: WORLD_VERT,
    fragmentShader: WORLD_FRAG,
    vertexColors: o.vertexColors ?? false,
    side: o.foliage || o.form ? THREE.DoubleSide : THREE.FrontSide,
    defines: { ...(o.baked && { BAKED_GLOW: '' }), ...(o.carving && { CARVED: '' }), ...(o.skinned && { CREATURE_MODEL: '' }), ...(o.form && { CREATURE_FORM: '' }), ...(o.figure && { FIGURE_SKIN: '' }), ...(o.faced && { FIGURE_LIT: '' }), ...(o.vertexSnap === false && { NO_VERTEX_SNAP: '' }), ...(o.foliage && { FOLIAGE: '' }), ...(o.panes && { PANES: '' }), ...(o.shore && { SHORE: '' }), ...(o.laid && { LAID_GROUND: '' }), ...(snow && { SNOW: '' }), ...(alone && { SNOW_ALONE: '' }), ...(o.sculpted && { SCULPTED: '' }), ...(o.sway && { SWAY: '' }), ...(o.move && { MOVE: '' }), ...(o.tread && { TREAD: '' }), ...(o.wake && { WAKE: '' }), ...(o.field && { NEAR_FIELD: o.field.toFixed(2) }), ...((o.instanced || o.field) && { WORLD_INSTANCED: '' }), ...(o.surface && { [`SURF_${o.surface.toUpperCase()}`]: '' }), ...(near && { NEAR_CUT: '' }) },
  });
  if (near) {
    material.userData.nearRelief = true;
    (material.defaultAttributeValues as Record<string, number[]>).aNearCut = [0]; // (a mesh the near field has not taken: drawn whole, whatever a location held before)
  } else if (stands) material.userData.nearHolds = true; // (flat up close too, a pane, a rug, iron: what is right before it goes in no further than it: render/displaceRoom.ts)
  if (o.opacity !== undefined && o.opacity < 1) {
    Object.assign(material, {
      transparent: true, depthWrite: false, side: o.surface ? THREE.FrontSide : THREE.DoubleSide, forceSinglePass: true, // (a model's thin shells are baked with both faces)
      blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      // The target's alpha marks creatures and anomaly colours for the post pass: glass must preserve it.
      blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    });
  }
  if (o.form) { // (a ribbon is partly there, and lies over what is behind it: shaders/formRibbon.ts)
    Object.assign(material, { transparent: true, ...VEILED, depthWrite: false, forceSinglePass: true });
  }
  if (o.wake) Object.assign(material, { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 }); // (an inscription lies flat on the stone it is cut in, drawn nearer than it is: render/inscribe.ts)
  material.userData.emissive = o.emissive ?? 0;
  return material;
}

/** Push this frame's FX values into the shared world uniforms. */
export function updateWorldUniforms(
  fx: FxParams,
  time: number,
  camPos: THREE.Vector3,
  glowPos: THREE.Vector3,
  res: THREE.Vector2,
): void {
  const u = worldUniforms;
  u.uTime.value = time;
  u.uHurried.value = NIGHT.hurried;
  u.uRes.value.copy(res);
  u.uSnap.value = fx.snapPixels;
  u.uAffine.value = fx.affine;
  u.uDisplace.value = fx.displace * (0.45 + 0.55 * fx.surge); // the far walls swim in waves, not at one pace (round 58)
  u.uCamPos.value.copy(camPos);
  u.uGlowPos.value.copy(glowPos);
  u.uFogNear.value = fx.fogNear;
  u.uFogFar.value = fx.fogFar;
  u.uFogAmount.value = fx.fogAmount;
  u.uMind.value = fx.mind;
}
