import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { streamCulling } from '../src/render/streamCulling';
import { worldUniforms as u } from '../src/render/worldMaterial';

const perRun = 3072 * 3;

/** Three long runs in one mesh. A viewpoint can see the first and last, or just the middle. */
function fixture(indexed: boolean, swaying = false) {
  const geo = new THREE.BufferGeometry();
  const positions = new Float32Array(perRun * 3 * 3);
  for (let i = 0; i < perRun * 3; i++) {
    positions[i * 3] = (i >= perRun && i < perRun * 2 ? 40 : 0) + (i % 3 === 1 ? 1 : 0);
    positions[i * 3 + 1] = i % 3 === 2 ? 1 : 0;
  }
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  if (indexed) geo.setIndex(Array.from({ length: perRun * 3 }, (_, i) => i));
  if (swaying) geo.setAttribute('aSway', new THREE.BufferAttribute(new Float32Array(perRun * 3).fill(0.5), 1));
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial());
  const scene = new THREE.Scene();
  scene.add(mesh);
  const culling = streamCulling(scene);
  culling.add(mesh);
  const camera = new THREE.OrthographicCamera(-2, 2, 2, -2, 1, 100);
  function ranges(x: number) {
    camera.position.set(x, 0, 10);
    camera.updateMatrixWorld();
    scene.onBeforeRender({} as THREE.WebGLRenderer, scene, camera, geo, mesh.material, new THREE.Group());
    return geo.groups.map(({ start, count }) => [start, count]);
  }
  return { ranges, scene, mesh, culling };
}

const res = u.uRes.value.clone();
const snap = u.uSnap.value;
const displace = u.uDisplace.value;
afterEach(() => {
  u.uRes.value.copy(res);
  u.uSnap.value = snap;
  u.uDisplace.value = displace;
});

describe('streamed geometry in each camera', () => {
  it.each([true, false])('keeps visible triangles in order and recomputes for each camera (indexed %s)', (indexed) => {
    const { ranges, scene, mesh, culling } = fixture(indexed);
    expect(ranges(0)).toEqual([[0, perRun], [2 * perRun, perRun]]);
    expect(ranges(20)).toEqual([]);
    scene.overrideMaterial = new THREE.MeshDepthMaterial();
    expect(ranges(40)).toEqual([[perRun, perRun]]);
    scene.overrideMaterial = null;
    expect(ranges(0)).toEqual([[0, perRun], [2 * perRun, perRun]]);
    culling.remove(mesh);
    expect(ranges(40)).toEqual([]);
    expect(Array.isArray(mesh.material)).toBe(false);
    culling.add(mesh);
    expect(ranges(40)).toEqual([[perRun, perRun]]);
  });

  it('retains runs straddling the eye while snapping is enabled', () => {
    const { scene, mesh } = fixture(false);
    const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 100);
    camera.position.x = 10;
    camera.updateMatrixWorld();
    const update = () => scene.onBeforeRender({} as THREE.WebGLRenderer, scene, camera, mesh.geometry, mesh.material, new THREE.Group());
    u.uSnap.value = 0;
    update();
    expect(mesh.geometry.groups).toHaveLength(0);
    u.uSnap.value = 1;
    update();
    expect(mesh.geometry.groups).toEqual([{ start: 0, count: 3 * perRun, materialIndex: 0 }]);
  });

  it('allows for wind, snap, displacement and transformed geometry', () => {
    const { ranges, mesh } = fixture(false);
    u.uRes.value.set(10, 10);
    u.uSnap.value = 0;
    expect(ranges(-2.1)).toEqual([]);
    u.uSnap.value = 1;
    expect(ranges(-2.1)).toHaveLength(2);
    expect(fixture(true, true).ranges(-4)).toHaveLength(2);
    u.uDisplace.value = 0.1;
    expect(ranges(20)).toEqual([[0, 3 * perRun]]);
    u.uDisplace.value = 0;
    mesh.position.x = 20;
    mesh.updateMatrixWorld();
    expect(ranges(20)).toEqual([[0, 3 * perRun]]);
  });
});
