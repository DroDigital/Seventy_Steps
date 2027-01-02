/** What a film's picture is finished with, a pass at a time (2026-12-26; filmFinish.ts): a shader over the whole of a target, and the targets it goes through. Render only. */

import * as THREE from 'three';
import { VIEW_VERT } from '../shaders/filmView';

const triangle = new THREE.BufferGeometry();
triangle.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
const still = new THREE.Camera();
const stage = new THREE.Scene(); // holds the one that is drawn, for its own draw alone
stage.matrixWorldAutoUpdate = false;

export type Uniforms = Record<string, THREE.IUniform>;

export interface Pass<U extends Uniforms> {
  readonly uniforms: U;
  /** What draws it (to be compiled before it is wanted). */
  readonly mesh: THREE.Mesh;
  draw(renderer: THREE.WebGLRenderer, target: THREE.WebGLRenderTarget): void;
  dispose(): void;
}

export function createPass<U extends Uniforms>(fragmentShader: string, uniforms: U, defines: Record<string, string | number> = {}): Pass<U> {
  const material = new THREE.ShaderMaterial({ uniforms, defines, vertexShader: VIEW_VERT, fragmentShader, depthTest: false, depthWrite: false });
  const mesh = new THREE.Mesh(triangle, material);
  mesh.frustumCulled = false;
  return {
    uniforms,
    mesh,
    draw(renderer, target) {
      stage.children = [mesh];
      renderer.setRenderTarget(target);
      renderer.render(stage, still);
      stage.children = [];
    },
    dispose: () => material.dispose(),
  };
}

export interface SheetKind {
  type?: THREE.TextureDataType;
  format?: THREE.PixelFormat;
  /** Read by the pixel, not smoothly between them. */
  sharp?: boolean;
  /** So many of them, drawn into at once. */
  many?: number;
}

/** A target with no depth of its own: half floats, read smoothly, unless it is asked for otherwise. */
export function sheetOf({ type = THREE.HalfFloatType, format = THREE.RGBAFormat, sharp = false, many = 1 }: SheetKind = {}): THREE.WebGLRenderTarget {
  const filter = sharp ? THREE.NearestFilter : THREE.LinearFilter;
  return new THREE.WebGLRenderTarget(1, 1, { type, format, minFilter: filter, magFilter: filter, generateMipmaps: false, depthBuffer: false, count: many });
}

/** Sizes a sheet to a share of the picture. */
export function sized(sheet: THREE.WebGLRenderTarget, w: number, h: number, share = 1): void {
  const [sw, sh] = [Math.max(2, Math.ceil(w * share)), Math.max(2, Math.ceil(h * share))];
  if (sheet.width !== sw || sheet.height !== sh) sheet.setSize(sw, sh);
}
