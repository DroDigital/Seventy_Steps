/**
 * The wall of water of a tidal surge (round 70; the attack `tidal_surge`): a breaking wave as wide as the lane the simulation sends it down,
 * its lip thrown forward (2026-12-23: shaders/surge.ts), with a ragged crest, running over the ground and thrown up as spray along its edge. The lane is drawn before it comes
 * (render/telegraphs.ts). Render only.
 */

import * as THREE from 'three';
import type { Game } from '../systems/components';
import type { Particles } from './particles';
import { SURGE_FRAG, SURGE_VERT } from './shaders/surge';
import { wavesTexture } from './waterWaves';
import { worldUniforms } from './worldMaterial';

/** A wave's profile along its run (metres behind the crest, a share of its height), a long swell up to a lip that hangs over a hollow face. */
const PROFILE: readonly (readonly [number, number])[] = [[-1, 0], [-0.8, 0.18], [-0.5, 0.45], [-0.25, 0.72], [-0.1, 0.93], [-0.02, 1], [0.05, 0.98], [0.1, 0.88], [0.095, 0.74], [0.06, 0.55], [0.045, 0.36], [0.06, 0.17], [0.11, 0]];
const ACROSS = 48;
const RUN = PROFILE.reduce<number[]>((run, [z, y], j) => [...run, j ? run[j - 1]! + Math.hypot((z - PROFILE[j - 1]![0]) * 2.4, y - PROFILE[j - 1]![1]) : 0], []); // how far up and over it each row lies, in its heights

/** The wave, unit wide (x from -1 to 1), unit long (z from -1 to 0.1), unit tall (y from 0 to the crest), its crest ragged. */
export function wallGeometry(): THREE.BufferGeometry {
  const pos: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  const rows = PROFILE.length;
  for (let i = 0; i <= ACROSS; i++) {
    const x = (i / ACROSS) * 2 - 1;
    const rag = 0.9 + 0.055 * Math.sin(i * 0.42) + 0.03 * Math.sin(i * 0.97 + 1.3) + 0.015 * Math.sin(i * 2.3 + 0.4);
    PROFILE.forEach(([z, y], j) => {
      pos.push(x, y * rag, z);
      uv.push(i / ACROSS, RUN[j]!);
    });
    if (i < ACROSS) for (let j = 0; j < rows - 1; j++) index.push(i * rows + j, (i + 1) * rows + j, i * rows + j + 1, i * rows + j + 1, (i + 1) * rows + j, (i + 1) * rows + j + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(index);
  return geo;
}

export interface SurgeView {
  update(alpha: number): void;
}

const rand = (a: number, b: number): number => a + (b - a) * Math.random();

export function createSurgeView(scene: THREE.Scene, g: Game, particles: Particles): SurgeView {
  const c = g.ecs.c;
  let made: { geometry: THREE.BufferGeometry; material: THREE.ShaderMaterial } | undefined; // made with the first wave, not as the world loads
  const walls = new Map<number, THREE.Mesh>();
  const kit = (): NonNullable<typeof made> => {
    if (!made) {
      const material = new THREE.ShaderMaterial({
        uniforms: { ...worldUniforms, uWaves: { value: wavesTexture() } }, vertexShader: SURGE_VERT, fragmentShader: SURGE_FRAG, side: THREE.DoubleSide,
        transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
      });
      made = { geometry: wallGeometry(), material };
    }
    return made;
  };

  return {
    update(alpha) {
      for (const [e, w] of c.wave) {
        const l = w.lane;
        const tr = c.transform.get(e);
        if (!l || l.look || !tr) continue; // (a lane that is not of water is drawn by its own view: ridgeView.ts)
        let mesh = walls.get(e);
        if (!mesh) {
          mesh = new THREE.Mesh(kit().geometry, kit().material);
          mesh.frustumCulled = false;
          scene.add(mesh);
          walls.set(e, mesh);
        }
        const r = w.r + w.speed * alpha;
        const x = tr.pos.x + l.dx * r;
        const z = tr.pos.z + l.dz * r;
        const y = g.world.ground(x, z, tr.pos.y);
        const rise = Math.min(1, r / 6) * Math.min(1, (w.reach - r) / 8); // it gathers as it leaves the horror and sinks away at the end of its run
        mesh.position.set(x, y - 0.1, z);
        mesh.rotation.y = Math.atan2(l.dx, l.dz);
        mesh.scale.set(l.half, 2.4 * Math.max(0.05, rise) + l.half * 0.1, Math.max(2.5, w.width * 2.6));
        for (let i = 0; i < Math.ceil(l.half * 1.4); i++) { // spray off the crest
          const side = rand(-1, 1) * l.half;
          const px = x - l.dz * side;
          const pz = z + l.dx * side;
          particles.spawn({ x: px, y: g.world.ground(px, pz, y) + 1.8 * rise + 0.5, z: pz, vx: l.dx * rand(1, 4) + rand(-1, 1), vy: rand(1.5, 4.5), vz: l.dz * rand(1, 4) + rand(-1, 1), life: rand(0.4, 0.8), size: rand(0.35, 0.8), grow: 1.6, color: [0.9, 0.96, 1], colorEnd: [0.5, 0.68, 0.82], shape: 'wisp', alpha: 0.7, gravity: 5, drag: 1.2 });
        }
      }
      for (const [e, mesh] of walls) {
        if (c.wave.has(e)) continue;
        scene.remove(mesh);
        walls.delete(e);
      }
    },
  };
}
