/**
 * What moves in a walled court (round 68; world/enclosure.ts `Living`, laid by the enclosure that has it): the black river about an island,
 * a sheet of dark water in the bed the ground was sunk to, flowing round it, with pale mists that slide over it; and the spillway of a dam,
 * a curtain of grey dust that pours down it and breaks at its foot. Each is made when the investigator is within its reach and put away
 * beyond it, and costs what its mesh and its few sprites a second cost (a river is some 3,000 triangles in one draw). Render only.
 */

import * as THREE from 'three';
import type { V3 } from '../core/geom';
import type { Game } from '../systems/components';
import type { Living } from '../world/enclosure';
import { monumentsOf } from '../world/monumentPlan';
import { worldLayout } from '../world/placements';
import { roomEmits } from '../world/roomAir';
import { scenesOf } from '../world/scenePlan';
import { surface } from '../world/terrain';
import type { Rgb } from './palette';
import type { Particles } from './particles';
import { poolMesh, riverMesh, type River } from './poolMesh';

const NEAR = 120; // metres past a court's far side that its life is drawn
const MIST: Rgb = [0.52, 0.58, 0.68];
const DUST: Rgb = [0.68, 0.68, 0.72];
const SPEED = 0.9; // m/s: how fast the mists slide along the river, and the water's flow in the same sense
const EMIT_REACH = 70; // metres from a place's source that it lets go (round 71)

export interface CourtLife {
  update(camera: V3, time: number, hidden: boolean): void;
}

type Spill = Extract<Living, { kind: 'spill' }>;
type Emitter = Extract<Living, { kind: 'emit' }>;

export function createCourtLife(scene: THREE.Scene, g: Game, particles: Particles): CourtLife {
  interface Life { l: Living; reach: number; mesh: THREE.Mesh | null; owed: number; last: number }
  const lives: Life[] = [];
  /** A source let go within its own reach; a sheet of water, a river or a spillway seen from `past` metres of its middle. */
  const live = (l: Living, past: number): void => void lives.push({ l, reach: l.kind === 'emit' ? (l.reach ?? EMIT_REACH) + (l.r ?? Math.hypot((l.to?.x ?? l.x) - l.x, (l.to?.z ?? l.z) - l.z) / 2) : past, mesh: null, owed: 0, last: -1 });
  for (const a of worldLayout().arenas) for (const l of a.house?.living ?? []) live(l, Math.hypot(a.house!.rect.x1 - a.house!.rect.x0, a.house!.rect.z1 - a.house!.rect.z0) / 2 + NEAR);
  for (const d of worldLayout().dungeons) for (const l of roomEmits(d.layout)) live(l, NEAR); // 2026-12-12: the air of the dungeons' rooms (world/roomAir.ts)
  const entered = new Set<string>();
  /** What a realm's secrets and monuments breathe, and their pools, from the first time it is stood in (2026-12-25; world/scenePlan.ts, monumentPlan.ts). */
  const enter = (region: string): void => {
    if (entered.has(region)) return;
    entered.add(region);
    for (const s of [...scenesOf(region), ...monumentsOf(region)]) for (const l of s.living) live(l, NEAR);
  };
  const ground = (x: number, z: number, fallback: number): number => particles.ground?.(x, z) ?? fallback;
  const rand = (lo: number, hi: number): number => lo + (hi - lo) * Math.random();

  function river(c: (typeof lives)[number], r: River, dt: number): void {
    c.owed += 9 * dt; // mists a second
    for (; c.owed >= 1; c.owed--) {
      const rad = rand(r.inner + 1, r.outer - 1);
      const th = Math.atan2(r.front.z, r.front.x) + rand(0.2, Math.PI * 2 - 0.2);
      const [x, z] = [r.x + Math.cos(th) * rad, r.z + Math.sin(th) * rad];
      particles.spawn({ x, y: r.y - r.level + rand(0.3, 2.2), z, vx: -Math.sin(th) * SPEED, vz: Math.cos(th) * SPEED, vy: 0.02, life: rand(6, 9), size: rand(2, 3.4), grow: 1.5, color: MIST, alpha: 0.3, drag: 0.05, shape: 'wisp' }); // a wraith, carried round with the current
    }
  }

  function spill(c: (typeof lives)[number], s: Spill, dt: number): void {
    c.owed += 24 * dt; // a second's dust
    const across = { x: -s.face.z, z: s.face.x };
    for (; c.owed >= 1; c.owed--) {
      const u = rand(-0.5, 0.5) * s.width;
      const [x, z] = [s.x + across.x * u, s.z + across.z * u];
      const floor = ground(x + s.face.x * 2, z + s.face.z * 2, s.y);
      particles.spawn({ x, y: s.y + s.top, z, vx: s.face.x * rand(0.5, 1.2), vz: s.face.z * rand(0.5, 1.2), vy: rand(-0.6, 0), life: rand(1.3, 1.9), size: rand(0.5, 0.9), grow: 1.8, color: DUST, alpha: 0.5, gravity: 6, drag: 0.5, floor, shape: 'wisp' });
      if (Math.random() < 0.15) particles.spawn({ x: x + s.face.x * 1.5, y: floor + 0.4, z: z + s.face.z * 1.5, vx: s.face.x * 0.5, vz: s.face.z * 0.5, vy: 0.15, life: rand(1.8, 2.6), size: rand(1.4, 2.2), grow: 2.2, color: DUST, alpha: 0.28, drag: 0.3, shape: 'wisp' }); // and it breaks at the foot
    }
  }

  /** A place's source (world/placeEmit.ts): its births this frame, each at a place of its disc or line, at the height asked over the ground there. */
  function emit(c: (typeof lives)[number], e: Emitter, dt: number): void {
    c.owed += e.rate * dt;
    for (; c.owed >= 1; c.owed--) {
      const t = Math.random();
      let [x, z] = [e.x, e.z];
      if (e.to) [x, z] = [e.x + (e.to.x - e.x) * t, e.z + (e.to.z - e.z) * t];
      else if (e.r) {
        const [th, rad] = [Math.random() * Math.PI * 2, Math.sqrt(Math.random()) * e.r];
        [x, z] = [e.x + Math.cos(th) * rad, e.z + Math.sin(th) * rad];
      }
      const dir = Math.random() * Math.PI * 2;
      const [dx, dz] = [Math.cos(dir) * (e.drift ?? 0) * Math.random(), Math.sin(dir) * (e.drift ?? 0) * Math.random()];
      particles.spawn({
        x, y: (e.base ?? ground(x, z, 0)) + rand(e.y[0], e.y[1]), z, vx: dx + (e.flow?.x ?? 0), vy: e.rise ?? 0, vz: dz + (e.flow?.z ?? 0), life: rand(e.life[0], e.life[1]), size: rand(e.size[0], e.size[1]), grow: e.grow,
        color: [e.colour[0], e.colour[1], e.colour[2]], ...(e.end && { colorEnd: [e.end[0], e.end[1], e.end[2]] as [number, number, number] }), alpha: e.alpha, gravity: e.gravity, drag: e.drag, shape: e.shape ?? 'wisp', glow: e.glow, spin: e.spin, hold: e.hold,
      });
    }
  }

  return {
    update(camera, time, hidden) {
      if (g.overworld?.region) enter(g.overworld.region);
      for (const c of lives) {
        const near = !hidden && Math.hypot(camera.x - c.l.x, camera.z - c.l.z) < c.reach;
        if (c.l.kind === 'river' || c.l.kind === 'pool') {
          if (near && !c.mesh) scene.add((c.mesh = c.l.kind === 'river' ? riverMesh(c.l, surface) : poolMesh(c.l, surface)));
          if (!near && c.mesh) {
            scene.remove(c.mesh);
            c.mesh.geometry.dispose();
            (c.mesh.material as THREE.Material).dispose();
            c.mesh = null;
          }
        }
        const dt = c.last < 0 ? 0 : Math.min(0.1, Math.max(0, time - c.last));
        c.last = time;
        if (!near || !g.overworld) continue;
        if (c.l.kind === 'river') river(c, c.l, dt);
        else if (c.l.kind === 'emit') emit(c, c.l, dt);
        else if (c.l.kind === 'spill') spill(c, c.l, dt);
      }
    },
  };
}
