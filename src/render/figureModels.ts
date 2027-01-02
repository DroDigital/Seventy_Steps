/** Costume and geometry only. All motion still comes from the figure's own joints. */
import * as THREE from 'three';
import { still } from '../core/jobs';
import type { FigureSkin } from './figureSkin';
import { gloveRig, validGloves } from './figureGrip';
import { attachBones } from './figureBones';
import { partMaterial, type Figure } from './figures';
import { parseModel, type CreatureModel, type ModelLod } from './models/modelFormat';
import { MODEL_LOD } from './models/modelSwitch';
import type { Rgb } from './palette';
import { playerSkin } from './playerBody';

function pageTexture(model: CreatureModel): THREE.DataTexture {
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

/** Loaded before building the first actor, independently of the adversary switch. (`folder` and `into`: the films have copies of their own, render/film/ownBodies.ts.) */
export async function loadFigureModels(ids = __FIGURE_ASSETS__, folder = 'people', into = bodies): Promise<void> {
  await Promise.all(
    ids.map(async (id) => {
      if (into.has(id)) return;
      try {
        const response = await fetch(`${import.meta.env.BASE_URL}${folder}/${id}.s7m`);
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
        into.set(id, model);
      } catch (error) {
        console.warn('Using the original figure for ' + id, error);
      }
    }),
  );
}

let others: ReadonlyMap<string, CreatureModel> | undefined;
/** Has whoever `make` makes wear one of `theirs`, where there is one of them, and not the body that the world has of them. */
export function wearing<T>(theirs: ReadonlyMap<string, CreatureModel>, make: () => T): T {
  const were = others;
  others = theirs;
  try {
    return make();
  } finally {
    others = were;
  }
}

/** A body as it was loaded, for what is made of a part of it (render/film/filmHands.ts). */
export const bodyModel = (id: string): CreatureModel | undefined => others?.get(id) ?? bodies.get(id);

/** A fitted figure's own skin, in each of its levels. */
export function figureMeshes(f: Figure): THREE.Mesh[] {
  const all: THREE.Mesh[] = [];
  f.skin!.mesh.parent!.traverse((o) => {
    if (o instanceof THREE.Mesh && o.geometry.getAttribute('aSkinIndex') && o.material === f.skin!.mesh.material) all.push(o);
  });
  return all;
}

/** Leaves undrawn the faces of a fitted figure whose corners `gone` names (each of a face's, or with `any` one of them); the model it was loaded from keeps them. */
export function dropFaces(f: Figure, gone: (g: THREE.BufferGeometry) => (v: number) => boolean, any = false): void {
  for (const o of figureMeshes(f)) {
    const index = o.geometry.index!;
    const is = gone(o.geometry);
    const kept: number[] = [];
    for (let i = 0; i < index.count; i += 3) {
      const face = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
      if (!(any ? face.some(is) : face.every(is))) kept.push(...face);
    }
    const rest = new THREE.BufferGeometry();
    for (const name of Object.keys(o.geometry.attributes)) rest.setAttribute(name, o.geometry.getAttribute(name));
    rest.setIndex(kept);
    rest.boundingSphere = o.geometry.boundingSphere;
    o.geometry = rest;
  }
}

/** How much of a corner `v` goes with the joints of `f` that `is` names, 0..1. */
export function boundTo(f: Figure, is: (name: string) => boolean): (g: THREE.BufferGeometry) => (v: number) => number {
  const names = f.skin!.names.map(is);
  return (g) => {
    const [bones, weights] = [g.getAttribute('aSkinIndex'), g.getAttribute('aSkinWeight')];
    return (v) => {
      let sum = 0;
      for (let k = 0; k < 4; k++) if (names[bones.getComponent(v, k)]) sum += weights.getComponent(v, k);
      return sum;
    };
  };
}

/** Leaves undrawn whatever is bound to the joints `is` names by more than the share `from`. */
export function dropBound(f: Figure, is: (name: string) => boolean, from: number, any = false): void {
  const share = boundTo(f, is);
  dropFaces(f, (g) => {
    const of = share(g);
    return (v) => of(v) > from;
  }, any);
}

/** Which whole piece of a form (what no face joins to the rest) each of its corners is of, by one corner of that. */
function pieceOf(g: THREE.BufferGeometry): (v: number) => number {
  const [pos, index] = [g.getAttribute('position'), g.index!];
  const at = new Map<number, number>();
  const same = new Int32Array(pos.count);
  for (let v = 0; v < pos.count; v++) { // (a point is there once for each of its places on the page)
    const [x, y, z] = [Math.round(pos.getX(v) * 5e4), Math.round(pos.getY(v) * 5e4), Math.round(pos.getZ(v) * 5e4)];
    const key = ((x + 65536) * 262144 + y + 65536) * 131072 + z + 65536; // (one number: a body is no wider than two and a half metres)
    if (!at.has(key)) at.set(key, v);
    same[v] = at.get(key)!;
  }
  const root = (v: number): number => {
    while (same[v] !== v) v = same[v] = same[same[v]];
    return v;
  };
  for (let i = 0; i < index.count; i += 3) for (const k of [1, 2]) same[root(index.getX(i + k))] = root(index.getX(i));
  return root;
}

/** The corners of every whole piece of a form that has one bound to the joints `is` names by more than the share `from`. */
export function piecesWith(f: Figure, is: (name: string) => boolean, from: number): (g: THREE.BufferGeometry) => (v: number) => boolean {
  const share = boundTo(f, is);
  return (g) => {
    const [of, root, index] = [share(g), pieceOf(g), g.index!];
    const its = new Set<number>();
    for (let i = 0; i < index.count; i++) if (of(index.getX(i)) > from) its.add(root(index.getX(i)));
    return (v) => its.has(root(v));
  };
}

/** Leaves undrawn every such piece. */
export function dropPieces(f: Figure, is: (name: string) => boolean, from: number): void {
  dropFaces(f, piecesWith(f, is, from));
}

/** Leaves undrawn every whole piece of the form that lies, at rest, wholly where `is` says. */
export function dropApart(f: Figure, is: (at: readonly [x: number, y: number, z: number]) => boolean): void {
  dropFaces(f, (g) => {
    const [pos, root, index] = [g.getAttribute('position'), pieceOf(g), g.index!];
    const stays = new Set<number>();
    for (let i = 0; i < index.count; i++) {
      const v = index.getX(i);
      if (!is([pos.getX(v), pos.getY(v), pos.getZ(v)])) stays.add(root(v));
    }
    return (v) => !stays.has(root(v));
  });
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
  const model = bodyModel(id);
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
