/**
 * Soft particles (round 113): dust, smoke, sparks and a blow's matter were cut off hard where they met the ground or a wall, a straight
 * edge across a cloud. The world is drawn first without them, its depth copied into a small texture they can read (the target's own
 * depth cannot be read while it is drawn into), and they are drawn after over it, each pixel thinning out (by the dither the particles
 * already use) as the surface behind it comes within `PARTICLE_SOFT` metres. The halos of lights (render/halos.ts; 2026-12-23) are drawn there
 * too, for the same reason: a flat disc was cut in a hard line by whatever stood in its glow. Render only.
 */

import * as THREE from 'three';
import { PARTICLE_SOFT } from '../data/tuning';

const COPY_FRAG = /* glsl */ `
#include <packing>
uniform sampler2D tDepth;
uniform sampler2D tColour;
uniform mat4 uProjInv;
varying vec2 vUv;
void main() {
  float d = texture2D(tDepth, vUv).x;
  vec4 v = uProjInv * vec4(vUv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0);
  float metres = d >= 0.9999 ? 1000.0 : -v.z / v.w;
  float mark = texture2D(tColour, vUv).a;
  gl_FragColor = vec4(packDepthToRGB(clamp(metres / 1000.0, 0.0, 0.999)), mark > 0.6 && mark < 0.9 ? 1.0 : 0.0); // metres from the lens, of a thousand; and whether a person or a creature is there (0.75: shaders/post.ts)
}
`;

/** The particles' side: how far behind each pixel the scene stands. Needs `#include <packing>` before it, and gives `softShare`; `sceneMetres`, how far from the lens the world stands there; and `scenePerson`. */
export const SOFT_GLSL = /* glsl */ `
uniform sampler2D uSoftDepth;
uniform float uSoft; // metres over which a particle thins out before what stands behind it (0: drawn hard)
float sceneMetres() {
  return unpackRGBToDepth(texture(uSoftDepth, gl_FragCoord.xy / vec2(textureSize(uSoftDepth, 0))).rgb) * 1000.0;
}
// 2027-01-02: 1 where what is drawn there is a person or a creature, which takes less of the realm's grade: a light's glow before them is written proof against that much (shaders/lightKeep.ts \`person\`).
float scenePerson() {
  return uSoft > 0.0 ? texture(uSoftDepth, gl_FragCoord.xy / vec2(textureSize(uSoftDepth, 0))).a : 0.0;
}
float softShare(float metres) {
  if (uSoft <= 0.0) return 1.0;
  float behind = sceneMetres() - metres;
  return clamp(behind / uSoft, 0.0, 1.0);
}
`;

export interface SoftDepth {
  /** The world's depth, as the particles read it. */
  readonly texture: THREE.Texture;
  /** Copies the target's depth (the camera it was drawn with). */
  copy(renderer: THREE.WebGLRenderer, camera: THREE.Camera): void;
  setSize(w: number, h: number): void;
}

export function createSoftDepth(depth: THREE.DepthTexture, colour: THREE.Texture, w: number, h: number): SoftDepth {
  const target = new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false, depthBuffer: false });
  const uniforms = { tDepth: { value: depth }, tColour: { value: colour }, uProjInv: { value: new THREE.Matrix4() } };
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: 'varying vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: COPY_FRAG,
    depthTest: false,
    depthWrite: false,
  });
  const triangle = new THREE.BufferGeometry();
  triangle.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const mesh = new THREE.Mesh(triangle, material);
  mesh.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(mesh);
  const flat = new THREE.Camera();
  return {
    texture: target.texture,
    copy(renderer, camera) {
      uniforms.uProjInv.value.copy((camera as THREE.PerspectiveCamera).projectionMatrixInverse);
      renderer.setRenderTarget(target);
      renderer.render(scene, flat);
    },
    setSize(width, height) {
      target.setSize(width, height);
    },
  };
}

const softened = new Set<WeakRef<THREE.Mesh>>();
/** Marks a mesh as one to be drawn after the world and thinned where it meets it (its material has `SOFT_GLSL`'s uniforms): the secrets' phenomena (2026-12-25; render/poiFx.ts). */
export function drawnSoftly(mesh: THREE.Mesh): THREE.Mesh {
  softened.add(new WeakRef(mesh));
  return mesh;
}
/** Those of them that are seen in `scene`. */
export function softenedIn(scene: THREE.Object3D): THREE.Mesh[] {
  const out: THREE.Mesh[] = [];
  const all = new Set<THREE.Object3D>();
  for (const ref of softened) {
    const mesh = ref.deref();
    if (mesh) all.add(mesh);
    else softened.delete(ref);
  }
  for (const mesh of all) {
    let [top, seen, within] = [mesh, mesh.visible, false];
    while (seen && top.parent) {
      top = top.parent;
      seen = top.visible;
      within ||= all.has(top); // (one that hangs from another is drawn with it)
    }
    if (seen && !within && top === scene) out.push(mesh as THREE.Mesh);
  }
  return out;
}

const stage = new THREE.Scene(); // holds the soft things for their own draw alone: each keeps its place in the world's scene
stage.matrixWorldAutoUpdate = false;

/** Draws `soft` (the lights' halos, the phenomena, then the particles) over what `render` drew into `target`, thinned where they meet it; `render` draws the rest without them. */
export function drawSoft(renderer: THREE.WebGLRenderer, target: THREE.WebGLRenderTarget, depth: SoftDepth, soft: readonly THREE.Mesh[], camera: THREE.Camera, render: () => void): void {
  const shown = soft.filter((m) => m.visible);
  for (const m of shown) m.visible = false;
  render();
  for (const m of shown) m.visible = true;
  if (!shown.length) return;
  depth.copy(renderer, camera);
  const softly = (metres: number): void => {
    for (const m of shown) {
      m.traverse((o) => {
        for (const { uniforms } of [(o as Partial<THREE.Mesh>).material ?? []].flat() as THREE.ShaderMaterial[]) {
          if (!uniforms?.uSoft) continue;
          uniforms.uSoftDepth!.value = depth.texture;
          uniforms.uSoft.value = metres;
        }
      });
    }
  };
  softly(PARTICLE_SOFT);
  renderer.setRenderTarget(target);
  const clear = renderer.autoClear;
  renderer.autoClear = false;
  stage.children = shown;
  renderer.render(stage, camera);
  stage.children = [];
  renderer.autoClear = clear;
  softly(0); // (a mirror's picture, and the sea's, have no such depth of their own)
}
