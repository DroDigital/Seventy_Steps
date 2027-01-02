/** Costume and geometry only. All motion still comes from the figure's own joints. */
import * as THREE from 'three';
import { still } from '../core/jobs';
import type { FigureSkin } from './figureSkin';
import { gloveRig, validGloves } from './figureGrip';
import { attachBones } from './figureBones';
import { readySheet, tintTable, wearSheet } from './figureSheet';
import { partMaterial, type Figure } from './figures';
import { parseModel, type CreatureModel, type ModelLod } from './models/modelFormat';
import { MODEL_LOD } from './models/modelSwitch';
import type { Rgb } from './palette';
import { playerSkin } from './playerBody';

/** The page its file holds: what it wears, or, for a body with a sheet, what stands in for that while it is being made. */
function pageTexture(model: CreatureModel): THREE.DataTexture {
  const p = model.pages[0];
  const tex = new THREE.DataTexture(p.rgba, p.size, p.size, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.name = `creature:${model.id}:${p.name}`;
  tex.magFilter = model.sheet ? THREE.LinearFilter : THREE.NearestFilter;
  tex.minFilter = model.sheet ? THREE.LinearMipmapLinearFilter : THREE.NearestMipmapNearestFilter;
  tex.generateMipmaps = true;
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

/** Shows a figure's body in other colours, whichever picture it wears: `tint` says what each becomes. */
export function tintFitted(skin: FigureSkin | undefined, tint: (color: Rgb) => Rgb): THREE.ShaderMaterial | undefined {
  if (!skin?.fitted) return;
  const material = skin.mesh.material as THREE.ShaderMaterial;
  const table = tintTable(tint);
  skin.tint = tint;
  material.defines.FIGURE_TINT = '';
  material.uniforms.uMap3.value = table; // (`figureTint`: shaders/world.ts)
  material.needsUpdate = true;
  material.addEventListener('dispose', () => table.dispose());
  return material;
}

declare const __FIGURE_ASSETS__: readonly string[];
const bodies = new Map<string, CreatureModel>();

/** Loaded before building the first actor, independently of the adversary switch. */
export async function loadFigureModels(ids = __FIGURE_ASSETS__): Promise<void> {
  await Promise.all(
    ids.map(async (id) => {
      if (bodies.has(id)) return;
      try {
        const response = await fetch(`${import.meta.env.BASE_URL}people/${id}.s7m`);
        if (!response.ok) throw Error(String(response.status));
        const bytes = await response.arrayBuffer();
        await still();
        const model = parseModel(bytes);
        if (model.id !== id || model.plan !== (id === 'investigator' ? 'player' : 'figure') || model.clips.size || model.lods.length !== 3 || model.pages.length !== 1)
          throw Error('Expected three levels of one figure, one page and no clips');
        for (const [i, level] of model.lods.entries()) {
          if (!level.tris || (i && level.tris >= model.lods[i - 1].tris) || level.index.some((v) => v >= level.verts))
            throw Error('Invalid level ' + i);
          for (let v = 0; v < level.verts; v++) {
            const at = v * 4;
            const w = level.weights;
            if (!w[at] || w[at] + w[at + 1] + w[at + 2] + w[at + 3] !== 255) throw Error('Invalid weights');
          }
        }
        bodies.set(id, model);
      } catch (error) {
        console.warn('Using the original figure for ' + id, error);
      }
    }),
  );
}

function geometry(level: ModelLod, hip: number): THREE.BufferGeometry {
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
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, hip, 0), 3);
  return geo;
}

/** Never replace the bind frame. A stale bake falls back to the original costume. */
export function fittedSkin(f: Figure, id: string, rig: Omit<FigureSkin, 'mesh' | 'own'>): FigureSkin | undefined {
  const model = bodies.get(id);
  if (!model) return;
  if (model.plan === 'player') return playerSkin(f, model, rig, pageTexture(model));
  const base = model.bones.slice(0, rig.bones.length);
  const extra = model.bones.slice(rig.bones.length);
  const landmarks = model.meta.palms;
  const valid =
    Array.isArray(landmarks) &&
    landmarks.length === 2 &&
    landmarks.every((hand) => Array.isArray(hand) && hand.length === 3 && hand.every(Number.isFinite));
  const stale =
    !valid ||
    !validGloves(extra, rig) ||
    base.length !== rig.bones.length ||
    base.some(
      ({ name, parent, at }, i) =>
        name !== rig.names[i] ||
        parent !== rig.bones.indexOf(rig.bones[i].parent!) ||
        new THREE.Vector3(...at).applyMatrix4(rig.inverseBind[i]).length() > 0.00001,
    );
  if (stale || model.lods.some((l) => l.bones.some((b) => b >= rig.names.length + extra.length))) {
    console.warn('Rebake the body for the current skeleton', id);
    return;
  }

  rig = gloveRig(f, rig, extra, landmarks);
  const material = partMaterial(f, 'cloth', 0, true);
  const texture = pageTexture(model);
  material.uniforms.uMap.value = texture;
  material.uniforms.uUvScale.value.set(1, 1);
  readySheet(material, model);
  material.defines.FITTED_FIGURE = '';
  material.defines.FIGURE_BIND = ''; // (where a point is on them at rest: for their eyelids, and for the stone that climbs them)
  const eyes = model.meta.eyes;
  if (Array.isArray(eyes) && eyes.length === 4 && f.loose?.eyes) {
    material.defines.FIGURE_EYES = '';
    material.uniforms.uEyes = { value: new THREE.Vector4().fromArray(eyes).multiplyScalar(0.001) };
    material.uniforms.uBlink = { value: 0 };
  }
  material.addEventListener('dispose', () => texture.dispose());
  const levels = new THREE.LOD();
  const meshes = model.lods.map((level, i) => {
    const mesh = new THREE.Mesh(geometry(level, f.hip), material);
    mesh.name = i ? 'skin' + i : 'skin';
    levels.addLevel(mesh, i ? MODEL_LOD[i - 1] : 0);
    mesh.visible = !i;
    return mesh;
  });
  const skin: FigureSkin = { ...rig, mesh: meshes[0], own: model.lods[0].part, fitted: true, model };
  skin.mesh.skin = skin;
  attachBones(skin);
  const update = skin.mesh.onBeforeRender;
  for (const mesh of meshes)
    mesh.onBeforeRender = function (...args) {
      if (material.uniforms.uBlink) material.uniforms.uBlink.value = (1 - f.loose!.eyes!.scale.y) / 0.92;
      wearSheet(args[0], mesh.material as THREE.ShaderMaterial, model, texture); // (its material is the menus' own where they show it: render/showcase.ts)
      update.apply(this, args);
    };
  f.root.add(levels);
  f.skin = skin;
  return skin;
}
