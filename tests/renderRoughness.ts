/** WebGL fixture for surfaceRoughnessWebGL.test.ts. Render both sides in one context
 * so the comparison doesn't depend on a particular GPU's rounding. */
import * as THREE from 'three';
import { propMaterial } from '../src/render/propMeshes';
import { material } from '../src/render/siteMaterials';
import { createWorldMaterial, worldUniforms as u } from '../src/render/worldMaterial';

export function renderRoughness() {
  THREE.ColorManagement.enabled = false;
  const renderer = new THREE.WebGLRenderer();
  const size = 96;
  const target = new THREE.WebGLRenderTarget(size, size);
  renderer.setRenderTarget(target);
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-0.28, 0.28, 0.28, -0.28, 0.1, 10);
  camera.position.z = 2;
  u.uCamPos.value.copy(camera.position);
  u.uAmbient.value.set(0.31, 0.34, 0.38);
  u.uLightDir.value.set(-0.9, 0.32, 0.4).normalize();
  u.uLanternPos.value.set(0.3, 0.4, 0.7);
  for (const light of u.uLamps.value) light.setScalar(0);
  u.uLampWindows.value[0].setScalar(0); // Vector4 defaults to w=1, which would mask this lamp as a window
  u.uLamps.value[0].set(0.24, 0.18, 0.38, 3);

  const sphere = new THREE.SphereGeometry(0.245, 64, 32);
  const count = sphere.attributes.position.count;
  sphere.setAttribute('color', new THREE.BufferAttribute(new Float32Array(count * 3).fill(1), 3));
  sphere.setAttribute('aSway', new THREE.BufferAttribute(new Float32Array(count), 1));
  sphere.setAttribute('aWind', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  const mesh = new THREE.Mesh(sphere, propMaterial('wood'));
  scene.add(mesh);

  function pixels() {
    renderer.render(scene, camera);
    const data = new Uint8Array(size * size * 4);
    renderer.readRenderTargetPixels(target, 0, 0, size, size, data);
    return data;
  }

  // With the profile zeroed, the original exponents go through unchanged.
  function delta(mat: THREE.ShaderMaterial, reference = mat) {
    mesh.material = reference;
    const profile = reference.uniforms.uGlossVariation;
    const saved = profile.value;
    profile.value = new Float32Array(saved.length);
    const original = pixels();
    profile.value = saved;
    mesh.material = mat;
    const varied = pixels();
    return varied.reduce((max, value, i) => Math.max(max, Math.abs(value - original[i])), 0);
  }

  const surfaces = () => ({
    wood: delta(propMaterial('wood')), metal: delta(propMaterial('metal')),
    stone: delta(propMaterial('stone')), cloth: delta(propMaterial('cloth')),
  });
  u.uLightColor.value.setScalar(0);
  const ambient = surfaces();
  u.uLightColor.value.set(0.61, 0.65, 0.76);
  const moon = delta(propMaterial('metal'));
  u.uLightColor.value.setScalar(0);
  u.uLanternColor.value.set(0.28, 0.225, 0.175);
  const lantern = delta(propMaterial('metal'));
  u.uLanternColor.value.setScalar(0);
  u.uLampColors.value[0].set(0.45, 0.34, 0.2);
  const lamp = delta(propMaterial('metal'));
  u.uLightColor.value.set(0.61, 0.65, 0.76);
  u.uLanternColor.value.set(0.28, 0.225, 0.175);
  const dry = surfaces();
  u.uWet.value = 0.9;
  const wet = surfaces();
  const smooth = {
    rail: delta(material('polishedWood+'), material('wood+')), glass: delta(propMaterial('glassware')),
    water: delta(createWorldMaterial({ texture: 'water' })), parquet: delta(material('parquet')),
  };
  return { ambient, moon, lantern, lamp, dry, wet, smooth };
}
