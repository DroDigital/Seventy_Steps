/**
 * Real things on a film's sets (2026-12-26, asked for: "everything should look hyper-realistic"; made by tools/film/props.py into public/film/props): a lantern, a longcase clock, a bed, a pair
 * of spectacles, each scanned or modelled from one that was, with the pictures of what it is made of. A model comes in parts, those that move by themselves among them; it is waited for
 * before the set it stands in is built. Render only.
 */

import * as THREE from 'three';
import type { V3 } from '../../data/film';
import { createWorldMaterial } from '../worldMaterial';
import { finePicture } from './fine';
import { filmGlass } from './filmGlass';

export type PropName = 'lantern' | 'clock' | 'spectacles' | 'volumes' | 'chair' | 'armchair' | 'bust' | 'nightstand' | 'bed' | 'suitcase' | 'painting' | 'microscope';
interface Part {
  part: string;
  glass: boolean;
  /** What it turns about, in the model's own metres. */
  about: V3;
  geo: THREE.BufferGeometry;
}

const models = new Map<PropName, readonly Part[]>();
const coming = new Map<PropName, Promise<void>>();
const worn = new Map<PropName, THREE.ShaderMaterial>();

export function readProp(file: ArrayBuffer): readonly Part[] {
  if (new TextDecoder().decode(new Uint8Array(file, 0, 4)) !== 'PROP') throw new Error('not a thing of the films’');
  const long = new DataView(file).getUint32(4, true);
  const { parts } = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 8, long))) as { parts: { part: string; glass: boolean; verts: number; faces: number; about: V3 }[] };
  let at = 8 + long;
  return parts.map(({ part, glass, verts, faces, about }) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(file, at, verts * 3), 3));
    at += verts * 12;
    geo.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(file, at, verts * 3), 3, true));
    at += (verts * 3 + 3) & ~3;
    geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(file, at, verts * 2), 2));
    at += verts * 8;
    geo.setIndex(new THREE.BufferAttribute(new Uint32Array(file, at, faces * 3), 1));
    at += faces * 12;
    return { part, glass, about, geo };
  });
}

/** Sends for these, each once; one that does not come is not there, and that is all. */
export async function bringProps(names: readonly PropName[]): Promise<void> {
  await Promise.all(names.filter((n) => !models.has(n)).map((name) => {
    let on = coming.get(name);
    if (!on) {
      on = fetch(`${import.meta.env.BASE_URL}film/props/${name}.bin`)
        .then(async (r) => (r.ok ? void models.set(name, readProp(await r.arrayBuffer())) : Promise.reject(new Error(String(r.status)))))
        .catch((e: unknown) => console.warn('a thing of the films’ did not come', name, e))
        .finally(() => coming.delete(name));
      coming.set(name, on);
    }
    return on;
  }));
}

/** What a scanned thing is made of: its own pictures, each texel as glossy as it was, and metal where it is. Kept for the next film. */
function material(name: PropName): THREE.ShaderMaterial {
  let m = worn.get(name);
  if (!m) {
    m = createWorldMaterial({ texture: 'cloth', neutralCloth: true, gloss: [1, 1, 0], vertexColors: false, vertexSnap: false, coat: false });
    m.uniforms.uMap.value = finePicture(`props/${name}`, [0.4, 0.35, 0.3]);
    m.uniforms.uMap2.value = finePicture(`props/${name}.form`, [0.5, 0.5, 0.3]);
    m.uniforms.uUvScale.value.set(1, 1);
    m.uniforms.uPolish = { value: 0 };
    m.uniforms.uMetal = { value: 0 };
    m.uniforms.uGrain = { value: new THREE.Vector3() };
    m.defines.FINE = m.defines.FILM = m.defines.SCANNED = '';
    m.userData.kept = true; // (setKit.ts `letGo`)
    worn.set(name, m);
  }
  return m;
}

/** One of them, standing at its own nought: a mesh to each part, called by its name (`whole` for what does not move, `glass`), where the part turns. */
export function prop(name: PropName): THREE.Group {
  const root = new THREE.Group();
  root.name = name;
  for (const { part, glass, about, geo } of models.get(name) ?? []) {
    const mesh = new THREE.Mesh(geo, glass ? filmGlass() : material(name));
    mesh.name = part;
    mesh.position.set(...about);
    if (glass) mesh.renderOrder = 2;
    root.add(mesh);
  }
  return root;
}
/** Part `name` of a thing, or a thing that is nowhere, if the model has none (or has not come). */
export const partOf = (root: THREE.Object3D, name: string): THREE.Object3D => root.getObjectByName(name) ?? new THREE.Object3D();
