/** The films' print, over the pipeline's picture (2026-12-25; shaders/filmFinish.ts): one stock for every scene, and what a set and a shot may ask of it (data/film.ts). */

import * as THREE from 'three';
import { FILM_GROUND, FILM_STOCK } from '../../data/filmStock';
import type { Finish } from '../pipeline';
import type { FilmGround } from './filmGround';
import { FINISH_FRAG, FINISH_VERT } from '../shaders/filmFinish';
import { SHADE_FRAG } from '../shaders/filmShade';

/** What changes from shot to shot: the metres to what is sharp, how open the lens is, and the exposure (each 1 as the stock has it). */
export interface Exposure {
  focus: number;
  open: number;
  light: number;
}

export interface FilmFinish extends Finish {
  /** For the frame about to be drawn, at `time` seconds. */
  set(e: Exposure, time: number): void;
  dispose(): void;
}

export function createFilmFinish(ground: FilmGround): FilmFinish {
  const s = FILM_STOCK;
  const target = new THREE.WebGLRenderTarget(1, 1, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, depthBuffer: false });
  const crease = new THREE.WebGLRenderTarget(1, 1, { format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false, depthBuffer: false });
  const uniforms = {
    tPicture: { value: null as THREE.Texture | null },
    tScene: { value: null as THREE.Texture | null },
    tDepth: { value: null as THREE.Texture | null },
    tGlow: { value: null as THREE.Texture | null },
    tShade: { value: crease.texture },
    uRes: { value: new THREE.Vector2(1, 1) },
    uProjInv: { value: new THREE.Matrix4() },
    uBeat: { value: 0 },
    uLens: { value: new THREE.Vector3(3, s.lens, s.deep) },
    uPrint: { value: new THREE.Vector4(s.exposure, s.contrast, s.white, s.colour) },
    uPivot: { value: s.pivot },
    uCool: { value: new THREE.Vector3(...s.cool) },
    uWarm: { value: new THREE.Vector3(...s.warm) },
    uStock: { value: new THREE.Vector4(s.halation, s.modelling, s.density, s.grain) },
    uFall: { value: new THREE.Vector2(s.falloff, s.fringe) },
    uKeen: { value: s.keen },
  };
  const material = new THREE.ShaderMaterial({ uniforms, vertexShader: FINISH_VERT, fragmentShader: FINISH_FRAG, depthTest: false, depthWrite: false });
  const { strength, radius, reach } = s.crease;
  const shading = new THREE.ShaderMaterial({
    uniforms: { tDepth: uniforms.tDepth, uRes: uniforms.uRes, uProjInv: uniforms.uProjInv, uProj: { value: new THREE.Matrix4() }, uCrease: { value: new THREE.Vector3(strength, radius, reach) },
      uCamWorld: { value: new THREE.Matrix4() }, tGround: { value: ground.shade }, uGroundFrom: { value: ground.from }, uGround: { value: new THREE.Vector3(0, FILM_GROUND.tall, FILM_GROUND.strength) } },
    vertexShader: FINISH_VERT, fragmentShader: SHADE_FRAG, depthTest: false, depthWrite: false,
  });
  const triangle = new THREE.BufferGeometry();
  triangle.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const mesh = new THREE.Mesh(triangle, material);
  mesh.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(mesh);
  const shaded = new THREE.Mesh(triangle, shading);
  shaded.frustumCulled = false;
  const shades = new THREE.Scene();
  shades.add(shaded);
  const still = new THREE.Camera();
  return {
    target,
    scene,
    set(e, time) {
      uniforms.uLens.value.set(e.focus, s.lens * e.open, s.deep);
      uniforms.uPrint.value.x = s.exposure * e.light;
      uniforms.uBeat.value = Math.floor(time * 24) % 997;
    },
    take(from, camera, renderer) {
      uniforms.tPicture.value = from.picture;
      uniforms.tScene.value = from.scene;
      uniforms.tDepth.value = from.depth;
      uniforms.tGlow.value = from.glow;
      uniforms.uRes.value.set(from.width, from.height);
      uniforms.uProjInv.value.copy(camera.projectionMatrixInverse);
      if (target.width !== from.width || target.height !== from.height) target.setSize(from.width, from.height);
      if (crease.width !== from.width || crease.height !== from.height) crease.setSize(from.width, from.height);
      shading.uniforms.uProj.value.copy(camera.projectionMatrix);
      shading.uniforms.uCamWorld.value.copy(camera.matrixWorld);
      shading.uniforms.uGround.value.x = ground.floor.x;
      renderer.setRenderTarget(crease);
      renderer.render(shades, still);
    },
    dispose() {
      target.dispose();
      crease.dispose();
      shading.dispose();
      material.dispose();
      triangle.dispose();
    },
  };
}
