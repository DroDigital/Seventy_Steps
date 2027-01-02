/**
 * A petrifying gaze, laid each frame (2026-12-22, asked: "make the gaze effect look way better"; data/stoneGaze.ts has the numbers,
 * shaders/stoneGaze.ts draws it). It reads the rule and changes nothing of it (systems/reality.ts `petrify`): where he looks from, what
 * stands in his way (each solid thing a wedge of shade, by its two edges as he sees them), whether he sees the investigator now, how far
 * to stone they are. His look trails them a little, and searches about the stone they went behind; a gaze he bends on them (a move whose
 * effect is `gaze`) lifts its three beams with his lids. Turned wholly to stone, the plates shut over the picture and open again on what
 * is left: the investigator, crouched, their hands before their face, as the mummy of the tale was found (`STONE`, read by actorViews.ts).
 * Render only.
 */

import * as THREE from 'three';
import type { Entity } from '../core/ecs';
import type { V3 } from '../core/geom';
import { REALITY } from '../data/tuning';
import { STONE_GAZE } from '../data/stoneGaze';
import { moveDef } from '../systems/actions';
import { engagedFights } from '../systems/bossFight';
import type { Fight, Game } from '../systems/components';
import { playerEye } from '../systems/lockOn';
import { hooksOf } from '../systems/reality';
import { colliderBounds, raycast } from '../world/colliders';
import { BEARINGS, layRound, openTo, shadeOf, writeRound, type Shade } from './gazeRound';
import type { Particles } from './particles';
import type { PostPass } from './postPass';

/** The investigator's own stone, for whoever draws them: how far up them it has come (0..1), and how far they are set in their last posture. */
export const STONE = { body: 0, fixed: 0 };

/** Metres over his ground: a thing lower than `low` hides nothing of a person, one that begins over `high` is looked under, one as tall as `whole` hides all of them. */
const HIDES = { low: 0.9, high: 2.4, whole: 3 };
const smooth = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const between = ([a, b]: readonly [number, number], t: number): number => a + (b - a) * t;

/** What stands about `eye` that can hide a person from it, as wedges of shade. */
export function shadesAbout(g: Game, eye: V3, ground: number): Shade[] {
  const r = STONE_GAZE.light.reach[1];
  const near = [...g.world.colliders, ...(g.world.near?.(eye.x - r, eye.z - r, eye.x + r, eye.z + r) ?? [])];
  const found: Shade[] = [];
  for (const c of near) {
    if (g.world.off.has(c) || c.fall || c.edge) continue;
    const [foot, top] = c.kind === 'box' ? [c.min.y, c.max.y] : [c.y0, c.y1];
    if (top < ground + HIDES.low || foot > ground + HIDES.high) continue;
    const { x0, z0, x1, z1 } = colliderBounds(c);
    if (Math.hypot(Math.max(x0 - eye.x, 0, eye.x - x1), Math.max(z0 - eye.z, 0, eye.z - z1)) > r) continue;
    const shade = shadeOf(eye, c);
    if (shade) found.push(shade);
  }
  return found;
}

/** How the plates of stone stand over the picture `t` seconds after the investigator is stone, from `from`: they shut, hold, and open on what is left. */
export function crustAfter(t: number, from: number): number {
  const { shut, hold, open } = STONE_GAZE.crust.seconds;
  if (t < shut) return from + (1.06 - from) * smooth(0, shut, t);
  return 1.06 + (STONE_GAZE.crust.left - 1.06) * smooth(shut + hold, shut + hold + open, t);
}

/** How far eye `i` of three (left, right, middle) stands open to a gaze at `frame` of its move, whose look is on the investigator over `window`. */
export function lidOf(frame: number, window: readonly [number, number], i: number): number {
  const { lift, height, fall } = STONE_GAZE.beams;
  const at = window[0] - height[0] + lift[0] + i * 5; // (the lids lift as his clip lifts them: tools/creatures/creatures/ghatanothoa_blows.py)
  const up = smooth(at, at + (lift[1] - lift[0]) * 0.7, frame) * 0.5 + smooth(window[0] - 6, window[0] + 8, frame) * 0.5;
  return up * (1 - smooth(window[1] - 4, window[1] + fall, frame));
}

/** Whether what creature `id` looks on turns to stone, now. */
export function petrifies(g: Game, id: Entity): boolean {
  const f = g.ecs.c.fight.get(id);
  return !!f && hooksOf(f).includes('petrify_buildup');
}

export interface StoneGaze {
  /** Lays this frame's; `alpha` is how far between the simulation's steps, `time` render seconds. */
  update(post: PostPass, alpha: number, time: number): void;
}

/** `eyes`: where the creature's own eyes are now, if it is drawn as a body that has them (left, right, middle). */
export function createStoneGaze(g: Game, fx: Particles, eyes: (id: Entity) => readonly Readonly<V3>[] | undefined): StoneGaze {
  const { light, shafts, body, dust } = STONE_GAZE;
  const c = g.ecs.c;
  let last = -1;
  let on = 0; // how far his sight has come (it is not there all at once)
  let stone = 0; // how far to stone, as drawn: the rule's own, a little eased
  let was = 0; // and at the last frame, for what is shed
  let setAt: number | null = null; // when they were wholly stone, and how far the plates had come by then
  let setFrom = 0;
  let pending = false;
  let shades: Shade[] = [];
  const round = new Float32Array(BEARINGS * 2 * 4);
  let laidAt = -1;
  let hidden = 0; // seconds he has not seen them
  let owed = [0, 0];
  const eye = new THREE.Vector3();
  const laidFrom = new THREE.Vector3(1e9, 0, 0);
  const aim = new THREE.Vector3(0, 0, 1);
  const want = new THREE.Vector3();
  const lost = new THREE.Vector3(); // where he last saw them
  g.events.on('Petrified', () => void (pending = true));
  g.events.on('GazeBurst', ({ by }) => void (petrifies(g, by) && (owed[1] += dust.burst))); // his bent look breaks on them: the skin of stone it had begun cracks off
  g.events.on('Respawned', () => {
    [setAt, pending, stone, was, on] = [null, false, 0, 0, 0];
    [STONE.body, STONE.fixed] = [0, 0];
  });

  const seer = (): [Entity, Fight] | undefined => (g.cutscene ? undefined : (engagedFights(g).find(([id]) => petrifies(g, id) && !c.dead.has(id)) as [Entity, Fight] | undefined));

  /** What stands about him, laid again as he moves or as the hall changes. */
  function shade(post: PostPass, ground: number, time: number): void {
    if (laidFrom.distanceToSquared(eye) < 0.0025 && time - laidAt < 0.5 && time >= laidAt) return;
    [laidAt, shades] = [time, shadesAbout(g, eye, ground)];
    laidFrom.copy(eye);
    writeRound(post.uniforms.uGazeRound.value, layRound(shades, eye.y, ground + HIDES.whole, round));
  }

  /** The dust in his light about the investigator, and the flakes the stone lets go as it leaves them. */
  function shed(dt: number, at: V3, level: number): void {
    owed[0] += dt * dust.motes * on * (0.35 + 0.65 * level);
    for (; owed[0] >= 1; owed[0]--) {
      const p = { x: at.x + (Math.random() - 0.5) * 12, y: at.y + 0.2 + Math.random() * 4.2, z: at.z + (Math.random() - 0.5) * 12 };
      if (!openTo(eye, shades, p)) continue;
      fx.spawn({ ...p, vx: aim.x * 0.25 + (Math.random() - 0.5) * 0.2, vy: -0.08 - Math.random() * 0.16, vz: aim.z * 0.25 + (Math.random() - 0.5) * 0.2, life: 2 + Math.random() * 1.6, size: 0.025 + Math.random() * 0.035, color: STONE_GAZE.colour, glow: true, alpha: 0.35 + 0.4 * level, hold: 0.4, drift: 1 });
    }
    const [gone, come] = [Math.max(0, was - level), Math.max(0, level - was)];
    owed[1] += gone * dust.shed * 8 + come * dust.flakes * 4;
    const line = at.y + Math.min(1.75, level * body.top);
    for (; owed[1] >= 1; owed[1]--) {
      const turn = Math.random() * Math.PI * 2;
      const grey = 0.75 + Math.random() * 0.45;
      fx.spawn({ x: at.x + Math.sin(turn) * 0.24, y: line + (Math.random() - 0.5) * 0.22, z: at.z + Math.cos(turn) * 0.24, vx: Math.sin(turn) * (0.3 + Math.random() * 0.7), vy: 0.2 + Math.random() * 0.7, vz: Math.cos(turn) * (0.3 + Math.random() * 0.7), gravity: 6.5, life: 1.1 + Math.random() * 0.9, size: 0.03 + Math.random() * 0.055, color: [body.colour[0] * grey, body.colour[1] * grey, body.colour[2] * grey], shape: 'shard', floor: at.y + 0.02, bounce: 0.25, hold: 0.7, spin: (Math.random() - 0.5) * 9 });
    }
    was = level;
  }

  return {
    update(post, alpha, time) {
      const u = post.uniforms;
      const dt = last < 0 || time < last ? 0 : Math.min(0.1, time - last);
      last = time;
      if (pending) [setAt, setFrom, pending] = [time, Math.max(0.9, stone), false];
      const found = seer();
      on += ((found ? 1 : 0) - on) * (1 - Math.exp(-dt / (found ? 0.7 : 0.35)));
      const to = setAt !== null ? 1 : g.reality.petrify;
      stone += (to - stone) * (1 - Math.exp(-dt * 7));
      if (Math.abs(stone - to) < 0.0005) stone = to;
      STONE.body = stone;
      STONE.fixed = setAt === null ? 0 : smooth(0, 0.45, time - setAt);
      u.uCrust.value = setAt === null ? smooth(STONE_GAZE.crust.from - 0.05, STONE_GAZE.crust.from + 0.05, stone) * stone : crustAfter(time - setAt, setFrom);
      if (!found && on < 0.004) on = 0;
      if (on <= 0) {
        u.uGaze.value.set(0, 0, 0, 0);
        return;
      }
      const me = c.transform.get(g.player.id)!;
      const at = { x: me.prev.x + (me.pos.x - me.prev.x) * alpha, y: me.prev.y + (me.pos.y - me.prev.y) * alpha, z: me.prev.z + (me.pos.z - me.prev.z) * alpha };
      let stare = 0;
      if (found) {
        const [id] = found;
        const t = c.transform.get(id)!;
        eye.set(t.prev.x + (t.pos.x - t.prev.x) * alpha, t.prev.y + (t.pos.y - t.prev.y) * alpha + (c.body.get(id)?.aimHeight ?? 2), t.prev.z + (t.pos.z - t.prev.z) * alpha);
        shade(post, t.pos.y, time);
        const look = playerEye(g);
        const sees = Math.hypot(look.x - eye.x, look.z - eye.z) <= REALITY.petrifyRange && raycast(g.world, eye, look) >= 1;
        hidden = sees ? 0 : hidden + dt;
        if (sees) lost.set(look.x, look.y, look.z);
        want.copy(lost).sub(eye);
        const far = Math.max(1, want.length());
        want.divideScalar(far);
        if (!sees) want.applyAxisAngle(UP, light.search.swing * Math.min(1, hidden) * Math.sin((hidden * Math.PI * 2) / light.search.period)); // looking for them about what they went behind
        aim.lerp(want, dt === 0 ? 1 : 1 - Math.exp(-dt / light.turn)).normalize();
        const a = c.actor.get(id);
        const effect = a?.move ? moveDef(a)?.effect : undefined;
        const beams = u.uGazeBeam.value as THREE.Vector4[];
        const from = effect?.kind === 'gaze' ? (eyes(id) ?? about(eye, aim)) : [];
        const reach = effect?.kind === 'gaze' ? raycast(g.world, eye, { x: eye.x + aim.x * far, y: eye.y + aim.y * far, z: eye.z + aim.z * far }) : 1;
        beams.forEach((b, i) => {
          const lid = from[i] && effect ? lidOf(a!.frame + alpha, effect.window, i) * on : 0;
          stare = Math.max(stare, lid);
          if (from[i]) b.set(from[i].x, from[i].y, from[i].z, lid);
          else b.w = 0;
        });
        u.uGazeTo.value.set(eye.x + aim.x * far, eye.y + aim.y * far - 0.2, eye.z + aim.z * far, reach);
      } else for (const b of u.uGazeBeam.value as THREE.Vector4[]) b.w = 0;
      u.uGazeEye.value.copy(eye);
      u.uGazeAim.value.set(aim.x, aim.y, aim.z, 0);
      const crouch = c.actor.get(g.player.id)?.move === 'roll' ? 0.55 : 1;
      u.uGazeMan.value.set(at.x, at.y, at.z, 1.85 * crouch);
      u.uGaze.value.set(on * (between(light.gain, stone) + light.stare * stare), on * Math.min(1, between(light.pale, stone) + 0.15 * stare), on * (between(shafts.gain, stone) + shafts.stare * stare), stare);
      if (setAt === null) shed(dt, at, stone);
    },
  };
}

const UP = new THREE.Vector3(0, 1, 0);

/** Where three eyes stand on a body drawn as a picture: before it, the way it looks, the middle one a little over the others. */
function about(eye: V3, aim: V3): V3[] {
  const flat = Math.hypot(aim.x, aim.z) || 1;
  const [fx, fz] = [aim.x / flat, aim.z / flat];
  return [[1.7, -0.3], [-1.7, -0.3], [0, 0.5]].map(([side, up]) => ({ x: eye.x + fx * 5.2 + fz * side, y: eye.y + up, z: eye.z + fz * 5.2 - fx * side }));
}
