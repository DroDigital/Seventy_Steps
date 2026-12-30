/**
 * A fight that takes hold of whoever walks into a gate (systems/gateWalk.ts, 2026-12-30): they are drawn back out of it the way they came. They went on to the end of the walk, were refused there, and stood
 * behind its window, out of sight, with the horror before it.
 */
import { describe, expect, it } from 'vitest';
import { t } from '../src/core/i18n';
import { emptyInput } from '../src/core/input';
import { gatePlace } from '../src/systems/checkpoints';
import type { Game } from '../src/systems/components';
import { spawnCreature } from '../src/systems/creatures';
import { createWorldGame, stepGame } from '../src/systems/game';
import { aboutGate, enterGate, GATE_WALK } from '../src/systems/gateWalk';
import { outOfReach } from '../src/systems/targets';
import { worldLayout, type GatePlace } from '../src/world/placements';
import { yawOfDir } from '../src/world/worldMap';
import { goTo, record } from './worldHelpers';

const pos = (g: Game) => g.ecs.c.transform.get(g.player.id)!.pos;
/** One whose strength the far realms are within. */
const strongGame = (): Game => {
  const g = createWorldGame();
  Object.assign(g.player.levels, { vigour: 15, might: 14 });
  return g;
};
/** A point `ahead` metres in front of a gate's veil and `across` along it. */
function near(t: GatePlace, ahead: number, across: number): { x: number; z: number } {
  const yaw = yawOfDir(t.face);
  return { x: t.x + Math.sin(yaw) * ahead + Math.cos(yaw) * across, z: t.z + Math.cos(yaw) * ahead - Math.sin(yaw) * across };
}

describe('one on the way into a gate', () => {
  it.each(['walks', 'rides'] as const)('a fight that takes hold on the way draws whoever %s back out, at every gate and from either side, to where a step on is a step into it again (2026-12-30)', (how) => {
    const wrong: string[] = [];
    for (const gate of worldLayout().gates) {
      if (!gatePlace(gate.to)) continue;
      for (const side of [1, -1] as const) {
        const g = strongGame();
        const said = record(g, 'Notice');
        const from = near(gate, GATE_WALK.touch * 0.97 * side, 0.4);
        goTo(g, from.x, from.z);
        if (how === 'rides') Object.assign(g.player.mount, { active: 'grey', speed: 6 });
        enterGate(g, gate);
        for (let i = 0; i < 70; i++) stepGame(g, emptyInput());
        if (how === 'rides' && !g.player.mount.active) continue; // (nobody rides there)
        const boss = spawnCreature(g, 'keziah_mason', { x: gate.x + 40, z: gate.z, yaw: 0 })!;
        Object.assign(g.ecs.c.brain.get(boss)!, { state: 'engage', target: g.player.id, cooldown: 1e9 }); // (it begins as any does: they are set down for it)
        let [steps, leap, was] = [0, 0, { ...pos(g) }];
        while (g.player.gatePass && steps < 200) {
          stepGame(g, emptyInput());
          const p = pos(g);
          leap = Math.max(leap, Math.hypot(p.x - was.x, p.y - was.y, p.z - was.z));
          [was, steps] = [{ ...p }, steps + 1];
        }
        const { ahead, across } = aboutGate(gate, pos(g));
        const out = ahead * side;
        const shut = said.filter((n) => n.text === t('n.gateHeld')).length;
        if (steps > 60 || leap > 0.16 || out <= GATE_WALK.touch || out > GATE_WALK.touch + 0.2 || Math.abs(across - 0.4) > 0.3 || g.player.mount.active || shut !== 1 || Math.abs(pos(g).y - g.world.ground(pos(g).x, pos(g).z)) > 0.02) {
          wrong.push(`${gate.id} from ${side}: ${steps} steps, ${leap.toFixed(3)} m in one, out at ${out.toFixed(2)}, across ${across.toFixed(2)}, on ${g.player.mount.active}, said ${shut}`);
        }
      }
    }
    expect(wrong).toEqual([]);
  });

  it('is out of reach until they are out, and their own again then', () => {
    const g = strongGame();
    const gate = gatePlace('hub_australia')!;
    const from = near(gate, GATE_WALK.touch * 0.97, 0);
    goTo(g, from.x, from.z);
    enterGate(g, gate);
    for (let i = 0; i < 60; i++) stepGame(g, emptyInput());
    const boss = spawnCreature(g, 'keziah_mason', { x: gate.x + 40, z: gate.z, yaw: 0 })!;
    Object.assign(g.ecs.c.brain.get(boss)!, { state: 'engage', target: g.player.id, cooldown: 1e9 });
    while (g.player.gatePass) {
      expect(outOfReach(g)).toBe(true);
      stepGame(g, { ...emptyInput(), moveY: 1 });
    }
    expect(outOfReach(g)).toBe(false);
    const was = { ...pos(g) };
    g.camera.yaw = g.camera.prevYaw = yawOfDir(gate.face); // (away from it)
    for (let i = 0; i < 30; i++) stepGame(g, { ...emptyInput(), moveY: 1 });
    expect(Math.hypot(pos(g).x - was.x, pos(g).z - was.z)).toBeGreaterThan(0.8);
  });
});
