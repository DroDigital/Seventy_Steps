/**
 * A figure drawn as one skin on its joints (2026-12-06, Phase 6c): the investigator and the people were some twenty rigid parts each, every
 * joint a seam between two of them. `skinFigure` is the last pass of a builder: it takes the parts of the body as they were built (named one
 * by one: what a hand holds, the holstered grip, the eyes and the flame stay parts of their own), carries each into the figure's own frame
 * as it stands at rest, lays rings into them where they bend (figureSlice.ts), gives every point its joint and, near a joint that blends,
 * a share of its neighbour (figureJoints.ts), and makes one mesh of them in one material: the parts' own, with `figure` set, whose vertex
 * stage places each point by its joints (shaders/figureSkin.ts) from the joints' places, written each frame (figureBones.ts). The parts
 * themselves stay where they hang, undrawn: the poses, the tests and what is hung on them read them still (as render/rigidBatch.ts keeps its).
 * Nothing of the motion changes: every pose turns the same joints, and a point that is wholly one joint's is exactly where it was.
 */

import * as THREE from 'three';
import { attachBones } from './figureBones';
import { blendsOf, HUMAN_BLENDS, weightsAt, type JointBlend, type PlacedBlend } from './figureJoints';
import { slice, type Soup } from './figureSlice';
import { partMaterial, type Figure } from './figures';
import type { TextureKind } from './textures';

/** A figure's skin: its one mesh, the joints that carry it in the order its points name them, and each joint's place at rest, inverted. */
export interface FigureSkin {
  mesh: THREE.Mesh & { skin?: FigureSkin }; // (it names its skin: how a tool finds the figures' skins in a scene, to draw the parts in their place and compare)
  root: THREE.Object3D;
  names: readonly string[];
  bones: readonly THREE.Object3D[];
  inverseBind: readonly THREE.Matrix4[];
  blends: readonly PlacedBlend[];
  parts: readonly THREE.Mesh[]; // what it was made of: undrawn now, each still on its joint
  /** For each of the mesh's points, the joint of the part it came from (tests/figureSkin.test.ts). */
  own: Uint8Array;
}

const SIZES = { position: 3, normal: 3, color: 3, uv: 2 } as const;
const CUTS = [-1, -0.5, 0, 0.5, 1]; // where a bending part is ringed, in radii along the limb from the joint

/** A part's triangles in the figure's frame at rest. */
function soupOf(mesh: THREE.Mesh, toRoot: THREE.Matrix4): Soup {
  const geo = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry;
  const data = Object.fromEntries(Object.keys(SIZES).map((n) => [n, Array.from(geo.getAttribute(n).array as ArrayLike<number>)])) as Record<string, number[]>;
  const turn = new THREE.Matrix3().setFromMatrix4(toRoot); // (rigid: a figure's joints are not scaled)
  const v = new THREE.Vector3();
  for (let i = 0; i < data.position.length; i += 3) {
    v.fromArray(data.position, i).applyMatrix4(toRoot).toArray(data.position, i);
    v.fromArray(data.normal, i).applyMatrix3(turn).normalize().toArray(data.normal, i);
  }
  return { size: SIZES, data };
}

/**
 * Makes one skinned mesh of `parts` (meshes of the figure's body, each hung on one of `joints` or under it) and hides them. `joints` names
 * the figure's joints; `blends` says which of them bend the skin (those naming a joint the figure has not are left out).
 */
export function skinFigure(f: Figure, parts: readonly THREE.Mesh[], joints: Readonly<Record<string, THREE.Object3D>>, blends: readonly JointBlend[] = HUMAN_BLENDS): FigureSkin {
  const names = Object.keys(joints);
  const bones = names.map((n) => joints[n]);
  f.root.updateMatrixWorld(true);
  const fromWorld = new THREE.Matrix4().copy(f.root.matrixWorld).invert();
  const bind = bones.map((b) => new THREE.Matrix4().multiplyMatrices(fromWorld, b.matrixWorld));
  const placed: PlacedBlend[] = blends.filter((j) => names.includes(j.child) && names.includes(j.parent)).map((j) => {
    const childIndex = names.indexOf(j.child);
    const at = new THREE.Vector3().setFromMatrixPosition(bind[childIndex]);
    const line = new THREE.Vector3(...j.axis).transformDirection(bind[childIndex]);
    return { ...j, pivot: [at.x, at.y, at.z], line: [line.x, line.y, line.z], childIndex, parentIndex: names.indexOf(j.parent) };
  });
  const first = parts[0].material as THREE.ShaderMaterial;
  const all: Record<string, number[]> = { position: [], normal: [], color: [], uv: [] };
  const [index, weight, own]: number[][] = [[], [], []];
  for (const mesh of parts) {
    const m = mesh.material as THREE.ShaderMaterial;
    if (m.uniforms.uMap.value !== first.uniforms.uMap.value || m.userData.emissive !== first.userData.emissive) throw new Error('a figure’s skin is of one cloth: its parts must share a texture and a light');
    let bone = mesh.parent;
    while (bone && !bones.includes(bone)) bone = bone.parent;
    if (!bone) throw new Error('a part of a figure’s skin hangs on none of its joints');
    const b = bones.indexOf(bone);
    let soup = soupOf(mesh, new THREE.Matrix4().multiplyMatrices(fromWorld, mesh.matrixWorld));
    const mine = blendsOf(b, placed);
    for (const j of mine) {
      for (const k of CUTS) soup = slice(soup, [j.pivot[0] + j.line[0] * j.radius * k, j.pivot[1] + j.line[1] * j.radius * k, j.pivot[2] + j.line[2] * j.radius * k], j.line);
    }
    for (const n of Object.keys(all)) for (const x of soup.data[n]) all[n].push(x);
    const p = soup.data.position;
    for (let i = 0; i < p.length; i += 3) {
      const w = mine.length ? weightsAt(b, [p[i], p[i + 1], p[i + 2]], mine) : null; // (a part no joint bends is wholly its own joint's)
      index.push(w ? w.index[0] : b, w ? w.index[1] : b, 0, 0);
      weight.push(w ? w.weight[0] : 1, w ? w.weight[1] : 0, 0, 0);
      own.push(b);
    }
    mesh.visible = false; // a joint's undrawn part now: the skin draws it
  }
  const geo = new THREE.BufferGeometry();
  for (const [n, size] of Object.entries(SIZES)) geo.setAttribute(n, new THREE.Float32BufferAttribute(all[n], size));
  geo.setAttribute('aSkinIndex', new THREE.Float32BufferAttribute(index, 4));
  geo.setAttribute('aSkinWeight', new THREE.Float32BufferAttribute(weight, 4));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, f.hip, 0), 3); // wherever a roll, a fall or a seat has the joints: the rest pose's bounds would cull it
  const material = partMaterial(f, textureOf(first), first.userData.emissive as number, true);
  const mesh: FigureSkin['mesh'] = new THREE.Mesh(geo, material);
  mesh.name = 'skin';
  f.root.add(mesh);
  const skin: FigureSkin = { mesh, root: f.root, names, bones, inverseBind: bind.map((m) => m.clone().invert()), blends: placed, parts: [...parts], own: Uint8Array.from(own) };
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
