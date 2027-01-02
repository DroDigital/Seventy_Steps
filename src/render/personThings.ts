/**
 * The small things people work with that a generator made (2026-12-29; data/personThings.ts, tools/people/thing.py): a trowel, a bucket of mortar. Each is one mesh in
 * the generator's own picture; until that is read it wears the small page of its file, and until the file is here what was built in code for it. They are sent for with
 * the body of whoever has them, long before either can be seen. One picture a thing, and no patches: it needs nothing of what makes a creature's sheet. Render only.
 */

import * as THREE from 'three';
import { still } from '../core/jobs';
import { thingsOf } from '../data/personThings';
import { part, partMaterial, type Figure } from './figures';
import { parseModel, type CreatureModel } from './models/modelFormat';
import type { TextureKind } from './textures';

const here = new Map<string, CreatureModel>();
const pictures = new Map<string, THREE.Texture>(); // by the thing's id: kept, for whoever is met again
const asked = new Map<string, Promise<void>>();

/** Its picture, as large as the generator made it: the same rows and columns as its page. */
async function readPicture(id: string): Promise<void> {
  if (typeof createImageBitmap === 'undefined') return; // (the light table and the tests see the page)
  try {
    const response = await fetch(`${import.meta.env.BASE_URL}people/textures/${id}.jpg`);
    if (!response.ok) throw Error(String(response.status));
    const picture = new THREE.Texture(await createImageBitmap(await response.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }));
    picture.name = `thing:${id}:picture`;
    picture.flipY = false;
    filtered(picture);
    pictures.set(id, picture);
  } catch (error) {
    console.warn('No picture for ' + id, error);
  }
}

function filtered(tex: THREE.Texture): void {
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
}

async function fetchThing(id: string): Promise<void> {
  try {
    const response = await fetch(`${import.meta.env.BASE_URL}people/things/${id}.s7m`);
    if (!response.ok) throw Error(String(response.status));
    const bytes = await response.arrayBuffer();
    await still();
    const model = parseModel(bytes);
    if (model.id !== id || model.plan !== 'thing' || !model.lods[0]?.tris) throw Error('Expected one thing in its picture');
    here.set(id, model);
    void readPicture(id);
  } catch (error) {
    console.warn('Using the thing built in code for ' + id, error);
    here.delete(id);
  }
}

const sendFor = (id: string): Promise<void> => {
  const before = asked.get(id);
  if (before) return before;
  const coming = fetchThing(id).then(() => void come.add(id));
  asked.set(id, coming);
  return coming;
};
const come = new Set<string>(); // come, or given up

/** Whether what `who` works with is here, or cannot be had. What is still to come is sent for. Where there is no page (the tests, the light table) nobody waits: `loadThings` is asked first there. */
export function thingsReady(who: string): boolean {
  if (typeof document === 'undefined') return true;
  let all = true;
  for (const id of thingsOf(who)) {
    if (come.has(id)) continue;
    void sendFor(id);
    all = false;
  }
  return all;
}

/** Sends for what these people work with, and waits for it (the light table, the tests). */
export async function loadThings(people: readonly string[]): Promise<void> {
  await Promise.all(people.flatMap((who) => thingsOf(who).map(sendFor)));
}

function pageOf(model: CreatureModel): THREE.DataTexture {
  const p = model.pages[0];
  const tex = new THREE.DataTexture(p.rgba, p.size, p.size, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.name = `thing:${model.id}`;
  filtered(tex);
  return tex;
}

function geometryOf(model: CreatureModel): THREE.BufferGeometry {
  const l = model.lods[0];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(l.pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(l.nrm, 4, true));
  geo.setAttribute('uv', new THREE.BufferAttribute(l.uv, 2, true));
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(l.verts * 3).fill(1), 3));
  geo.setIndex(new THREE.BufferAttribute(l.index, 1));
  return geo;
}

/** A thing hung on `parent`, in the frame tools/people/thing.py gives it; where its file is not here, `built`, each piece in its stuff. */
export function thing(f: Figure, parent: THREE.Object3D, id: string, built: () => readonly (readonly [THREE.BufferGeometry, TextureKind])[]): THREE.Object3D {
  const model = here.get(id);
  if (!model) {
    const group = new THREE.Group();
    parent.add(group);
    for (const [geo, stuff] of built()) part(f, group, geo, stuff);
    return group;
  }
  const material = partMaterial(f, 'cloth');
  const page = pageOf(model);
  material.uniforms.uMap.value = page;
  material.uniforms.uUvScale.value.set(1, 1);
  material.addEventListener('dispose', () => page.dispose());
  const mesh = new THREE.Mesh(geometryOf(model), material);
  mesh.name = `thing:${id}`;
  mesh.onBeforeRender = () => {
    const picture = pictures.get(id);
    if (!picture || material.uniforms.uMap.value === picture) return;
    material.uniforms.uMap.value = picture;
    material.uniformsNeedUpdate = true;
  };
  parent.add(mesh);
  return mesh;
}
