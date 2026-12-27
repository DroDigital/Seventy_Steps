/**
 * The mounts' baked models (docs/MOUNTS.md, tools/mounts/): the draft horse in its harness, the wagon and the motor car, each one skin on
 * its own bones in the creatures' container (render/models/modelFormat.ts), one page of texture and three levels of detail. They are read
 * beside the people's as the game loads; a file that is missing or of another make leaves the mount built in code (draftHorse.ts,
 * mountCarriage.ts, mountAutomobile.ts), so nothing waits on them. A wheel, a lamp or a hoof is a bone: a mount is one draw.
 *
 * The horse and the wagon wear their pictures whole, a page of their forms beside the colours (mountPages.ts), and are lit by it at every pixel, as the investigator on
 * their seat is (`FIGURE_LIT`, `MOUNT_FORM`: shaders/playerShade.ts). The car's page has only each texel's gloss, its alpha (`MOUNT_PAGE`, shaders/world.ts):
 * brass and enamel take a highlight, oak hardly any.
 * The depth passes place no skin, so each bone carries its own piece of the lightest level, drawn in the moon's map alone.
 */
import * as THREE from 'three';
import { attachBones } from './figureBones';
import type { FigureSkin } from './figureSkin';
import type { MountBuilder } from './mountKit';
import { mountTextures, openMountPages } from './mountPages';
import { parseModel, type CreatureModel, type ModelLod } from './models/modelFormat';
import { MODEL_LOD } from './models/modelSwitch';
import { CASTER } from './moonShadow';
import { createWorldMaterial } from './worldMaterial';

export const MOUNT_MODELS = ['horse', 'wagon', 'car'] as const;
export type MountModelId = (typeof MOUNT_MODELS)[number];

/** The bones and the places the game asks each model for: one without them is of another make. */
const NEEDS: Readonly<Record<MountModelId, readonly string[]>> = {
  horse: ['trunk', 'chest', 'pelvis', 'head', 'hoofFL', 'hoofHR', 'traceL', 'bitL', 'hameL', 'saddleL', 'tugL', 'eyeL'],
  wagon: ['body', 'fore', 'shafts', 'wheelRL', 'wheelFR', 'seat', 'lampL', 'singleL', 'tugL'],
  car: ['body', 'wheelRL', 'wheelFR', 'steering', 'seat', 'headL', 'cowlL', 'tail'],
};

const models = new Map<MountModelId, CreatureModel>();

function checked(id: MountModelId, model: CreatureModel): CreatureModel {
  const names = new Set([...model.bones, ...model.anchors].map((b) => b.name));
  const missing = NEEDS[id].filter((n) => !names.has(n));
  if (model.id !== id || model.plan !== 'mount' || model.pages.length + (model.meta.maps ? 1 : 0) !== 1 || model.lods.length !== 3) throw new Error('not three levels of one mount on one page');
  if (missing.length) throw new Error(`it has no ${missing.join(', ')}`);
  for (const l of model.lods) if (l.bones.some((b) => b >= model.bones.length)) throw new Error('a point of it is on no bone');
  return model;
}

/** Reads the mounts' models. Each that cannot be read is told once and left as it was built in code. */
export async function loadMountModels(ids: readonly MountModelId[] = MOUNT_MODELS): Promise<void> {
  await Promise.all(ids.map(async (id) => {
    if (models.has(id)) return;
    try {
      const response = await fetch(`${import.meta.env.BASE_URL}mounts/${id}.s7m`);
      if (!response.ok) throw new Error(String(response.status));
      const model = checked(id, parseModel(await response.arrayBuffer()));
      await openMountPages(model);
      models.set(id, model);
    } catch (error) {
      console.warn(`Using the mount built in code for ${id}`, error);
    }
  }));
}

export const mountModel = (id: MountModelId): CreatureModel | undefined => models.get(id);
/** Lets the models go again (the tests: a mount built in code and one modelled, in one run). */
export const forgetMountModels = (): void => models.clear();

export interface MountSkin {
  model: CreatureModel;
  /** Holds the skin and its bones: the model's own frame. */
  root: THREE.Group;
  /** Every bone by name, at rest where the model has it, unturned. */
  bones: Readonly<Record<string, THREE.Object3D>>;
  /** Places on the bones, by name. */
  anchors: Readonly<Record<string, THREE.Object3D>>;
  /** Where each bone is at rest in the model's frame. */
  at: Readonly<Record<string, readonly [number, number, number]>>;
  skin: FigureSkin;
  material: THREE.ShaderMaterial;
}

function page(model: CreatureModel): THREE.DataTexture {
  const p = model.pages[0];
  const tex = new THREE.DataTexture(p.rgba, p.size, p.size, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.name = `mount:${model.id}`;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

function geometry(level: ModelLod, sphere: THREE.Sphere): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(level.pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(level.nrm, 4, true));
  geo.setAttribute('uv', new THREE.BufferAttribute(level.uv, 2, true));
  const color = new Float32Array(level.verts * 3);
  for (let v = 0; v < level.verts; v++) color.fill(level.ao[v] / 255, v * 3, v * 3 + 3);
  geo.setAttribute('color', new THREE.BufferAttribute(color, 3));
  geo.setAttribute('aSkinIndex', new THREE.BufferAttribute(level.bones, 4));
  geo.setAttribute('aSkinWeight', new THREE.BufferAttribute(level.weights, 4, true));
  geo.setIndex(new THREE.BufferAttribute(level.index, 1));
  geo.boundingSphere = sphere;
  return geo;
}

const SHRUNK = 0.014; // metres a cast piece lies inside the skin, so a body does not shade itself by its own coarser shape

/** What each bone casts: the lightest level's faces that are mostly its own, in its own frame. */
function casts(model: CreatureModel): Map<number, THREE.BufferGeometry> {
  const l = model.lods[model.lods.length - 1];
  const of = new Map<number, number[]>();
  for (let t = 0; t < l.tris; t++) {
    const share = new Map<number, number>();
    for (let c = 0; c < 3; c++) {
      const v = l.index[t * 3 + c];
      for (let k = 0; k < 4; k++) share.set(l.bones[v * 4 + k], (share.get(l.bones[v * 4 + k]) ?? 0) + l.weights[v * 4 + k]);
    }
    const bone = [...share].sort((a, b) => b[1] - a[1])[0][0];
    let list = of.get(bone);
    if (!list) of.set(bone, (list = []));
    for (let c = 0; c < 3; c++) {
      const v = l.index[t * 3 + c];
      for (let k = 0; k < 3; k++) list.push(l.pos[v * 3 + k] - (l.nrm[v * 4 + k] / 127) * SHRUNK - model.bones[bone].at[k]);
    }
  }
  return new Map([...of].map(([bone, points]) => [bone, new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(points), 3))]));
}

const UNSEEN = new THREE.MeshBasicMaterial(); // of the moon's depth pass alone, which draws it in a material of its own

/** Builds a mount's model under `parent`, its bones at rest. The material and its textures are let go with the builder's. `gloss`: of a page that has only its alpha to say what shines. */
export function mountSkin(b: MountBuilder, parent: THREE.Object3D, model: CreatureModel, gloss?: readonly [number, number, number]): MountSkin {
  const root = new THREE.Group();
  root.name = `mount-model-${model.id}`;
  parent.add(root);
  const list = model.bones.map(({ name, parent: up, at }) => {
    const bone = new THREE.Object3D();
    bone.name = name;
    const from = up >= 0 ? model.bones[up].at : [0, 0, 0];
    bone.position.set(at[0] - from[0], at[1] - from[1], at[2] - from[2]);
    return bone;
  });
  list.forEach((bone, i) => (model.bones[i].parent >= 0 ? list[model.bones[i].parent] : root).add(bone));
  const whole = mountTextures(model), texture = whole?.colour ?? page(model), form = whole?.form;
  const material = createWorldMaterial({ texture: 'cloth', vertexColors: true, character: 'player', figure: true, faced: !!form, gloss: form ? undefined : gloss });
  material.uniforms.uMap.value = texture;
  material.uniforms.uUvScale.value.set(1, 1);
  material.defines.FITTED_FIGURE = '';
  material.defines[form ? 'MOUNT_FORM' : 'MOUNT_PAGE'] = '';
  if (form) material.uniforms.uMap2.value = form;
  material.side = THREE.DoubleSide;
  material.addEventListener('dispose', () => (texture.dispose(), form?.dispose()));
  b.materials.push(material);
  const [x0, y0, z0, x1, y1, z1] = model.box;
  const sphere = new THREE.Sphere(new THREE.Vector3((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2 + 0.5);
  const levels = new THREE.LOD();
  const meshes = model.lods.map((level, i) => {
    const mesh = new THREE.Mesh(geometry(level, sphere), material);
    mesh.name = i ? `${model.id}-skin${i}` : `${model.id}-skin`;
    levels.addLevel(mesh, i ? MODEL_LOD[i - 1] : 0);
    mesh.visible = !i;
    return mesh;
  });
  root.add(levels);
  const skin: FigureSkin = {
    fitted: true, mesh: meshes[0], root, names: model.bones.map((q) => q.name), bones: list, blends: [], parts: [], own: model.lods[0].part,
    inverseBind: model.bones.map((q) => new THREE.Matrix4().makeTranslation(-q.at[0], -q.at[1], -q.at[2])),
  };
  attachBones(skin);
  for (const mesh of meshes.slice(1)) mesh.onBeforeRender = meshes[0].onBeforeRender;
  for (const [bone, geo] of casts(model)) {
    const cast = new THREE.Mesh(geo, UNSEEN);
    cast.name = 'mount-cast';
    cast.layers.set(CASTER);
    list[bone].add(cast);
  }
  const anchors: Record<string, THREE.Object3D> = {};
  for (const a of model.anchors) {
    const o = (anchors[a.name] = new THREE.Object3D());
    o.name = `at-${a.name}`;
    const from = model.bones[a.bone].at;
    o.position.set(a.at[0] - from[0], a.at[1] - from[1], a.at[2] - from[2]);
    list[a.bone].add(o);
  }
  return {
    model, root, skin, material, anchors,
    bones: Object.fromEntries(list.map((bone) => [bone.name, bone])),
    at: Object.fromEntries(model.bones.map((q) => [q.name, q.at])),
  };
}
