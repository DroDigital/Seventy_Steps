/** A horror answers greed (docs/REBALANCE.md, rules 1 and 2): a few blows are given away after its own, the next ends its wait; so may a dose drunk near it. */
import { describe, expect, it } from 'vitest';
import { ANSWER, ANSWERS } from '../src/data/bossAnswers';
import { BOSS_BAND, PUNISH, type PunishBand } from '../src/data/bossPunish';
import { CHOICE } from '../src/data/tuning';
import { startMove } from '../src/systems/actions';
import { answersDose, outOfPatience } from '../src/systems/bossAnswers';
import { strike, type Blow } from '../src/systems/combat';
import { bossGame, engage, type BossGame } from './bossHelpers';
import { place, steps } from './helpers';

const LIGHT: Blow = { damage: 1, poise: 1, guard: 0, hitstop: 0, parryable: false, interrupts: false };
const BANDS = Object.keys(ANSWERS) as PunishBand[];

/** An engaged horror in the long wait after a blow of its own. */
function waiting(id: string, wait = 400): BossGame {
  const b = bossGame(id, undefined, 3);
  engage(b);
  Object.assign(b.g.ecs.c.actor.get(b.boss)!, { move: null, frame: 0 });
  Object.assign(b.g.ecs.c.brain.get(b.boss)!, { cooldown: wait, speed: 0 });
  b.fight.pressed = 0;
  return b;
}
const hit = ({ g, boss }: BossGame, n = 1): void => {
  for (let i = 0; i < n; i++) strike(g, g.player.id, boss, LIGHT);
};

describe('a horror answers greed', () => {
  it('always gives two blows away, and the first horrors three; the later it is met, the more doses it reads', () => {
    for (const band of BANDS) expect(ANSWERS[band].patience, band).toBeGreaterThanOrEqual(3);
    expect(ANSWERS.first.patience).toBe(4);
    BANDS.slice(1).forEach((band, i) => expect(ANSWERS[band].dose).toBeGreaterThan(ANSWERS[BANDS[i]].dose));
    expect(ANSWERS.last.dose).toBeLessThan(1); // never certain
  });

  it('waits out its wait while it is struck no more than that, and ends it with the next blow', () => {
    const b = waiting('dr_munoz');
    hit(b, ANSWERS.first.patience - 1);
    steps(b.g, 30);
    expect(outOfPatience(b.g, b.boss)).toBe(false);
    expect(b.g.ecs.c.actor.get(b.boss)!.move).toBeNull();
    hit(b);
    steps(b.g, 2);
    const a = b.g.ecs.c.actor.get(b.boss)!;
    expect(a.move).not.toBeNull(); // it strikes...
    expect(a.frame).toBeLessThan(3); // ...from the very beginning of its wind-up
    expect(outOfPatience(b.g, b.boss)).toBe(false); // and the count begins again
  });

  it('plays its recovery to the end first: the punish that is always there', () => {
    const b = waiting('dr_munoz');
    const a = b.g.ecs.c.actor.get(b.boss)!;
    const [id, d] = Object.entries(a.moves).find(([, x]) => x.hit && !x.then)!;
    startMove(a, id);
    a.frame = d.hit!.window[1];
    hit(b, ANSWERS.first.patience);
    steps(b.g, d.frames - a.frame - 1);
    expect(a.move).toBe(id);
  });

  it('counts nothing struck into a stance broken or a wind-up parried', () => {
    const b = waiting('dr_munoz');
    startMove(b.g.ecs.c.actor.get(b.boss)!, 'stagger');
    hit(b, 6);
    expect(outOfPatience(b.g, b.boss)).toBe(false);
  });

  it('reads a dose drunk in its reach by its band\'s chance, once for each, and none drunk far off', () => {
    const drink = (b: BossGame): boolean => {
      startMove(b.g.ecs.c.actor.get(b.g.player.id)!, 'inject');
      b.fight.dose = undefined;
      return answersDose(b.g, b.boss, b.g.player.id);
    };
    const b = waiting('yog_sothoth');
    const tries = 400;
    let read = 0;
    for (let i = 0; i < tries; i++) if (drink(b)) read++;
    expect(read / tries).toBeGreaterThan(ANSWERS[BOSS_BAND.yog_sothoth].dose - 0.1);
    expect(read / tries).toBeLessThan(ANSWERS[BOSS_BAND.yog_sothoth].dose + 0.1);
    const first = drink(b);
    for (let i = 0; i < 20; i++) expect(answersDose(b.g, b.boss, b.g.player.id)).toBe(first);
    const at = b.g.ecs.c.transform.get(b.boss)!.pos;
    place(b.g, b.g.player.id, at.x, at.z + ANSWER.reach + b.g.ecs.c.body.get(b.boss)!.radius + 1, Math.PI);
    for (let i = 0; i < 40; i++) expect(drink(b)).toBe(false);
  });

  it('leans to its quick blows, and shows each of them as long as ever', () => {
    expect(ANSWER.quick).toBeGreaterThan(1);
    expect(CHOICE.quick).toBeGreaterThanOrEqual(20); // the anatomy of a blow: never under twenty frames shown
    for (const band of BANDS) expect(PUNISH[band].least).toBeGreaterThan(30); // and its recovery is never cut
  });
});
