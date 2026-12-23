/**
 * What a fire gives off (round 79, asked for: "better fire everywhere" from free animations): every fire within sight of the eye breathes a thin dark
 * smoke, in puffs cut from a free smoke sprite (data/flameAtlas.ts: Kenney's Smoke Particles, CC0), lit by the fire where it leaves it, that the wind
 * leans over, and throws up a few embers that are tossed about in its draught, cool from white to red and go out; now and then a log cracks and a handful go
 * up at once (2026-12-22). A torch on a wall within a few paces sends up a wisp now and then, and a stray spark. Render only; the flames themselves are
 * flames.ts's.
 */

import type * as THREE from 'three';
import { gutterAt } from './blastWaves';
import { FLAME_HUES } from './flameRamp';
import type { Rgb } from './palette';
import type { Particles } from './particles';
import type { LightSpot, WorldLights } from './worldLights';
import { worldUniforms } from './worldMaterial';

const FIRE = { reach: 32, smoke: 0.9, embers: 2.6, cracks: 0.16, handful: [4, 9] } as const; // metres of sight; puffs, embers and cracks a second at a fire; the sparks a crack throws
const TORCH = { reach: 9, smoke: 0.14, embers: 0.16 } as const;
const LIT_SMOKE: Rgb = [0.34, 0.2, 0.11]; // as it leaves the flame, in its light
const SMOKE: Rgb = [0.17, 0.16, 0.17];
const SPENT_SMOKE: Rgb = [0.1, 0.1, 0.12];

export interface FireLife {
  update(eye: THREE.Vector3, time: number): void;
}

export function createFireLife(particles: Particles, lights: Pick<WorldLights, 'fires'>): FireLife {
  let last = -1;
  const rand = Math.random;
  const spread = (k: number): number => (rand() - 0.5) * 2 * k;
  /** A spark thrown up with `force` times a quiet one's. */
  const ember = (s: LightSpot, size: number, rise: number, wind: number, force: number): void => {
    const [dir, ramp] = [worldUniforms.uWindDir.value, FLAME_HUES[s.hue ?? 'warm']];
    particles.spawn({
      x: s.x + spread(0.2 * size), y: s.y, z: s.z + spread(0.2 * size),
      vx: dir.x * wind * 0.4 + spread(0.5 * rise * force), vy: (1.1 + 1.1 * rand()) * rise * force, vz: dir.y * wind * 0.4 + spread(0.5 * rise * force),
      life: (0.9 + 1.4 * rand()) * (0.8 + 0.2 * force), size: 0.034 + 0.034 * rand(), grow: 0.45, color: ramp[4], colorMid: ramp[3], colorEnd: ramp[1], alpha: 1, glow: true, drag: 0.6 * force, hold: 0.35, drift: 0.5,
      wander: 2.2 * rise, rot: rand() * 6.28, shape: 'streak', stretch: 0.32,
    });
  };
  const give = (s: LightSpot, dt: number, k: { smoke: number; embers: number; cracks?: number }, wind: number): void => {
    // A taller column entrains more air and lifts embers faster. Use the same
    // wind direction as the flame, letting individual sparks tumble away.
    const size = s.flame ?? 1;
    const rise = Math.sqrt(size);
    const dir = worldUniforms.uWindDir.value;
    if (rand() < k.smoke * rise * dt) {
      const drift = wind * (0.3 + 0.3 * rand());
      particles.spawn({
        x: s.x + spread(0.12 * size), y: s.y + 0.24 * size, z: s.z + spread(0.12 * size),
        vx: drift * dir.x, vy: (0.7 + 0.4 * rand()) * rise, vz: drift * dir.y,
        life: 3.2 + 1.6 * rand(), size: 0.3 * rise, grow: 4.2, color: LIT_SMOKE, colorMid: SMOKE, colorEnd: SPENT_SMOKE, alpha: 0.24, drift: 0.8, drag: 0.35, hold: 0.15,
        shape: 'puff', thick: rand(), rot: rand() * 6.28, spin: spread(0.1),
      });
    }
    if (gutterAt(s.x, s.z, last) <= 0.25) return;
    if (rand() < k.embers * size * dt) ember(s, size, rise, wind, 1);
    if (k.cracks && rand() < k.cracks * dt) for (let n = FIRE.handful[0] + Math.floor(rand() * (FIRE.handful[1] - FIRE.handful[0] + 1)); n > 0; n--) ember(s, size, rise, wind, 1.3 + 0.7 * rand());
  };
  return {
    update(eye, time) {
      const dt = last < 0 ? 0 : Math.min(0.1, Math.max(0, time - last));
      last = time;
      if (dt <= 0) return;
      const wind = 0.45 + 0.3 * worldUniforms.uWind.value;
      lights.fires(eye, Math.max(FIRE.reach, TORCH.reach), (s, d) => {
        if (s.kind === 'fire') {
          if (d < FIRE.reach) give(s, dt, FIRE, wind);
        } else if (d < TORCH.reach) give(s, dt, TORCH, wind);
      });
    },
  };
}
