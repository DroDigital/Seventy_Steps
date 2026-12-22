/**
 * A flask of lamp oil, seen (round 29): a bottle of brown glass tumbling through the air with its rag alight. Where it lands the oil goes up in a body of fire,
 * smaller ones flung out about it, burning drops and glass flung off; then it burns: a pool of standing flames that runs out from where the glass broke, wavers,
 * and dies from its edge inward as the oil is spent (render/oilFire.ts), lighting the walls about it, and leaves the ground black, its cracks aglow
 * (render/burntGround.ts). 2026-12-22: every flame of it was a glowing disc; they are the simulated fire of the torches and the braziers now
 * (render/looseFires.ts). Render only: it reads the bolts and fire pools of the simulation.
 */

import * as THREE from 'three';
import type { Entity } from '../core/ecs';
import { FLASK } from '../data/fxTuning';
import type { Game } from '../systems/components';
import { createBurntGround } from './burntGround';
import { createHalos } from './halos';
import { kindle, standFire, throwFire } from './looseFires';
import { flameNow, poolFlames, type PoolFlame } from './oilFire';
import { partGeometry } from './playerParts';
import { tint } from './meshKit';
import type { Particles } from './particles';
import { createWorldMaterial } from './worldMaterial';

const rgb = (c: readonly number[], k = 1): [number, number, number] => [c[0] * k, c[1] * k, c[2] * k];
const SMOKE: [number, number, number] = [0.13, 0.115, 0.11]; // lamp oil's: black
const LIT_SMOKE: [number, number, number] = [0.42, 0.2, 0.09]; // and as the fire under it lights it
const GLOW: [number, number, number] = [1, 0.82, 0.42];
const SPENT: [number, number, number] = [0.55, 0.1, 0.03];

/** Recenter the hand prop on the existing effect and keep the flight silhouette legible. */
const bottle = () => partGeometry(['prop_flask']).translate(0, 0.185, -0.02).scale(1.4, 1.4, 1.4);

export interface FlaskFx {
  update(alpha: number, time: number): void;
}

interface Pool {
  born: number; // the render second it landed
  life: number; // seconds, all of it
  flames: readonly (PoolFlame & { y: number })[]; // `y`: the ground under it, from the pool's middle
}

export function createFlaskFx(scene: THREE.Scene, g: Game, particles: Particles): FlaskFx {
  // (round 116: the world shader places instances only when asked to; until then every flask in flight was drawn at the world's origin)
  const flasks = new THREE.InstancedMesh(bottle(), createWorldMaterial({ texture: 'water', emissive: 0.45, vertexColors: true, instanced: true }), FLASK.capacity);
  const rags = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.035, 0.055, 0.13, 6), createWorldMaterial({ texture: 'cloth', emissive: 0.5, vertexColors: true, instanced: true }), FLASK.capacity);
  tint(rags.geometry, [0.34, 0.15, 0.06]); // a twist of rag, charring
  for (const m of [flasks, rags]) {
    m.frustumCulled = false;
    scene.add(m);
  }
  const halos = createHalos(24, 0.5);
  scene.add(halos.mesh);
  const burnt = createBurntGround(scene, (x, z) => g.world.ground(x, z));
  const pools = new Map<Entity, Pool>();
  const flashes: { x: number; y: number; z: number; r: number; t0: number }[] = [];
  let last = -1;
  let seed = 13;
  const rand = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const spread = (k: number): number => (rand() - 0.5) * 2 * k;
  const some = (perSecond: number, dt: number, make: () => void): void => {
    for (let k = perSecond * dt; k > 0; k--) if (k >= 1 || rand() < k) make();
  };
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const axis = new THREE.Vector3();
  const blown = new THREE.Vector3();
  const [at, size, up] = [new THREE.Vector3(), new THREE.Vector3(1, 1, 1), new THREE.Vector3(0, 0.26, 0)];

  const ember = (x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number): void =>
    particles.spawn({ x, y, z, vx, vy, vz, life, size: 0.045 + rand() * 0.035, grow: 0.5, color: GLOW, colorEnd: SPENT, alpha: 1, glow: true, drag: 0.6, hold: 0.4, shape: 'streak', stretch: 0.3 });
  const smoke = (x: number, y: number, z: number, s: number, life: number): void =>
    particles.spawn({
      x, y, z, vx: spread(0.3), vy: 1.1 + rand() * 0.8, vz: spread(0.3), life, size: s, grow: 3.4, color: LIT_SMOKE, colorMid: SMOKE, colorEnd: SMOKE, alpha: 0.34, glow: true, drag: 0.35, hold: 0.12, drift: 0.6,
      shape: 'puff', thick: rand(), rot: rand() * 6.28, spin: spread(0.25),
    });

  /** Where a flask has landed: the oil goes up. */
  function burst(x: number, y: number, z: number, r: number, time: number): void {
    const b = FLASK.burst;
    flashes.push({ x, y: y + 0.5, z, r: r * 1.7, t0: time });
    throwFire(x, y - 0.05, z, r * b.tall, { gain: 1.25, vy: 0.5 });
    throwFire(x, y - 0.05, z, r * b.tall * 0.72, { gain: 1.1, delay: 0.07, own: rand() });
    for (let i = 0; i < b.skirts; i++) { // flung out low, one after another
      const a = ((i + rand() * 0.7) / b.skirts) * Math.PI * 2;
      const [s, d] = [r * (1.5 + rand() * 1.1), r * (0.15 + 0.2 * rand())];
      throwFire(x + Math.sin(a) * d, y - 0.05, z + Math.cos(a) * d, r * (0.5 + 0.42 * rand()), { vx: Math.sin(a) * s, vz: Math.cos(a) * s, drag: 3.2, delay: rand() * 0.09, pace: 0.95 + 0.4 * rand() });
    }
    const floor = y + 0.03;
    for (let i = 0; i < b.drops; i++) { // burning oil: it falls, and burns a moment where it lies
      const a = rand() * Math.PI * 2;
      const s = 1.2 + rand() * 4.6;
      particles.spawn({ x, y: y + 0.35, z, vx: Math.sin(a) * s, vy: 2.2 + rand() * 5, vz: Math.cos(a) * s, life: 0.7 + rand() * 0.9, size: 0.06 + rand() * 0.07, grow: 0.5, color: [1, 0.9, 0.62], colorMid: rgb(FLASK.colour.flame), colorEnd: SPENT, alpha: 1, glow: true, gravity: 12, drag: 0.25, hold: 0.55, shape: 'streak', stretch: 0.16, floor, bounce: 0.18 });
    }
    for (let i = 0; i < b.shards; i++) {
      const a = rand() * Math.PI * 2;
      const s = 2.5 + rand() * 5;
      particles.spawn({ x, y: y + 0.25, z, vx: Math.cos(a) * s, vy: 3 + rand() * 4.5, vz: Math.sin(a) * s, life: 0.8 + rand() * 0.5, size: 0.07 + rand() * 0.06, grow: 1, color: rgb(FLASK.colour.glass, 1.4), alpha: 1, gravity: 14, drag: 0.2, shape: 'shard', spin: spread(14), floor });
    }
    for (let i = 0; i < b.smoke; i++) smoke(x + spread(r * 0.45), y + r * (0.7 + 0.5 * rand()), z + spread(r * 0.45), 0.5 + rand() * 0.4, 1.6 + rand() * 1.1);
  }

  /** The oil burning: its flames, the ground alight under them, its light, and what it gives off. */
  function burning(id: Entity, h: { life: number; radius: number }, x: number, y: number, z: number, time: number, dt: number): void {
    let pool = pools.get(id);
    if (!pool) {
      const life = Math.max(0.5, h.life / 60);
      const own = Math.abs(Math.sin(x * 12.9898 + z * 78.233 + id)) % 1;
      const near = (dx: number, dz: number): number => { const d = g.world.ground(x + dx, z + dz) - y; return Math.abs(d) > 0.7 ? 0 : d; }; // (its feet follow the ground; past a step's edge they keep to the pool's)
      pools.set(id, (pool = { born: time, life, flames: poolFlames(h.radius, own).map((f) => ({ ...f, y: near(f.x, f.z) })) }));
      burst(x, y, z, h.radius, time);
    }
    const [age, left] = [time - pool.born, h.life / 60];
    let share = 0; // of its fire that stands now
    for (const f of pool.flames) {
      const now = flameNow(f, age, left);
      if (now.height < 0.05) continue;
      share += now.height / f.height;
      standFire(x + f.x, y + f.y - 0.02, z + f.z, now.height, { form: f.form, own: f.own, gain: now.gain });
    }
    share /= pool.flames.length;
    const run = Math.min(1, age / FLASK.pool.runs);
    burnt.burn(id, { x, y, z }, h.radius * FLASK.burnt.reach, 0.25 + 0.75 * run, Math.min(1, share * 1.3), time, { seconds: FLASK.burnt.seconds, cools: FLASK.burnt.cools });
    const flare = Math.max(0, 1 - age / 0.5);
    const power = Math.min(1, share * 1.25) * FLASK.light.power + flare * flare * (FLASK.light.burst - FLASK.light.power);
    kindle(id, { x, y: y + FLASK.light.height, z, kind: 'fire', flame: 0, halo: h.radius * 1.5, haloGain: 0.42, power });
    const area = h.radius * h.radius * Math.PI * Math.min(1, share);
    some(FLASK.pool.embers * area, dt, () => ember(x + spread(h.radius * 0.75), y + 0.3 + rand() * 0.5, z + spread(h.radius * 0.75), spread(0.7), 1.5 + rand() * 1.9, spread(0.7), 0.8 + rand() * 0.9));
    some(FLASK.pool.smoke * area, dt, () => smoke(x + spread(h.radius * 0.6), y + 1 + rand() * 0.5, z + spread(h.radius * 0.6), 0.42 + rand() * 0.25, 1.6 + rand() * 1.2));
  }

  return {
    update(alpha, time) {
      const dt = last < 0 ? 0 : Math.min(0.1, Math.max(0, time - last));
      last = time;
      const c = g.ecs.c;
      halos.begin();
      // Flasks in flight: the bottle, its rag, and what it leaves behind.
      let n = 0;
      for (const [id, b] of c.bolt) {
        const tr = c.transform.get(id);
        if (!b.pool?.fire || b.faction !== 'player' || !tr || n >= FLASK.capacity) continue;
        at.set(tr.prev.x + (tr.pos.x - tr.prev.x) * alpha, tr.prev.y + (tr.pos.y - tr.prev.y) * alpha, tr.prev.z + (tr.pos.z - tr.prev.z) * alpha);
        axis.set(b.vel.z, 0.2, -b.vel.x).normalize(); // tumbles end over end along its flight
        q.setFromAxisAngle(axis, time * 13 + id);
        flasks.setMatrixAt(n, m4.compose(at, q, size));
        const rag = up.clone().applyQuaternion(q).add(at);
        rags.setMatrixAt(n, m4.compose(rag, q, size));
        n++;
        // Its flame streams away behind it, against the way it flies.
        blown.set(-b.vel.x, -b.vel.y, -b.vel.z).multiplyScalar(1 / Math.max(1, Math.hypot(b.vel.x, b.vel.y, b.vel.z))).add({ x: 0, y: 0.45, z: 0 }).normalize();
        standFire(rag.x, rag.y, rag.z, FLASK.trail.rag, { own: (id * 0.37) % 1, axis: [blown.x, blown.y, blown.z] });
        standFire(rag.x, rag.y, rag.z, FLASK.trail.rag * 0.6, { own: (id * 0.71) % 1, gain: 1.2, axis: [blown.x, blown.y, blown.z] });
        halos.put(rag.x, rag.y, rag.z, 0.95 + 0.12 * Math.sin(time * 31 + id), FLASK.colour.flame, 0.5);
        some(FLASK.trail.embers, dt, () => ember(rag.x + spread(0.05), rag.y + spread(0.05), rag.z + spread(0.05), -b.vel.x * 0.12 + spread(0.6), 0.2 + rand() * 0.7, -b.vel.z * 0.12 + spread(0.6), 0.35 + rand() * 0.45));
        some(FLASK.trail.smoke, dt, () => smoke(rag.x, rag.y, rag.z, 0.15 + rand() * 0.1, 0.7 + rand() * 0.5));
      }
      for (const m of [flasks, rags]) {
        m.count = n;
        m.instanceMatrix.needsUpdate = true;
      }
      for (const [id, h] of c.hazard) {
        const p = h.fire ? c.transform.get(id)?.pos : undefined;
        if (p) burning(id, h, p.x, p.y, p.z, time, dt);
      }
      for (const id of pools.keys()) {
        if (c.hazard.has(id)) continue;
        pools.delete(id);
        kindle(id, null);
      }
      burnt.update(time);
      for (let i = flashes.length - 1; i >= 0; i--) {
        const f = flashes[i];
        const k = (time - f.t0) / FLASK.burst.flash;
        if (k >= 1) flashes.splice(i, 1);
        else halos.put(f.x, f.y, f.z, f.r * (0.7 + 0.5 * k), FLASK.colour.core, 1.1 * (1 - k) * (1 - k));
      }
      halos.end();
    },
  };
}
