/**
 * How seldom anyone takes hold of the investigator (2027-01-02, asked: "make sure the grabs don't happen frequently, because it will be frustrating especially in larger groups when
 * every enemy does their grab once after another"; systems/grabTurns.ts, data/grips.ts `GRASP`). Packs in the arena about somebody who stands in the midst of them and never falls.
 */
import { describe, expect, it } from 'vitest';
import type { Entity } from '../src/core/ecs';
import { emptyInput } from '../src/core/input';
import { createRng } from '../src/core/rng';
import { ATTACKS } from '../src/data/attacks';
import { GRASP, GRIPS } from '../src/data/grips';
import { ENTITIES, type Variant } from '../src/data/registry';
import { SIM } from '../src/data/tuning';
import { chooseAttack } from '../src/systems/attackChoice';
import type { Game } from '../src/systems/components';
import { attacksOf, reachOf, resolveCreature, spawnCreature, toCombatant } from '../src/systems/creatures';
import { phaseBrain } from '../src/systems/fightPhase';
import { chooseOwn } from '../src/systems/foeChoice';
import { takesHold, withoutGrabs } from '../src/systems/grabTurns';
import { createGame, stepGame } from '../src/systems/game';
import { reachesNearer } from '../src/systems/tactics';

interface Seen {
  g: Game;
  blows: { at: number; by: Entity; move: string }[];
  grabs: number[]; // the frames on which somebody began to reach for him
  freed: number[]; // ...and those on which a hold was over
}

/** `ids` at him for so many seconds, none of them ever falling. */
function pack(ids: readonly string[], seconds: number, seed = 1): Seen {
  const g = createGame({ creature: ids[0] });
  [g.rng, g.luck] = [createRng(seed), createRng(seed + 1)];
  const c = g.ecs.c;
  const me = c.transform.get(g.player.id)!.pos;
  const foes = [[...c.brain.keys()][0], ...ids.slice(1).map((id, i) => spawnCreature(g, id, { x: me.x + 4 * Math.cos(i * 1.7), z: me.z + 4 * Math.sin(i * 1.7), yaw: 0 })!)];
  for (const f of foes) Object.assign(c.brain.get(f)!, { state: 'engage', target: g.player.id, cooldown: 0, aware: 1 });
  const seen: Seen = { g, blows: [], grabs: [], freed: [] };
  g.events.on('LetGo', () => void seen.freed.push(g.frame));
  const was = new Map<Entity, string | null>();
  for (let i = 0; i < seconds * SIM.hz; i++) {
    for (const e of [g.player.id, ...foes]) c.health.get(e)!.hp = c.health.get(e)!.max;
    g.mind.sanity = 100;
    stepGame(g, emptyInput());
    for (const f of foes) {
      const move = c.actor.get(f)!.move;
      if (move && move !== was.get(f) && ATTACKS[move as keyof typeof ATTACKS]) {
        seen.blows.push({ at: g.frame, by: f, move });
        if (GRIPS[move] && !GRIPS[move].chained) seen.grabs.push(g.frame);
      }
      was.set(f, move);
    }
  }
  return seen;
}

const gaps = (at: readonly number[]): number[] => at.slice(1).map((x, i) => (x - at[i]) / SIM.hz);

describe('how seldom anyone takes hold of him', () => {
  const PACKS: readonly (readonly string[])[] = [
    Array(5).fill('reanimated_corpse'),
    Array(5).fill('ym_bhi'),
    ['deep_one', 'deep_one', 'innsmouth_hybrid', 'exham_troglodyte', 'hybrid_mummy', 'beast_in_the_cave'],
  ];
  const crowded = Math.min(GRASP.crowd.most, 1 + GRASP.crowd.each * 2); // (never fewer than three at him)

  it.each(PACKS.map((p) => [p.join(), p] as const))('a pack takes no turns at it: %s', (_, ids) => {
    for (const seed of [1, 2]) {
      const { blows, grabs, freed } = pack(ids, 150, seed);
      expect(blows.length).toBeGreaterThan(100); // (they fight)
      expect(grabs.length, 'somebody does, now and then').toBeGreaterThan(0);
      expect(grabs.length).toBeLessThanOrEqual(4);
      for (const s of gaps(grabs)) expect(s).toBeGreaterThanOrEqual(GRASP.tried.foe[0] * crowded - 0.1);
      for (const f of freed) for (const at of grabs) if (at > f) expect((at - f) / SIM.hz).toBeGreaterThanOrEqual(GRASP.held.foe[0] * crowded - 0.1);
    }
  });

  it('the more there are of them the rarer it is, not the commoner', () => {
    const rate = (n: number): number => [1, 2, 3].reduce((s, seed) => s + pack(Array(n).fill('reanimated_corpse'), 150, seed).grabs.length, 0);
    expect(rate(5)).toBeLessThanOrEqual(rate(1));
  });

  it('it is nobody\'s first blow', () => {
    for (let seed = 1; seed <= 12; seed++) {
      const { blows } = pack(['reanimated_corpse', 'deep_one', 'ym_bhi'], 12, seed);
      for (const by of new Set(blows.map((b) => b.by))) expect(takesHold(blows.find((b) => b.by === by)!.move)).toBe(false);
    }
  });

  it('a blow that runs on into a grab counts as one', () => {
    for (const m of ['keziah_arms', 'keziah_throttle', 'blackman_draw', 'blackman_door']) expect(takesHold(m), m).toBe(true);
    for (const m of ['keziah_step', 'blackman_strike', 'ghoul_rake', 'no_such_blow']) expect(takesHold(m), m).toBe(false);
  });

  it('whoever has a grab has something else to do from where it would be one', () => {
    const idle: string[] = [];
    for (const e of ENTITIES) for (const v of [undefined, 'eldritch', 'boss'] as (Variant | undefined)[]) {
      const def = v ? resolveCreature(e.id, v) : e;
      if (!def || def.tier === 'ally' || !attacksOf(def).some((a) => GRIPS[a])) continue;
      const brains = def.bossScript ? def.bossScript.phases.map((_, i) => phaseBrain(def, i, reachOf(def))) : [toCombatant(def, v).brain!];
      for (const [i, brain] of brains.entries()) {
        const spare = withoutGrabs(brain);
        const most = Math.max(0, ...brain.attacks.filter((a) => takesHold(a.move)).map((a) => a.range[1]));
        for (let d = 0.6; d <= most; d += 0.4) {
          const move = brain.own && !def.bossScript
            ? chooseOwn(spare, d, createRng(1), spare.params.mobile, { only: false, spared: true, shoot: () => true })
            : chooseAttack(spare, d, createRng(1), spare.params.mobile, { recent: [], usedAt: {}, now: 1e6, hidden: false, healing: false });
          if (move) expect(takesHold(move), `${e.id} ${move}`).toBe(false);
          else if (!reachesNearer(spare, d)) idle.push(`${e.id}${v ? `#${v}` : ''} phase ${i} at ${d.toFixed(1)}`);
        }
      }
    }
    expect(idle).toEqual([]);
  });
});
