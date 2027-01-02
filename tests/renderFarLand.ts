/** WebGL fixture for farLandWebGL.test.ts: the sea, near and far, and the far land's bodies and clouds (render/sea.ts, render/far/), made into programs and drawn once: what a card says of their shaders. */
import * as THREE from 'three';
import { farBodyMesh } from '../src/render/far/farBodyMesh';
import type { FarModel } from '../src/render/far/farFormat';
import type { FarShape } from '../src/render/far/farLibrary';
import { FAR_SEA } from '../src/render/far/farShared';
import { farVeil } from '../src/render/far/farVeils';
import { createSea, SEA } from '../src/render/sea';
import { SKYLINES, type FarBody } from '../src/data/skylines';

/** A far body of one face, for the sake of its program. */
function shapeOf(jointed: boolean, painted: boolean): FarShape {
  const model: FarModel = {
    id: 'face', verts: 3, tris: 1, box: [-100, 0, -10, 100, 200, 10],
    place: new Uint16Array([0, 0, 0, 65535, 65535, 0, 0, 65535, 30000, 65535, 0, 65535]),
    normal: new Int8Array([0, 0, 127, 0, 0, 0, 127, 0, 0, 0, 127, 0]),
    matter: new Uint8Array(12), joints: jointed ? new Uint8Array([0, 0, 255, 0, 0, 0, 255, 0, 0, 0, 255, 0]) : null, page: painted ? new Uint16Array(6) : null,
    index: new Uint32Array([0, 1, 2]), drawn: new Uint32Array([0, 1, 2]), wears: painted ? 'face' : null,
    bones: jointed ? [{ name: 'root', parent: -1, at: [0, 0, 0] }] : [], marks: [],
  };
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('aPlace', new THREE.BufferAttribute(model.place, 4, true));
  geometry.setAttribute('aTurn', new THREE.BufferAttribute(model.normal, 4, true));
  geometry.setAttribute('aMatter', new THREE.BufferAttribute(model.matter, 4));
  if (model.joints) geometry.setAttribute('aJoints', new THREE.BufferAttribute(model.joints, 4));
  if (model.page) geometry.setAttribute('aPage', new THREE.BufferAttribute(model.page, 2, true));
  geometry.setIndex(new THREE.BufferAttribute(model.drawn, 1));
  return { model, geometry, page: painted ? new THREE.DataTexture(new Uint8Array([90, 90, 90, 255]), 1, 1) : null };
}

/** What the card had to say against any of them, and how many programs there were. */
export function renderFarLand(): { wrong: string[]; programs: number } {
  THREE.ColorManagement.enabled = false;
  const renderer = new THREE.WebGLRenderer();
  const wrong: string[] = [];
  renderer.debug.onShaderError = (gl, program, vertex, fragment) => {
    wrong.push([gl.getProgramInfoLog(program), gl.getShaderInfoLog(vertex), gl.getShaderInfoLog(fragment)].filter(Boolean).join(' | '));
  };
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(66, 16 / 9, 0.1, 9000);
  camera.position.set(0, 12, 0);
  const sea = createSea();
  SEA.fire.value.set(0.3, 0.5, 0.6);
  FAR_SEA.on = true;
  sea.update(0, 0);
  sea.group.traverse((o) => void (o.visible = true)); // (the far sea waits for its bed)
  scene.add(sea.group);
  const def: FarBody = SKYLINES.innsmouth!.bodies[0]!;
  const mist = { value: new THREE.Vector4(0.3, 40, 0, 0) };
  for (const [jointed, painted, film] of [[false, false, false], [true, false, false], [false, true, false], [false, false, true]] as const) {
    const { mesh } = farBodyMesh('innsmouth', 0, mist, { ...def, film: film ? true : undefined } as FarBody, shapeOf(jointed, painted), { value: 1 });
    mesh.visible = true;
    mesh.frustumCulled = false;
    mesh.position.set(0, 0, -900);
    scene.add(mesh);
  }
  const cloud = Object.values(SKYLINES).flatMap((s) => s.clouds ?? [])[0]!;
  const veil = farVeil(cloud, [0, 30, -800], [0, 0], [1, 0], 0, { value: 1 });
  veil.mesh.visible = true;
  scene.add(veil.mesh);
  const target = new THREE.WebGLRenderTarget(96, 54, { type: THREE.FloatType });
  renderer.setRenderTarget(target);
  renderer.render(scene, camera);
  return { wrong, programs: renderer.info.programs!.length };
}
