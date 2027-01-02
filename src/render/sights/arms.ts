/**
 * Arms out of the deep (round 30's tentacle, made over 2026-12-31; docs/HORIZON.md): one or two or three of them, or a ring of them that can only be one thing's. They slide up
 * out of the sea with their tips rolled, open, feel about, and go under, or let themselves fall along it (armLine.ts). The water runs off them as they rise and breaks
 * about their roots. Render only.
 */

import * as THREE from 'three';
import { farEye, farSeen, type FarEye } from '../far/farSight';
import { CASTER } from '../moonShadow';
import { addRipple } from '../seaRipples';
import { ARM, armLine, armThick, armTime, FRAME, type ArmLife } from './armLine';
import { createArmBody, type ArmBody } from './armBody';
import { dice, placed, SEA_LEVEL, type Sight, type SightAir, type SightPlace } from './kit';

export const REACH = { arms: [36, 54], crown: [50, 62], spread: 0.5 } as const; // metres off, and radians to either side of the way one looks

interface One { body: ArmBody; life: ArmLife; thick: number; x: number; z: number; yaw: number; late: number; twist: number; frames: Float32Array; struck: boolean; ringed: number; wasOut: boolean; debt: [number, number] }

/** The arms that come at a place: how many, and how each is made and lives. Pure. */
export function armsAt(p: SightPlace, crown: boolean): Omit<One, 'body' | 'frames' | 'struck' | 'ringed' | 'wasOut' | 'debt'>[] {
  const r = dice(p.seed + (crown ? 0.37 : 0.11));
  for (let i = 0; i < 3; i++) r();
  const [near, far] = crown ? REACH.crown : REACH.arms;
  const away = near + (far - near) * r();
  const across = (r() * 2 - 1) * REACH.spread * away * (crown ? 0.5 : 1);
  const count = crown ? 6 : [1, 2, 3, 3][Math.floor(r() * 4)]!;
  const all = r() < 0.5 ? 0 : 1;
  return Array.from({ length: count }, (_, k) => {
    const a = crown ? (k / count) * 2 * Math.PI + r() * 0.4 : r() * 2 * Math.PI;
    const out = crown ? 6 + r() * 2.5 : k ? 5 + r() * 6 : 0;
    const [x, z] = placed(p, across + Math.sin(a) * out, away + Math.cos(a) * out);
    const length = crown ? 19 + 13 * r() : 17 + 15 * r() * (k ? 0.7 : 1);
    // those of a ring lean out from its middle; one that stands alone leans across the view, so that its curl is seen from the side
    const heading = crown ? a : (r() < 0.5 ? 1 : -1) * (Math.PI / 2 + (r() - 0.5) * 1.1);
    return {
      life: { length, up: 4.2 + 1.8 * r(), hold: (crown ? 9 : 6) + 6 * r(), end: (k + all) % 2 ? 'fall' : 'sink', seed: r() * 10, lean: 0.3 + 0.35 * r() },
      thick: length * (0.062 + 0.014 * r()), x, z, yaw: p.yaw - heading, late: k * (crown ? 0.35 : 0.9) + r() * 1.1, twist: (r() - 0.5) * 1.1,
    };
  });
}

export function createArms(scene: THREE.Scene, crown: boolean): Sight {
  let live: One[] = [];
  const kept: ArmBody[] = []; // made once, and used again
  const at = new THREE.Vector3();
  const eye: FarEye = { at: new THREE.Vector3(), ahead: new THREE.Vector3(), half: 1 };
  const [ball, still] = [new THREE.Sphere(), new THREE.Matrix4()];

  /** How many of what comes at `rate` a second fall in this frame: what is over is kept for the next, so that there is as much of it on any screen. */
  const due = (t: One, which: 0 | 1, rate: number, dt: number): number => {
    t.debt[which] += rate * dt;
    const whole = Math.floor(t.debt[which]);
    t.debt[which] -= whole;
    return whole;
  };

  function drops(t: One, air: SightAir, age: number, out: number): void {
    const rising = age < t.life.up * 1.3 || (age > t.life.up + t.life.hold && t.life.end === 'sink');
    const base = SEA_LEVEL + air.sea(t.x, t.z);
    for (let i = rising && out > 0.02 ? due(t, 0, 120, air.dt) : 0; i > 0; i--) { // the sea broken about its root
      const a = Math.random() * 2 * Math.PI;
      const s = 0.6 + Math.random() * 1.5;
      air.spawn({ x: t.x + Math.cos(a) * t.thick * 1.1, y: base + 0.15, z: t.z + Math.sin(a) * t.thick * 1.1, vx: Math.cos(a) * s, vy: 1.6 + Math.random() * 2.8, vz: Math.sin(a) * s, life: 0.8 + Math.random() * 0.6, size: 0.7 + Math.random() * 0.9, grow: 2.4, color: [0.62, 0.68, 0.66], alpha: 0.4, gravity: 5, drag: 0.4 });
    }
    const wet = Math.max(0, 1 - age / (t.life.up + 5));
    for (let k = due(t, 1, 60 * (0.25 + wet), air.dt); k > 0; k--) { // and running off it
      const i = Math.floor((0.25 + 0.75 * Math.random()) * ARM.rings) * FRAME;
      const [lx, ly, lz] = [t.frames[i]!, t.frames[i + 1]!, t.frames[i + 2]!];
      if (ly < 1) continue;
      const [s, c] = [Math.sin(t.yaw), Math.cos(t.yaw)];
      air.spawn({ x: t.x + lx * s + lz * c, y: SEA_LEVEL + ly - t.thick * 0.5, z: t.z + lx * c - lz * s, vx: 0, vy: -0.6, vz: 0, life: 1 + Math.random() * 0.5, size: 0.16 + 0.12 * Math.random(), grow: 1.4, color: [0.66, 0.74, 0.74], alpha: 0.6, gravity: 9, drag: 0.1, shape: 'streak', stretch: 0.3 });
    }
  }

  /** It has fallen along the water: a wall of it goes up down its whole length. */
  function strike(t: One, air: SightAir): void {
    const [s, c] = [Math.sin(t.yaw), Math.cos(t.yaw)];
    for (let k = 0; k < 90; k++) {
      const along = Math.random() * t.life.length * 0.92;
      const side = (Math.random() < 0.5 ? 1 : -1) * (0.5 + Math.random());
      const [x, z] = [t.x + s * along + c * side * 0.6, t.z + c * along - s * side * 0.6];
      air.spawn({ x, y: SEA_LEVEL + 0.4, z, vx: c * side * (1 + Math.random() * 2.5), vy: 3 + Math.random() * 6 * (0.5 + along / t.life.length), vz: -s * side * (1 + Math.random() * 2.5), life: 1 + Math.random() * 0.8, size: 0.8 + Math.random() * 1.3, grow: 2.2, color: [0.68, 0.74, 0.72], alpha: 0.5, gravity: 7, drag: 0.3 });
    }
    for (const k of [0.3, 0.6, 0.9]) addRipple(t.x + s * t.life.length * k, t.z + c * t.life.length * k, air.clock, 1.6);
  }

  return {
    ready: true,
    course: (p) => armsAt(p, crown).map((a) => [a.x, a.z] as const), // (each has its root in the water; where it would fall on land it goes down as it came)
    begin(p, water) {
      this.end();
      live = armsAt(p, crown).map((a, k) => {
        const body = (kept[k] ??= createArmBody(ARM.rings, undefined, k + 1));
        body.mesh.layers.enable(CASTER); // (the moon's alone: no lamp reaches them)
        scene.add(body.mesh);
        if (a.life.end === 'fall') for (let d = 4; d <= a.life.length + 2; d += 2) if (!water(a.x + Math.sin(a.yaw) * d, a.z + Math.cos(a.yaw) * d)) a.life.end = 'sink';
        body.mesh.visible = false;
        return { ...a, body, frames: new Float32Array((ARM.rings + 1) * FRAME), struck: false, ringed: -9, wasOut: false, debt: [0, 0] };
      });
    },
    update(age, air) {
      let on = false;
      farEye(air.camera, eye);
      for (const t of live) {
        const mine = age - t.late;
        const over = mine > armTime(t.life) || !air.water(t.x, t.z);
        on ||= !over;
        t.body.mesh.visible = mine > 0 && !over;
        if (!t.body.mesh.visible) continue;
        const s = armLine(t.life, mine, t.frames);
        const whole = t.life.length + ARM.root;
        at.set(t.x, SEA_LEVEL + air.sea(t.x, t.z) * 0.6, t.z);
        ball.center.copy(at);
        ball.radius = whole;
        t.body.mesh.visible = farSeen(eye, ball, still);
        if (t.body.mesh.visible) t.body.pose(t.frames, (i) => armThick(whole * (1 - i / ARM.rings), t.life.length, t.thick), at, t.yaw, t.twist * Math.sin(mine * 0.31 + t.life.seed));
        drops(t, air, mine, s.out);
        const out = s.out > 0.03;
        if (out !== t.wasOut || (out && air.time - t.ringed > 5)) { // (there are few rings to be had, and whoever wades has need of some: render/seaRipples.ts)
          t.ringed = air.time;
          t.wasOut = out;
          addRipple(t.x, t.z, air.clock, 0.8);
        }
        if (s.struck < 0) t.struck = false;
        else if (!t.struck) {
          t.struck = true;
          if (s.struck < 0.3) strike(t, air);
        }
      }
      return on;
    },
    end() {
      for (const t of live) scene.remove(t.body.mesh);
      live = [];
    },
  };
}
