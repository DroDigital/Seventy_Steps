/**
 * A flat of a realm's own open land, for the studios that build none of the world (tools/skies, tools/gates, tools/lantern; 2027-01-01, docs/GROUNDS.md): the
 * very ground the game draws there, its patches and its tint with it, laid as the land's own is (a tile to four metres, by where it lies in the world). The
 * photographed grounds are read from their files before the first picture; without that a studio showed the painted ones that stand in for them.
 */
import * as THREE from 'three';
import { SCAN_KINDS } from '../../src/data/groundScans';
import type { RegionDef } from '../../src/data/regions';
import { landFaceOf, patchFaceOf } from '../../src/render/groundFaces';
import { readScan } from '../../src/render/groundScans';
import { reliefFinish, setRelief } from '../../src/render/reliefAtlas';
import { snowAbout, snowSend, snowTick } from '../../src/render/snow';
import { GAIN, groundMaterial } from '../../src/render/terrainMesh';

/** Every photographed ground, read on the page's own thread, and the relief they are lit by switched on: awaited before any is worn. */
export async function readGrounds(): Promise<void> {
  await Promise.all(SCAN_KINDS.map((kind) => readScan(kind, '/').catch((e: unknown) => console.warn(String(e)))));
  setRelief(true);
}

const MEAN = 0.81; // what the land's own unevenness of tone leaves of its tint (render/terrainMesh.ts `ground`)

/** `size` metres of the realm's land about `at`, in `cells` faces each way, level at the height of `at`. */
export function landFlat(realm: RegionDef, at: { x: number; y: number; z: number }, size: number, cells: number): THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> {
  const geo = new THREE.PlaneGeometry(size, size, cells, cells).rotateX(-Math.PI / 2);
  const [pos, uv] = [geo.getAttribute('position'), geo.getAttribute('uv')];
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (at.x + pos.getX(i)) / 2, (at.z + pos.getZ(i)) / 2);
  geo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(uv.count * 3).map((_, k) => realm.biome.tint[k % 3]! * GAIN * MEAN), 3));
  const face = landFaceOf(realm);
  const mesh = new THREE.Mesh(geo, groundMaterial(face, face, patchFaceOf(realm)));
  reliefFinish();
  mesh.position.set(at.x, at.y, at.z);
  return mesh;
}

/** Untrodden snow about `at`, where the realm lies under it (elsewhere none is read): the wind's drifts are made and sent before the picture. */
export function snowFor(renderer: THREE.WebGLRenderer, realm: RegionDef, at: { x: number; z: number }): void {
  const snowy = realm.biome.texture === 'snow';
  snowAbout(at.x, at.z, snowy, 0, 1);
  if (!snowy) return;
  snowTick(Infinity);
  snowSend(renderer);
}
