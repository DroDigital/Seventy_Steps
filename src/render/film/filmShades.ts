/**
 * What is found of a film's picture before it is lit (2026-12-26; shaders/filmLook.ts): from its depth which way each pixel faces (and where no depth can tell, as the surface itself says), how open
 * it is to the room, and what of the three lamps' light and of the sun's reaches it. The world's shader then lights the scene by them. Render only.
 */

import * as THREE from 'three';
import { FILM_GROUND, FILM_LIGHTING, FILM_SHADOWS } from '../../data/filmStock';
import { LIT_FRAG } from '../shaders/filmLit';
import { CALM_FRAG, FACING_FRAG, OPEN_FRAG } from '../shaders/filmShade';
import { worldUniforms } from '../worldMaterial';
import type { FilmGround } from './filmGround';
import { lampHoods } from './filmLight';
import { mapsRead } from './filmMaps';
import { createPass, sheetOf, sized, type Pass, type Uniforms } from './filmPass';
import type { Drawn } from './filmPicture';

const value = <T>(v: T): { value: T } => ({ value: v });

/** Where the lens stands and what it sees, as every pass over the picture reads it. */
export const createView = () => ({
  tDepth: value<THREE.Texture | null>(null),
  uRes: value(new THREE.Vector2(1, 1)),
  uProjInv: value(new THREE.Matrix4()),
});
export const createEye = () => ({
  uProj: value(new THREE.Matrix4()),
  uView: value(new THREE.Matrix4()),
  uCamWorld: value(new THREE.Matrix4()),
  uCamPos: value(new THREE.Vector3()),
});

/** The shades over the three lamps that have maps (filmLight.ts `lampHoods`), in the order of the maps. */
export const mapHoods = value([0, 1, 2].map(() => new THREE.Vector3(-1, -2, 1)));

export interface FilmShades {
  readonly view: ReturnType<typeof createView>;
  readonly eye: ReturnType<typeof createEye>;
  /** Which way each pixel faces in the lens's frame, and how many metres before it. */
  readonly facing: THREE.Texture;
  readonly passes: readonly Pass<Uniforms>[];
  find(from: Drawn, camera: THREE.Camera, renderer: THREE.WebGLRenderer): void;
  dispose(): void;
}

export function createFilmShades(ground: FilmGround): FilmShades {
  const [w, { lamps, sun, broad, touch }] = [worldUniforms, FILM_SHADOWS];
  const [view, eye] = [createView(), createEye()];
  const [facing, open, open2] = [0, 1, 2].map(() => sheetOf({ sharp: true }));
  const [lit, lit2] = [0, 1].map(() => sheetOf({ type: THREE.UnsignedByteType, sharp: true }));
  const tFacing = value(facing.texture);
  const face = createPass(FACING_FRAG, { ...view, uView: eye.uView, tWay: value<THREE.Texture | null>(null) });
  const around = createPass(OPEN_FRAG, { ...view, ...eye, tFacing, uRoom: value(new THREE.Vector3(...FILM_LIGHTING.shade.room)), tGround: value(ground.shade), uGroundFrom: value(ground.from), uGround: value(new THREE.Vector3(0, FILM_GROUND.tall, FILM_GROUND.strength)) });
  const lights = createPass(LIT_FRAG, {
    ...view, ...eye, ...mapsRead, tFacing, uHood: mapHoods, uLampSet: value(new THREE.Vector2(lamps.bias, lamps.offset)), uLightDir: w.uLightDir,
    uSun: value(new THREE.Vector4(2 * sun.range, 2 * sun.far.range, sun.depth - 1, broad)), uTouch: value(new THREE.Vector2(...touch)),
  });
  const calm = createPass(CALM_FRAG, { ...view, tFacing, tFrom: value<THREE.Texture | null>(null), uStep: value(1) });
  const passes: readonly Pass<Uniforms>[] = [face, around, lights, calm];
  const settle = (renderer: THREE.WebGLRenderer, from: THREE.WebGLRenderTarget, to: THREE.WebGLRenderTarget): void => {
    calm.uniforms.tFrom.value = from.texture;
    calm.draw(renderer, to);
  };
  return {
    view,
    eye,
    facing: facing.texture,
    passes,
    find({ scene, depth, width, height }, camera, renderer) {
      for (const t of [facing, open, open2, lit, lit2]) sized(t, width, height);
      view.tDepth.value = depth;
      view.uRes.value.set(width, height);
      view.uProjInv.value.copy(camera.projectionMatrixInverse);
      eye.uProj.value.copy(camera.projectionMatrix);
      eye.uView.value.copy(camera.matrixWorldInverse);
      eye.uCamWorld.value.copy(camera.matrixWorld);
      eye.uCamPos.value.setFromMatrixPosition(camera.matrixWorld);
      around.uniforms.uGround.value.x = ground.floor.x;
      w.uLampSlot.value.forEach((map, slot) => map >= 0 && mapHoods.value[map].copy(lampHoods[slot]));
      face.uniforms.tWay.value = scene;
      face.draw(renderer, facing);
      around.draw(renderer, open);
      settle(renderer, open, open2);
      lights.draw(renderer, lit);
      settle(renderer, lit, lit2);
      w.uFilmOpen.value = open2.texture;
      w.uFilmLit.value = lit2.texture;
    },
    dispose() {
      for (const p of passes) p.dispose();
      for (const t of [facing, open, open2, lit, lit2]) t.dispose();
    },
  };
}
