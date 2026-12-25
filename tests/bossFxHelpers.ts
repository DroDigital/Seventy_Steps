/**
 * Every move of one creature, fired in the arena with the whole render side of its attacks running beside the simulation (round 51): its model
 * posed as it moves, the effects themselves (render/bossFx.ts) and a stand-in for the particles only. Nothing may throw, and nothing be left not
 * a number, in a particle or in any batch that draws.
 */

import * as THREE from 'three';
import { vi } from 'vitest';
import { emptyInput } from '../src/core/input';
import { createBossFx } from '../src/render/bossFx';
import { KIND } from '../src/render/decals';
import { createGroundFx } from '../src/render/groundFx';
import { MODEL_STEPS } from '../src/render/models/modelSteps';
import { CAPACITY, PARTICLE_SHAPES, type ParticleSpec, type Particles } from '../src/render/particles';
import { moveDef, startMove } from '../src/systems/actions';
import { stepGame } from '../src/systems/game';
import { bossGame } from './bossHelpers';
import { rigOf } from './modelRig';

const SKIP = new Set(['stagger', 'guardBreak', 'parried', 'death', 'interrupted']);
const LOOKED = 6; // the batches are read through once in so many pictures

export interface FxAudit {
  moves: string[]; // fired
  bad: string[]; // what was left not a number or out of its range
  spawned: number;
  peakLive: number; // most particles alive at once
  peakDecals: number; // most marks on the ground in one picture
  scars: number; // most of them burnt ground
  perMove: Record<string, number>; // particles each move threw
  drew: Record<string, number>; // ...and the pictures in which it drew anything at all: a particle, a mark, a track, a sheet of matter, a beam
}

/** How many of its things the batch `m` draws. */
function drawn(m: THREE.Object3D): number {
  if (!m.visible) return 0;
  if (m instanceof THREE.InstancedMesh) return m.count;
  if (!(m instanceof THREE.Mesh)) return 0;
  const geo = m.geometry as THREE.BufferGeometry;
  return geo instanceof THREE.InstancedBufferGeometry ? (Number.isFinite(geo.instanceCount) ? geo.instanceCount : 0) : Number.isFinite(geo.drawRange.count) ? geo.drawRange.count : 0;
}

/** The names of the attributes of `m`, of the `n` it draws, that hold what is not a number. */
function broken(m: THREE.Mesh, n: number): string[] {
  const out: string[] = [];
  const whole = (a: ArrayLike<number>, count: number): boolean => {
    for (let i = 0; i < count; i++) if (!Number.isFinite(a[i]!)) return false;
    return true;
  };
  if (m instanceof THREE.InstancedMesh && !whole(m.instanceMatrix.array, n * 16)) out.push('matrix');
  for (const [name, a] of Object.entries((m.geometry as THREE.BufferGeometry).attributes)) {
    if (a instanceof THREE.InstancedBufferAttribute && !whole(a.array, Math.min(a.count, n) * a.itemSize)) out.push(name);
  }
  return out;
}

export function fxAudit(id: string): FxAudit {
  vi.stubGlobal('__DEMO__', false);
  const { g, boss } = bossGame(id, undefined, 7);
  const c = g.ecs.c;
  const me = c.health.get(g.player.id)!;
  me.hp = me.max = 1e7;
  c.brain.delete(boss);
  c.layer.delete(boss); // (one that is only there by the resonator's light is there)
  const rig = rigOf(g, boss, id);
  if (rig) MODEL_STEPS.own.add(boss);
  const bad = new Set<string>();
  const alive: number[] = [];
  const audit: FxAudit = { moves: [], bad: [], spawned: 0, peakLive: 0, peakDecals: 0, scars: 0, perMove: {}, drew: {} };
  let [time, current, picture] = [0, '', 0];
  const particles = {
    spawn(p: ParticleSpec) {
      audit.spawned++;
      audit.perMove[current] = (audit.perMove[current] ?? 0) + 1;
      for (const n of [p.x, p.y, p.z, p.vx, p.vy, p.vz, p.life, p.size, p.alpha, p.grow, p.spin, p.rot]) if (n !== undefined && !Number.isFinite(n)) bad.add(`${current}: a particle not finite`);
      if (!(p.life > 0 && p.life < 6 && p.size > 0 && p.size < 12)) bad.add(`${current}: a particle of ${p.life} s, ${p.size} m`);
      if (p.shape && !PARTICLE_SHAPES.includes(p.shape)) bad.add(`${current}: shape ${p.shape}`);
      if ([...p.color, ...(p.colorMid ?? []), ...(p.colorEnd ?? [])].some((n) => !Number.isFinite(n) || n < 0)) bad.add(`${current}: a particle's colour`);
      alive.push(time + p.life);
    },
    update() {},
  } as Particles;
  const scene = new THREE.Scene();
  const fx = createBossFx(scene, g, particles, createGroundFx(), undefined, undefined, undefined, (e) => (e === boss ? rig?.posed : undefined));
  const decals = scene.getObjectByName('fx:decals') as THREE.InstancedMesh;
  const shapes = decals.geometry.getAttribute('aShape');
  const camera = new THREE.PerspectiveCamera();
  camera.position.set(0, 5, 20);
  camera.updateMatrixWorld();
  const act = c.actor.get(boss)!;
  for (const move of Object.keys(act.moves)) {
    if (SKIP.has(move)) continue;
    audit.moves.push(move);
    current = `${id}/${move}`;
    startMove(act, move);
    const frames = (moveDef(act)?.frames ?? 60) + 60;
    for (let f = 0; f < frames; f++) {
      for (const k of [...c.brain.keys()]) if (k !== g.player.id) c.brain.delete(k); // (2026-12-07: what it summons stands still; the audit counts the summoner's own)
      stepGame(g, emptyInput());
      time += 1 / 60;
      for (let i = alive.length - 1; i >= 0; i--) if (alive[i]! <= time) alive.splice(i, 1);
      rig?.pose();
      const before = audit.spawned;
      fx.update(1, time, camera);
      audit.peakLive = Math.max(audit.peakLive, alive.length);
      audit.peakDecals = Math.max(audit.peakDecals, decals.count);
      let [any, scars] = [audit.spawned > before || decals.count > 0, 0];
      for (let i = 0; i < decals.count; i++) if (shapes.getX(i) === KIND.scar) scars++;
      audit.scars = Math.max(audit.scars, scars);
      if (picture++ % LOOKED === 0) {
        scene.traverse((m) => {
          const n = drawn(m);
          if (!n) return;
          any = true;
          for (const name of broken(m as THREE.Mesh, n)) bad.add(`${current}: ${m.name || 'a batch'}'s ${name} not finite`);
        });
      }
      if (any) audit.drew[current] = (audit.drew[current] ?? 0) + 1;
      if (alive.length > CAPACITY) bad.add(`${current}: ${alive.length} particles alive`);
      if (c.health.get(boss) && (c.health.get(boss)!.hp <= 0 || c.dead.has(boss))) break;
    }
    for (const e of [...c.bolt.keys()]) g.ecs.despawn(e);
  }
  MODEL_STEPS.own.delete(boss);
  audit.bad = [...bad];
  return audit;
}
