import { describe, expect, it } from 'vitest';
import { ATTACKS } from '../src/data/attacks';
import { PLAYER_MOVES } from '../src/data/moves';
import { getEntity } from '../src/data/registry';
import type { AttackId } from '../src/data/schema';
import { SEA_BOSSES } from '../src/data/tuning';
import { startMove } from '../src/systems/actions';
import { setArena } from '../src/systems/bossFight';
import { teleport } from '../src/systems/checkpoints';
import { spawnCreature } from '../src/systems/creatures';
import { seaPartnerBusy } from '../src/systems/seaBosses';
import { fight } from '../src/systems/tactics';
import { createGame, createWorldGame } from '../src/systems/game';
import { worldLayout } from '../src/world/placements';
import { clearFor, driveBot } from './botHelpers';
import { standings } from './balanceModel';
import { place, steps } from './helpers';

const SEA = ['father_dagon', 'mother_hydra'] as const;

function pair(start = 10, seed?: number) {
  const g = createGame({ creature: SEA[0], ...(seed !== undefined && { seed }) });
  const dagon = [...g.ecs.c.fight.keys()][0];
  place(g, dagon, -4, 0, 0);
  const hydra = spawnCreature(g, SEA[1], { x: 4, z: 0, yaw: 0 })!;
  setArena(g, hydra, { ...g.ecs.c.fight.get(dagon)!.arena });
  place(g, g.player.id, 0, start, Math.PI);
  clearFor(g, dagon);
  const bosses = [dagon, hydra];
  for (const id of bosses) {
    Object.assign(g.ecs.c.brain.get(id)!, { state: 'engage', target: g.player.id, cooldown: 0 });
    g.ecs.c.fight.get(id)!.engaged = true;
  }
  return { g, bosses };
}

/** Meet the pair together in their authored temple, including its real collision and flood. */
function temple() {
  const g = createWorldGame();
  const spawn = worldLayout().spawns.find(s => s.entity === SEA[0])!;
  teleport(g, { x: spawn.arena!.x, z: spawn.arena!.z + 12, yaw: Math.PI });
  steps(g, 1);
  const bosses = SEA.map(id => g.overworld!.alive.get(`boss:${id}`)!);
  expect(bosses.every(id => id !== undefined)).toBe(true);
  for (const id of bosses) {
    Object.assign(g.ecs.c.brain.get(id)!, { state: 'engage', target: g.player.id, cooldown: 0 });
    g.ecs.c.fight.get(id)!.engaged = true;
  }
  return { g, bosses };
}

describe('Dagon and Hydra share a readable fight', () => {
  it('holds the partner through the full attack and recovery, then leaves a short rest for the counterattack', () => {
    const { g, bosses: [dagon, hydra] } = pair();
    const actor = g.ecs.c.actor.get(dagon)!;
    startMove(actor, 'dagon_monolith');
    const end = ATTACKS.dagon_monolith.windup + ATTACKS.dagon_monolith.active;
    for (const frame of [0, end - 1, end, end + 23]) {
      actor.frame = frame;
      expect(seaPartnerBusy(g, hydra, g.player.id), `frame ${frame}`).toBe(true);
    }
    actor.frame = actor.moves.dagon_monolith.frames - 1;
    expect(seaPartnerBusy(g, hydra, g.player.id)).toBe(true);
    Object.assign(actor, { move: null, last: 'dagon_monolith', idle: SEA_BOSSES.rest - 1 });
    expect(seaPartnerBusy(g, hydra, g.player.id)).toBe(true);
    actor.idle = SEA_BOSSES.rest;
    expect(seaPartnerBusy(g, hydra, g.player.id)).toBe(false);
    expect(SEA_BOSSES.rest).toBeGreaterThanOrEqual(PLAYER_MOVES.inject.item!); // (2026-11-29: 24; the rest holds a dose of Reagent taken as the last blow ends)
    // Even the rest and shortest next wind-up hold a late roll (34 frames) plus light hit (9).
    const blows = SEA.flatMap(id => getEntity(id)!.behavior.attacks).map(id => ATTACKS[id]);
    expect(SEA_BOSSES.rest + Math.min(...blows.filter(a => a.kind === 'melee').map(a => a.windup))).toBeGreaterThanOrEqual(43);
  });

  it('after every few blows between them, both hold back for a breather (2026-11-29)', () => {
    const { g, bosses: [dagon, hydra] } = pair();
    const [fd, fh] = [g.ecs.c.fight.get(dagon)!, g.ecs.c.fight.get(hydra)!];
    const actor = g.ecs.c.actor.get(dagon)!;
    Object.assign(actor, { move: null, last: 'dagon_monolith', idle: SEA_BOSSES.rest });
    [fd.sig.sea, fh.sig.sea] = [SEA_BOSSES.breather.after - 1, 0];
    expect(seaPartnerBusy(g, hydra, g.player.id)).toBe(false); // the set is not done: the rest alone holds
    fd.sig.sea = SEA_BOSSES.breather.after - 1;
    fh.sig.sea = 1; // the set is done
    expect(seaPartnerBusy(g, hydra, g.player.id)).toBe(true);
    actor.idle = SEA_BOSSES.breather.frames - 1;
    expect(seaPartnerBusy(g, hydra, g.player.id)).toBe(true);
    actor.idle = SEA_BOSSES.breather.frames;
    expect(seaPartnerBusy(g, hydra, g.player.id)).toBe(false);
    expect(SEA_BOSSES.breather.frames).toBeGreaterThanOrEqual(120); // two seconds and more: a dose, and a blow of one's own
    startMove(actor, 'stagger'); // a stagger is the investigator's opening, not a blow: it ends no breather of theirs
    actor.idle = 0;
    Object.assign(actor, { move: null, last: 'stagger' });
    expect(seaPartnerBusy(g, hydra, g.player.id)).toBe(false);
  });

  it('keeps a vortex and its burst together and leaves stagger and parry punishable', () => {
    const { g, bosses: [dagon, hydra] } = pair();
    const actor = g.ecs.c.actor.get(hydra)!; // (Mother Hydra's depths: since 2026-11-24 the two share no blow, and the whirl is hers)
    startMove(actor, 'hydra_depths');
    actor.frame = actor.moves.hydra_depths.frames - 1;
    expect(seaPartnerBusy(g, dagon, g.player.id)).toBe(true);
    startMove(actor, 'hydra_depths_burst');
    expect(seaPartnerBusy(g, dagon, g.player.id)).toBe(true);
    for (const move of ['stagger', 'parried']) {
      startMove(actor, move);
      expect(seaPartnerBusy(g, dagon, g.player.id), move).toBe(false);
    }
  });

  it('returns to solo pacing if the partner dies, disengages, targets someone else or leaves the arena', () => {
    for (const leave of ['dead', 'disengaged', 'other target', 'out of range', 'different arena'] as const) {
      const { g, bosses: [dagon, hydra] } = pair();
      startMove(g.ecs.c.actor.get(dagon)!, 'dagon_monolith');
      expect(seaPartnerBusy(g, hydra, g.player.id)).toBe(true);
      if (leave === 'dead') g.ecs.c.health.get(dagon)!.hp = 0;
      if (leave === 'disengaged') g.ecs.c.fight.get(dagon)!.engaged = false;
      if (leave === 'other target') g.ecs.c.brain.get(dagon)!.target = hydra;
      if (leave === 'out of range') place(g, dagon, 100, 100, 0);
      if (leave === 'different arena') g.ecs.c.fight.get(dagon)!.arena.x += 100;
      expect(seaPartnerBusy(g, hydra, g.player.id), leave).toBe(false);
    }
  });

  it('the waiting partner yields space without retreating beyond the blade', () => {
    const { g, bosses: [dagon, hydra] } = pair();
    const c = g.ecs.c;
    place(g, g.player.id, 0, 0, Math.PI);
    place(g, hydra, 0, 3.8, Math.PI);
    startMove(c.actor.get(dagon)!, 'dagon_monolith');
    const m = c.mover.get(hydra)!, br = c.brain.get(hydra)!;
    fight(g, hydra, br, m, g.player.id, c.fight.get(hydra)!.arena);
    expect(m.vz).toBeGreaterThan(0); // opens space instead of pushing toward the investigator
    const blade = c.actor.get(g.player.id)!.moves.light1.hit!;
    expect(SEA_BOSSES.clearance).toBeLessThan(blade.reach + blade.radius);
    place(g, hydra, 0, 5, Math.PI);
    m.vx = m.vz = 0;
    fight(g, hydra, br, m, g.player.id, c.fight.get(hydra)!.arena);
    expect(m.vz).toBe(0); // once clear, it circles; it does not keep backing away
  });

  it('both attack and leave openings over both phases in the real temple, without stacking wind-ups or spawning four servants', () => {
    const { g, bosses } = temple();
    const c = g.ecs.c;
    const me = c.health.get(g.player.id)!;
    me.hp = me.max = 1e7;
    g.player.steady = 1e7;
    const starts = [[0, 0], [0, 0]], recovery = [0, 0];
    const hits = new Set<number>();
    g.events.on('Hit', e => { if (e.target === g.player.id && bosses.includes(e.attacker)) hits.add(e.attacker); });
    for (let frame = 0; frame < 1800; frame++) {
      if (frame === 900) for (const id of bosses) c.health.get(id)!.hp = c.health.get(id)!.max * 0.49;
      steps(g, 1);
      bosses.forEach((id, index) => {
        const a = c.actor.get(id)!;
        const attack = a.move && ATTACKS[a.move as AttackId];
        if (attack && a.frame === 0) {
          starts[frame < 900 ? 0 : 1][index]++;
          expect(seaPartnerBusy(g, id, g.player.id), `${SEA[index]} begins ${a.move} at ${frame}`).toBe(false);
        }
        if (attack && !attack.follow && a.frame >= attack.windup + attack.active) recovery[index]++;
      });
      expect(g.reality.darkness).toBe(0);
    }
    expect(starts.every(phase => phase.every(n => n >= 1)) && starts.flat().reduce((n, k) => n + k, 0) >= 7, `attack starts per phase: ${starts}`).toBe(true); // (2026-12-27: each had to have three over both phases; over six seeds the one that comes second has two to four, and the two together seven or eight) (2026-12-25: two in each phase before; they take turns, and which of them has the greater share of fifteen seconds is chance) (2026-11-29: three each in fifteen seconds before the longer rest, the breathers and the mercy after a blow landed)
    expect(recovery.every(n => n >= 90) && recovery[0] + recovery[1] >= 300, `recovery frames: ${recovery}`).toBe(true); // (2026-11-29: 200; fewer blows now, with the rests between them longer) (2026-12-04: each 150; with no mercy after a blow landed the pair strike more, 441 frames of recovery between them where they left 367, but which of them takes the turn is chance: Hydra's share fell to 135) (2026-12-24: each 120; with their weight in their blows Hydra's share fell to 96 of 461: for the rebalance)
    expect(hits.size).toBeGreaterThan(0);
    expect(bosses.map(id => c.fight.get(id)!.phase)).toEqual([1, 1]);
    expect(c.minion.size).toBe(0);
    expect(g.reality.flood).toBe(1);
  }, 90_000);

  // (2026-12-25: how long the two take together and what they cost is held by their band, tests/bandsMiddle.test.ts, where the three players of the rebalance fight them side by side.)
  it.each([8, 12])('the combat bot from %im can defeat both together at their expected standing', start => {
    const standing = standings().find(s => s.id === SEA[0])!;
    const style = { levels: standing.levels, reinforced: standing.reinforced, skill: 0.55, smart: true, mind: true };
    const { g, bosses } = pair(start);
    const dealt = new Map<number, number>();
    g.events.on('Hit', e => {
      if (e.attacker === g.player.id && bosses.includes(e.target)) dealt.set(e.target, (dealt.get(e.target) ?? 0) + e.damage);
    });
    for (const id of bosses) {
      if (g.ecs.c.health.get(id)!.hp <= 0) continue; // a swing at one may also catch its partner
      const result = driveBot(g, id, 60 * 420, false, style);
      expect(result.bad).toEqual([]);
      expect(result.fell, cName(g, id)).toBe(true);
    }
    for (const id of bosses) expect(dealt.get(id) ?? 0, cName(g, id)).toBeGreaterThan(0);
  }, 90_000);
});

function cName(g: ReturnType<typeof createGame>, id: number): string {
  return g.ecs.c.combatant.get(id)!.name;
}
