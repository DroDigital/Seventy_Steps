/**
 * The tentacle that takes hold of the investigator in the sea (round 55; systems/waterFall.ts has the body, this has the picture of it, read from
 * the same frames so the two agree). It comes up out of the water ahead of the body, rises into an arch, leans over, reaches for them,
 * and coils about the waist; then it draws them out, taut, the arch gone from it and the root staying ahead, its coils tightening as they go, and
 * where it lies in the water a wake of foam. It is drawn only while the investigator is in the sea. Render only.
 */

import * as THREE from 'three';
import { clamp } from '../core/geom';
import { WATER, WORLD } from '../data/tuning';
import type { Game } from '../systems/components';
import type { Particles } from './particles';
import { SEA } from './sea';
import { seaHeight } from './seaWaves';
import { casting } from './moonShadow';
import { createArmBody } from './sights/armBody';
import { armThick, FRAME } from './sights/armLine';

const STEPS = 34;
const THICK = 0.58; // metres at the root
const HOLDS = Math.round(0.93 * STEPS); // the ring whose cups are to lie to the body
const TURNS = 5; // radians a second it turns over on itself, at the most
const lerp = (a: number, b: number, k: number): number => a + (b - a) * k;
const smooth = (x: number): number => {
  const t = clamp(x, 0, 1);
  return t * t * (3 - 2 * t);
};

export interface DragTentacle {
  /** `alpha`: how far the picture is from the last step to the next, 0 to 1: the investigator's own interpolation, so the tentacle holds the body as it is drawn. */
  update(time: number, alpha: number): void;
}

export function createDragTentacle(scene: THREE.Scene, g: Game, particles: Particles): DragTentacle {
  const arm = createArmBody(STEPS, undefined, 9); // (the same flesh as what stands up out of the sea far off: render/sights/arms.ts)
  const mesh = casting(arm.mesh);
  mesh.visible = false;
  scene.add(mesh);
  const frames = new Float32Array((STEPS + 1) * FRAME);
  const origin = new THREE.Vector3();
  let wake = 0; // the time of the last puff of foam
  let [twist, turnedAt] = [0, 0]; // how far round it has turned on itself, and when it was last seen to
  let seed = 7;
  const rand = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647;

  /** A point of the arch (a cubic Bézier from under the water at the root to the tip), `s` of the way. */
  const arch = (s: number, p0: THREE.Vector3, p1: THREE.Vector3, p2: THREE.Vector3, p3: THREE.Vector3, out: THREE.Vector3): THREE.Vector3 => {
    const u = 1 - s;
    return out.set(
      u * u * u * p0.x + 3 * u * u * s * p1.x + 3 * u * s * s * p2.x + s * s * s * p3.x,
      u * u * u * p0.y + 3 * u * u * s * p1.y + 3 * u * s * s * p2.y + s * s * s * p3.y,
      u * u * u * p0.z + 3 * u * u * s * p1.z + 3 * u * s * s * p2.z + s * s * s * p3.z,
    );
  };
  const [p0, p1, p2, p3, pt, helix, side, run, within] = [0, 0, 0, 0, 0, 0, 0, 0, 0].map(() => new THREE.Vector3());

  return {
    update(time, alpha) {
      const f = g.player.falling;
      const w = f?.water;
      if (!f || !w || w.entered < 0) {
        mesh.visible = false;
        return;
      }
      const tr = g.ecs.c.transform.get(g.player.id)!;
      const blend = clamp(Number.isFinite(alpha) ? alpha : 0, 0, 1);
      const frame = f.frame + blend;
      const body = new THREE.Vector3(lerp(tr.prev.x, tr.pos.x, blend), lerp(tr.prev.y, tr.pos.y, blend) + 0.95, lerp(tr.prev.z, tr.pos.z, blend)); // the waist
      const since = frame - w.entered;
      const rise = smooth((since - 3) / (WATER.seize - 10)); // up out of the water, and over, by the time it has hold
      const held = Math.max(0, frame - w.grab);
      const tight = w.grab < 0 ? 0 : smooth(held / 18);
      mesh.visible = rise > 0.01;
      if (!mesh.visible) return;
      const level = (x: number, z: number): number => WORLD.seaLevel + seaHeight(x, z, time, SEA.chop.value);
      const [rx, rz] = [w.root.x, w.root.z];
      const root = pt.set(rx, level(rx, rz), rz);
      const horiz = Math.hypot(body.x - rx, body.z - rz);
      const lift = (1.6 + 0.5 * horiz) * (1 - 0.65 * tight); // an arch that sags as it draws them
      // The tip: reaching up over the water, then to the body, then the body itself.
      const reach = smooth((rise - 0.3) / 0.7);
      const tip = p3.set(lerp(rx + (body.x - rx) * 0.25, body.x, reach), lerp(root.y + 2.4 * rise, body.y, reach), lerp(rz + (body.z - rz) * 0.25, body.z, reach));
      p0.set(rx, root.y - 1.8, rz);
      p1.set(rx, root.y + lift * 0.85 * rise, rz);
      p2.set(lerp(rx, tip.x, 0.62), root.y + lift * 1.05 * rise * (1 - 0.35 * reach), lerp(rz, tip.z, 0.62));
      const grown = smooth(rise * 1.15); // how much of its length is out of the water
      const coil = smooth((reach - 0.8) / 0.2); // wound about the waist, tighter once it draws
      const around = Math.atan2(body.z - rz, body.x - rx);
      for (let i = 0; i <= STEPS; i++) {
        const s = i / STEPS;
        arch(Math.min(s, 1) * Math.max(grown, 0.04), p0, p1, p2, tip, helix); // (where along the arch: all of it, grown out of the water)
        const sway = (1 - coil) * (1 - 0.6 * tight) * 0.22 * Math.sin(s * 9 - time * 4 + 1.3) * s * (1 - s) * 4;
        side.set(-Math.sin(around), 0, Math.cos(around)).multiplyScalar(sway);
        const wrap = smooth((s - 0.72) / 0.28) * coil; // the last of it winds round the body
        const a = around + Math.PI + (s - 0.72) * Math.PI * 2 * 1.9 * coil + 0.5 * Math.sin(time * 0.9) * coil * (1 - tight); // (it is laid to the side it comes from, and goes round from there, further and further)
        const wr = 0.38 - 0.1 * tight;
        const x = lerp(helix.x + side.x, body.x + Math.cos(a) * wr, wrap);
        const y = lerp(helix.y, body.y + (s - 0.86) * 2.4 * 0.5 + 0.1 * Math.sin(a * 2), wrap);
        const z = lerp(helix.z + side.z, body.z + Math.sin(a) * wr, wrap);
        frames.set([x, y, -z], i * FRAME); // (armBody.ts leans toward +x: turned to stand as it is, its z is the other way)
      }
      for (let pass = 0; pass < 3; pass++) { // (flesh has no corners: where the arch goes over into the coil it is drawn round)
        for (let c = 0; c < 3; c++) {
          let before = frames[c]!;
          for (let i = 1; i < STEPS; i++) {
            const o = i * FRAME + c;
            const here = frames[o]!;
            frames[o] = 0.25 * before + 0.5 * here + 0.25 * frames[o + FRAME]!;
            before = here;
          }
        }
      }
      // The way it runs, and its flat: in to the hollow of the arch at its root, and carried along it from ring to ring, so that no ring of it is wrung against the next...
      within.set(body.x - rx, -1.5, -(body.z - rz));
      let off = 0;
      for (let i = 0; i <= STEPS; i++) {
        const [a, b] = [Math.max(0, i - 1) * FRAME, Math.min(STEPS, i + 1) * FRAME];
        const o = i * FRAME;
        run.set(frames[b]! - frames[a]!, frames[b + 1]! - frames[a + 1]!, frames[b + 2]! - frames[a + 2]!).normalize();
        within.addScaledVector(run, -within.dot(run)).normalize();
        frames.set([run.x, run.y, run.z, within.x, within.y, within.z], o + 3);
        if (i !== HOLDS) continue; // ...and how far it is there from facing what it holds
        helix.set(body.x - frames[o]!, 0, -body.z - frames[o + 2]!);
        off = Math.atan2(helix.dot(side.crossVectors(run, within)), helix.dot(within));
      }
      const passed = Math.min(0.1, Math.max(0, time - turnedAt));
      turnedAt = time;
      if (coil <= 0) twist = off;
      else { // (the near way round, and no faster than flesh turns)
        const more = Math.atan2(Math.sin(off - twist), Math.cos(off - twist));
        twist += clamp(more, -TURNS * passed, TURNS * passed);
      }
      for (let i = 0; i <= STEPS && coil > 0; i++) { // it turns over on itself along its whole length, until its cups lie to the body
        const o = i * FRAME + 3;
        const t = twist * coil * smooth((i / STEPS - 0.12) / 0.8);
        run.fromArray(frames, o);
        within.fromArray(frames, o + 3);
        side.crossVectors(run, within);
        within.multiplyScalar(Math.cos(t)).addScaledVector(side, Math.sin(t)).toArray(frames, o + 3);
      }
      const stout = 0.5 + 0.5 * smooth(rise * 2);
      arm.pose(frames, (i) => armThick(1 - i / STEPS, 1, THICK) * stout * (1 - (0.25 * tight * i) / STEPS), origin, Math.PI / 2);
      // The spray where it breaks the water as it rises, and the wake where it draws the body.
      if (time - wake > (tight > 0 ? 0.05 : 0.14)) {
        wake = time;
        const [px, pz, up, n] = tight > 0 ? [body.x, body.z, level(body.x, body.z), 3] : [rx, rz, root.y, rise < 0.9 ? 4 : 0];
        for (let k = 0; k < n; k++) {
          const t = rand() * Math.PI * 2;
          const v = 0.4 + rand() * 1.4;
          particles.spawn({ x: px + Math.cos(t) * 0.45, y: up + 0.12, z: pz + Math.sin(t) * 0.45, vx: Math.cos(t) * v - w.heading.x * tight * 1.2, vy: 0.9 + rand() * 1.6, vz: Math.sin(t) * v - w.heading.z * tight * 1.2, life: 0.7 + rand() * 0.5, size: 0.35 + rand() * 0.5, grow: 2, color: [0.72, 0.78, 0.76], alpha: 0.5, gravity: 4.5, drag: 0.6 });
        }
      }
    },
  };
}
