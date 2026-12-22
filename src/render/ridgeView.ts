/**
 * The ridge a burrower sends out (2026-12-21, Phase 16b; the bhole's `dhole_tunnel`: a wave whose lane is of `earth`, data/moves.ts
 * LaneLook): the ground heaves up along the line in one mound after another as the front passes under it, the newest the highest, then
 * slumps to a low ridge and sinks back, with clods and a few old bones thrown off the front. The lane is drawn before it comes
 * (render/telegraphs.ts); a lane of water is surgeView.ts's. Render only.
 */

import * as THREE from 'three';
import type { Game } from '../systems/components';
import { smoothstep } from '../world/land';
import type { Rgb } from './palette';
import type { Particles } from './particles';
import { createWorldMaterial } from './worldMaterial';

/** Metres between one mound and the next, and half a mound's length: they overlap into one ridge. */
const STEP = 0.45;
const HALF_LENGTH = 0.65;

/** A mound's life in seconds: up, slumped to the low ridge it leaves (`LOW` of its height), and gone. */
const UP = 0.1;
const SLUMPED = 0.5;
const GONE = 1.8;
const LOW = 0.4;

const ACROSS = 9;
const ALONG = 7;
const EARTH: Rgb = [0.34, 0.27, 0.2];
const DUST: Rgb = [0.42, 0.37, 0.3];
const BONE: Rgb = [0.78, 0.75, 0.66];

/** The share of its height a mound stands at, `age` seconds after the front came under it. */
export function heaveAt(age: number): number {
  if (age <= 0 || age >= GONE) return 0;
  if (age < UP) return age / UP;
  if (age < SLUMPED) return 1 - (1 - LOW) * smoothstep(UP, SLUMPED, age);
  return LOW * (1 - smoothstep(SLUMPED, GONE, age));
}

/** One mound of broken ground, unit wide (x from -1 to 1) and long (z from -1 to 1), lumpy, its rim on the ground and its top near 1. */
export function heaveGeometry(): THREE.BufferGeometry {
  const pos: number[] = [];
  const col: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  const row = ALONG + 1;
  for (let i = 0; i <= ACROSS; i++) {
    const x = (i / ACROSS) * 2 - 1;
    for (let j = 0; j <= ALONG; j++) {
      const z = (j / ALONG) * 2 - 1;
      const lump = 0.8 + 0.2 * Math.sin(i * 2.9 + j * 4.3);
      const y = Math.sqrt((1 - x * x) * (1 - z * z)) * lump;
      const tone = 0.55 + 0.35 * y * lump; // dark and damp from under, paler where it has crumbled
      pos.push(x, y, z);
      col.push(tone, tone * 0.93, tone * 0.84);
      uv.push(x * 0.6, z * 0.6);
      if (i < ACROSS && j < ALONG) {
        const a = i * row + j;
        index.push(a, a + 1, a + row, a + row, a + 1, a + row + 1);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return geo;
}

interface Heave {
  mesh: THREE.Mesh;
  born: number;
  tall: number;
}

export interface RidgeView {
  update(alpha: number, time: number): void;
}

const rand = (a: number, b: number): number => a + (b - a) * Math.random();

export function createRidgeView(scene: THREE.Scene, g: Game, particles: Particles): RidgeView {
  const c = g.ecs.c;
  let made: { geometry: THREE.BufferGeometry; material: THREE.ShaderMaterial } | undefined; // made with the first ridge, not as the world loads
  const live: Heave[] = [];
  const spare: THREE.Mesh[] = [];
  const come = new Map<number, number>(); // metres along its lane each ridge has been thrown up so far

  const mound = (): THREE.Mesh => {
    if (!made) {
      const material = createWorldMaterial({ texture: 'dirt', uvScale: [1, 1], vertexColors: true });
      material.side = THREE.DoubleSide;
      made = { geometry: heaveGeometry(), material };
    }
    const mesh = spare.pop() ?? new THREE.Mesh(made.geometry, made.material);
    scene.add(mesh);
    return mesh;
  };

  const heave = (x: number, z: number, yaw: number, half: number, time: number): void => {
    const mesh = mound();
    mesh.position.set(x, g.world.ground(x, z) - 0.04, z);
    mesh.rotation.y = yaw + rand(-0.3, 0.3);
    mesh.scale.set(half * rand(0.95, 1.2), 0.02, HALF_LENGTH);
    live.push({ mesh, born: time, tall: rand(0.55, 0.8) });
  };

  const clods = (x: number, z: number, dx: number, dz: number, half: number): void => {
    for (let i = 0; i < 2; i++) {
      const side = rand(-1, 1) * half;
      const [px, pz] = [x - dz * side, z + dx * side];
      const floor = g.world.ground(px, pz);
      const bone = Math.random() < 0.12;
      particles.spawn({ x: px, y: floor + rand(0.2, 0.6), z: pz, vx: dx * rand(0.5, 3) + rand(-1.2, 1.2), vy: rand(2, 4.5), vz: dz * rand(0.5, 3) + rand(-1.2, 1.2), life: rand(0.5, 0.9), size: rand(0.08, 0.2), color: bone ? BONE : EARTH, shape: 'shard', spin: rand(-9, 9), gravity: 11, floor, hold: 0.7 });
    }
    const floor = g.world.ground(x, z);
    particles.spawn({ x: x + rand(-half, half), y: floor + 0.3, z: z + rand(-half, half), vy: rand(0.3, 0.9), life: rand(0.6, 1.1), size: rand(0.4, 0.7), grow: 1.8, color: DUST, shape: 'wisp', alpha: 0.35, drag: 1.5 });
  };

  return {
    update(alpha, time) {
      for (const [e, w] of c.wave) {
        const l = w.lane;
        const from = c.transform.get(e)?.pos;
        if (l?.look !== 'earth' || !from) continue;
        const front = Math.min(w.reach, w.r + w.speed * alpha);
        const yaw = Math.atan2(l.dx, l.dz);
        let at = come.get(e) ?? w.r;
        for (; at <= front; at += STEP) heave(from.x + l.dx * at, from.z + l.dz * at, yaw, l.half, time);
        come.set(e, at);
        clods(from.x + l.dx * front, from.z + l.dz * front, l.dx, l.dz, l.half);
      }
      for (const e of come.keys()) if (!c.wave.has(e)) come.delete(e);
      for (let i = live.length - 1; i >= 0; i--) {
        const h = live[i]!;
        const age = time - h.born;
        if (age >= GONE) {
          scene.remove(h.mesh);
          spare.push(h.mesh);
          live.splice(i, 1);
          continue;
        }
        h.mesh.scale.y = Math.max(0.02, h.tall * heaveAt(age));
      }
    },
  };
}
