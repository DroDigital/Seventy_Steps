/** A scene that is one triangle over the whole picture, drawn by one fragment shader (2027-01-02): what the small passes of the afflictions are (secondSight.ts, ailLens.ts). Its uniforms are in `userData.uniforms`. */

import * as THREE from 'three';
import { POST_VERT } from './shaders/post';

export function fullScreen(fragmentShader: string, uniforms: Record<string, THREE.IUniform>, more: Partial<THREE.ShaderMaterialParameters> = {}): THREE.Scene {
  const triangle = new THREE.BufferGeometry();
  triangle.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const mesh = new THREE.Mesh(triangle, new THREE.ShaderMaterial({ uniforms, vertexShader: POST_VERT, fragmentShader, depthTest: false, depthWrite: false, ...more }));
  mesh.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.userData.uniforms = uniforms;
  return scene.add(mesh);
}
