/** No true combos (2026-12-04, systems/escape.ts): a foe's blow that staggers the investigator buys the stagger and a breath; nothing else does. */
import { describe, expect, it } from 'vitest';
import { REACTIONS } from '../src/data/moves';
import { ESCAPE } from '../src/data/tuning';
import { startMove } from '../src/systems/actions';
import { strike, type Blow } from '../src/systems/combat';
import { escaping } from '../src/systems/escape';
import { bossGame, engage } from './bossHelpers';
import { steps } from './helpers';

const blow = (damage: number, extra: Partial<Blow> = {}): Blow => ({ damage, poise: 0, guard: 0, hitstop: 0, parryable: false, interrupts: false, ...extra });

describe('no true combos (2026-12-04)', () => {
  it('a foe\'s blow that staggers them lets nothing land until the stagger is over and a breath more', () => {
    const b = bossGame('dr_munoz');
    engage(b);
    const me = b.g.player.id;
    const br = b.g.ecs.c.brain.get(b.boss)!;
    br.cooldown = 0;
    expect(strike(b.g, b.boss, me, blow(5, { poise: 1e3, hitstop: 6 }))).toBe('stagger');
    expect(br.cooldown).toBe(0); // the horror goes on with its pattern: only the blows that would land on them pass
    const until = b.g.frame + 6 + REACTIONS.stagger.frames + ESCAPE.after;
    expect(strike(b.g, b.boss, me, blow(5))).toBe('dodged');
    expect(strike(b.g, b.boss, me, blow(5, { lingering: true }))).toBe('dodged'); // a pool's tick passes them too
    steps(b.g, until - b.g.frame - 1);
    expect(escaping(b.g, me)).toBe(true);
    steps(b.g, 1);
    expect(escaping(b.g, me)).toBe(false);
    expect(strike(b.g, b.boss, me, blow(5))).not.toBe('dodged');
  });

  it('the breath outlasts the stagger by the frames a roll needs to begin and turn a blow', () => {
    expect(ESCAPE.after).toBeGreaterThanOrEqual(12);
    expect(ESCAPE.after).toBeLessThanOrEqual(24); // longer, and a mistake costs nothing but the blow
  });

  it('a blow that only hurts, and a guard broken, buy nothing', () => {
    const b = bossGame('dr_munoz');
    engage(b);
    const me = b.g.player.id;
    expect(strike(b.g, b.boss, me, blow(1))).toBe('hit');
    expect(escaping(b.g, me)).toBe(false);
    b.g.ecs.c.actor.get(me)!.guard = true;
    b.g.ecs.c.stamina.get(me)!.value = 0;
    expect(strike(b.g, b.boss, me, blow(1, { guard: 100 }))).toBe('guardBreak');
    expect(escaping(b.g, me)).toBe(false);
  });

  it('the investigator\'s own blows on a foe buy the foe nothing', () => {
    const b = bossGame('dr_munoz');
    engage(b);
    startMove(b.g.ecs.c.actor.get(b.g.player.id)!, 'heavy1'); // (2026-12-25: a horror's stance breaks to heavy blows alone, data/bossStance.ts)
    expect(strike(b.g, b.g.player.id, b.boss, blow(1, { poise: 1e4 }))).toBe('stagger');
    expect(strike(b.g, b.g.player.id, b.boss, blow(1))).not.toBe('dodged');
  });
});
