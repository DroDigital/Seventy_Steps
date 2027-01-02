/**
 * What the foes have left, seen and heard (2026-12-28, docs/LOOT.md; systems/foeLoot.ts holds what it is and where it lies): each thing
 * thrown from the body with a thread of its own light behind it, coming down by what it is made of (foeLootPose.ts), a puff of the ground
 * and its sound at every touch, and then lying there under a soft light of its colour that breathes, a corpse-light standing over it (corpseLights.ts) higher than the
 * grass, and the nearest of them lamps to the ground, the walls and whoever stands by. Over a star-stone or a shard stands a tall one, seen
 * from as far as it can be, and it rings as it comes to rest. Everything is timed by the simulation's frames, so it stands
 * still while the game does. The figures of what has gone are kept for the next of its kind: a drop in a fight builds nothing. Render only.
 */
import * as THREE from 'three';
import type { Entity } from '../core/ecs';
import type { V3 } from '../core/geom';
import { isRare, LOOT_IDS, type LootId } from '../data/foeLoot';
import { evenly, LOOT_GLINT, LOOT_HUES, LOOT_SIZE, MATTER_OF, TOSS } from '../data/foeLootTuning';
import { LOOT_LANDS, LOOT_LEVEL, LOOT_RARE, LOOT_TAKES, type LootSound } from '../data/foeLootSounds';
import { SIM } from '../data/tuning';
import type { Game, Loot } from '../systems/components';
import type { GameAudio } from './audio/gameAudio';
import { createCorpseLights } from './corpseLights';
import type { Figure } from './figures';
import { carriedLight } from './flashLights';
import { foeLootFigure, SHARD_HANGS } from './foeLootFigures';
import { poseFoeLoot, stillAt, tossAt, touches } from './foeLootPose';
import { createHalos } from './halos';
import { phaseAt } from './lootPose';
import type { Particles } from './particles';
import { gustAt, windDir } from './windField';

export interface FoeLootViews {
  /** Each drawn frame: `alpha`, how far the picture is from the last step to the next. */
  update(eye: THREE.Vector3, time: number, alpha: number): void;
  /** What is drawn now, by its entity (the photographs and the tests). */
  readonly figures: ReadonlyMap<Entity, Figure>;
}

interface View {
  figure: Figure;
  id: LootId;
  key: string;
  touched: number; // touches of the ground already heard
  rung: boolean;
  shed: number; // seconds of its flight at which it last shed a mote
  mote: number; // the frame at which the last one climbed out of it
  lean: THREE.Quaternion; // how the ground it lies on leans
}

const UP = new THREE.Vector3(0, 1, 0);
const SEEN = 60; // metres from the eye a thing is still drawn at
const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));

export function createFoeLootViews(scene: THREE.Scene, g: Game, o: { particles: Particles; audio: Pick<GameAudio, 'recipe' | 'sampleAt'> }): FoeLootViews {
  const views = new Map<Entity, View>();
  const figures = new Map<Entity, Figure>();
  const spare = new Map<string, Figure[]>();
  const halos = createHalos(160, 0.35, true, LOOT_GLINT.sieved); // (a light of its own: its hue says what it is, whatever the realm's grade)
  const flames = createCorpseLights(80);
  scene.add(halos.mesh, ...flames.meshes);
  const lamps: { d: number; key: string; at: V3; hue: readonly [number, number, number]; gain: number }[] = []; // those near enough to light the world about them

  const keyOf = (l: Loot): string => (l.id === 'rounds' ? `rounds:${l.n}` : l.id);
  function lend(l: Loot): Figure {
    const f = spare.get(keyOf(l))?.pop() ?? foeLootFigure(l.id, l.n);
    f.root.visible = true;
    if (!f.root.parent) scene.add(f.root);
    return f;
  }
  function giveBack(v: View): void {
    v.figure.root.visible = false;
    const kept = spare.get(v.key) ?? [];
    kept.push(v.figure);
    spare.set(v.key, kept);
  }
  // One of each is built with the world and compiled with it, out of sight under the ground, and hidden at the first frame.
  const first = LOOT_IDS.map((id) => {
    const f = foeLootFigure(id, 3);
    f.root.position.y = -900;
    scene.add(f.root);
    spare.set(id === 'rounds' ? 'rounds:3' : id, [f]);
    return f;
  });
  let begun = false;

  const play = (key: string, s: LootSound, at: V3 | null, gain: number, range: number): void => {
    o.audio.recipe(key, s.sound, { at, gain, range, vary: 1 });
    if (s.front) o.audio.sampleAt(s.front.set, at, { gain: s.front.gain * gain, pitch: s.front.pitch, range });
  };

  g.events.on('Looted', ({ item }) => {
    const matter = MATTER_OF[item];
    play(`loot:take:${matter}`, LOOT_TAKES[matter], null, LOOT_LEVEL.takes, 1);
  });

  /** A touch of the ground: what it raises, by how hard it came down. */
  function touch(v: View, at: V3, hard: number): void {
    const matter = MATTER_OF[v.id];
    play(`loot:land:${matter}`, LOOT_LANDS[matter], at, LOOT_LEVEL.lands * hard, LOOT_LEVEL.near);
    if (matter === 'leaf') return;
    const hue = LOOT_HUES[v.id];
    for (let i = 0, n = Math.ceil(5 * hard); i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random();
      o.particles.spawn({ x: at.x, y: at.y + 0.03, z: at.z, vx: Math.cos(a) * 0.5, vy: 0.25 + 0.3 * Math.random(), vz: Math.sin(a) * 0.5, drag: 3.5, life: 0.45, size: 0.09, grow: 2.2, color: [0.42, 0.38, 0.32], alpha: 0.38 * hard, shape: 'wisp' });
    }
    if (hard < 0.35) return;
    const grains = matter === 'crystals';
    for (let i = 0, n = grains ? 12 : 5; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 0.5 + Math.random() * (grains ? 1.1 : 0.7);
      o.particles.spawn({ x: at.x, y: at.y + 0.05, z: at.z, vx: Math.cos(a) * r, vy: 0.9 + Math.random() * 1.1, vz: Math.sin(a) * r, gravity: 6, floor: at.y + 0.01, life: grains ? 0.8 : 0.45, size: grains ? 0.035 : 0.028, grow: 0.4, color: hue, alpha: 0.95, glow: true, hold: 0.4, shape: grains ? 'shard' : 'spark' });
    }
  }

  /** The rare two as they come to rest: a ring on the ground, sparks climbing, and four notes. */
  function ring(v: View, at: V3): void {
    v.rung = true;
    const hue = LOOT_HUES[v.id];
    o.audio.recipe('loot:rare', LOOT_RARE, { at, gain: LOOT_LEVEL.rare, range: LOOT_LEVEL.far, vary: 0 });
    for (let i = 0; i < 40; i++) { // the ring: lights running out over the ground, which a disc turned to the eye would be cut in two by
      const a = (i / 40) * Math.PI * 2;
      const pace = 3.1 + 0.3 * Math.random();
      o.particles.spawn({ x: at.x + Math.cos(a) * 0.2, y: g.world.ground(at.x, at.z, at.y) + 0.06, z: at.z + Math.sin(a) * 0.2, vx: Math.cos(a) * pace, vz: Math.sin(a) * pace, drag: 2.6, life: 0.75 + 0.2 * Math.random(), size: 0.05, grow: 0.3, color: hue, alpha: 0.85, glow: true, shape: 'spark' });
    }
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      o.particles.spawn({ x: at.x + Math.cos(a) * 0.25, y: at.y + 0.1, z: at.z + Math.sin(a) * 0.25, vx: Math.cos(a) * 0.15, vy: 0.8 + Math.random() * 1.2, vz: Math.sin(a) * 0.15, drag: 0.8, life: 1.1 + Math.random() * 0.6, size: 0.05, grow: 0.2, color: hue, colorEnd: [1, 1, 1], alpha: 0.9, glow: true, shape: 'spark' });
    }
  }

  function flying(v: View, l: Loot, s: number, at: THREE.Vector3): void {
    const rare = isRare(v.id);
    if (v.shed === -1) { // off the body
      v.shed = 0;
      for (let i = 0; i < 6; i++) o.particles.spawn({ x: l.from.x, y: l.from.y, z: l.from.z, vx: (Math.random() - 0.5) * 1.6, vy: Math.random() * 1.6, vz: (Math.random() - 0.5) * 1.6, drag: 2.5, life: 0.4, size: 0.045, grow: 0.2, color: LOOT_HUES[v.id], alpha: 0.8, glow: true, shape: 'spark' });
    }
    if (s - v.shed < (rare ? 0.022 : 0.045)) return;
    v.shed = s;
    o.particles.spawn({ x: at.x, y: at.y + 0.08, z: at.z, vy: 0.1, life: rare ? 0.6 : 0.42, size: rare ? 0.085 : 0.07, grow: 0.15, color: LOOT_HUES[v.id], alpha: rare ? 0.95 : 0.85, glow: true, shape: 'spark' });
  }

  /** The turn from the upright to the ground's own at a point: a thing lies along a slope, not across it. */
  function leanAt({ x, y, z }: V3): THREE.Quaternion {
    const r = 0.18;
    const n = new THREE.Vector3(g.world.ground(x - r, z, y) - g.world.ground(x + r, z, y), 2 * r, g.world.ground(x, z - r, y) - g.world.ground(x, z + r, y)).normalize();
    return new THREE.Quaternion().setFromUnitVectors(UP, n.y > 0.75 ? n : UP); // (a step's edge is not a slope)
  }

  /** A halo centred on what it is the light of: brought its own radius toward the eye, or the ground before it would cut away all but what lies beyond (halos.ts). */
  function glow(x: number, y: number, z: number, radius: number, hue: readonly [number, number, number], gain: number, eye: V3): void {
    const [ex, ey, ez] = [eye.x - x, eye.y - y, eye.z - z];
    const k = Math.min(0.5, radius / (Math.hypot(ex, ey, ez) || 1));
    halos.put(x + ex * k, y + ey * k, z + ez * k, radius * (1 - k), hue, gain);
  }

  const rest = new THREE.Vector3();
  const turn = new THREE.Quaternion();
  return {
    figures,
    update(eye, time, alpha) {
      if (!begun) {
        begun = true;
        for (const f of first) if (f.root.position.y === -900) f.root.visible = false;
      }
      const { loot, transform } = g.ecs.c;
      for (const [e, v] of views) if (loot.get(e)?.id !== v.id) {
        giveBack(v);
        views.delete(e);
        figures.delete(e);
      }
      halos.begin();
      flames.begin();
      lamps.length = 0;
      const me = transform.get(g.player.id)?.pos ?? eye;
      for (const [e, l] of loot) {
        const tr = transform.get(e);
        if (!tr) continue;
        const s = (g.frame + alpha - l.born) / SIM.hz;
        const far = Math.hypot(tr.pos.x - eye.x, tr.pos.z - eye.z);
        if (s < 0) continue;
        let v = views.get(e);
        if (!v || v.key !== keyOf(l)) {
          const had = v;
          if (had) giveBack(had);
          const late = s > stillAt(l.id); // put back by a save, or a few cartridges left of more: it lies there already
          v = { figure: lend(l), id: l.id, key: keyOf(l), touched: late ? 99 : had?.touched ?? 0, rung: late || !!had?.rung, shed: late ? 0 : -1, mote: g.frame - 60, lean: leanAt(tr.pos) };
          views.set(e, v);
          figures.set(e, v.figure);
        }
        const f = v.figure;
        f.root.visible = far < SEEN;
        if (!f.root.visible && !isRare(l.id)) continue;

        const p = tossAt(l.id, s);
        rest.set(tr.pos.x, tr.pos.y, tr.pos.z);
        const [dx, dz] = [rest.x - l.from.x, rest.z - l.from.z];
        const d = Math.hypot(dx, dz) || 1;
        const x = l.from.x + dx * p.along + (dz / d) * p.side;
        const z = l.from.z + dz * p.along - (dx / d) * p.side;
        const y = p.air ? l.from.y + (rest.y - l.from.y) * p.drop + p.up : (s > stillAt(l.id) ? rest.y : g.world.ground(x, z, rest.y)) + p.up;
        f.root.position.set(x, y, z);
        f.root.quaternion.setFromAxisAngle(UP, tr.yaw).premultiply(turn.identity().slerp(v.lean, p.still));
        const own = time + phaseAt(tr.pos); // its own beat, by where it lies: the picture of its taking keeps it (lootTake.ts)
        poseFoeLoot(f, s, own, Math.atan2(dx, dz) - tr.yaw);
        if (p.air) flying(v, l, s, f.root.position);

        const down = touches(l.id);
        if (v.touched < down.length && s >= down[v.touched].at) touch(v, { x, y: rest.y, z }, down[v.touched++].hard);
        if (isRare(l.id) && !v.rung && s >= TOSS[MATTER_OF[l.id]].flight / SIM.hz) ring(v, { x: rest.x, y: rest.y, z: rest.z });

        const rare = isRare(l.id);
        const { pool, core, motes, near, lamp, flame, reach, fades } = LOOT_GLINT;
        const shown = rare ? 1 : clamp01((reach - far) / fades);
        if (shown <= 0) continue;
        const hue = LOOT_HUES[l.id];
        const even = evenly(hue);
        const breath = 0.5 + 0.5 * Math.sin(own * 2.1);
        const twinkle = Math.max(0, Math.sin(own * LOOT_GLINT.twinkle)) ** 24;
        const off = Math.hypot(far, eye.y - y);
        const nearly = near.share + (1 - near.share) * clamp01((off - near.from) / (near.to - near.from));
        const ease = nearly * even * shown;
        const lift = (l.id === 'shard' ? SHARD_HANGS : core.lift) * LOOT_SIZE;
        const from = Math.hypot(x - me.x, y - me.y, z - me.z); // its lamp is for the ground about the investigator, whatever way the camera is turned
        const lights = 1 - clamp01((from - lamp.out[0]) / (lamp.out[1] - lamp.out[0]));
        if (lights > 0) lamps.push({ d: from, key: `loot:${e}`, at: { x, y: y + (l.id === 'shard' ? lift : lamp.lift), z }, hue, gain: lights * even * (0.85 + 0.15 * breath + 0.3 * twinkle) });
        if (!p.air) glow(x, y + pool.lift, z, pool.radius, hue, (pool.breath[0] + pool.breath[1] * breath) * (1 - (1 - pool.lit) * lights) * even * shown, eye);
        glow(x, y + lift, z, core.radius * (1 + 0.8 * twinkle) * Math.max(1, off / flame.full) ** 0.7, hue, (core.breath[0] + core.breath[1] * breath + 0.9 * twinkle) * ease, eye);
        if (!p.air && far < motes.reach && g.frame - v.mote >= motes.every) { // timed by the simulation: they stop while it does
          v.mote = g.frame + Math.floor(Math.random() * 10);
          const a = Math.random() * Math.PI * 2;
          o.particles.spawn({ x: x + Math.cos(a) * 0.12, y: y + 0.08, z: z + Math.sin(a) * 0.12, vx: Math.cos(a) * 0.05, vy: 0.42 + 0.25 * Math.random(), vz: Math.sin(a) * 0.05, drag: 0.35, life: motes.life * (0.7 + 0.6 * Math.random()), size: 0.034, grow: 0.3, color: hue, alpha: 0.9, glow: true, shape: 'spark', hold: 0.3 });
        }
        if (p.air) continue;
        const { height, half, there } = rare ? flame.rare : flame.common;
        const since = clamp01((s - TOSS[MATTER_OF[l.id]].flight / SIM.hz) / flame.catches);
        const stands = since * (1 + 0.9 * (1 - since)); // it catches as the thing lands: up past its height, and back to it
        const wide = Math.max(1, off / flame.full);
        const tall = height * wide ** flame.grows[0] * stands * (0.94 + 0.06 * breath);
        const gust = flame.bend * Math.min(1.6, tall) * gustAt(time, x, z);
        const back = flame.behind / (far || 1); // rooted behind the thing as the eye sees it, which stands dark or shining before its own light
        flames.put(x + (x - eye.x) * back, y + (l.id === 'shard' ? 0 : 0.03), z + (z - eye.z) * back, tall, half * wide ** flame.grows[1], hue.map((c) => c * even * flame.bright), there * nearly * shown * (0.88 + 0.12 * breath), own, [windDir.x * gust, windDir.z * gust], rare);
      }
      lamps.sort((a, b) => a.d - b.d);
      const { most, strength, steps, range, white, broad } = LOOT_GLINT.lamp;
      const next = lamps[most]?.d ?? Infinity; // the nearest of those that get none: each lamp gives way as it comes to stand no nearer than that one, so none goes out at a step
      for (const n of lamps.slice(0, most)) {
        const [r, gr, b] = n.hue.map((c) => c + (1 - c) * white) as [number, number, number];
        carriedLight(n.key, n.at, [r, gr, b], strength * n.gain * clamp01(next - n.d), range, broad, steps);
      }
      flames.end();
      halos.end();
    },
  };
}
