/**
 * What crosses the sky (playtest round 18; data/fauna.ts SKY_VISITORS): now and then, over the open
 * world, a flock of the region's birds (drawn by fauna.ts) or one of its realm's great winged things
 * (a roster creature, in its own body: models/flownBodies.ts; as its sprite where that is off:
 * skySprites.ts) comes out of the dark on one side, passes high over the investigator, wandering as it
 * goes (skyCourse.ts), and is gone on the other, crying as it passes nearest. Read-only on the simulation.
 */

import * as THREE from 'three';
import type { V3 } from '../core/geom';
import { SKY_VISITORS, type SkyVisitor } from '../data/fauna';
import { FAUNA } from '../data/tuning';
import type { VoiceId } from '../data/voices';
import type { Game } from '../systems/components';
import type { Fauna } from './fauna';
import { tellOf } from './forebodings';
import { createFlownBodies, type FlownBody } from './models/flownBodies';
import { courseAt, type SkyCourse, type SkyPose } from './skyCourse';
import { createSkySprites, type SkyFlier, type SkySheet } from './skySprites';
import { worldUniforms } from './worldMaterial';

const CAPACITY = 8;
const LEVEL = { side: 0, rise: 1, every: 7, lean: 1 }; // one whose data does not say how it wanders

interface Shape extends SkyFlier {
  readonly course: SkyCourse;
  readonly body?: FlownBody;
  readonly pose: SkyPose;
  t: number; // seconds under way (below 0: not yet come)
}

export interface SkyLife {
  update(camera: THREE.Camera, time: number, hidden: boolean): void;
}

const between = ([lo, hi]: readonly [number, number]): number => lo + (hi - lo) * Math.random();

export function createSkyLife(scene: THREE.Scene, g: Game, fauna: Fauna, sheet: SkySheet, cry: (voice: VoiceId, at: V3, who?: string) => void): SkyLife {
  const fog = { value: 1 }; // a shape against the night sky is dark, not fogged pale (FAUNA.fog)
  const sprites = createSkySprites(scene, sheet, CAPACITY, fog);
  const bodies = createFlownBodies(scene, CAPACITY, fog);

  const next = new Map<SkyVisitor, number>(); // when each comes next
  const shapes: Shape[] = [];
  const cries: { when: number; voice: VoiceId; at: V3; who?: string }[] = [];
  let last = -1;

  /** One visitor's pass: out of the dark on one side, nearest at the middle, into it on the other. */
  const launch = (v: SkyVisitor, me: V3, time: number): void => {
    const yaw = Math.random() * Math.PI * 2;
    const [dx, dz] = [Math.sin(yaw), Math.cos(yaw)];
    const side = between(FAUNA.passBy) * (Math.random() < 0.5 ? 1 : -1);
    const half = (v.speed * FAUNA.pass) / 2;
    const mid = { x: me.x + dz * side, y: me.y + between(v.height), z: me.z - dx * side };
    const start = { x: mid.x - dx * half, y: mid.y, z: mid.z - dz * half };
    const count = Math.round(between(v.count));
    if (v.flock) fauna.flock(v.flock, count, start, yaw, v.speed, FAUNA.pass);
    const first = shapes.length;
    for (let i = 0; v.shape && i < count && shapes.length < CAPACITY; i++) {
      const [lag, off] = [i * 1.4, (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 5];
      const from = { x: start.x + dz * off, y: start.y + (Math.random() - 0.5) * 4, z: start.z - dx * off };
      shapes.push({
        ...from, shape: v.shape, size: v.size ?? 3, phase: Math.random() * 10, yaw, vx: dx * v.speed, vz: dz * v.speed, t: -lag,
        course: { from, yaw, speed: v.speed, wander: v.wander ?? LEVEL, phase: Math.random() * Math.PI * 2 },
        body: bodies.raise(v.shape, v.grown ?? 1, Math.random()),
        pose: { ...from, yaw, climb: 0, bank: 0 },
      });
    }
    const ahead = shapes[first];
    if (ahead) tellOf({ who: ahead.shape, at: () => (ahead.t < FAUNA.pass ? ahead : null) }); // (2027-01-01: the deer of those hills know of it first)
    if (v.cry) cries.push({ when: time + FAUNA.pass / 2, voice: v.cry, at: mid, who: v.flock ?? v.shape });
  };

  const eye = new THREE.Vector3();
  return {
    update(camera, time, hidden) {
      const dt = last < 0 ? 0 : Math.min(0.1, Math.max(0, time - last));
      last = time;
      const region = g.overworld?.region;
      const me = g.ecs.c.transform.get(g.player.id)?.pos;
      for (const v of (!hidden && region && me && SKY_VISITORS[region]) || []) {
        const due = next.get(v);
        if (due === undefined) next.set(v, time + between(v.every) * 0.6); // the first comes a little sooner
        else if (time >= due) {
          next.set(v, time + between(v.every));
          launch(v, me!, time);
        }
      }
      for (let i = cries.length - 1; i >= 0; i--) {
        if (time < cries[i].when) continue;
        cry(cries[i].voice, cries[i].at, cries[i].who);
        cries.splice(i, 1);
      }
      fog.value = worldUniforms.uFogAmount.value * FAUNA.fog;
      sprites.begin(camera);
      bodies.begin(camera.getWorldPosition(eye));
      for (let i = shapes.length - 1; i >= 0; i--) {
        const s = shapes[i];
        s.t += dt;
        if (s.t >= FAUNA.pass) {
          shapes.splice(i, 1);
          continue;
        }
        if (s.t < 0) continue;
        courseAt(s.course, s.t, s.pose);
        [s.x, s.y, s.z, s.yaw] = [s.pose.x, s.pose.y, s.pose.z, s.pose.yaw];
        const seen = Math.min(1, s.t / 2, (FAUNA.pass - s.t) / 2);
        if (hidden || seen <= 0) continue;
        if (s.body) bodies.draw(s.body, s.pose, s.t, dt, seen);
        else sprites.draw(s, time, seen);
      }
      sprites.finish();
      bodies.finish();
    },
  };
}
