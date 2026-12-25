/** Held blows (docs/REBALANCE.md, rule 4): a slow swing's gathering drawn out, its last frames never, and the body never still. */
import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng';
import { BOSS_BAND } from '../src/data/bossPunish';
import { HELD, HOLDS } from '../src/data/heldBlows';
import { advance, createActor, startMove } from '../src/systems/actions';
import { heldAmong, heldFrame, holdFor, shownFrame, type Held } from '../src/systems/heldBlows';
import { bossGame } from './bossHelpers';

const ALL = Object.keys(BOSS_BAND).filter((id) => !['shoggoth', 'flying_polyp'].includes(id));
const movesOf = (id: string) => {
  const { g, boss } = bossGame(id);
  return g.ecs.c.actor.get(boss)!.moves;
};

describe('held blows', () => {
  it('the first horrors hold none; most of the rest hold one or two of their slowest swings, never a link of a chain', () => {
    const holders: string[] = [];
    for (const id of ALL) {
      const moves = movesOf(id);
      const held = heldAmong(moves);
      expect(held.length, id).toBeLessThanOrEqual(HELD.blows);
      for (const move of held) {
        expect(moves[move].hit!.window[0], `${id} ${move}`).toBeGreaterThanOrEqual(HELD.least);
        expect(Object.values(moves).some((d) => d.then === move), `${id} ${move}`).toBe(false);
      }
      if (BOSS_BAND[id] === 'first') expect(held.every((m) => !holdFor(id, moves, m, () => 0)), id).toBe(true);
      else if (held.length) holders.push(id);
    }
    expect(holders.length).toBeGreaterThan(12);
  });

  it('is longer by what its band says, lands on the same frame of its move, and shows its sign at its own speed', () => {
    const moves = movesOf('hastur');
    const [move] = heldAmong(moves);
    const lands = moves[move].hit!.window[0];
    const rng = createRng(7);
    let held: Held | undefined;
    while (!held) held = holdFor('hastur', moves, move, rng);
    const a = createActor(moves);
    startMove(a, move);
    a.held = held;
    const seen: number[] = [];
    while (a.frame < lands) {
      seen.push(a.frame);
      advance(a);
    }
    const more = seen.length - lands;
    expect(more).toBe(held.ticks - (held.until - held.from));
    expect(more).toBeLessThanOrEqual(HOLDS.deep!.frames[1]);
    expect(more).toBeGreaterThan(8);
    expect(seen.slice(-HELD.sign)).toEqual(Array.from({ length: HELD.sign }, (_, i) => lands - HELD.sign + i)); // the sign, frame by frame
    expect(seen.slice(0, HELD.from)).toEqual([0, 1, 2, 3]);
  });

  it('the body slows and quickens, and never stands still or runs back', () => {
    for (const ticks of [44, 58, 70]) {
      const h: Held = { from: 4, until: 40, ticks, at: 0 };
      let last = heldFrame(h, 0);
      expect(last).toBe(4);
      for (let at = 1; at <= ticks; at++) {
        const now = heldFrame(h, at);
        expect(now - last, `${ticks}: ${at}`).toBeGreaterThan(0.2);
        expect(now - last).toBeLessThanOrEqual(1.001);
        last = now;
      }
      expect(last).toBeCloseTo(40);
    }
  });

  it('is drawn without a jump: each picture a little further on than the last', () => {
    const moves = movesOf('hastur');
    const [move] = heldAmong(moves);
    const a = createActor(moves);
    startMove(a, move);
    a.held = holdFor('hastur', moves, move, () => 0)!;
    let last = -1;
    while (a.frame < moves[move].hit!.window[0]) {
      for (const alpha of [0, 0.5]) {
        const now = shownFrame(a, alpha);
        expect(now).toBeGreaterThan(last);
        expect(now - last).toBeLessThanOrEqual(1.01);
        last = now;
      }
      advance(a);
    }
  });
});
