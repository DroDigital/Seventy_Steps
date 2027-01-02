/**
 * What a film is drawn into (2026-12-25; a picture of its own since 2026-12-31: it was lent the world's, which had to be made over for it and back): as fine as the screen and the machine allow,
 * its edges smoothed, where the world's is coarse by choice. A scene is drawn into it twice: its depth alone, from which it is found what light reaches every pixel (`Finish.before`:
 * filmShades.ts), and then lit by that; the glow about its lights is laid over it softly, and then it is finished (filmFinish.ts). Render only.
 */

import * as THREE from 'three';
import { FILM_DETAIL } from '../../data/filmStock';
import { RENDER } from '../../data/tuning';
import { halosIn } from '../halos';
import { worldPicture, type Pipeline } from '../pipeline';
import { createSoftDepth, drawSoft, softenedIn } from '../softParticles';
import { worldUniforms } from '../worldMaterial';

/** A scene as it has been drawn. */
export interface Drawn {
  scene: THREE.Texture;
  depth: THREE.Texture;
  width: number;
  height: number;
}

/** What makes the picture that is shown of it. */
export interface Finish {
  readonly target: THREE.WebGLRenderTarget;
  /** Told the scene's depth, and for a picture which way everything faces, before it is lit (shaders/filmLook.ts). */
  before(from: Drawn, camera: THREE.Camera, renderer: THREE.WebGLRenderer): void;
  /** Made from the scene as it was lit. */
  finish(from: Drawn, camera: THREE.Camera, renderer: THREE.WebGLRenderer): void;
}

export interface FilmPicture {
  /** Draws a scene and has it finished; `first` draws what must be there before it is: its lights' shadows, and what its glass has in it, for a picture `width` by `height`. */
  draw(scene: THREE.Scene, camera: THREE.PerspectiveCamera, first: (width: number, height: number) => void): void;
  /** Is drawn with that share of its lines from here on (ui/filmEase.ts). */
  finely(share: number): void;
  dispose(): void;
}

export function createFilmPicture(pipeline: Pipeline, finish: Finish): FilmPicture {
  const { renderer } = pipeline;
  const target = worldPicture(renderer, RENDER.width, RENDER.height);
  if (target.texture.type === THREE.HalfFloatType) target.samples = Math.min(FILM_DETAIL.edges, renderer.capabilities.maxSamples);
  const soft = createSoftDepth(target.depthTexture!, target.width, target.height);
  let eased = 1;

  /** As many lines as so many times the player's own scale, the screen and the most there may be allow: never fewer than the world's picture has. */
  const fit = (): void => {
    const most = Math.min(FILM_DETAIL.lines, pipeline.canvas.y) / RENDER.height;
    const own = pipeline.scale;
    const fine = own ? Math.max(own, eased * Math.min(own * FILM_DETAIL.times, most)) : eased * most;
    const [w, h] = [Math.round(RENDER.width * fine), Math.round(RENDER.height * fine)];
    if (target.width === w && target.height === h) return;
    target.setSize(w, h);
    soft.setSize(w, h);
  };
  const drawn = (): Drawn => ({ scene: target.texture, depth: target.depthTexture!, width: target.width, height: target.height });

  return {
    draw(scene, camera, first) {
      fit();
      renderer.info.reset();
      const { uDepthOnly } = worldUniforms;
      const [moves, clears] = [scene.matrixWorldAutoUpdate, renderer.autoClearDepth];
      scene.updateMatrixWorld();
      scene.matrixWorldAutoUpdate = false; // (every pass sees the same pose, and none reckons it again)
      camera.updateMatrixWorld();
      try {
        first(target.width, target.height);
        drawSoft(renderer, target, soft, [...halosIn(scene), ...softenedIn(scene)], camera, () => {
          uDepthOnly.value = 1;
          renderer.setRenderTarget(target);
          renderer.render(scene, camera);
          uDepthOnly.value = 0;
          finish.before(drawn(), camera, renderer);
          renderer.setRenderTarget(target);
          renderer.autoClearDepth = false; // (what is nearest is lit, and no more)
          renderer.render(scene, camera);
          renderer.autoClearDepth = clears;
        });
      } finally {
        scene.matrixWorldAutoUpdate = moves;
        renderer.autoClearDepth = clears;
        uDepthOnly.value = 0;
      }
      finish.finish(drawn(), camera, renderer);
    },
    finely(share) {
      eased = share;
    },
    dispose() {
      target.depthTexture?.dispose();
      target.dispose();
      soft.dispose();
    },
  };
}
