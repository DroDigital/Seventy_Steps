/**
 * A flask of lamp oil, seen (round 29): a bottle of brown glass tumbling through the air with its rag alight. Where it lands the oil goes up in a body of fire,
 * smaller ones flung out about it, burning drops and glass flung off; the pool it leaves burning is render/poolFire.ts's. 2026-12-22: every flame of it was a
 * glowing disc; they are the simulated fire of the torches and the braziers now (render/looseFires.ts). 2026-12-23: with a salt in it, it burns in the salt's colour
 * (data/salts.ts), and permanganate of potash goes up in a wider body of fire than the pool it leaves. Render only: it reads the simulation's bolts and pools.
 */

import * as THREE from 'three';
import type { Entity } from '../core/ecs';
import { FLASK } from '../data/fxTuning';
import { SALTS, type SaltId } from '../data/salts';
import type { Game } from '../systems/components';
import { addWave } from './blastWaves';
import { flameColour, type FlameHue } from './flameRamp';
import { createHalos } from './halos';
import { standFire, throwFire } from './looseFires';
import { tint } from './meshKit';
import type { Particles } from './particles';
import { partGeometry } from './playerParts';
import { emberOf, oilSmoke, saltHue, spentOf } from './poolFire';
import { createWorldMaterial } from './worldMaterial';

const rgb = (c: readonly number[], k = 1): [number, number, number] => [c[0] * k, c[1] * k, c[2] * k];
/** What a flask's flame glows with: the common one's own two colours, or its hue's. */
const glowOf = (hue: FlameHue, part: 'flame' | 'core'): [number, number, number] => rgb(hue === 'warm' ? FLASK.colour[part] : flameColour(hue, part === 'flame' ? 0.62 : 0.8));

/** Recenter the hand prop on the existing effect and keep the flight silhouette legible. */
const bottle = () => partGeometry(['prop_flask']).translate(0, 0.185, -0.02).scale(1.4, 1.4, 1.4);

export interface FlaskFx {
  update(alpha: number, time: number): void;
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
  const landed = new Set<Entity>(); // the pools whose landing has been seen
  const flashes: { x: number; y: number; z: number; r: number; t0: number; hue: FlameHue }[] = [];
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

  const ember = (x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, hue: FlameHue): void => particles.spawn(emberOf(x, y, z, vx, vy, vz, life, rand, hue));
  const smoke = (x: number, y: number, z: number, s: number, life: number, hue: FlameHue): void => particles.spawn(oilSmoke(x, y, z, s, life, rand, hue));

  /** Where a flask has landed: the oil goes up, as wide as its pool, or as its salt's burst reaches. */
  function burst(x: number, y: number, z: number, pool: number, time: number, salt?: SaltId): void {
    const b = FLASK.burst;
    const hue = saltHue(salt);
    const blast = salt && SALTS[salt].burst;
    const r = blast ? blast.radius * b.blast : Math.min(pool, b.widest); // (a wide pool is thin oil: it runs, and does not go up the higher for it)
    if (blast) addWave({ x, z }, b.wave, time);
    flashes.push({ x, y: y + 0.5, z, r: r * 1.7, t0: time, hue });
    throwFire(x, y - 0.05, z, r * b.tall, { hue, gain: 1.25, vy: 0.5 });
    throwFire(x, y - 0.05, z, r * b.tall * 0.72, { hue, gain: 1.1, delay: 0.07, own: rand() });
    for (let i = 0; i < b.skirts; i++) { // flung out low, one after another
      const a = ((i + rand() * 0.7) / b.skirts) * Math.PI * 2;
      const [s, d] = [r * (1.5 + rand() * 1.1), r * (0.15 + 0.2 * rand())];
      throwFire(x + Math.sin(a) * d, y - 0.05, z + Math.cos(a) * d, r * (0.5 + 0.42 * rand()), { hue, vx: Math.sin(a) * s, vz: Math.cos(a) * s, drag: 3.2, delay: rand() * 0.09, pace: 0.95 + 0.4 * rand() });
    }
    const floor = y + 0.03;
    for (let i = 0; i < b.drops; i++) { // burning oil: it falls, and burns a moment where it lies
      const a = rand() * Math.PI * 2;
      const s = 1.2 + rand() * 4.6;
      particles.spawn({ x, y: y + 0.35, z, vx: Math.sin(a) * s, vy: 2.2 + rand() * 5, vz: Math.cos(a) * s, life: 0.7 + rand() * 0.9, size: 0.06 + rand() * 0.07, grow: 0.5, color: hue === 'warm' ? [1, 0.9, 0.62] : rgb(flameColour(hue, 0.9)), colorMid: glowOf(hue, 'flame'), colorEnd: spentOf(hue), alpha: 1, glow: true, gravity: 12, drag: 0.25, hold: 0.55, shape: 'streak', stretch: 0.16, floor, bounce: 0.18 });
    }
    for (let i = 0; i < b.shards; i++) {
      const a = rand() * Math.PI * 2;
      const s = 2.5 + rand() * 5;
      particles.spawn({ x, y: y + 0.25, z, vx: Math.cos(a) * s, vy: 3 + rand() * 4.5, vz: Math.sin(a) * s, life: 0.8 + rand() * 0.5, size: 0.07 + rand() * 0.06, grow: 1, color: rgb(FLASK.colour.glass, 1.4), alpha: 1, gravity: 14, drag: 0.2, shape: 'shard', spin: spread(14), floor });
    }
    for (let i = 0; i < b.smoke; i++) smoke(x + spread(r * 0.45), y + r * (0.7 + 0.5 * rand()), z + spread(r * 0.45), 0.5 + rand() * 0.4, 1.6 + rand() * 1.1, hue);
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
        const hue = saltHue(b.salt);
        // Its flame streams away behind it, against the way it flies.
        blown.set(-b.vel.x, -b.vel.y, -b.vel.z).multiplyScalar(1 / Math.max(1, Math.hypot(b.vel.x, b.vel.y, b.vel.z))).add({ x: 0, y: 0.45, z: 0 }).normalize();
        standFire(rag.x, rag.y, rag.z, FLASK.trail.rag, { hue, full: FLASK.trail.rag, own: (id * 0.37) % 1, axis: [blown.x, blown.y, blown.z] });
        standFire(rag.x, rag.y, rag.z, FLASK.trail.rag * 0.6, { hue, full: FLASK.trail.rag * 0.6, own: (id * 0.71) % 1, gain: 1.2, axis: [blown.x, blown.y, blown.z] });
        halos.put(rag.x, rag.y, rag.z, 0.95 + 0.12 * Math.sin(time * 31 + id), glowOf(hue, 'flame'), 0.5);
        some(FLASK.trail.embers, dt, () => ember(rag.x + spread(0.05), rag.y + spread(0.05), rag.z + spread(0.05), -b.vel.x * 0.12 + spread(0.6), 0.2 + rand() * 0.7, -b.vel.z * 0.12 + spread(0.6), 0.35 + rand() * 0.45, hue));
        some(FLASK.trail.smoke, dt, () => smoke(rag.x, rag.y, rag.z, 0.15 + rand() * 0.1, 0.7 + rand() * 0.5, hue));
      }
      for (const m of [flasks, rags]) {
        m.count = n;
        m.instanceMatrix.needsUpdate = true;
      }
      for (const [id, h] of c.hazard) {
        const p = h.fire && h.faction === 'player' && !landed.has(id) ? c.transform.get(id)?.pos : undefined;
        if (!p) continue;
        landed.add(id);
        burst(p.x, p.y, p.z, h.radius, time, h.salt);
      }
      for (const id of landed) if (!c.hazard.has(id)) landed.delete(id);
      for (let i = flashes.length - 1; i >= 0; i--) {
        const f = flashes[i];
        const k = (time - f.t0) / FLASK.burst.flash;
        if (k >= 1) flashes.splice(i, 1);
        else halos.put(f.x, f.y, f.z, f.r * (0.7 + 0.5 * k), glowOf(f.hue, 'core'), 1.1 * (1 - k) * (1 - k));
      }
      halos.end();
    },
  };
}
