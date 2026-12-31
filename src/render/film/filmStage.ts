/**
 * The stage a film is played on (2026-12-25; data/film.ts): each of its sets in a scene of its own, drawn through the game's own
 * pipeline, with its shadows, its flames, its light in the air, its bloom and its grade. The world's numbers (the shared uniforms and
 * the post pass's) are kept while a film plays and given back after it, so the world comes out as it went in. Render only.
 */

import * as THREE from 'three';
import { clockAt, lensOf, shotAt, type Film, type FilmJoin, type FilmScene, type SetId, type V3 } from '../../data/film';
import { FILM_DETAIL, FILM_SHADOWS } from '../../data/filmStock';
import { RENDER } from '../../data/tuning';
import { allEffectsOn, computeFx } from '../fx';
import { createLampShadows, type LampShadows } from '../lampShadows';
import { loadCreatureModels } from '../models/modelLoad';
import { createMoonShadow, type MoonShadow } from '../moonShadow';
import type { Pipeline } from '../pipeline';
import { updatePostUniforms } from '../postPass';
import { castSilhouettes } from '../silhouetteCasters';
import { updateWorldUniforms, worldUniforms } from '../worldMaterial';
import { finePictures } from './fine';
import { bringHands } from './handModel';
import { laidAt } from './clothTrack';
import { bringLaid } from './laid';
import { createFilmAround } from './filmAround';
import { createFilmFinish } from './filmFinish';
import { createFilmGround } from './filmGround';
import { createFilmLamps, filmFx } from './filmLight';
import { momentOf, type FilmSet } from './filmSet';
import { cleanSlate } from './filmSlate';
import { bringMoves } from './moves';
import { bringProps, type PropName } from './propModel';
import { letGo } from './setKit';
import { forgetBodies } from './bodies';

/** How each set is built, and what is waited for before it is (propModel.ts). */
export type SetMakers = Readonly<Partial<Record<SetId, { make(): FilmSet; things?: readonly PropName[]; bodies?: readonly string[] }>>>; // (`bodies`: the game's creatures who are in it)

/** The scene another comes in over, as it is by then: `k` of the way, by `join`. `still`: as it was last drawn, where drawing both is too much for a machine. */
export interface Ending {
  scene: FilmScene;
  t: number;
  k: number;
  join: FilmJoin;
  still?: boolean;
}

export interface FilmStage {
  /** Builds the sets of a film, a set to a frame, and readies what draws them. */
  prepare(film: Film, made?: (share: number) => Promise<void>): Promise<void>;
  /** Draws a scene as it is `t` seconds in. `unrest`: the share of the hand's sway in the lens; `ending`: the one it comes in over. */
  draw(scene: FilmScene, t: number, unrest?: number, ending?: Ending | null): void;
  /** Is drawn with that share of its lines from here on. */
  finely(share: number): void;
  /** The world's own picture again. */
  end(): void;
}

const PLAIN: Readonly<Record<string, readonly number[]>> = { // the post pass with none of the world's mist, hurt or gaze in it
  uFog: [0, 1, 0, 0], uFogAir: [0, 1, 0, 0], uShaft: [0, 0, 1, 0], uLanternShaft: [0, 0, 0, 0], uBank: [0, 1, 1, 1 / 60], uHurt: [0, 0, 0, 0], uFaint: [0, 0], uGaze: [0, 0, 0, 0], uFogDrift: [0, 0, 0],
};

/** Where what stands about the thing looked at is seen from: a step before it, on the way to the lens. */
function beforeIt({ eye, at }: { eye: V3; at: V3 }): V3 {
  const far = Math.hypot(...eye.map((x, i) => at[i] - x));
  const step = Math.min(0.45, far * 0.4) / Math.max(1e-3, far);
  return at.map((x, i) => x + (eye[i] - x) * step) as unknown as V3;
}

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
  /** What is kept from frame to frame of a scene that is on: two, since one may come in over another. */
  const views = [0, 1].map(() => ({ around: createFilmAround(), scene: '', cut: '', at: 0, used: 0 }));
  let frames = 0;
  const finish = createFilmFinish(ground);
  const sets = new Map<SetId, { set: FilmSet; scene: THREE.Scene }>();
  const enabled = allEffectsOn();
  enabled.warp = enabled.displace = enabled.lens = enabled.dread = enabled.snap = enabled.affine = enabled.quantize = false; // (its own few colours in their full tones: the world's palette is a realm's, and no film is in one)
  const fx = computeFx({ sanity: 100, cap: 0, anomalyProximity: 0, enabled });
  const focus = new THREE.Vector3();
  const glow = new THREE.Vector3(0, -100, 0);
  let restore: (() => void) | null = null;
  let cast: { sun: MoonShadow; lamps: LampShadows } | null = null;
  let bloom = 1;
  let kept = ''; // the scene whose picture lies ready under the next

  const setOf = (id: SetId): { set: FilmSet; scene: THREE.Scene } => {
    let s = sets.get(id);
    if (!s) {
      const maker = makers[id];
      if (!maker) throw new Error(`no film set ${id}`);
      const set = maker.make();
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

  const paint = (scene: FilmScene, t: number, unrest: number, alone: boolean): void => {
    const time = clockAt(t);
    const { index } = shotAt(scene, t);
    const { set, scene: root } = setOf(scene.shots[index].set ?? scene.set);
    const cut = `${scene.id}:${index}`;
    const view = views.find((v) => v.scene === scene.id) ?? views.reduce((a, b) => (b.used < a.used ? b : a));
    const fresh = cut !== view.cut || time < view.at || time - view.at > 0.5; // (a cut, or somewhere else in the film)
    const dt = fresh || !alone ? 1 : Math.min(0.1, time - view.at); // (the shadows are there at once then)
    [view.scene, view.cut, view.at, view.used] = [scene.id, cut, time, ++frames];
    set.tick(momentOf(scene, t, dt, index));
    set.cast?.dress(time, !set.windy, laidAt(scene.id, t));
    const lens = lensOf(scene, t, unrest);
    camera.position.set(...lens.eye);
    camera.up.set(Math.sin((lens.roll * Math.PI) / 180), Math.cos((lens.roll * Math.PI) / 180), 0);
    camera.lookAt(...lens.at);
    camera.fov = lens.fov;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    for (const m of [lamps.flames.mesh, lamps.halos.mesh]) if (m.parent !== root) root.add(m);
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
    if (printed) worldUniforms.uGradeShare.value = 0; // (the print lays its inks over all light alike: nothing is written proof against them)
    finish.set(lens, set.light, time, pipeline.post.uniforms.uGamma.value);
    finish.first = (_camera, renderer, width, height) => {
      lamps.halos.mesh.visible = false; // (softened by what the picture has before them, and by nothing else)
      for (const pane of set.panes ?? []) pane.draw(renderer, root, camera, width, height, ground);
      lamps.halos.mesh.visible = true;
    };
    ground.draw(pipeline.renderer, root, ...floorSeen(lens, set.floor ?? 0));
    lamps.halos.mesh.visible = false;
    view.around.draw(pipeline.renderer, root, beforeIt(lens), fresh);
    lamps.halos.mesh.visible = true;
    pipeline.render(root, camera, focus, Math.max(...set.light.sun.tone) > 0.001);
  };

  const stage: FilmStage = {
    async prepare(film, made = () => Promise.resolve()) {
      const ids = [...new Set(film.scenes.flatMap((s) => [s.set, ...s.shots.map((shot) => shot.set ?? s.set)]))];
      await Promise.all([bringHands(), bringMoves(), bringLaid(film.scenes.map((s) => s.id)), bringProps(ids.flatMap((id) => makers[id]?.things ?? [])), loadCreatureModels(ids.flatMap((id) => makers[id]?.bodies ?? []))]); // (whoever stands in a set is built with hands, and it with its things)
      for (const [i, id] of ids.entries()) {
        const { set, scene } = setOf(id);
        for (const s of film.scenes) { // whoever any of its shots asks for is made now, and not on their cue
          let t = 0;
          for (const [shot, { dur, set: its }] of s.shots.entries()) {
            if ((its ?? s.set) === id) set.tick(momentOf(s, t, 0, shot));
            t += dur;
          }
        }
        await pipeline.prepare(scene, camera);
        if (!i) await pipeline.prepare(finish.passes, camera);
        await made((i + 1) / ids.length);
      }
      await finePictures();
    },
    draw(scene, t, unrest = 1, ending = null) {
      begin();
      if (ending && !(ending.still && kept === ending.scene.id)) {
        finish.lay('kept');
        paint(ending.scene, ending.t, unrest, false);
        kept = ending.scene.id;
      }
      finish.lay(ending && { join: ending.join, k: ending.k });
      if (!ending) kept = '';
      paint(scene, t, unrest, !ending);
    },
    finely: pipeline.finely,
    end() {
      restore?.();
      restore = null;
      for (const v of views) [v.scene, v.cut] = ['', ''];
      for (const { set, scene } of sets.values()) {
        letGo(scene);
        set.dispose();
      }
      sets.clear();
      forgetBodies();
      finish.dispose();
      ground.dispose();
      for (const v of views) v.around.dispose();
    },
  };
  return stage;
}
