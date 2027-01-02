/**
 * A figure drawn as one skin on its joints (2026-12-06, Phase 6c): the investigator and the people were some twenty rigid parts each, every
 * joint a seam between two of them. `skinFigure` is the last pass of a builder: it takes the parts of the body as they were built (named one
 * by one: what a hand holds, the holstered grip, the eyes and the flame stay parts of their own), carries each into the figure's own frame
 * as it stands at rest, lays rings into them where they bend (figureSlice.ts), gives every point its joint and, near a joint that blends,
 * a share of its neighbour (figureJoints.ts), and makes one mesh of them in one material: the parts' own, with `figure` set, whose vertex
 * stage places each point by its joints (shaders/figureSkin.ts) from the joints' places, written each frame (figureBones.ts). The parts
 * themselves stay where they hang, undrawn: the poses, the tests and what is hung on them read them still (as render/rigidBatch.ts keeps its).
 * Nothing of the motion changes: every pose turns the same joints, and a point that is wholly one joint's is exactly where it was.
 * The cutting and the weighing are figureSkinData.ts's, kept by what they were made of: the second figure of a kind costs a copy of its colours.
 */

import * as THREE from 'three';
import type { HandPoses } from './figureGrip';
import type { CoatRig } from './playerBody';
import type { CoatTopRig } from './coatTopRig';
import type { SleeveRig } from './sleeveRig';
import { fittedSkin } from './figureModels';
import { attachBones } from './figureBones';
import { HUMAN_BLENDS, type JointBlend, type PlacedBlend } from './figureJoints';
import { madeNames } from './figureSwing';
import { buildSkinData, keptSkin, skinKey, type SkinPart } from './figureSkinData';
import type { CreatureModel } from './models/modelFormat';
import { partMaterial, type Figure } from './figures';
import type { Rgb } from './palette';
import type { TextureKind } from './textures';

/** A figure's skin: its one mesh, the joints that carry it in the order its points name them, and each joint's place at rest, inverted. */
export interface FigureSkin {
  fitted?: boolean;
  model?: CreatureModel; // the body of its own it wears, where it was made for one: its pictures are sent for while it is about (figureSheet.ts)
  tint?: (color: Rgb) => Rgb; // what each colour of its body is shown as (the companion, the tall man: figureModels.ts `tintFitted`)
  grip?: () => void;
  hands?: HandPoses;
  breathing?: number; // effort at the collar and spine
  gaze?: THREE.Vector2;
  blink?: number; // fitted investigator, 0 open to 1 shut
  coat?: CoatRig; // the investigator's coat below the belt: where its cloth hangs now (playerBody.ts)
  sleeves?: SleeveRig; // and its sleeves (sleeveRig.ts)
  top?: CoatTopRig; // and the rest of it above the belt (coatTopRig.ts)
  /** How the lantern hangs that lies on it, in his own frame (lanternBulk.ts `HANGS`): into the numbers given. False where none does. */
  hangs?: (into: Float32Array) => boolean;
  release?: number; // signed distance from the investigator’s off-hand release, in clip frames
  mesh: THREE.Mesh & { skin?: FigureSkin }; // (it names its skin: how a tool finds the figures' skins in a scene, to draw the parts in their place and compare)
  root: THREE.Object3D;
  names: readonly string[]; // the figure's joints, then the two made at each joint that swings (figureJoints.ts)
  bones: readonly THREE.Object3D[]; // the figure's own joints: the first of `names`
  inverseBind: readonly THREE.Matrix4[];
  blends: readonly PlacedBlend[];
  parts: readonly THREE.Mesh[]; // what it was made of: undrawn now, each still on its joint
  /** For each of the mesh's points, the joint of the part it came from (tests/figureSkin.test.ts). */
  own: Uint8Array;
}

/**
 * Makes one skinned mesh of `parts` (meshes of the figure's body, each hung on one of `joints` or under it) and hides them. `joints` names
 * the figure's joints; `blends` says which of them bend the skin (those naming a joint the figure has not are left out).
 */
export function skinFigure(f: Figure, parts: readonly THREE.Mesh[], joints: Readonly<Record<string, THREE.Object3D>>, blends: readonly JointBlend[] = HUMAN_BLENDS, asset?: string): FigureSkin {
  const names = Object.keys(joints);
  const bones = names.map((n) => joints[n]);
  for (const j of blends) if (j.swing && names.includes(j.child) && names.includes(j.parent)) names.push(...madeNames(j.child));
  f.root.updateMatrixWorld(true);
  const fromWorld = new THREE.Matrix4().copy(f.root.matrixWorld).invert();
  const bind = bones.map((b) => new THREE.Matrix4().multiplyMatrices(fromWorld, b.matrixWorld));
  const placed: PlacedBlend[] = blends.filter((j) => names.includes(j.child) && names.includes(j.parent)).map((j) => {
    const childIndex = names.indexOf(j.child);
    const at = new THREE.Vector3().setFromMatrixPosition(bind[childIndex]);
    const line = new THREE.Vector3(...j.axis).transformDirection(bind[childIndex]);
    const made = j.swing ? madeNames(j.child).map((n) => names.indexOf(n)) : undefined;
    return { ...j, pivot: [at.x, at.y, at.z], line: [line.x, line.y, line.z], childIndex, parentIndex: names.indexOf(j.parent), made };
  });
  const first = parts[0].material as THREE.ShaderMaterial;
  const hung = parts.map((mesh): SkinPart => {
    const m = mesh.material as THREE.ShaderMaterial;
    if (m.uniforms.uMap.value !== first.uniforms.uMap.value || m.userData.emissive !== first.userData.emissive) throw new Error('a figure’s skin is of one cloth: its parts must share a texture and a light');
    let bone = mesh.parent;
    while (bone && !bones.includes(bone)) bone = bone.parent;
    if (!bone) throw new Error('a part of a figure’s skin hangs on none of its joints');
    mesh.visible = false; // a joint's undrawn part now: the skin draws it
    return { geometry: mesh.geometry, toRoot: new THREE.Matrix4().multiplyMatrices(fromWorld, mesh.matrixWorld), bone: bones.indexOf(bone) };
  });
  const rig = { root: f.root, names, bones, inverseBind: bind.map(m => m.clone().invert()), blends: placed, parts: [...parts] };
  const fitted = asset && fittedSkin(f, asset, rig);
  if (fitted) return fitted;
  const data = keptSkin(skinKey(hung, names, placed), () => buildSkinData(hung, placed, bones.length)); // (a figure built again, a person met again: the same points, cut and weighed once)
  const geo = new THREE.BufferGeometry();
  for (const n of ['position', 'normal', 'uv'] as const) geo.setAttribute(n, new THREE.BufferAttribute(data[n], n === 'uv' ? 2 : 3));
  geo.setAttribute('color', new THREE.BufferAttribute(data.color.slice(), 3)); // (its own: the companion's tint and the tall man's hues are written into it)
  geo.setAttribute('aSkinIndex', new THREE.BufferAttribute(data.index, 4));
  geo.setAttribute('aSkinWeight', new THREE.BufferAttribute(data.weight, 4));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, f.hip, 0), 3); // wherever a roll, a fall or a seat has the joints: the rest pose's bounds would cull it
  const material = partMaterial(f, textureOf(first), first.userData.emissive as number, true);
  const mesh: FigureSkin['mesh'] = new THREE.Mesh(geo, material);
  mesh.name = 'skin';
  f.root.add(mesh);
  const skin: FigureSkin = { ...rig, mesh, own: data.own };
  mesh.skin = skin;
  attachBones(skin);
  f.skin = skin;
  return skin;
}

/** The kind of texture a part's material was made with (its texture is named `kind:seed`, worldMaterial.ts). */
const textureOf = (m: THREE.ShaderMaterial): TextureKind => (m.uniforms.uMap.value as THREE.Texture).name.split(':')[0] as TextureKind;

/** A figure's joints by name, as its skin and its bending joints name them (figureJoints.ts): the fields of the figure, its coat's skirts, and any more given. */
export function jointsOf(f: Figure, more: Readonly<Record<string, THREE.Object3D | undefined>> = {}): Record<string, THREE.Object3D> {
  const out: Record<string, THREE.Object3D> = {
    body: f.body, torso: f.torso, head: f.head, armR: f.armR, elbowR: f.elbowR, handR: f.handR, armL: f.armL, elbowL: f.elbowL, handL: f.handL,
    legR: f.legR, kneeR: f.kneeR, footR: f.footR, legL: f.legL, kneeL: f.kneeL, footL: f.footL,
  };
  f.skirt.forEach((s, i) => (out[`skirt${i}`] = s));
  for (const [k, v] of Object.entries(more)) if (v) out[k] = v;
  return out;
}
