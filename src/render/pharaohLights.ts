/**
 * The lights Nyarlathotep has a say in (2026-12-24, Phase 20e; docs/creature_models/nyarlathotep.md). His pshent "glowed with inherent
 * light", and it lies on the floor about him: of the three of him in the first half of the fight that is the one honest thing, for the
 * other two throw none (systems/realityTricks.ts `decoys`). As he shows the pictures he puts out the lamps of his hall with a gesture, and they
 * are lit again once the curtain is drawn; and as he takes off his face the crown goes out, and there is no more light from him. Render
 * only: it reads his fight, and moves one light of the world's (worldLights.ts).
 */

import type { Entity } from '../core/ecs';
import { PHARAOH_LIGHTS as L } from '../data/fxTuning';
import type { Game } from '../systems/components';
import { creatureOf } from '../systems/creatures';
import { actBegins } from '../systems/fightPhase';
import type { PointOf } from './gazes';
import { LAMPS_OUT, type LightSpot, type WorldLights } from './worldLights';

const ID = 'nyarlathotep';
const KEY = -8200; // the light's own place among the world's lights: no chunk's, nor the Alert's

const ramp = (from: number, to: number, f: number): number => {
  const k = Math.min(1, Math.max(0, (f - from) / (to - from)));
  return k * k * (3 - 2 * k);
};

/** How bright his crown is and how many of the hall's lamps are lit (0..1), `frame` frames into the change of phase that opened `phase` (his first: neither ever changes). */
export function pharaohLit(phase: number, frame: number): { crown: number; lamps: number } {
  if (phase === 0) return { crown: 1, lamps: 1 };
  if (phase === 1) return { crown: 1, lamps: Math.max(1 - ramp(L.lampsOut, L.lampsOut + L.snap, frame), ramp(L.lampsLit, L.lampsLit + L.relight, frame)) };
  return { crown: 1 - ramp(L.crownOut - L.dims, L.crownOut, frame), lamps: 1 };
}

export interface PharaohLights {
  update(alpha: number): void;
}

/** `head`: where a body drawn as its model has its head now. */
export function createPharaohLights(g: Game, lights: Pick<WorldLights, 'add' | 'remove'>, head?: PointOf): PharaohLights {
  const spot: LightSpot = { x: 0, y: 0, z: 0, kind: 'ship', gain: 1, haloGain: 0 }; // (a carried light: warm, mute, and without a shadow; its halo is his crown's own veil)
  const list = [spot];
  let on = false;
  const he = (): Entity | undefined => {
    for (const id of g.ecs.c.fight.keys()) if (creatureOf(g, id)?.id === ID && !g.ecs.c.phantom.has(id)) return id;
    return undefined;
  };
  return {
    update(alpha) {
      const id = he();
      const f = id === undefined ? undefined : g.ecs.c.fight.get(id);
      const tr = id === undefined ? undefined : g.ecs.c.transform.get(id);
      LAMPS_OUT.left = 1;
      let crown = 0;
      if (id !== undefined && f && tr) {
        const lit = pharaohLit(f.phase, f.phasedAt === undefined ? 1e4 : f.frames + alpha - (f.phase > 1 ? f.stood?.frames ?? f.phasedAt : actBegins(f)));
        crown = g.ecs.c.dead.has(id) ? 0 : lit.crown;
        if (lit.lamps < 1) Object.assign(LAMPS_OUT, { x: f.arena.x, z: f.arena.z, reach: f.arena.radius + L.hall, left: lit.lamps });
        const at = f.phase > 1 ? undefined : head?.(id); // (his first body, left standing as he changes, wears it to the last)
        const [x, z] = f.phase > 1 && f.stood ? [f.stood.x, f.stood.z] : [tr.pos.x, tr.pos.z];
        [spot.x, spot.y, spot.z, spot.gain] = [at?.x ?? x, (at?.y ?? tr.pos.y + L.brow) + L.above, at?.z ?? z, crown * (g.overworld ? L.strength : 1)];
      }
      if (crown > 0.01 !== on) {
        on = !on;
        if (on) lights.add(KEY, list);
        else lights.remove(KEY);
      }
    },
  };
}
