/**
 * What is asked for before the menu (2026-12-28; docs/TITLE.md): the programs of all that stands in a scene, by what it is drawn with and in which of the
 * pictures it is drawn, its shadows among them; and those of the kinds of surface that stand farther off than where one wakes, a lit window, a crypt's
 * fire, a coast, a person, which would else be made at the first sight of them and stop the frame. Each kind is asked for by a material the game itself
 * wears, or by one of its own that has the same program, and by three points that lie as the builders lay them: tests/kindsAhead.test.ts raises some of
 * the world and holds this list to it, and `node tools/programs.mjs --tour` walks all of it. Render only.
 */

import * as THREE from 'three';
import { LOOT_GLINT } from '../data/foeLootTuning';
import { FOG_THEMES } from '../data/fogThemes';
import { REGIONS } from '../data/regions';
import { DEPTH_ONLY, LAMP_CASTER, LANTERN_CASTER, SOLID } from './casterScene';
import { materialOf, nearAhead } from './displaceField';
import { createBloodPools } from './bloodPools';
import { createBodyTrails } from './bodyTrails';
import { createCorpseLights } from './corpseLights';
import { fogCurtain } from './bossFog';
import { farKinds } from './far/farKinds';
import { FOLIAGE_CASTER, leafDepth } from './foliageShadow';
import { buildFigure } from './figures';
import { createFxSheets } from './fxSheets';
import { footMesh } from './glassGround';
import { landFaceOf } from './groundFaces';
import { createHalos } from './halos';
import { CASTER } from './moonShadow';
import { grassMaterials } from './nearGrass';
import { createParticles } from './particles';
import { FAMILIES } from './planting/family';
import { plantPoints, plantShadowPoints } from './planting/field';
import { PLANT_CASTER, plantDepth, plantMaterial } from './planting/material';
import type { Ask, Drawn, Into } from './programsAhead';
import { standAhead } from './planting/stands';
import { propMaterial } from './propMeshes';
import { material as siteMaterial } from './siteMaterials';
import { spriteBatch } from './sprites/batch';
import { createSwingTrails } from './swingTrails';
import { groundMaterial, landFace } from './terrainMesh';
import { createSheetMaterial } from './waterSheet';
import { createWorldMaterial } from './worldMaterial';
import { emberMaterial } from './yaddithGho/embers';
import { stoneMaterial, uncarvedMaterial } from './yaddithGho/materials';

const EYE = 0; // the layer the eye sees
const [SEEN, MIRRORED]: readonly (readonly Into[])[] = [['world'], ['world', 'mirror']];

/** The numbers a point may have, as the builders write them: how many, and whether they are bytes. */
const NUMBERS = {
  position: 3, normal: 3, uv: 2, color: 3,
  aSway: 1, aWind: 'bytes', // what the wind moves (render/windKit.ts)
  aLie: 2, // the ground under a clump of grass (render/nearGrass.ts)
  aPane: 1, aPaneUv: 2, // a lit window
  aPivot: 3, aAxis: 3, aMove: 4, aBob: 2, // what moves of itself (render/motion.ts)
  aTread: 4, // moss a foot presses
  aGlow: 3, // stone a fire is baked into (render/yaddithGho)
  aHeat: 2, // that fire
  aWater: 4, // water in a room
  aOwn: 1, // what a flame burns within, for its shadow
  aNearCut: 1, // what the near field has taken up
  aRim: 1, // the dark about a glass's foot
} as const;
type Name = keyof typeof NUMBERS;

const FACE: readonly Name[] = ['position', 'normal', 'uv', 'color'];
const WIND: readonly Name[] = [...FACE, 'aSway', 'aWind'];
const MOVES: readonly Name[] = [...FACE, 'aPivot', 'aAxis', 'aMove', 'aBob'];

function points(names: readonly Name[]): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  for (const name of names) {
    const n = NUMBERS[name];
    g.setAttribute(name, n === 'bytes' ? new THREE.BufferAttribute(new Uint8Array(12), 4, true) : new THREE.BufferAttribute(new Float32Array(3 * n), n));
  }
  return g.setIndex([0, 1, 2]);
}

const bare = new THREE.MeshBasicMaterial(); // (a shape's own, where something else is worn)
const shape = (names: readonly Name[]): THREE.Mesh => new THREE.Mesh(points(names), bare);
const crowd = (names: readonly Name[], coloured: boolean): THREE.InstancedMesh => {
  const mesh = new THREE.InstancedMesh(points(names), bare, 1);
  if (coloured) mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(3), 3);
  return mesh;
};

/** `like` in `wears` before the eye; and, where it has a form that stands out of it close to, all that the near field draws it with (render/displaceField.ts). */
function* before(like: Drawn, wears: THREE.ShaderMaterial, into: readonly Into[]): Generator<Ask> {
  yield { like, wears, into };
  if (!wears.userData.nearRelief) return;
  const { told, lit } = nearAhead(wears);
  yield { like: told, into: ['near'] };
  yield { like: lit, into: SEEN };
  if (like.geometry.attributes.aNearCut || !like.geometry.attributes.normal) return;
  const taken = new THREE.BufferGeometry().copy(like.geometry);
  taken.setAttribute('aNearCut', new THREE.BufferAttribute(new Float32Array(3), 1));
  yield { like: new THREE.Mesh(taken, bare), wears, into: SEEN };
}

/** What `o` throws its shadows with: the moon's, the lantern's and the lamps', by the layers it is on. */
function* cast(o: Drawn): Generator<Ask> {
  const on = (layer: number): boolean => o.layers.isEnabled(layer);
  if (on(CASTER)) yield { like: o, wears: DEPTH_ONLY, into: ['moon'] };
  if (on(FOLIAGE_CASTER)) yield { like: o, wears: leafDepth(), into: ['moon'] };
  if (on(PLANT_CASTER)) yield { like: o, wears: materialOf(o as THREE.Mesh) ?? undefined, into: ['moon'] }; // (it wears what it throws its shadow with)
  if (on(LANTERN_CASTER)) yield { like: o, wears: SOLID, into: ['lantern', 'lamps'] };
  else if (on(LAMP_CASTER)) yield { like: o, wears: SOLID, into: ['lamps'] };
}

/** Whether there is anything of `o` to be drawn (a door's leaf that is cloth hangs elsewhere). */
const drawn = (o: THREE.Object3D): o is Drawn => ((o as THREE.Mesh).isMesh || (o as THREE.LineSegments).isLineSegments || (o as THREE.Points).isPoints) && !!(o as THREE.Mesh).geometry.attributes.position;

/** All that stands in `root`, in sight or not. `into`: what it is seen in. */
export function* asksOf(root: THREE.Object3D, into: readonly Into[] = SEEN): Generator<Ask> {
  const all: Drawn[] = [];
  root.traverse((o) => void (drawn(o) && all.push(o)));
  for (const o of all) {
    const wears = materialOf(o as THREE.Mesh);
    if (wears && o.layers.isEnabled(EYE)) yield* before(o, wears, into);
    yield* cast(o);
  }
}

/** The shapes that cast for the creatures and the people (render/silhouetteCasters.ts): in every map. */
export function* silhouettes(scene: THREE.Scene): Generator<Ask> {
  for (const o of scene.children) if (drawn(o)) yield { like: o, into: ['moon', 'lantern', 'lamps'] };
}

/** A thing that casts, with points like `like`'s. */
const casts = (like: THREE.Mesh, ...layers: number[]): THREE.Mesh => {
  for (const layer of layers) like.layers.enable(layer);
  return like;
};

/** The kinds of surface of the world, and of what is thrown and spilt in it. */
export function* kindsAhead(): Generator<Ask> {
  // The land: its plain ground (its coasts and its snows have a face each in the world's scene: render/worldScene.ts).
  yield* before(new THREE.Mesh(landFace(), bare), groundMaterial(landFaceOf(REGIONS[0]!)), SEEN);
  // What stands on it (render/propMeshes.ts): each stuff that has a program of its own, on what is walked round, on what a wall is of, and on what moves.
  yield* before(shape(FACE), propMaterial('stone'), MIRRORED);
  yield* before(shape(FACE), propMaterial('trim'), MIRRORED); // (laid on it: the near field tells it so)
  yield* before(shape(FACE), propMaterial('metal'), MIRRORED);
  yield* before(shape(WIND), propMaterial('bark'), SEEN);
  yield* before(shape(WIND), propMaterial('leaf'), SEEN);
  yield* before(shape(WIND), propMaterial('foliage'), SEEN);
  yield* before(shape(WIND), propMaterial('cloth', true), SEEN);
  yield* before(shape(MOVES), propMaterial('wood', false, true), MIRRORED);
  for (const clear of ['glassware', 'liquid'] as const) {
    yield* before(shape(FACE), propMaterial(clear), MIRRORED);
    yield* before(shape(FACE), propMaterial(clear, true), MIRRORED);
    yield* before(shape(MOVES), propMaterial(clear, false, true), MIRRORED);
  }
  yield* before(shape(FACE), propMaterial('wax'), MIRRORED);
  yield* before(shape(MOVES), propMaterial('wax', false, true), MIRRORED);
  yield* before(shape(FACE), propMaterial('film'), MIRRORED);
  yield* before(shape(FACE), propMaterial('mirror'), SEEN); // (a mirror is not seen in itself)
  yield* before(shape(FACE), propMaterial('glass'), MIRRORED);
  yield* before(shape(FACE), propMaterial('rune'), SEEN);
  yield* before(shape(FACE), propMaterial('rune', true), SEEN);
  yield* before(shape(MOVES), propMaterial('rune', false, true), SEEN); // (three of the gates have parts that wake and move: render/gateFrames.ts)
  const pane: readonly Name[] = [...FACE, 'aPane', 'aPaneUv'];
  yield* before(shape(pane), propMaterial('pane'), SEEN);
  yield* before(shape(pane), propMaterial('pane', true), SEEN);
  yield* before(shape(FACE), propMaterial('pane'), SEEN); // (one with nobody behind it)
  // A dungeon's rooms (render/siteMeshes.ts), and the waters.
  for (const group of ['brick', 'brick+', 'iron+', 'glassware'] as const) yield* before(shape(FACE), siteMaterial(group), MIRRORED);
  for (const group of ['iron+~', 'glassware~'] as const) yield* before(shape(MOVES), siteMaterial(group), MIRRORED);
  yield* before(shape([...FACE, 'aTread']), siteMaterial('hewn^'), MIRRORED);
  yield* before(shape([...FACE, 'aWater']), siteMaterial('pool+'), SEEN);
  yield* before(shape(['position', 'color', 'aWater']), createSheetMaterial(), SEEN); // (a pool under the sky: render/poolMesh.ts)
  // The mist before a horror's door, and the dark about a glass's foot.
  yield* asksOf(fogCurtain({ x: 0, y: 0, z: 0, yaw: 0, width: 1, height: 1 }, Object.values(FOG_THEMES)[0]));
  yield* asksOf(footMesh([points(['position', 'uv', 'aRim'])])!);
  // The crypt under Yaddith-Gho, whose stone holds the light of its fire.
  if (!__DEMO__) {
    for (const stone of [stoneMaterial(), uncarvedMaterial()]) yield* before(shape([...FACE, 'aGlow']), stone, SEEN);
    yield* before(shape(['position', 'aHeat']), emberMaterial(), SEEN);
  }
  // What casts shadows: walls, crowds of things, what moves, leaves, and what a flame burns within.
  for (const names of [FACE, MOVES, ['position'], ['position', 'aOwn']] as const) yield* cast(casts(shape(names), CASTER, LANTERN_CASTER));
  yield* cast(casts(shape(WIND), CASTER, LANTERN_CASTER, FOLIAGE_CASTER));
  yield* cast(casts(crowd(FACE, false), CASTER, LANTERN_CASTER));
  // The grass at one's feet; the thrown flasks and a ship's shot; paper, which is seen from behind; and flesh that has no light of its own to turn to.
  const instanced = createWorldMaterial({ texture: 'cloth', emissive: 0.5, vertexColors: true, instanced: true });
  const paper = Object.assign(createWorldMaterial({ texture: 'cloth', emissive: 0.85, vertexColors: true, coat: false }), { side: THREE.DoubleSide });
  const flesh = createWorldMaterial({ texture: 'flesh', uvScale: [1.5, 3], vertexColors: true, vary: 0.4, seed: 4 });
  const wet = createWorldMaterial({ texture: 'cloth', vertexColors: true, emissive: 0.75, character: 'creature' });
  for (const m of grassMaterials()) yield { like: crowd([...WIND, 'aLie'], true), wears: m, into: SEEN };
  yield { like: crowd(FACE, false), wears: instanced, into: SEEN };
  for (const sways of [false, true]) yield* asksOf(standAhead(sways)); // (what was sculpted among the plants, before the eye and in every map of shadows: a crowd with tints has programs of its own there too, as the chips of a blow have: render/debris.ts)
  yield { like: shape(FACE), wears: paper, into: SEEN };
  for (const m of [flesh, wet]) yield { like: shape(['position', 'uv', 'color']), wears: m, into: SEEN };
  // What a planted realm grows (render/planting/field.ts), before the eye and in the moon's maps: every realm's wears the one program.
  const planted = Object.keys(FAMILIES)[0];
  if (planted) {
    yield { like: new THREE.Mesh(plantPoints(), bare), wears: plantMaterial(planted, 0), into: SEEN };
    yield { like: new THREE.Mesh(plantShadowPoints(), bare), wears: plantDepth(planted, 0), into: ['moon'] };
  }
  // The creatures' and the critters' pictures; the strips and sheets of matter that blows throw off, what flies and what is spilt; and the light in the air.
  const loose = new THREE.Scene();
  spriteBatch(loose, new THREE.DataTexture(new Uint8Array(4), 1, 1), 1);
  createBodyTrails(loose);
  createFxSheets(loose);
  createParticles(loose);
  createSwingTrails(loose);
  createBloodPools(loose, () => 0);
  loose.add(createHalos(1, 0, true, LOOT_GLINT.sieved).mesh, ...createCorpseLights(1).meshes); // (over what a foe has left, first seen in a fight: its haze, its flame, and that flame to the mist: foeLootViews.ts)
  yield* asksOf(loose);
  // The far land and what goes upon the sea, which come from their files as a realm is neared (the moon's map of them is one like the near one's).
  const far = farKinds();
  for (const like of far.seen) yield { like, into: MIRRORED };
  for (const like of far.cast) yield { like, into: ['moon'] };
}

/** The investigator, a person and a gate, as they are built: once their models have been read (render/figureModels.ts). */
export function* peopleAhead(): Generator<Ask> {
  for (const model of ['player', 'npc:peaslee', 'gate:miskatonic']) yield* asksOf(buildFigure(model).root, MIRRORED);
}
