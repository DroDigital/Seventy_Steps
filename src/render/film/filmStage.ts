/**
 * The stage a film is played on (2026-12-25; data/film.ts): each of its sets in a scene of its own, drawn into a picture of the film's own (filmPicture.ts), with its shadows (filmMaps.ts), its
 * flames, its light in the air and its grade (filmFinish.ts), which the pipeline shows in place of the world's. The world's shaders draw it: the numbers they share are kept while a film plays and
 * given back after it, so the world comes out as it went in. Render only.
 */

import * as THREE from 'three';
import { clockAt, lensOf, shotAt, swellAt, type Film, type FilmJoin, type FilmScene, type SetId, type V3 } from '../../data/film';
import { FILM_SHADOWS } from '../../data/filmStock';
import { RENDER } from '../../data/tuning';
import { allEffectsOn, computeFx } from '../fx';
import { loadLanternModel } from '../lanternModel';
import { loadCreatureModels } from '../models/modelLoad';
import type { Pipeline } from '../pipeline';
import { updateWorldUniforms, worldUniforms } from '../worldMaterial';
import { finePictures, releasePictures } from './fine';
import { bringHands } from './handModel';
import { laidAt } from './clothTrack';
import { bringLaid } from './laid';
import { createFilmAround } from './filmAround';
import { createFilmFinish } from './filmFinish';
import { createFilmGround } from './filmGround';
import { createFilmLamps, filmFx } from './filmLight';
import { createFilmMaps } from './filmMaps';
import { createFilmPicture } from './filmPicture';
import { momentOf, type FilmSet } from './filmSet';
import { cleanSlate } from './filmSlate';
import { bringMoves } from './moves';
import { bringProps, type PropName } from './propModel';
import { bringBodies } from './ownBodies';
import { bringTones } from './tones';
import { letGo } from './setKit';
import { forgetBodies } from './bodies';

/** How each set is built, and what is waited for before it is (propModel.ts). */
export type SetMakers = Readonly<Partial<Record<SetId, { make(): FilmSet; things?: readonly PropName[]; bodies?: readonly string[]; lantern?: boolean }>>>; // (`bodies`: the game's creatures who are in it; `lantern`: the investigator's own stands there)

/** The scene another comes in over, as it is by then: `k` of the way, by `join`. `still`: as it was last drawn, where drawing both is too much for a machine. */
export interface Ending {
  scene: FilmScene;
  t: number;
  k: number;
  join: FilmJoin;
  still?: boolean;
}

/** The files a film is made of are sent for, each once (those of a set's stuffs with the set itself: fine.ts). Asked for ahead, they are not waited for when it is made. */
export function bringFilm(film: Film, makers: SetMakers): Promise<unknown> {
  const ids = setsOf(film);
  return Promise.all([
    bringBodies(), bringHands(), bringMoves(), bringTones(), bringLaid(film.scenes.map((s) => s.id)), // (whoever stands in a set is built with hands, and it with its things)
    bringProps(ids.flatMap((id) => makers[id]?.things ?? [])),
    ids.some((id) => makers[id]?.lantern) ? loadLanternModel() : null,
    loadCreatureModels(ids.flatMap((id) => makers[id]?.bodies ?? [])),
  ]);
}
const setsOf = (film: Film): SetId[] => [...new Set(film.scenes.flatMap((s) => [s.set, ...s.shots.map((shot) => shot.set ?? s.set)]))];

export interface FilmStage {
  /** Builds the sets of a film, a set to a frame, and readies what draws them. */
  prepare(film: Film, made?: (share: number) => Promise<void>): Promise<void>;
  /** Draws a scene as it is `t` seconds in. `unrest`: the share of the hand's sway in the lens; `ending`: the one it comes in over. */
  draw(scene: FilmScene, t: number, unrest?: number, ending?: Ending | null): void;
  /** Where the light of the set that was drawn last is in its picture (shares of it, from its top left), if it has one of that kind (filmSet.ts `beacon`). */
  beacon(): [x: number, y: number] | null;
  /** Is drawn with that share of its lines from here on. */
  finely(share: number): void;
  /** The world's own picture again. */
  end(): void;
}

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

export function createFilmStage(pipeline: Pipeline, makers: SetMakers): FilmStage {
  const camera = new THREE.PerspectiveCamera(40, RENDER.width / RENDER.height, 0.04, 220);
  const { renderer } = pipeline;
  const lamps = createFilmLamps();
  const ground = createFilmGround();
  /** What is kept from frame to frame of a scene that is on: two, since one may come in over another. */
  const views = [0, 1].map(() => ({ around: createFilmAround(), scene: '', cut: '', at: 0, used: 0 }));
  let frames = 0;
  const finish = createFilmFinish(ground);
  const picture = createFilmPicture(pipeline, finish);
  const maps = createFilmMaps();
  const sets = new Map<SetId, { set: FilmSet; scene: THREE.Scene }>();
  const enabled = allEffectsOn();
  enabled.warp = enabled.displace = enabled.lens = enabled.dread = enabled.snap = enabled.affine = enabled.quantize = false;
  const fx = computeFx({ sanity: 100, cap: 0, anomalyProximity: 0, enabled });
  const focus = new THREE.Vector3();
  const glow = new THREE.Vector3(0, -100, 0);
  const toSun = new THREE.Vector3();
  const beam = new THREE.Vector3();
  const spot = new THREE.Vector3();
  let restore: (() => void) | null = null;
  let kept = ''; // the scene whose picture lies ready under the next...
  let pane: number[] | undefined; // ...and where in it the corners of what the lens goes through stand
  let drawn: FilmSet | null = null;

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

  /** Where a place in a set stands in the picture last drawn, 0..1 from its lower left. */
  const seenAt = (place: V3): [number, number] => {
    const { x, y } = spot.set(...place).project(camera);
    return [0.5 + 0.5 * x, 0.5 + 0.5 * y];
  };

  const begin = (): void => {
    if (restore) return;
    const world = cleanSlate();
    pipeline.instead(finish.target);
    restore = () => {
      world();
      pipeline.instead(null);
    };
  };

  /** Where what lies that way from the lens is in the picture, shares of it from its lower left. */
  const inPicture = (way: V3): [x: number, y: number] => {
    const { x, y } = beam.set(...way).multiplyScalar(100).add(camera.position).project(camera);
    return [0.5 + 0.5 * x, 0.5 + 0.5 * y];
  };

  const paint = (scene: FilmScene, t: number, unrest: number, alone: boolean): void => {
    const time = clockAt(t);
    const { index } = shotAt(scene, t);
    const { set, scene: root } = setOf(scene.shots[index].set ?? scene.set);
    drawn = set;
    const cut = `${scene.id}:${index}`;
    const view = views.find((v) => v.scene === scene.id) ?? views.reduce((a, b) => (b.used < a.used ? b : a));
    const fresh = cut !== view.cut || time < view.at || time - view.at > 0.5; // (a cut, or somewhere else in the film)
    const dt = fresh || !alone ? 1 : Math.min(0.1, time - view.at); // (what eases is there at once then)
    [view.scene, view.cut, view.at, view.used] = [scene.id, cut, time, ++frames];
    set.tick(momentOf(scene, t, dt, index));
    const lens = lensOf(scene, t, unrest);
    set.cast?.dress(time, !set.windy, laidAt(scene.id, t), lens);
    camera.position.set(...lens.eye);
    camera.up.set(Math.sin((lens.roll * Math.PI) / 180), Math.cos((lens.roll * Math.PI) / 180), 0);
    camera.lookAt(...lens.at);
    camera.fov = lens.fov;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    for (const m of [lamps.flames.mesh, lamps.halos.mesh]) if (m.parent !== root) root.add(m);
    focus.set(...lens.at);
    updateWorldUniforms(filmFx(fx, set.light), time, camera.position, glow, pipeline.size);
    worldUniforms.uNearRelief.value.w = 0;
    worldUniforms.uWind.value = 0.4;
    const casters = lamps.apply(set.light, time, camera);
    const { sun } = set.light;
    toSun.set(...sun.to).normalize();
    const shines = Math.max(...sun.tone) > 0.001 && toSun.y > FILM_SHADOWS.sun.low;
    worldUniforms.uShadow.value.x = shines ? 1 : 0; // (that what stands before it takes its light: shaders/world.ts)
    finish.set(lens, set.light, time, pipeline.post.uniforms.uGamma.value);
    finish.swell(scene.swell ? inPicture(scene.swell.to) : [0.5, 0.5], swellAt(scene, t));
    lamps.halos.mesh.visible = false; // (softened by what the picture has before them, and by nothing else)
    ground.draw(renderer, root, ...floorSeen(lens, set.floor ?? 0));
    view.around.draw(renderer, root, beforeIt(lens), fresh);
    picture.draw(root, camera, (width, height) => {
      const cast = (): void => maps.draw(renderer, root, casters, shines ? toSun : null, focus);
      cast();
      for (const pane of set.panes ?? []) pane.draw(renderer, root, camera, width, height, ground, cast);
      lamps.halos.mesh.visible = true;
    });
  };

  const stage: FilmStage = {
    async prepare(film, made = () => Promise.resolve()) {
      const ids = setsOf(film);
      await bringFilm(film, makers);
      await made(0); // (or nobody waits for it any more)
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
        if (!i) for (const what of [finish.passes, maps.ahead]) await pipeline.prepare(what, camera);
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
        pane = ending.join.through?.flatMap(seenAt);
      }
      finish.through(ending ? pane : undefined);
      finish.lay(ending && { join: ending.join, k: ending.k });
      if (!ending) kept = '';
      paint(scene, t, unrest, !ending);
      pipeline.again();
    },
    beacon() {
      if (!drawn?.beacon) return null;
      const [x, y] = inPicture(drawn.beacon);
      return [x, 1 - y];
    },
    finely: picture.finely,
    end() {
      restore?.();
      restore = drawn = null;
      for (const v of views) [v.scene, v.cut] = ['', ''];
      for (const { set, scene } of sets.values()) {
        letGo(scene);
        set.dispose();
      }
      sets.clear();
      forgetBodies();
      for (const p of [picture, finish, maps, ground]) p.dispose();
      for (const v of views) v.around.dispose();
      releasePictures(); // (three hundred megabytes of a graphics card's that the world has a use for)
    },
  };
  return stage;
}
