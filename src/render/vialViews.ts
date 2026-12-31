/**
 * The light, the sound and the coming of the Silver Vials (2026-12-28: they were "easily missed"). The body is lootVial.ts's, hung by lootPose.ts; this
 * lays on it what it is found by: a soft silver column seen from across a hall, a glow at its heart that beats with it, a pool on the floor, silver that
 * climbs about it, and a light of its own on the walls. A horror's vial (systems/keptVials.ts) is seen to come: silver runs in over the floor from where
 * the horror fell, a ring opens, the vial climbs out of it turning, and as its hoops swing out it rings. The coming is timed by the simulation's frames, so
 * it stands still while the game does. Taken, its light goes out slowly behind it. Render only.
 */
import * as THREE from 'three';
import type { Entity } from '../core/ecs';
import type { V3 } from '../core/geom';
import { SIM } from '../data/tuning';
import { VIAL_COMES, VIAL_DROP, VIAL_HANG, VIAL_LEVEL, VIAL_LIGHT, VIAL_RISE } from '../data/vialTuning';
import type { Game } from '../systems/components';
import type { GameAudio } from './audio/gameAudio';
import type { Figure } from './figures';
import { createHalos } from './halos';
import { hangAt, phaseAt } from './lootPose';
import { dripAt, heartbeat, riseAt, riseVial } from './lootVial';
import { kindle } from './looseFires';
import type { Particles } from './particles';

export interface VialViews {
  /** Each drawn frame, after the bodies are posed: `alpha`, how far the picture is from the last step to the next. */
  update(eye: V3, time: number, alpha: number): void;
}

interface View {
  at: V3;
  shown: number; // how much of its light is out, 0 to 1
  mote: number; // the frame its last mote rose
  shed: number; // seconds into its coming that the last of the silver ran in
  sang: boolean; // its sound has begun
  whole: boolean; // the ring of light as it is whole has been thrown
  drops: number; // drops already heard
  gone: number | null; // the render second it was taken
}

const OUT = 0.9; // seconds its light takes to go when it is taken
const clamp = (t: number): number => Math.min(1, Math.max(0, t));
const smooth = (t: number): number => clamp(t) ** 2 * (3 - 2 * clamp(t));

/** What of its light is seen from `d` metres: whole from afar, less from close by, where the vial itself is seen. */
export function easeAt(d: number): number {
  const { from, to, share } = VIAL_LIGHT.near;
  return share + (1 - share) * smooth((d - from) / (to - from));
}

export function createVialViews(scene: THREE.Scene, g: Game, o: { particles: Particles; audio: Pick<GameAudio, 'recipe'>; figures: () => Iterable<readonly [Entity, Figure]> }): VialViews {
  const views = new Map<Entity, View>();
  const halos = createHalos(160, 0.35, true); // (a light of its own: its hue says what it is, whatever the realm's grade)
  scene.add(halos.mesh);
  const { silver, reagent, column, core, pool, motes } = VIAL_LIGHT;

  /** A halo about what it is the light of: brought its own radius toward the eye, or the ground before it would cut away all but what lies beyond (halos.ts). */
  function glow(x: number, y: number, z: number, radius: number, hue: readonly [number, number, number], gain: number, eye: V3): void {
    const [ex, ey, ez] = [eye.x - x, eye.y - y, eye.z - z];
    const k = Math.min(0.5, radius / (Math.hypot(ex, ey, ez) || 1));
    halos.put(x + ex * k, y + ey * k, z + ez * k, radius * (1 - k), hue, gain);
  }

  /** The silver that runs in over the floor from where the horror fell, `s` seconds into the coming. */
  function gather(v: View, from: V3, s: number): void {
    const [dx, dz] = [v.at.x - from.x, v.at.z - from.z];
    const far = Math.hypot(dx, dz);
    for (; v.shed < s && v.shed < VIAL_RISE.gather; v.shed += 0.009) {
      const life = 0.5 + 0.35 * Math.random();
      const a = Math.random() * Math.PI * 2;
      // From the body where it lies apart; from all about where it fell on the very spot.
      const r = far > 1.5 ? 0.9 * Math.sqrt(Math.random()) : 1.6 + 1.3 * Math.random();
      const [x, z] = [(far > 1.5 ? from.x : v.at.x) + Math.cos(a) * r, (far > 1.5 ? from.z : v.at.z) + Math.sin(a) * r];
      o.particles.spawn({ x, y: g.world.ground(x, z, v.at.y) + 0.05 + 0.12 * Math.random(), z, vx: (v.at.x - x) / life, vz: (v.at.z - z) / life, life, size: 0.085, grow: 0.5, color: silver, alpha: 0.95, glow: true, shape: 'streak', stretch: 0.3, hold: 0.7 });
      if (Math.random() < 0.35) o.particles.spawn({ x, y: g.world.ground(x, z, v.at.y) + 0.08, z, vx: (v.at.x - x) / life, vz: (v.at.z - z) / life, life, size: 0.2, grow: 0.4, color: silver, alpha: 0.35, glow: true, hold: 0.6 }); // (a soft light goes along with them)
    }
  }

  /** It is whole: a ring of light runs out over the floor, and sparks fall from the hoops as they swing out. */
  function sparkle({ at }: View): void {
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      const pace = 3.4 + 0.3 * Math.random();
      o.particles.spawn({ x: at.x + Math.cos(a) * 0.3, y: at.y + 0.06, z: at.z + Math.sin(a) * 0.3, vx: Math.cos(a) * pace, vz: Math.sin(a) * pace, drag: 2.4, life: 0.8 + 0.25 * Math.random(), size: 0.05, grow: 0.3, color: silver, alpha: 0.85, glow: true, shape: 'spark' });
    }
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2;
      const r = 0.7 + 0.5 * Math.random();
      o.particles.spawn({ x: at.x + Math.cos(a) * 0.24, y: at.y + VIAL_HANG.height, z: at.z + Math.sin(a) * 0.24, vx: Math.cos(a) * r, vy: 0.5 + Math.random(), vz: Math.sin(a) * r, gravity: 3.2, floor: at.y + 0.01, life: 1 + 0.5 * Math.random(), size: 0.034, grow: 0.3, color: i % 4 ? silver : reagent, alpha: 0.95, glow: true, hold: 0.4, shape: 'spark' });
    }
  }

  function climb(v: View): void {
    v.mote = g.frame + Math.floor(Math.random() * 6);
    const a = Math.random() * Math.PI * 2;
    const r = 0.12 + 0.36 * Math.random();
    o.particles.spawn({ x: v.at.x + Math.cos(a) * r, y: v.at.y + 0.04, z: v.at.z + Math.sin(a) * r, vx: -Math.sin(a) * 0.16, vy: 0.5 + 0.35 * Math.random(), vz: Math.cos(a) * 0.16, drag: 0.2, life: motes.life * (0.7 + 0.6 * Math.random()), size: 0.032, grow: 0.3, color: silver, alpha: 0.8, glow: true, shape: 'spark', hold: 0.3 });
  }

  function light(v: View, eye: V3, own: number, up: number, share: number, bob: number): void {
    const { x, y, z } = v.at;
    const far = Math.hypot(x - eye.x, z - eye.z);
    if (far > VIAL_LIGHT.reach || share <= 0) return;
    const beat = heartbeat(own);
    const middle = y + VIAL_HANG.height * up + bob;
    const ease = easeAt(Math.hypot(far, eye.y - middle)) * share;
    const wide = Math.max(1, far / column.full); // from far off all of it is wider and brighter, or it would be a thread and a spark
    const more = Math.min(1.8, wide ** 0.5);
    glow(x, y + 0.05, z, pool.radius * more, silver, pool.gain * ease * more * (1 + 0.25 * beat), eye);
    glow(x, middle, z, core.radius * more * (1 + 0.12 * beat), reagent, core.gain * ease * up * more * (1 + core.beat * beat), eye);
    glow(x, middle, z, core.radius * 2.1 * more, silver, core.gain * 0.55 * ease * up * more, eye);
    const foot = y + column.from * up + bob;
    const height = column.height * smooth(share) * Math.min(1.5, wide);
    for (let i = 0; i < column.each; i++) {
      const u = (i + 0.5) / column.each;
      const wave = 0.75 + 0.25 * Math.sin(own * 1.5 - u * 5);
      halos.put(x, foot + u * height, z, column.radius * (1.2 - 0.45 * u) * wide ** 0.75, silver, column.gain * ease * (1 - u) ** 1.1 * wave * more);
    }
  }

  return {
    update(eye, time, alpha) {
      const { tome, transform, dead } = g.ecs.c;
      halos.begin();
      for (const [e, v] of views) { // taken, or gone with the world it was in
        if (tome.get(e)?.vial && !dead.has(e)) continue;
        v.gone ??= time;
        const left = 1 - (time - v.gone) / OUT;
        if (left <= 0 || left > 1) {
          kindle(v, null);
          views.delete(e);
          continue;
        }
        v.shown = Math.min(v.shown, left);
        light(v, eye, time + phaseAt(v.at), 1, v.shown, 0);
        kindle(v, { x: v.at.x, y: v.at.y + 1.1, z: v.at.z, kind: 'moon', power: VIAL_LIGHT.power * v.shown });
      }
      const coming = new Map<Entity, number>();
      for (const [e, t] of tome) {
        const p = transform.get(e)?.pos;
        if (!t.vial || !p || dead.has(e)) continue;
        const s = t.rose === undefined ? Infinity : (g.frame + alpha - t.rose) / SIM.hz;
        const own = time + phaseAt(p); // the beat its body keeps (lootPose.ts)
        let v = views.get(e);
        if (!v) {
          const late = s >= VIAL_RISE.done;
          views.set(e, (v = { at: { ...p }, shown: 0, mote: g.frame, shed: 0, sang: late, whole: late, drops: dripAt(own).falls, gone: null }));
        }
        const up = s < VIAL_RISE.done ? riseAt(s).up : 1;
        if (s < VIAL_RISE.done) {
          coming.set(e, s);
          if (!v.sang) {
            v.sang = true;
            o.audio.recipe('vial:comes', VIAL_COMES, { at: v.at, gain: VIAL_LEVEL.comes, range: VIAL_LEVEL.far, vary: 0 });
          }
          if (t.from) gather(v, t.from, s);
        }
        if (!v.whole && s >= VIAL_RISE.bright) {
          v.whole = true;
          sparkle(v);
        }
        v.shown = smooth(s / VIAL_RISE.bright);
        const flash = s < VIAL_RISE.done ? 0.9 * Math.exp(-(((s - VIAL_RISE.bright) / 0.16) ** 2)) : 0;
        const bob = hangAt(own).y * Math.min(1, up);
        light(v, eye, own, Math.min(1.2, up), v.shown * (1 + flash), bob);

        const far = Math.hypot(p.x - eye.x, p.z - eye.z);
        const lamp = far < VIAL_LIGHT.lamp;
        kindle(v, lamp ? { x: p.x, y: p.y + 1.1, z: p.z, kind: 'moon', power: VIAL_LIGHT.power * v.shown * (1 + flash + VIAL_LIGHT.beat * heartbeat(own)) } : null);
        if (far < motes.reach && g.frame - v.mote >= motes.every && v.shown > 0.5) climb(v);
        const drop = dripAt(own).falls;
        if (drop > v.drops && s >= VIAL_RISE.done && far < VIAL_LEVEL.near) o.audio.recipe('vial:drop', VIAL_DROP, { at: v.at, gain: VIAL_LEVEL.drop, range: VIAL_LEVEL.near, vary: 1 });
        v.drops = drop;
      }
      halos.end();
      if (coming.size) for (const [e, f] of o.figures()) {
        const s = coming.get(e);
        if (s !== undefined) riseVial(f, s);
      }
    },
  };
}
