/**
 * The punish windows (round 83, data/bossPunish.ts): a horror is held after each blow for a time its band gives, longer the earlier it is
 * met, and a time skip no longer takes the opening a recovery gives. Measured on the investigator's own moves, not on a number written here.
 */
import { describe, expect, it } from 'vitest';
import { HEFT } from '../src/data/heft';
import { ATTACKS, compileAttack, pacedAttack } from '../src/data/attacks';
import { leastWindup, quickWeight } from '../src/data/bossPace';
import { BOSS_BAND, PUNISH, bandOf, blowWeight, recoveryFor, type PunishBand } from '../src/data/bossPunish';
import { BOSS_STANDING } from '../src/data/bossStanding';
import { PLAYER_MOVES } from '../src/data/moves';
import { ENTITIES, paramsOf, variantOf } from '../src/data/registry';
import type { EntityDef } from '../src/data/schema';
import { BOSS, REALITY } from '../src/data/tuning';
import { startMove } from '../src/systems/actions';
import { attacksOf, reachOf, toCombatant } from '../src/systems/creatures';
import { phaseBrain } from '../src/systems/fightPhase';
import { createWorldGame } from '../src/systems/game';
import { REALITY_TRICKS } from '../src/systems/realityTricks';
import { NYARLATHOTEP_SIGNATURE } from '../src/systems/signatures/nyarlathotep';
import { syncVariant } from '../src/systems/variantSwap';
import { bossGame, hookFight } from './bossHelpers';
import { record } from './worldHelpers';

const BANDS: readonly PunishBand[] = ['first', 'middle', 'deep', 'last'];
const forms = ENTITIES.flatMap((e) => [e, variantOf(e, 'eldritch'), variantOf(e, 'boss')]).filter((d): d is EntityDef => !!d); // the Elder Shoggoth and the Polyp Swarm fight by a script only in a form
const bosses = forms.filter((e) => e.bossScript);

/** How the investigator's moves measure a window: a roll started when the blow lands is out of it 31 frames on, one read eight frames sooner 23, and a light blow strikes on its own frame. */
const strike = PLAYER_MOVES.light1.hit!.window[0];
const lateRoll = PLAYER_MOVES.roll.release;
const readRoll = lateRoll - 8;

describe('the punish windows (round 83)', () => {
  it('gives every horror that fights by a script a band, and no other creature one', () => {
    expect(Object.keys(BOSS_BAND).sort()).toEqual([...new Set(bosses.map((e) => e.id))].sort());
    for (const e of forms.filter((x) => !x.bossScript && !(x.id in BOSS_BAND))) expect(bandOf(e.id), e.id).toBeUndefined();
  });

  it('holds the bands in the balance model\'s order: the thirteen first, fourteen of the middle, ten deep, ten last', () => {
    const order = Object.keys(BOSS_STANDING); // written in the order the horrors are met
    const edges: [PunishBand, number][] = [['first', 13], ['middle', 27], ['deep', 37], ['last', order.length]];
    order.forEach((id, i) => expect(bandOf(id), `${id} (${i + 1} of ${order.length})`).toBe(edges.find(([, end]) => i < end)![0]));
    for (const id of ['shoggoth', 'flying_polyp']) expect(bandOf(id), id).toBe('middle'); // which stand outside that order
  });

  it('asks less of a horror the later it is met, and grows its blows only to make up for the pauses', () => {
    BANDS.forEach((band, i) => {
      const p = PUNISH[band];
      if (i) {
        const before = PUNISH[BANDS[i - 1]];
        expect(p.scale, band).toBeLessThanOrEqual(before.scale);
        expect(p.least, band).toBeLessThan(before.least);
        expect(p.heavy, band).toBeLessThanOrEqual(before.heavy);
        expect(p.evade, band).toBeGreaterThanOrEqual(before.evade);
      }
      expect(p.blow, band).toBeGreaterThanOrEqual(1);
      expect(p.blow, band).toBeLessThanOrEqual(1.15); // a share, not a second balance table
      expect(p.evade, band).toBeGreaterThan(0);
      expect(p.evade, band).toBeLessThanOrEqual(1);
    });
  });

  it('measures up on the investigator\'s moves: a blow that lasts six frames or less is punished by a light blow after a roll read late, in the first three bands, and after one read early, in the last', () => {
    for (const band of ['first', 'middle', 'deep'] as const) expect(PUNISH[band].least, band).toBeGreaterThanOrEqual(lateRoll + strike - 6);
    expect(PUNISH.last.least).toBeGreaterThanOrEqual(readRoll + strike - 2);
    expect(PUNISH.last.least).toBeGreaterThan(30); // a recovery under 30 cannot be punished inside itself by anyone
  });

  it('leaves every blow of a horror its horror\'s band recovery or more, and the heavier the blow, the more it costs', () => {
    for (const def of bosses) {
      const band = bandOf(def.id)!;
      const p = PUNISH[band];
      const moves = toCombatant(def).moves;
      for (const id of attacksOf(def)) {
        const a = pacedAttack(id, reachOf(def), band); // (wound up as its pace has it, 2026-11-27)
        const recovery = moves[id].frames - a.windup - a.active;
        if (a.follow) {
          expect(recovery, `${def.id} ${id}`).toBe(a.recovery); // a link that runs on, as the library has it
          continue;
        }
        if (a.kind === 'special' && !a.sanity) {
          expect(recovery, `${def.id} ${id}`).toBe(Math.max(a.recovery, p.least)); // a special that harms nothing still rests at least its band's least
          continue;
        }
        expect(recovery, `${def.id} ${id}`).toBe(recoveryFor(a, band));
        expect(recovery, `${def.id} ${id}`).toBeGreaterThanOrEqual(Math.max(a.recovery, p.least + p.heavy * Math.max(0, a.power - 1) - 1));
      }
    }
  });

  it('shows and holds a blow made lighter for the time its clip was cut to, and never one made heavier for less than its weight asks (2026-12-25)', () => {
    const timed = Object.entries(ATTACKS).filter(([, a]) => a.timed !== undefined);
    expect(timed.length).toBeGreaterThan(0);
    for (const [id, a] of timed) {
      expect(a.timed!, id).toBeGreaterThan(Math.max(1, a.power));
      const as = { ...a, power: a.timed!, timed: undefined };
      for (const band of Object.keys(PUNISH) as PunishBand[]) {
        expect(recoveryFor(a, band), id).toBe(recoveryFor(as, band));
        expect(leastWindup(a, undefined, band, 1), id).toBe(leastWindup(as, undefined, band, 1));
      }
    }
  });

  it('is for the horrors alone: a lesser foe has the library\'s numbers, and the library is as it was', () => {
    for (const def of forms.filter((e) => !e.bossScript)) {
      const moves = toCombatant(def).moves;
      for (const id of attacksOf(def)) {
        const a = ATTACKS[id];
        expect(moves[id].frames, `${def.id} ${id}`).toBe(a.windup + a.active + a.recovery);
        expect(moves[id], `${def.id} ${id}`).toEqual(compileAttack(id, def.stats, reachOf(def)));
      }
    }
  });

  it('gives Nyarlathotep\'s borrowed attacks its own band, including moves absent from its native moveset', () => {
    const { g, boss, fight } = bossGame('nyarlathotep');
    g.overworld = createWorldGame().overworld;
    g.overworld!.slain = new Set(['boss:cthulhu']);
    fight.phase = fight.script.phases.length - 1;
    fight.engaged = true;
    syncVariant(g, boss); // what comes out of the robe has its own moveset, before it borrows
    const actor = g.ecs.c.actor.get(boss)!;
    expect(actor.moves.cthulhu_feelers).toBeUndefined();
    const extra = NYARLATHOTEP_SIGNATURE.extra!(g, boss, fight);
    expect(extra.map((a) => a.move)).toContain('cthulhu_feelers'); // Cthulhu's own (2026-11-24)
    const body = g.ecs.c.body.get(boss)!;
    const paced = (id: keyof typeof ATTACKS) => pacedAttack(id, body.reach ?? body.height, bandOf(fight.id)); // (wound up as the borrower's pace has it)
    const feelers = paced('cthulhu_feelers');
    expect(actor.moves.cthulhu_feelers.frames - feelers.windup - feelers.active).toBe(HEFT.cthulhu.cthulhu_feelers.recovery); // Cthulhu's band is deep (39) and the borrower's is last (34), and what he borrows keeps the weight of the limb it is (src/data/heft.ts)
    for (const { move } of extra) {
      const attack = paced(move as keyof typeof ATTACKS);
      expect(actor.moves[move].frames - attack.windup - attack.active, move).toBe(recoveryFor(attack, bandOf(fight.id)));
    }
    expect(actor.moves.cthulhu_claw_2, 'a borrowed chain runs on into its own next link').toBeDefined();
    const cached = actor.moves.cthulhu_feelers;
    NYARLATHOTEP_SIGNATURE.extra!(g, boss, fight);
    expect(actor.moves.cthulhu_feelers).toBe(cached);
  });

  it('takes the weight of its lighter blows and its evasion from the band, a horror at a time, and leaves the heaviest blow as it was', () => {
    for (const def of bosses) {
      const p = PUNISH[bandOf(def.id)!];
      expect(phaseBrain(def, 0, reachOf(def)).params.evade, def.id).toBeCloseTo(paramsOf(def.behavior).evade * p.evade, 6);
      const [moves, ids] = [toCombatant(def).moves, attacksOf(def)];
      const top = Math.max(...ids.map((x) => ATTACKS[x].power));
      for (const id of ids.filter((x) => ATTACKS[x].kind === 'melee')) {
        const was = Math.round(ATTACKS[id].power * def.stats.damage);
        const quick = ATTACKS[id].power >= top ? 1 : quickWeight(pacedAttack(id, reachOf(def), bandOf(def.id)).windup); // a blow still quick when paced weighs less (2026-11-27)
        expect(moves[id].hit!.damage, `${def.id} ${id}`).toBe(Math.round(ATTACKS[id].power * def.stats.damage * blowWeight(bandOf(def.id)!, ATTACKS[id].power, top) * quick));
        if (quick === 1) expect(moves[id].hit!.damage, `${def.id} ${id}`).toBeGreaterThanOrEqual(was);
        expect(moves[id].hit!.damage, `${def.id} ${id}`).toBeLessThanOrEqual(Math.round(top * def.stats.damage)); // no blow passes the heaviest as it was
        if (ATTACKS[id].power >= top) expect(moves[id].hit!.damage, `${def.id} ${id}`).toBe(was); // and the heaviest is as it was
      }
    }
  });
});

describe('time_skip (round 83)', () => {
  /** A calm fight whose boss is in `move` at `frame` (null: free, with this much pause left), and a skip due on the next step. */
  const due = (move: string | null, frame: number, cooldown = 0) => {
    const b = hookFight(['time_skip']);
    const a = b.g.ecs.c.actor.get(b.boss)!;
    if (move === null) a.move = null;
    else startMove(a, move);
    a.frame = frame;
    b.g.ecs.c.brain.get(b.boss)!.cooldown = cooldown;
    b.g.reality.skipIn = 1;
    return { ...b, a, skips: record(b.g, 'TimeSkipped'), skip: () => REALITY_TRICKS.time_skip(b.g, [[b.boss, b.fight]]) };
  };

  it('lands further from the blow than a person can react to', () => {
    expect(REALITY.skipLead).toBeGreaterThanOrEqual(20);
    expect(REALITY.skipLead).toBeLessThanOrEqual(BOSS.gap[0]);
  });

  it('never lands it in a grab: nobody is taken hold of out of a moment that was not there', () => {
    const b = hookFight(['time_skip'], undefined, { outsider_rake: 1, outsider_clutch: 200 });
    b.g.player.spared = 0;
    for (let i = 0; i < 12; i++) {
      const a = b.g.ecs.c.actor.get(b.boss)!;
      a.move = null;
      b.g.ecs.c.brain.get(b.boss)!.cooldown = 0;
      b.g.reality.skipIn = 1;
      REALITY_TRICKS.time_skip(b.g, [[b.boss, b.fight]]);
      expect(a.move).toBe('outsider_rake');
    }
  });

  it('does not take a recovery: a boss that has struck and is held waits for another time', () => {
    const t = due('outsider_rake', 0);
    t.a.frame = t.a.moves.outsider_rake.open!;
    const where = { ...t.g.ecs.c.transform.get(t.boss)!.pos };
    t.skip();
    expect(t.skips).toEqual([]);
    expect(t.g.reality.skipIn).toBe(REALITY.skipRetry);
    expect(t.g.ecs.c.transform.get(t.boss)!.pos).toEqual(where);
    expect(t.a.frame).toBe(t.a.moves.outsider_rake.open);
  });

  it('does not take a stagger, or the long pause a boss keeps after a blow', () => {
    for (const reeling of ['stagger', 'guardBreak', 'parried']) {
      const t = due(reeling, 2);
      t.skip();
      expect(t.skips, reeling).toEqual([]);
    }
    const pause = due(null, 0, BOSS.gap[1]);
    pause.skip();
    expect(pause.skips).toEqual([]);
    expect(pause.g.reality.skipIn).toBe(REALITY.skipRetry);
  });

  it('skips a boss that was about to strike anyway, and leaves it the ordinary pause after the blow', () => {
    for (const t of [due(null, 0, REALITY.skipLead), due('outsider_rake', 3)]) {
      t.skip();
      expect(t.skips).toEqual([{ entity: t.boss }]);
      expect(t.a.move).toBe('outsider_rake');
      expect(t.g.ecs.c.brain.get(t.boss)!.cooldown).toBeGreaterThanOrEqual(BOSS.gap[0]);
      expect(t.g.reality.skipIn).toBeGreaterThanOrEqual(REALITY.skipEvery[0]);
    }
  });
});
