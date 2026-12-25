/**
 * What water does where a great body meets it (docs/FX_FIDELITY.md; render only): the crown that stands about a hand as it comes down, the
 * ring a body heaves up round itself, the drops that fly, the foam that runs out, the rings on the surface. One kit for a horror's blows
 * (render/bodyFx.ts) and for its change of phase (render/bossPhaseFx.ts). Sizes are told by the body's height.
 */

import type { V3 } from '../core/geom';
import { CROWN, DROP, FX_WATER, RING } from '../data/fxMatter';
import type { Game } from '../systems/components';
import type { AttackLook } from './attackLook';
import { flashLight } from './flashLights';
import { signature } from './fxForms';
import type { FxSheets } from './fxSheets';
import type { Rgb } from './palette';
import type { Particles } from './particles';
import { addRipple } from './seaRipples';
import type { TrailTone } from './bodyTrails';
import { waterOver } from './wading';

export const rand = (a: number, b: number): number => a + (b - a) * Math.random();
const mixRgb = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** The surface under (x, z): the water's where there is any over the ground, else the ground's. */
export function surfaceAt(g: Game, x: number, z: number): { y: number; wet: boolean } {
  const floor = g.world.ground(x, z);
  const water = waterOver(g, x, z);
  return water !== null && floor < water - 0.05 ? { y: water, wet: true } : { y: floor, wet: false };
}

/** The colours of the water a horror throws: the sea's, with a little of the horror's own light in its foam. */
export const waterTone = (look: AttackLook): TrailTone => ({ body: mixRgb(FX_WATER.deep, FX_WATER.thin, 0.45), foam: mixRgb(FX_WATER.foam, look.line, FX_WATER.accent) });

export interface WaterForms {
  /** One drop let go at `at`, going `v`: it falls to the surface. */
  drop(at: V3, v: V3, size: number, tone: TrailTone, floor?: number): void;
  /** Where something a body `height` tall sets down, `hard` (0..1) comes down on the surface at (x, z). */
  crown(x: number, z: number, height: number, hard: number, look: AttackLook, time: number): void;
  /** A body heaves up in the midst of it: a ring from `from` metres out to `to`. */
  ring(x: number, z: number, from: number, to: number, height: number, hard: number, look: AttackLook, time: number): void;
}

export function createWaterForms(g: Game, fx: Particles, sheets: FxSheets): WaterForms {
  const forms: WaterForms = {
    drop(at, v, size, tone, floor) {
      fx.spawn({
        x: at.x, y: at.y, z: at.z, vx: v.x, vy: v.y, vz: v.z, life: rand(0.6, 1.15), size, grow: 0.5, color: Math.random() < 0.6 ? tone.foam : mixRgb(tone.body, tone.foam, 0.55), gravity: 9.8, drag: 0.35, hold: 0.7,
        floor: floor ?? surfaceAt(g, at.x, at.z).y, bounce: 0.05,
      });
    },
    crown(x, z, height, hard, look, time) {
      const { y, wet } = surfaceAt(g, x, z);
      const tone = waterTone(look);
      const k = (wet ? 1 : CROWN.dry) * (0.35 + 0.65 * hard);
      const at = { x, y: y + 0.02, z };
      if (wet) {
        sheets.throw({ at, from: CROWN.from * height, to: CROWN.to * height * (0.8 + 0.2 * k), up: CROWN.up * height * k, life: CROWN.life, lean: CROWN.lean, ...tone });
        sheets.throw({ at, from: CROWN.from * height * 0.5, to: CROWN.to * height * 0.55, up: CROWN.up * height * k * 0.62, life: CROWN.life * 0.8, lean: CROWN.lean * 0.4, ...tone }); // a second within it, lower
        sheets.throw({ at, from: CROWN.to * height * 0.4, to: CROWN.foam.to * height, up: CROWN.foam.wide * height, life: CROWN.foam.life, flat: true, ...tone });
        addRipple(x, z, time, 0.7 + 0.9 * hard);
        signature(fx, look, 'land', at, CROWN.from * height * hard); // a few of what is the horror's own (Dagon's: bubbles) in its foam
        flashLight({ x, y: y + 0.12 * height, z }, look.line, 0.5 + 0.35 * hard, 0.9 * height * 0.6, 0.3);
      }
      const speed = Math.sqrt(2 * 9.8 * CROWN.up * height * k); // as a thing that high is thrown
      for (let i = 0; i < CROWN.drops * k; i++) {
        const a = rand(0, Math.PI * 2);
        const out = rand(0.25, 0.75) * speed;
        const r = CROWN.from * height * rand(0.6, 1.4);
        forms.drop({ x: x + Math.sin(a) * r, y: y + 0.1, z: z + Math.cos(a) * r }, { x: Math.sin(a) * out, y: speed * rand(0.5, 1.2), z: Math.cos(a) * out }, rand(...DROP) * height, tone, y);
      }
    },
    ring(x, z, from, to, height, hard, look, time) {
      const { y, wet } = surfaceAt(g, x, z);
      const tone = waterTone(look);
      const k = (wet ? 1 : CROWN.dry) * hard;
      const at = { x, y: y + 0.02, z };
      if (wet) {
        sheets.throw({ at, from, to, up: RING.up * height * k, life: RING.life, lean: RING.lean, ...tone });
        sheets.throw({ at, from: from * 0.8, to: to * 0.82, up: RING.up * height * k * 0.6, life: RING.life * 0.85, lean: RING.lean * 0.5, after: 0.05, ...tone });
        sheets.throw({ at, from: to * 0.7, to: to * 1.5, up: RING.foam.wide * height, life: RING.foam.life, flat: true, ...tone });
        addRipple(x, z, time, 1.4 * hard);
        flashLight({ x, y: y + 0.15 * height, z }, look.line, 0.7 * hard, to * 2, 0.35);
      }
      const speed = Math.sqrt(2 * 9.8 * RING.up * height * k);
      for (let i = 0; i < RING.drops * k; i++) {
        const a = rand(0, Math.PI * 2);
        const out = rand(0.15, 0.5) * speed;
        const r = rand(from, to * 0.8);
        forms.drop({ x: x + Math.sin(a) * r, y: y + 0.1, z: z + Math.cos(a) * r }, { x: Math.sin(a) * out, y: speed * rand(0.5, 1.15), z: Math.cos(a) * out }, rand(...DROP) * height, tone, y);
      }
    },
  };
  return forms;
}
