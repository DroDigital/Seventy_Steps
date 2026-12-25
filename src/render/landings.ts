/**
 * A great body's weight coming down, seen and felt (2026-12-24, the weight pass; docs/BOSS_WEIGHT.md): where a model's clip marks that its
 * mass is stopped at the ground (render/models/modelMarks.ts `landReader`), the ground there shakes the camera by how heavy the body is, how
 * hard it comes down and how near that is (render/presence.ts `felt`); a ring of dust rolls out from under it, or spray and rings from the
 * shallows, mud from soaked ground, snow from snow, with clods that fly up and lie where they fall; and a front goes out over the grass and
 * the mist (render/blastWaves.ts). Its thump is render/audio/creatureFoley.ts's. Render only, read-only on the simulation.
 */

import type * as THREE from 'three';
import type { V3 } from '../core/geom';
import { LANDING, shakeOf, SPRAY, thrownBy, THROWN, WET } from '../data/landings';
import type { Game } from '../systems/components';
import { groundAt } from '../world/groundKind';
import { addWave } from './blastWaves';
import { fromBody } from './fromBody';
import { landReader, type ModelLanding } from './models/modelMarks';
import type { Particles } from './particles';
import { addRipple } from './seaRipples';
import { waterOver } from './wading';
import { wetness } from './wetness';

export interface Landings {
  update(at: THREE.Vector3, time: number): void;
}

export function createLandings(g: Game, particles: Particles, felt: (p: V3, strength: number, reach: number) => void): Landings {
  const landed = landReader();

  /** Spray and foam thrown up out of the shallows, and the rings that run out. */
  function splash(l: ModelLanding, y: number, out: number, n: { ring: number; clods: number }, time: number): void {
    for (let i = 0; i < n.clods * 3; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = out * (0.25 + 0.8 * Math.random());
      particles.spawn({ x: l.x + Math.cos(a) * l.radius, y: y + 0.05, z: l.z + Math.sin(a) * l.radius, vx: Math.cos(a) * v, vy: out * (0.5 + 1.1 * Math.random()), vz: Math.sin(a) * v, life: 0.9 + Math.random() * 0.9, size: 0.1 + 0.16 * Math.random(), color: SPRAY.drop, alpha: 0.85, hold: 0.5, gravity: 9.8, drag: 0.15, shape: Math.random() < 0.4 ? 'streak' : 'disc' });
    }
    for (let i = 0; i < n.ring; i++) {
      const a = (i / n.ring) * Math.PI * 2 + Math.random() * 0.4;
      particles.spawn({ x: l.x + Math.cos(a) * l.radius, y: y + 0.1, z: l.z + Math.sin(a) * l.radius, vx: Math.cos(a) * out * 0.7, vy: out * 0.6 * Math.random(), vz: Math.sin(a) * out * 0.7, life: 1 + Math.random() * 0.6, size: 0.4 + 0.07 * l.height, grow: 2.4, color: SPRAY.foam, alpha: 0.5, gravity: 5, drag: 0.9, shape: 'wisp' });
    }
    addRipple(l.x, l.z, time, 0.6 + 1.2 * l.hard);
  }

  /** The ring of dust that rolls out from under it, and the clods that fly. */
  function earth(l: ModelLanding, y: number, ground: keyof typeof THROWN, out: number, n: { ring: number; clods: number }): void {
    const of = THROWN[ground];
    const soaked = wetness.value >= WET;
    const size = 0.45 + 0.1 * l.height;
    for (let i = 0; i < n.ring; i++) {
      const a = (i / n.ring) * Math.PI * 2 + Math.random() * 0.5;
      const v = out * (0.7 + 0.5 * Math.random());
      particles.spawn({ x: l.x + Math.cos(a) * l.radius * 0.8, y: y + 0.12, z: l.z + Math.sin(a) * l.radius * 0.8, vx: Math.cos(a) * v, vy: 0.25 + 0.12 * out * Math.random(), vz: Math.sin(a) * v, life: 1.2 + 0.9 * Math.random() + 0.03 * l.height, size: size * (0.8 + 0.5 * Math.random()), grow: 2.8, hold: 0.2, color: of.dust, alpha: of.alpha * (soaked ? 0.35 : 1), gravity: -0.05, drag: 1.9 });
    }
    for (let i = 0; i < n.clods * of.share * (soaked ? 1.4 : 1); i++) {
      const a = Math.random() * Math.PI * 2;
      const v = out * (0.3 + 0.7 * Math.random());
      particles.spawn({ x: l.x + Math.cos(a) * l.radius * 0.9, y: y + 0.1, z: l.z + Math.sin(a) * l.radius * 0.9, vx: Math.cos(a) * v, vy: out * (0.5 + 0.9 * Math.random()), vz: Math.sin(a) * v, life: 1.4 + Math.random(), size: 0.07 + 0.02 * l.height * Math.random(), color: of.clod, alpha: 1, hold: 0.7, gravity: 9.8, drag: 0.1, shape: 'shard', spin: 8 * (Math.random() - 0.5), floor: y + 0.03, bounce: 0.15 });
    }
  }

  return {
    update(at, time) {
      for (const l of landed(time)) {
        const { strength, reach } = shakeOf(l.height, l.hard);
        const d = Math.hypot(l.x - at.x, l.z - at.z);
        felt(l, strength, reach);
        const n = thrownBy(l.height, l.hard, 1.4 - d / (reach * 1.6));
        if (n.ring <= 0) continue;
        const floor = g.world.ground(l.x, l.z);
        const water = waterOver(g, l.x, l.z); // (a horror's flood, a court's pool or the sea)
        const ground = water !== null && floor < water - 0.05 ? 'water' : groundAt(g, l.x, floor, l.z);
        const out = 1.2 + 0.32 * Math.sqrt(9.8 * l.height) * l.hard; // m/s: as a thing that size throws
        if (ground !== 'water') earth(l, floor, ground, out, n);
        else if (!fromBody(g, l.id)) splash(l, water ?? floor, out, n, time); // (a horror's whose blows are drawn from its body: its crown is bodyFx.ts')
        addWave(l, Math.min(1, LANDING.wave * l.height * l.hard), time);
      }
    },
  };
}
