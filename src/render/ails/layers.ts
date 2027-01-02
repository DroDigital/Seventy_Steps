/**
 * A body's own skin laid over it again in layers, by the card alone (2027-01-02, docs/AFFLICTION_LOOKS.md §3; shaders/ailLayers.ts says what each is): the same vertices as its mesh, carried by the same bones, so
 * what wraps it goes wherever it goes, whatever it is. One draw for all the bodies of one model that are in the hold of one affliction, and none while there is no such body. Render only.
 */

import * as THREE from 'three';
import { rootedGeometry, rootsOn, type Rooting } from './growths';

/** What of a body its layers are laid on. */
export interface AilSkin {
  /** The vertices of its mesh at the level of detail to lay over: shared, never changed. */
  readonly geo: THREE.BufferGeometry;
  readonly defines: Readonly<Record<string, unknown>>;
  /** Its bones and what else places it: the very objects its own material has, so that they are this picture's. */
  readonly uniforms: Readonly<Record<string, THREE.IUniform>>;
}

/** One body in the hold of an affliction. */
export interface Laid {
  row: number; // of its bones (0 for a figure, which has a texture of its own)
  much: number; // how much of the affliction there is, 0..1
  size: number; // metres: how far its farthest layer stands out
  lag: readonly [x: number, z: number]; // which way what hangs or burns on it is left behind, and how far, of its own length
  leap: number; // how much farther it leaps at this moment, of its own size
  seed: number; // 0..1, so that no two are alike
}

const BODY = ['position', 'normal', 'uv', 'aSkinIndex', 'aSkinWeight', 'aPart', 'aMorph0', 'aMorph1', 'aMorph2', 'aMorph3', 'aMorphAt', 'aLoose', 'aUnder'];

/** The vertices of `geo` that place a body, and none of what colours it, for a mesh that is drawn many times over. */
export function sharedBody(geo: THREE.BufferGeometry): THREE.InstancedBufferGeometry {
  const own = new THREE.InstancedBufferGeometry();
  for (const name of BODY) {
    const a = geo.getAttribute(name);
    if (a) own.setAttribute(name, a);
  }
  own.setIndex(geo.index);
  return own;
}

export interface Layers {
  readonly meshes: readonly THREE.Mesh[];
  begin(): void;
  lay(body: Laid): void;
  finish(): void;
  dispose(): void;
}

/** What is laid on a body: so many layers of its skin, or a shape at each of so many places on it. */
export type Of = number | { shape: THREE.BufferGeometry; at: Rooting };

/** What `of` says, on the bodies of `skin` under `parent`, drawn by each of `materials` in turn (`orders`: where in the picture each is drawn). Each has a number in 0..1 in `aLayer.y`: how far out it lies, or when it grows. */
export function createLayers(parent: THREE.Object3D, skin: AilSkin, of: Of, materials: readonly THREE.ShaderMaterial[], orders: readonly number[], name: string): Layers {
  const roots = typeof of === 'number' ? undefined : rootedGeometry(skin, rootsOn(skin.geo, of.at), of.shape);
  const count = typeof of === 'number' ? of : of.at.count;
  const geo = roots?.geo ?? sharedBody(skin.geo);
  let room = 0;
  let [layer, lag]: THREE.InstancedBufferAttribute[] = [];
  const grow = (bodies: number): void => {
    room = bodies;
    if (roots) geo.dispose(); // (what the card has of it is of the old length)
    roots?.grow(bodies);
    const old = [layer, lag];
    [layer, lag] = [0, 1].map((_, i) => {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(bodies * count * 4), 4).setUsage(THREE.DynamicDrawUsage);
      if (old[i]) (a.array as Float32Array).set(old[i]!.array as Float32Array);
      return a;
    });
    geo.setAttribute('aLayer', layer!);
    geo.setAttribute('aLag', lag!);
  };
  grow(2);
  geo.instanceCount = 0;
  const meshes = materials.map((m, i) => {
    const mesh = new THREE.Mesh(geo, m);
    mesh.frustumCulled = false; // (its bones place it)
    mesh.renderOrder = orders[i]!;
    mesh.visible = false;
    mesh.name = `ail:${name}`;
    parent.add(mesh);
    return mesh;
  });
  let bodies = 0;
  return {
    meshes,
    begin() { bodies = 0; },
    lay(b) {
      if (bodies >= room) grow(room * 2);
      for (let i = 0; i < count; i++) {
        const at = bodies * count + i;
        layer!.setXYZW(at, b.row, (i + 0.5) / count, b.much, b.size);
        lag!.setXYZW(at, b.lag[0], b.lag[1], b.leap, b.seed);
      }
      bodies++;
    },
    finish() {
      geo.instanceCount = bodies * count;
      for (const m of meshes) m.visible = bodies > 0;
      if (bodies) layer!.needsUpdate = lag!.needsUpdate = true;
    },
    dispose() {
      for (const m of meshes) m.removeFromParent();
      for (const n of Object.keys(geo.attributes)) if (n !== 'aLayer' && n !== 'aLag') geo.deleteAttribute(n); // (they are the body's: disposed with this, its own mesh would lose them)
      geo.setIndex(null);
      geo.dispose();
      for (const m of materials) m.dispose();
    },
  };
}
