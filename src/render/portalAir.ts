/**
 * What comes out of a gate (2026-12-24; docs/PORTALS.md): the far realm's own air (data/airFields.ts: its snow, sand, spores, leaves, notes), blown out over the
 * threshold, and its mist, which spills over the sill and lies along the ground a while. Particles only.
 */

import { AIR_FIELDS } from '../data/airFields';
import { LOOKS } from '../data/looks';
import { PORTAL } from '../data/portalTuning';
import { KINDS, toneOf } from './airKinds';
import { mixRgb, scaleRgb } from './palette';
import type { Particles } from './particles';

type At = (across: number, up: number, out: number) => { x: number; y: number; z: number };

export interface PortalAir {
  /** Lets go what `dt` seconds bring from the gate onto `region`: `at` a point before its pane, `yaw` the way it blows, `floor` the threshold's height. */
  update(region: string, dt: number, wake: number, flare: number, at: At, yaw: number, floor: number): void;
}

const LOW = new Set(['drift', 'streamer']); // what is a mist already, or a streak along open ground, is not blown through a door

export function createPortalAir(particles: Particles, r: () => number = Math.random): PortalAir {
  const span = (a: number, b: number): number => a + (b - a) * r();
  let [specks, wisps] = [0, 0]; // owed
  return {
    update(region, dt, wake, flare, at, yaw, floor) {
      if (dt <= 0) return;
      const [sn, cs] = [Math.sin(yaw), Math.cos(yaw)];
      const layers = (AIR_FIELDS[region] ?? []).filter((l) => !LOW.has(l.kind) && !l.anomaly);
      const all = layers.reduce((s, l) => s + l.rate, 0);
      specks += dt * PORTAL.air * (0.25 + 0.75 * wake + flare) * (all > 0 ? 1 : 0);
      for (; specks >= 1; specks--) {
        let k = r() * all;
        const layer = layers.find((l) => (k -= l.rate) <= 0) ?? layers[0]!;
        const speed = span(0.5, 1.5) * (1 + 2 * flare);
        const born = KINDS[layer.kind](r, { x: sn * speed, z: cs * speed, gust: 0.3 }, layer.size);
        const p = at(span(-1.35, 1.35), span(0.3, 3.7), 0.12);
        const side = span(-0.35, 0.35);
        particles.spawn({
          ...born.spec, ...p, vx: sn * speed + cs * side, vz: cs * speed - sn * side, color: toneOf(region, layer),
          life: Math.min(born.spec.life, span(2.5, 5)), size: born.spec.size * 0.8, ...(layer.glow && { glow: true }), ...(born.falls && { floor: floor + 0.02 }),
        });
      }
      wisps += dt * PORTAL.wisps * (0.45 + 0.55 * wake + flare);
      const mist = (LOOKS[region] ?? LOOKS.hub).mist;
      for (; wisps >= 1; wisps--) {
        const p = at(span(-1.4, 1.4), span(0.05, 0.3), 0.15);
        const [speed, side] = [span(0.35, 0.9), span(-0.4, 0.4)];
        particles.spawn({
          ...p, vx: sn * speed + cs * side, vy: span(-0.02, 0.05), vz: cs * speed - sn * side, life: span(2.6, 4.6), size: span(0.5, 0.95), grow: 2.4, color: mixRgb(mist, [1, 1, 1], 0.15),
          colorEnd: scaleRgb(mist, 0.6), alpha: 0.16, glow: true, drag: 0.35, hold: 0.15, shape: 'wisp', spin: span(-0.3, 0.3), rot: span(0, 6.3),
        });
      }
    },
  };
}
