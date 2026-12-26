/** What stands on a set's floor, seen from under it each frame, and the shade it keeps there (2026-12-26; shaders/filmGround.ts); filmFinish.ts lays it on the floor. */

import * as THREE from 'three';
import { FILM_GROUND } from '../../data/filmStock';
import { LANTERN_CASTER } from '../colliderShadow';
import { FINISH_VERT } from '../shaders/filmFinish';
import { GROUND_FRAG, UNDER_FRAG, UNDER_VERT } from '../shaders/filmGround';

/** What is drawn from under the floor alone: whoever is bent on bones (filmShadow.ts). */
export const FROM_UNDER = 11;

const floor = { value: new THREE.Vector2(0, FILM_GROUND.tall) };

/** What a thing is drawn with from under the floor, by `vertex` (its own bend). */
export const underMaterial = (vertex = UNDER_VERT, uniforms: Record<string, THREE.IUniform> = {}): THREE.ShaderMaterial =>
  new THREE.ShaderMaterial({ uniforms: { ...uniforms, uFloor: floor }, vertexShader: vertex, fragmentShader: UNDER_FRAG, side: THREE.DoubleSide });

export interface FilmGround {
  readonly shade: THREE.Texture;
  /** From the world to the shade's own places. */
  readonly from: THREE.Matrix4;
  /** The floor's height. */
  readonly floor: THREE.Vector2;
  /** Looks up through a floor `y` high about a point of it. */
  draw(renderer: THREE.WebGLRenderer, scene: THREE.Scene, x: number, y: number, z: number): void;
  dispose(): void;
}

export function createFilmGround(): FilmGround {
  const { across, points, shade: fine, cut, tall } = FILM_GROUND;
  const flat = { format: THREE.RedFormat, generateMipmaps: false } as const;
  const under = new THREE.WebGLRenderTarget(points, points, { ...flat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  const shade = new THREE.WebGLRenderTarget(fine, fine, { ...flat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false });
  const lens = new THREE.OrthographicCamera(-across / 2, across / 2, across / 2, -across / 2, 0, tall);
  lens.layers.set(LANTERN_CASTER);
  lens.layers.enable(FROM_UNDER);
  lens.up.set(0, 0, 1);
  const thing = underMaterial();
  const material = new THREE.ShaderMaterial({
    uniforms: { tUnder: { value: under.texture }, uFloor: floor, uAcross: { value: new THREE.Vector2(across, 1 / fine) } },
    vertexShader: FINISH_VERT, fragmentShader: GROUND_FRAG, depthTest: false, depthWrite: false,
  });
  const triangle = new THREE.BufferGeometry();
  triangle.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const mesh = new THREE.Mesh(triangle, material);
  mesh.frustumCulled = false;
  const pass = new THREE.Scene();
  pass.add(mesh);
  const still = new THREE.Camera();
  const toUv = new THREE.Matrix4().makeScale(0.5, 0.5, 1).setPosition(0.5, 0.5, 0);
  const from = new THREE.Matrix4();
  const clear = new THREE.Color();
  const step = across / points;
  return {
    shade: shade.texture,
    from,
    floor: floor.value,
    draw(renderer, scene, x, y, z) {
      floor.value.x = y;
      lens.position.set(Math.round(x / step) * step, y + cut, Math.round(z / step) * step); // (by whole points, or its edges crawl)
      lens.lookAt(lens.position.x, y + 1, lens.position.z);
      lens.updateMatrixWorld(true);
      from.multiplyMatrices(toUv, lens.projectionMatrix).multiply(lens.matrixWorldInverse);
      const [was, material_, alpha] = [renderer.getRenderTarget(), scene.overrideMaterial, renderer.getClearAlpha()];
      renderer.getClearColor(clear);
      renderer.setClearColor(0xffffff, 1); // (nothing hangs there)
      scene.overrideMaterial = thing;
      renderer.setRenderTarget(under);
      renderer.clear();
      renderer.render(scene, lens);
      scene.overrideMaterial = material_;
      renderer.setClearColor(clear, alpha);
      renderer.setRenderTarget(shade);
      renderer.render(pass, still);
      renderer.setRenderTarget(was);
    },
    dispose() {
      for (const t of [under, shade]) t.dispose();
      for (const m of [thing, material]) m.dispose();
      triangle.dispose();
    },
  };
}
