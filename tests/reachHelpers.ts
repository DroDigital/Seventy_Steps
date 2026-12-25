/** The investigator held against a still body, swinging (playtest round 24): how many blows land in five seconds. */

import { emptyInput } from '../src/core/input';
import type { Variant } from '../src/data/registry';
import { PLAYER, SANITY } from '../src/data/tuning';
import { equip, takeUp } from '../src/systems/arms';
import type { Entity } from '../src/core/ecs';
import type { Game } from '../src/systems/components';
import { partsNow, shapeOf } from '../src/systems/hurtParts';
import { hasStance, legsOf } from '../src/systems/stance';
import { stepGame } from '../src/systems/game';
import { setLock } from '../src/systems/lockOn';
import { setSanity } from '../src/systems/sanity';
import { bossGame } from './bossHelpers';
import { place, press } from './helpers';

/** The blows of `button` (with `weapon`, if not the cane) that land on `id` in five seconds, the investigator held as near as the bodies let them stand, and `extra` metres further. */
export function landed(id: string, variant?: Variant, weapon?: string, button: 'light' | 'heavy' = 'light', extra = 0.05): number {
  const { g, boss } = bossGame(id, variant, 30);
  const c = g.ecs.c;
  const body = c.body.get(boss)!;
  const at = { ...c.transform.get(boss)!.pos };
  body.fixed = true; // it is not shoved about
  c.brain.delete(boss); // and does nothing
  if (weapon) {
    takeUp(g, weapon);
    equip(g, weapon);
  }
  const me = c.health.get(g.player.id)!;
  me.hp = me.max = 1e7;
  setSanity(g, SANITY.bands[2] - 10); // low enough for the ones only a failing mind sees
  g.mind.fought = Infinity;
  let hits = 0;
  g.events.on('Hit', (e) => void (e.attacker === g.player.id && e.target === boss && hits++));
  const near = { x: at.x, z: at.z + body.radius + PLAYER.radius + extra };
  const stand = foothold(g, boss, near, extra) ?? near; // (a colossus with a model lets him in among its legs: stance.ts)
  for (let frame = 0; frame < 60 * 5; frame++) {
    place(g, g.player.id, stand.x, stand.z, Math.PI);
    c.stamina.get(g.player.id)!.value = PLAYER.stamina;
    g.camera.yaw = g.camera.prevYaw = 0;
    if (frame === 2) setLock(g, boss);
    stepGame(g, frame % 40 === 5 ? press(button) : emptyInput());
  }
  return hits;
}

/**
 * Where the investigator stands as near as a colossus's legs let him (stance.ts): coming from `from`, touching the nearest of its
 * shins and feet as it stands now, `extra` metres off; null for a body that keeps him off its whole breadth.
 */
export function foothold(g: Game, boss: Entity, from: { x: number; z: number }, extra = 0.05): { x: number; z: number } | null {
  if (!hasStance(g, boss)) return null;
  const p = partsNow(g, boss)!;
  const ground = g.ecs.c.transform.get(boss)!.pos.y;
  let best: { x: number; z: number; d: number } | null = null;
  for (const i of legsOf(shapeOf(g.ecs.c.body.get(boss))!)) {
    const o = i * 7;
    const r = p.caps[o + 6];
    for (let k = 0; k <= 20; k++) { // along the leg, where it stands beside him
      const t = k / 20;
      const [x, y, z] = [0, 1, 2].map((a) => p.caps[o + a] + (p.caps[o + 3 + a] - p.caps[o + a]) * t);
      if (y - r > ground + PLAYER.height) continue;
      const d = Math.hypot(from.x - x, from.z - z) || 1;
      const off = r + PLAYER.radius + extra;
      const spot = { x: x + ((from.x - x) / d) * off, z: z + ((from.z - z) / d) * off, d: d - off };
      if (!best || spot.d < best.d) best = spot;
    }
  }
  return best && { x: best.x, z: best.z };
}
