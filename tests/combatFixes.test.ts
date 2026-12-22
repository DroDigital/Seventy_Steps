import { describe, expect, it } from 'vitest';
import { PLAYER_MOVES, type HitDef, type MoveSet } from '../src/data/moves';
import { ZONES } from '../src/data/bossTuning';
import { ENTITIES } from '../src/data/registry';
import { WEAPONS } from '../src/data/weapons';
import { aimAt, bladeGap, hitCentre } from '../src/systems/combat';
import { spawnCreature } from '../src/systems/creatures';
import { createGame } from '../src/systems/game';
import { conjure } from '../src/systems/hallucinations';
import { place, press, scriptedGame, steps } from './helpers';

describe('playtest round 7: combat', () => {
  it('every blow reaches every creature in front of the investigator, however short (the Zoogs, Brown Jenkin)', () => {
    const g = createGame();
    const blows: HitDef[] = [PLAYER_MOVES.light1.hit!, ...[WEAPONS.razor, WEAPONS.axe].flatMap((w) => Object.values(w.moves as MoveSet).map((m) => m.hit!))];
    for (const d of ENTITIES.filter((e) => e.tier !== 'ally' && !(e.assembly && e.assembly.scale >= ZONES.height))) { // (a colossus has zones: reach.test.ts strikes it from where it lets one stand)
      const e = spawnCreature(g, d.id, { x: 0, z: 1.1, yaw: Math.PI });
      if (e === undefined) continue;
      const feet = { x: 0, y: 0, z: 0 };
      for (const hit of blows) {
        const reach = Math.min(...[0, 0.25, 0.5, 0.75].map((p) => {
          const { gap2, radius } = bladeGap(g, e, feet, hit, hitCentre(feet, 0, hit, p), hitCentre(feet, 0, hit, p + 0.25)); // (as the game meets it: 2026-12-22)
          return Math.sqrt(gap2) - radius - hit.radius;
        }));
        expect(reach, `${d.id}`).toBeLessThanOrEqual(0);
      }
      g.ecs.despawn(e);
    }
  });

  it('and the six of Phase 16b and the two of Phase 18a from every side, standing as near as their bodies let one: the bhole\'s low tail side too', () => {
    const g = createGame();
    const blows: HitDef[] = [PLAYER_MOVES as MoveSet, ...Object.values(WEAPONS).map((w) => w.moves as MoveSet)].flatMap((set) => Object.values(set).flatMap((m) => m.hit ?? []));
    expect(blows.length).toBeGreaterThan(20);
    const feet = { x: 0, y: 0, z: 0 };
    for (const id of ['wamp', 'gnorri', 'being_of_ib', 'gug', 'dhole', 'shantak', 'venusian_man_lizard', 'yekubian']) {
      const probe = spawnCreature(g, id, { x: 0, z: 30, yaw: 0 })!;
      const away = g.ecs.c.body.get(probe)!.radius + 0.4;
      g.ecs.despawn(probe);
      for (let side = 0; side < 16; side++) {
        const e = spawnCreature(g, id, { x: 0, z: away, yaw: Math.PI + (side * Math.PI) / 8 })!;
        for (const hit of blows) {
          const reach = Math.min(...[0, 0.25, 0.5, 0.75].map((p) => {
            const { gap2, radius } = bladeGap(g, e, feet, hit, hitCentre(feet, 0, hit, p), hitCentre(feet, 0, hit, p + 0.25));
            return Math.sqrt(gap2) - radius - hit.radius;
          }));
          expect(reach, `${id} from side ${side} of 16`).toBeLessThanOrEqual(0);
        }
        g.ecs.despawn(e);
      }
    }
  });

  it('a blow never drops below the knee, nor rises to meet a tall body', () => {
    const g = createGame();
    const zoog = spawnCreature(g, 'zoog', { x: 0, z: 1, yaw: 0 })!;
    const s = { x: 0, y: 1.2, z: 1 };
    expect(aimAt(g, zoog, 0, s).y).toBeLessThan(1.2);
    expect(aimAt(g, zoog, 0, s).y).toBeGreaterThanOrEqual(0.25);
    const tall = spawnCreature(g, 'deep_one', { x: 0, z: 1, yaw: 0 })!;
    expect(aimAt(g, tall, 0, s)).toEqual(s);
  });

  it('the guard holds backing away from a blow, without a lock (it faces where the investigator looks)', () => {
    const { g, player, deepOne } = scriptedGame();
    place(g, player, 0, 0, 0);
    place(g, deepOne, 0, 1.6, Math.PI);
    g.camera.yaw = 0; // looking at the Deep One
    const back = press('block');
    back.moveY = -1; // backing away
    steps(g, 20, back);
    const me = g.ecs.c.transform.get(player)!.pos;
    expect(me.z).toBeLessThan(-0.3); // backing away, still facing the Deep One
    place(g, deepOne, me.x, me.z + 1.1, Math.PI);
    const a = g.ecs.c.actor.get(deepOne)!;
    const attack = Object.keys(a.moves).find((m) => a.moves[m].hit && !a.moves[m].hit!.unblockable)!;
    Object.assign(a, { move: attack, frame: 0 });
    a.hits.clear();
    const outcomes: string[] = [];
    g.events.on('Hit', (e) => e.target === player && outcomes.push(e.outcome));
    steps(g, a.moves[attack].frames, back);
    expect(outcomes.length).toBeGreaterThan(0);
    expect(outcomes.every((o) => o === 'blocked')).toBe(true);
  });

  it('a hallucination struck says so as it goes', () => {
    const g = createGame();
    g.mind.band = 'unmoored';
    const e = conjure(g)!;
    expect(g.ecs.c.phantom.has(e)).toBe(true);
    const gone: { struck: boolean }[] = [];
    g.events.on('Vanished', (v) => gone.push(v));
    g.events.emit('Hit', { attacker: g.player.id, target: e, outcome: 'hit', damage: 10 });
    expect(gone).toEqual([expect.objectContaining({ struck: true })]);
    expect(g.ecs.c.transform.has(e)).toBe(false);
  });
});
