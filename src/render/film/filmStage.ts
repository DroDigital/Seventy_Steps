/**
 * The stage a film is played on (2026-12-25; data/film.ts): each of its sets in a scene of its own, drawn through the game's own
 * pipeline, with its shadows, its flames, its light in the air, its bloom and its grade. The world's numbers (the shared uniforms and
 * the post pass's) are kept while a film plays and given back after it, so the world comes out as it went in. Render only.
 */

import * as THREE from 'three';
import { lensOf, markAt, shotAt, type Film, type FilmScene, type SetId } from '../../data/film';
import { FILM_DETAIL, FILM_LIGHTING, FILM_SHADOWS } from '../../data/filmStock';
import { RENDER } from '../../data/tuning';
import { allEffectsOn, computeFx } from '../fx';
import { createLampShadows, type LampShadows } from '../lampShadows';
import { createMoonShadow, type MoonShadow } from '../moonShadow';
import type { Pipeline } from '../pipeline';
import { updatePostUniforms } from '../postPass';
import { castSilhouettes } from '../silhouetteCasters';
import { updateWorldUniforms, worldUniforms } from '../worldMaterial';
import { finePictures } from './fine';
import { bringHands } from './handModel';
import { createFilmFinish } from './filmFinish';
import { createFilmGround } from './filmGround';
import { createFilmLamps, filmFx } from './filmLight';
import type { FilmSet } from './filmSet';
import { cleanSlate } from './filmSlate';
import { letGo } from './setKit';

export type SetMakers = Readonly<Partial<Record<SetId, () => FilmSet>>>;

export interface FilmStage {
  /** Builds the sets of a film, a set to a frame, and readies what draws them. */
  prepare(film: Film, made?: (share: number) => Promise<void>): Promise<void>;
  /** Draws a scene as it is `t` seconds in. `time`: a clock that runs on through the film; `unrest`: the share of the hand's sway in the lens. */
  draw(scene: FilmScene, t: number, time: number, unrest?: number): void;
  /** The world's own picture again. */
  end(): void;
}

const PLAIN: Readonly<Record<string, readonly number[]>> = { // the post pass with none of the world's mist, hurt or gaze in it
  uFog: [0, 1, 0, 0], uFogAir: [0, 1, 0, 0], uShaft: [0, 0, 1, 0], uLanternShaft: [0, 0, 0, 0], uBank: [0, 1, 1, 1 / 60], uHurt: [0, 0, 0, 0], uFaint: [0, 0], uGaze: [0, 0, 0, 0], uWetMirror: FILM_LIGHTING.mirror, uAo: FILM_LIGHTING.ao, uGi: FILM_LIGHTING.gi, uFogDrift: [0, 0, 0],
};

/** The point of a floor `y` high the lens is over most of: ahead of it, half as far again as what it looks at, but no further than the half of what is looked at from under. */
function floorSeen({ eye, at }: { eye: readonly number[]; at: readonly number[] }, y: number): [x: number, y: number, z: number] {
  const [x, z] = [at[0] - eye[0], at[2] - eye[2]];
  const far = Math.min(3.6, Math.hypot(x, z) * 1.1) / Math.max(1e-3, Math.hypot(x, z));
  return [eye[0] + x * far, y, eye[2] + z * far];
}

export function createFilmStage(pipeline: Pipeline, makers: SetMakers, printed = true): FilmStage {
  const camera = new THREE.PerspectiveCamera(40, RENDER.width / RENDER.height, 0.04, 220);
  const lamps = createFilmLamps();
  const ground = createFilmGround();
  const finish = createFilmFinish(ground);
  const sets = new Map<SetId, { set: FilmSet; scene: THREE.Scene }>();
  const enabled = allEffectsOn();
  enabled.warp = enabled.displace = enabled.lens = enabled.dread = enabled.snap = enabled.affine = enabled.quantize = false; // (its own few colours in their full tones: the world's palette is a realm's, and no film is in one)
  const fx = computeFx({ sanity: 100, cap: 0, anomalyProximity: 0, enabled });
  const focus = new THREE.Vector3();
  const glow = new THREE.Vector3(0, -100, 0);
  let restore: (() => void) | null = null;
  let cast: { sun: MoonShadow; lamps: LampShadows } | null = null;
  let [bloom, last, lastAt] = [1, '', 0];

  const setOf = (id: SetId): { set: FilmSet; scene: THREE.Scene } => {
    let s = sets.get(id);
    if (!s) {
      const make = makers[id];
      if (!make) throw new Error(`no film set ${id}`);
      const set = make();
      const scene = new THREE.Scene();
      scene.add(set.root);
      sets.set(id, (s = { set, scene }));
    }
    return s;
  };

  const begin = (): void => {
    if (restore) return;
    const world = cleanSlate(pipeline.post);
    cast = { sun: createMoonShadow(FILM_SHADOWS.sun), lamps: createLampShadows(FILM_SHADOWS.lamps) }; // (made once the slate is clean: they lay their maps in the same numbers)
    const back = pipeline.alone(printed ? finish : undefined, cast, FILM_DETAIL);
    const seen = castSilhouettes.scene.visible;
    castSilhouettes.scene.visible = false; // (the world's creatures cast into no film)
    bloom = pipeline.post.uniforms.uBloom.value.x;
    restore = () => {
      world();
      back();
      castSilhouettes.scene.visible = seen;
      cast?.sun.dispose();
      cast?.lamps.dispose();
      cast = null;
    };
  };

  const stage: FilmStage = {
    async prepare(film, made = () => Promise.resolve()) {
      await bringHands(); // (whoever stands in a set is built with hands)
      const ids = [...new Set(film.scenes.flatMap((s) => [s.set, ...s.shots.map((shot) => shot.set ?? s.set)]))];
      for (const [i, id] of ids.entries()) {
        const { set, scene } = setOf(id);
        for (const s of film.scenes) { // whoever any of its shots asks for is made now, and not on their cue
          let t = 0;
          for (const [shot, { dur, set: its }] of s.shots.entries()) {
            if ((its ?? s.set) === id) set.tick({ scene: s, t, time: t, dt: 0, shot, k: (mark) => markAt(s, mark, t) });
            t += dur;
          }
        }
        await pipeline.prepare(scene, camera);
        if (!i) await pipeline.prepare(finish.scene, camera);
        await made((i + 1) / ids.length);
      }
      await finePictures();
    },
    draw(scene, t, time, unrest = 1) {
      begin();
      const { index } = shotAt(scene, t);
      const { set, scene: root } = setOf(scene.shots[index].set ?? scene.set);
      const cut = `${scene.id}:${index}`;
      const dt = cut === last ? Math.min(0.1, Math.max(0, time - lastAt)) : 1; // (a cut: the shadows are there at once)
      [last, lastAt] = [cut, time];
      set.tick({ scene, t, time, dt, shot: index, k: (mark) => markAt(scene, mark, t) });
      set.cast?.dress(time, !set.windy);
      const lens = lensOf(scene, t, unrest);
      camera.position.set(...lens.eye);
      camera.up.set(Math.sin((lens.roll * Math.PI) / 180), Math.cos((lens.roll * Math.PI) / 180), 0);
      camera.lookAt(...lens.at);
      camera.fov = lens.fov;
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      for (const m of [lamps.flames.mesh, lamps.halos.mesh, lamps.shafts.mesh]) if (m.parent !== root) root.add(m);
      const look = filmFx(fx, set.light);
      focus.set(...lens.at);
      updateWorldUniforms(look, time, camera.position, glow, pipeline.size);
      worldUniforms.uNearRelief.value.w = 0;
      worldUniforms.uWind.value = 0.4;
      const p = pipeline.post.uniforms;
      for (const [name, value] of Object.entries(PLAIN)) (p as unknown as Record<string, { value: { fromArray(a: readonly number[]): unknown } }>)[name].value.fromArray(value);
      p.uFade.value = p.uCrust.value = p.uWakeCount.value = p.uBlur.value = 0;
      cast!.lamps.enabled = true;
      cast!.lamps.update(lamps.apply(set.light, time, camera, pipeline.post, bloom), dt);
      updatePostUniforms(pipeline.post, look, time, pipeline.size);
      finish.set(lens, time);
      ground.draw(pipeline.renderer, root, ...floorSeen(lens, set.floor ?? 0));
      pipeline.render(root, camera, focus, Math.max(...set.light.sun.tone) > 0.001);
    },
    end() {
      restore?.();
      restore = null;
      last = '';
      for (const { set, scene } of sets.values()) {
        letGo(scene);
        set.dispose();
      }
      sets.clear();
      finish.dispose();
      ground.dispose();
    },
  };
  return stage;
}
