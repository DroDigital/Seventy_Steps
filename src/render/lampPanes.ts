/**
 * The still picture of a lamp's face laid under the bodies that move before it (2026-12-30; render/lampShadows.ts): panes of one atlas of depths copied
 * to the same places in another, as many as are asked for in one drawing. It is drawn, not blitted: a part of a depth picture is blitted by way of
 * the processor on some drivers. Render only.
 */

import * as THREE from 'three';

const VERT = /* glsl */ `
attribute vec2 aPane;
uniform vec2 uPanes; // how many there are, across and down
void main() {
  gl_Position = vec4((aPane + position.xy) / uPanes * 2.0 - 1.0, 0.0, 1.0);
}
`;
const FRAG = /* glsl */ `
uniform highp sampler2D uKept;
void main() {
  gl_FragDepth = texelFetch(uKept, ivec2(gl_FragCoord.xy), 0).r;
  gl_FragColor = vec4(1.0);
}
`;

export interface PaneCopy {
  /** What it draws, to be compiled ahead (render/pipeline.ts). */
  readonly scene: THREE.Scene;
  /** Pane (`x`, `y`), counted from the lower left, is to be copied. */
  ask(x: number, y: number): void;
  /** Copies all that were asked for into the picture that is bound, whose viewport is the whole of it. */
  draw(renderer: THREE.WebGLRenderer): void;
}

export function createPaneCopy(kept: THREE.DepthTexture, across: number, down: number): PaneCopy {
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0], 3));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  const at = new THREE.InstancedBufferAttribute(new Float32Array(across * down * 2), 2).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('aPane', at);
  geo.instanceCount = 0;
  const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({
    uniforms: { uKept: { value: kept }, uPanes: { value: new THREE.Vector2(across, down) } },
    vertexShader: VERT,
    fragmentShader: FRAG,
    depthFunc: THREE.AlwaysDepth,
    colorWrite: false,
  }));
  mesh.name = 'lamp-panes';
  mesh.frustumCulled = false;
  const scene = new THREE.Scene().add(mesh);
  const lens = new THREE.Camera();
  return {
    scene,
    ask(x, y) {
      at.setXY(geo.instanceCount++, x, y);
    },
    draw(renderer) {
      if (!geo.instanceCount) return;
      at.needsUpdate = true;
      renderer.render(scene, lens);
      geo.instanceCount = 0;
    },
  };
}
