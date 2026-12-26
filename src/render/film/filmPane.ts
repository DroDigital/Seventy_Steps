/**
 * The glass of a window by night (2026-12-26, asked for: "the reflections pop in instantly"; shaders/filmPane.ts). The room before it is drawn from behind it, as the glass has it, for every frame, and
 * lit as the picture is: nobody has to be stood there a second time, and it is in the glass from the first, pale over whatever goes by, and all there is to see once nothing does. Whoever is
 * `inGlassAlone` is seen in it and nowhere else. Render only.
 */

import * as THREE from 'three';
import { PANE_FRAG, PANE_VERT } from '../shaders/filmPane';
import { worldUniforms } from '../worldMaterial';
import type { FilmGround } from './filmGround';
import { createFilmShades, type FilmShades } from './filmShades';

const IN_GLASS = 5; // the layer
/** Seen in the glass and not in the room, though its shadow lies there. */
export function inGlassAlone(o: THREE.Object3D): void {
  o.traverse((c) => {
    if (!c.layers.isEnabled(0)) return;
    c.layers.disable(0);
    c.layers.enable(IN_GLASS);
  });
}

const FINE = 0.8; // of the picture's own lines

export interface FilmPane {
  readonly mesh: THREE.Mesh;
  /** What it throws back of a light that falls straight on it: about a twelfth, and more to an eye that has grown used to the dark. */
  share: number;
  /** Whether the lens looks at what is in the glass (1) or at what is beyond it (0), where it is asked to choose. */
  looked: number;
  mist: number;
  /** Draws the room as it has it, for a picture `width` by `height`, once the lamps' shadows are drawn and before the scene is. */
  draw(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, width: number, height: number, ground: FilmGround): void;
  dispose(): void;
}

/** A pane about `at` in a wall that stands along z, the room on its +x side: `wide` along the wall and `high`. */
export function filmPane(at: readonly [number, number, number], wide: number, high: number): FilmPane {
  const { uDepthOnly } = worldUniforms;
  const uniforms = {
    uDepthOnly,
    tRoom: { value: null as THREE.Texture | null },
    tDeep: { value: null as THREE.Texture | null },
    uInto: { value: new THREE.Matrix4() },
    uFrom: { value: new THREE.Matrix4() },
    uPane: { value: new THREE.Vector4(0.09, 0, 0.5, at[1] - high / 2) },
    uBounds: { value: new THREE.Vector4(at[2] + at[0], wide / 2, at[1], high / 2) },
  };
  const material = new THREE.ShaderMaterial({
    uniforms, vertexShader: PANE_VERT, fragmentShader: PANE_FRAG, transparent: true, side: THREE.DoubleSide,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(wide, high).rotateY(Math.PI / 2).translate(...at), material);
  mesh.renderOrder = 2;
  let sheet: THREE.WebGLRenderTarget | null = null;
  let shades: FilmShades | null = null;
  const eye = new THREE.PerspectiveCamera();
  eye.layers.enable(IN_GLASS);
  const plane = new THREE.Plane();
  const [way, to, q] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector4()];
  const INTO = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  const corners = [-1, 1].flatMap((a) => [-1, 1].map((b) => new THREE.Vector3(at[0], at[1] + (b * high) / 2, at[2] + (a * wide) / 2)));

  /** Where in the picture it is seen (shares of its breadth and height), if it is. */
  const seen = (camera: THREE.Camera): [x: number, y: number, x1: number, y1: number] | null => {
    let box: [number, number, number, number] = [1, 1, 0, 0];
    for (const c of corners) {
      q.set(c.x, c.y, c.z, 1).applyMatrix4(camera.matrixWorldInverse).applyMatrix4(camera.projectionMatrix);
      if (q.w <= 0.01) box = [0, 0, 1, 1]; // (one of them is behind the lens)
      const [x, y] = [0.5 + (0.5 * q.x) / Math.max(q.w, 0.01), 0.5 + (0.5 * q.y) / Math.max(q.w, 0.01)];
      box = [Math.min(box[0], x), Math.min(box[1], y), Math.max(box[2], x), Math.max(box[3], y)];
    }
    const [x, y, x1, y1] = [Math.max(0, box[0] - 0.01), Math.max(0, box[1] - 0.01), Math.min(1, box[2] + 0.01), Math.min(1, box[3] + 0.01)];
    return x < x1 && y < y1 ? [x, y, x1, y1] : null;
  };

  /** The lens, as far behind the glass as it is before it; what lies between the two is cut away (after E. Lengyel's oblique near plane). */
  const behind = (camera: THREE.Camera): void => {
    eye.position.setFromMatrixPosition(camera.matrixWorld);
    eye.position.x = 2 * at[0] - eye.position.x;
    camera.getWorldDirection(to);
    eye.up.set(0, 1, 0).transformDirection(camera.matrixWorld);
    eye.up.x *= -1;
    eye.lookAt(way.set(eye.position.x - to.x, eye.position.y + to.y, eye.position.z + to.z));
    eye.updateMatrixWorld();
    const p = eye.projectionMatrix.copy(camera.projectionMatrix);
    plane.setFromNormalAndCoplanarPoint(way.set(1, 0, 0), to.set(...at)).applyMatrix4(eye.matrixWorldInverse);
    const e = p.elements;
    const { x, y, z } = plane.normal;
    q.set((Math.sign(x) + e[8]) / e[0], (Math.sign(y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]);
    const k = 2 / (x * q.x + y * q.y + z * q.z + plane.constant * q.w);
    [e[2], e[6], e[10], e[14]] = [x * k, y * k, z * k + 1, plane.constant * k];
    eye.projectionMatrixInverse.copy(p).invert();
  };

  const pane: FilmPane = {
    mesh,
    share: 0.09,
    looked: 0,
    mist: 0.5,
    draw(renderer, scene, camera, width, height, ground) {
      const where = seen(camera);
      if (!where) return;
      uniforms.uPane.value.set(pane.share, pane.looked, pane.mist, at[1] - high / 2);
      const [w, h] = [Math.max(2, Math.round(width * FINE)), Math.max(2, Math.round(height * FINE))];
      if (!sheet) {
        sheet = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, samples: 4, depthTexture: new THREE.DepthTexture(w, h) });
        shades = createFilmShades(ground);
      } else if (sheet.width !== w || sheet.height !== h) sheet.setSize(w, h);
      behind(camera);
      uniforms.uInto.value.copy(INTO).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse);
      uniforms.uFrom.value.copy(INTO).multiply(eye.projectionMatrix).invert();
      // (seen from behind, left is right: the part of that picture that is looked at)
      const x0 = Math.floor((1 - where[2]) * w);
      sheet.scissor.set(x0, Math.floor(where[1] * h), Math.ceil((1 - where[0]) * w) - x0, Math.ceil(where[3] * h) - Math.floor(where[1] * h));
      sheet.scissorTest = true;
      const clear = renderer.autoClearDepth;
      const only = uDepthOnly.value;
      mesh.visible = false;
      renderer.setRenderTarget(sheet);
      uDepthOnly.value = 1;
      renderer.render(scene, eye);
      uDepthOnly.value = 0;
      shades!.find({ scene: sheet.texture, depth: sheet.depthTexture!, width: w, height: h }, eye, renderer);
      renderer.setRenderTarget(sheet);
      renderer.autoClearDepth = false;
      renderer.render(scene, eye);
      renderer.autoClearDepth = clear;
      uDepthOnly.value = only;
      mesh.visible = true;
      uniforms.tRoom.value = sheet.texture;
      uniforms.tDeep.value = sheet.depthTexture;
    },
    dispose() {
      sheet?.dispose();
      sheet?.depthTexture?.dispose();
      shades?.dispose();
      [sheet, shades] = [null, null];
      material.dispose();
    },
  };
  return pane;
}
