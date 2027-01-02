/** Costume and geometry only. All motion still comes from the figure's own joints. */
import * as THREE from 'three';
import { still } from '../core/jobs';
import type { FigureSkin } from './figureSkin';
import { gloveRig, validGloves } from './figureGrip';
import { NPCS } from '../data/npcs';
import { attachBones } from './figureBones';
import { partMaterial, type Figure } from './figures';
import { parseModel, type CreatureModel, type ModelLod } from './models/modelFormat';
import { MODEL_LOD } from './models/modelSwitch';
import type { Rgb } from './palette';
import { playerSkin } from './playerBody';

export function pageTexture(model: CreatureModel): THREE.DataTexture {
  const p = model.pages[0];
  const tex = new THREE.DataTexture(p.rgba, p.size, p.size, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.name = `creature:${model.id}:${p.name}`;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestMipmapNearestFilter;
  tex.generateMipmaps = true;
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

/** Recolor a figure's private page, shared by its three levels of detail. */
export function tintFittedPage(skin: FigureSkin | undefined, tint: (color: Rgb) => Rgb): THREE.ShaderMaterial | undefined {
  if (!skin?.fitted) return;
  const material = skin.mesh.material as THREE.ShaderMaterial;
  const texture = material.uniforms.uMap.value as THREE.DataTexture;
  // The texture belongs to this figure. Its original pixels belong to the loaded model.
  const rgba = new Uint8Array(texture.image.data as Uint8Array);
  const byte = (v: number): number => Math.round(v * 255) & 255;
  const [seen, made] = [new Int32Array(1 << 16).fill(-1), new Int32Array(1 << 16)]; // the last colours met and what each came to (2026-12-28): most texels are of one lately met
  for (let i = 0; i < rgba.length; i += 4) {
    const colour = (rgba[i] << 16) | (rgba[i + 1] << 8) | rgba[i + 2];
    const at = (colour ^ (colour >>> 11)) & 0xffff;
    if (seen[at] !== colour) {
      const [r, g, b] = tint([rgba[i] / 255, rgba[i + 1] / 255, rgba[i + 2] / 255]);
      [seen[at], made[at]] = [colour, (byte(r) << 16) | (byte(g) << 8) | byte(b)];
    }
    [rgba[i], rgba[i + 1], rgba[i + 2]] = [made[at] >> 16, (made[at] >> 8) & 255, made[at] & 255];
  }
  texture.image.data = rgba;
  texture.needsUpdate = true;
  return material;
}

declare const __FIGURE_ASSETS__: readonly string[];
const bodies = new Map<string, CreatureModel>();
const asked = new Map<string, Promise<void>>(); // those sent for, or come (2026-12-28)
const wished = new Set<string>(); // those asked for before the loading began
let asNeeded = false; // each person's body is sent for as one comes near them, not all of them at the start

/** Whether somebody can be built as they are to look: their body is here, or there is none made for them, or it could not be had. If it is still to come, it is sent for. */
export function bodyReady(id: string): boolean {
  if (!asNeeded) wished.add(id);
  if (!asNeeded || done.has(id) || !__FIGURE_ASSETS__.includes(id)) return true;
  void load(id);
  return false;
}
const done = new Set<string>(); // come, or given up
/** Whether somebody has a body of their own and it could not be had: in the world the figure built in code stands in for it, on a page their sign does (2027-01-02). */
export const bodyLost = (id: string): boolean => done.has(id) && !bodies.has(id) && __FIGURE_ASSETS__.includes(id);
/** Somebody's body as it was read, for whoever is cut from it (tallManBody.ts). */
export const bodyModel = (id: string): CreatureModel | undefined => bodies.get(id);

/** Those bodies that somebody may ask to see from anywhere (the journal's pictures of whoever has been met), fetched one after another while the game runs. */
async function fetchAtLeisure(ids: readonly string[]): Promise<void> {
  for (const id of ids) {
    await new Promise((next) => setTimeout(next, 1500));
    await load(id);
  }
}

/**
 * Loaded before the first actor is built, independently of the adversary switch: `ids`, or (the game itself, which names none) the investigator's
 * own body and whichever have been asked for by then (render/actorViews.ts asks for whoever stands near). 2026-12-28: it was all of them, of the whole world.
 * The rest come as one comes near them, and those of the people at the signs a little after the start.
 */
export async function loadFigureModels(ids?: readonly string[]): Promise<void> {
  if (ids) return void (await Promise.all(ids.map(load)));
  asNeeded = true;
  await Promise.all(['investigator', ...wished].filter((id) => __FIGURE_ASSETS__.includes(id)).map(load));
  void fetchAtLeisure(NPCS.map((n) => n.id).filter((id) => __FIGURE_ASSETS__.includes(id)));
}

function load(id: string): Promise<void> {
  const before = asked.get(id);
  if (before && (bodies.has(id) || !done.has(id))) return before; // (one that could not be had may be asked for again by name)
  const coming = fetchBodies([id]).finally(() => void done.add(id));
  asked.set(id, coming);
  return coming;
}

async function fetchBodies(ids: readonly string[]): Promise<void> {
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
  const skin: FigureSkin = { ...rig, mesh: meshes[0], own: model.lods[0].part, fitted: true };
  skin.mesh.skin = skin;
  attachBones(skin);
  const update = skin.mesh.onBeforeRender;
  for (const mesh of meshes)
    mesh.onBeforeRender = function (...args) {
      if (material.uniforms.uBlink) material.uniforms.uBlink.value = (1 - f.loose!.eyes!.scale.y) / 0.92;
      update.apply(this, args);
    };
  f.root.add(levels);
  f.skin = skin;
  return skin;
}
