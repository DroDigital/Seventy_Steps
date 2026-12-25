/** The picture last drawn over how far off everything in it is, as tools/gates/capture_views.mjs keeps them: read in the page, by the game's own three. */
import * as THREE from 'three';
import type { Pipeline } from '../../src/render/pipeline';

export function viewSheet({ renderer, post, size, shot }: Pipeline, camera: THREE.PerspectiveCamera, back: number): string {
  const colour = shot();
  const [w, h] = [size.x, size.y];
  const target = new THREE.WebGLRenderTarget(w, h);
  const mat = new THREE.ShaderMaterial({
    uniforms: { tDepth: { value: post.uniforms.tDepth.value }, uProjInv: { value: camera.projectionMatrixInverse } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: /* glsl */ `
      uniform sampler2D tDepth;
      uniform mat4 uProjInv;
      varying vec2 vUv;
      void main() {
        float d = texture2D(tDepth, vUv).r;
        vec4 p = uProjInv * vec4(vUv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0);
        float w = d > 0.99999 ? 0.0 : clamp(${back.toFixed(2)} / max(-p.z / p.w, 0.01), 0.0, 1.0);
        float v = floor(w * 65535.0 + 0.5);
        gl_FragColor = vec4(floor(v / 256.0) / 255.0, mod(v, 256.0) / 255.0, 0.0, 1.0);
      }`,
    depthTest: false,
    depthWrite: false,
  });
  const scene = new THREE.Scene();
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  quad.frustumCulled = false;
  scene.add(quad);
  renderer.setRenderTarget(target);
  renderer.render(scene, new THREE.Camera());
  const data = new Uint8Array(w * h * 4);
  renderer.readRenderTargetPixels(target, 0, 0, w, h, data);
  renderer.setRenderTarget(null);
  target.dispose();
  const sheet = Object.assign(document.createElement('canvas'), { width: w, height: h * 2 });
  const ctx = sheet.getContext('2d')!;
  ctx.drawImage(colour, 0, 0);
  const image = new ImageData(w, h);
  for (let y = 0; y < h; y++) image.data.set(data.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
  ctx.putImageData(image, 0, h);
  return sheet.toDataURL('image/png');
}
