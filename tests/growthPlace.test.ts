/**
 * What of the growth is there at each stage of the Tall Man's way, and how it comes and goes (docs/OUTSIDENESS.md 3.1 and 7.1; render/growthPlace.ts,
 * render/growthComing.ts): nothing on him before the Oath, his shadow first, one limb, two to four, six; nothing in the two endings in which he is a man.
 */
import { describe, expect, it } from 'vitest';
import type { Stage } from '../src/data/asks/types';
import { COMING, bringGrowth, growthDue, growthNow, holdGrowth, stepGrowth } from '../src/render/growthComing';
import { BEAT, foldAt, keepBeat, lengthFor, mindsLight, onHim, shownAt, type Beat } from '../src/render/growthPlace';
import type { Game } from '../src/systems/components';
import { setStage } from '../src/systems/outsideLever';
import { createOverworld } from '../src/systems/overworld';
import { scriptedGame } from './helpers';

const many = (list: readonly boolean[]): number => list.filter(Boolean).length;
const DT = 1 / 60;

function at(stage: Stage): Game {
  const { g } = scriptedGame();
  g.overworld ??= createOverworld('arkham');
  setStage(g, stage);
  stepGrowth(g, DT);
  return g;
}
const run = (g: Game, seconds: number): void => {
  for (let i = 0; i < seconds * 60; i++) stepGrowth(g, DT);
};
const out = (g: Game): number => many(growthNow(g).limbs.map((l) => l.flesh && l.out > 0.99));

describe('what is there', () => {
  it('is nothing at first, his shadow at the second step, and then one, two to four, and six', () => {
    const rows = ([0, 1, 2, 3, 5] as Stage[]).map((s) => shownAt(s, 0)).map((w) => [many(w.on), many(w.ahead), w.bent, w.open]);
    expect(rows).toEqual([[0, 0, false, false], [0, 0, false, false], [0, 3, false, false], [1, 4, false, false], [6, 6, true, true]]);
    expect([30, 40, 47].map((w) => onHim(4, w))).toEqual([2, 3, 4]);
    expect(shownAt(4, 47)).toMatchObject({ bent: true, open: false });
  });

  it('is nothing at all in the two endings that are a man’s, whatever he has signed; and all of it for whoever kneels', () => {
    for (const s of [0, 1, 2, 3, 4, 5] as Stage[]) {
      for (const ending of ['seal', 'silver_key']) expect([many(shownAt(s, 60, ending).on), many(shownAt(s, 60, ending).ahead), shownAt(s, 60, ending).bent, shownAt(s, 60, ending).open]).toEqual([0, 0, false, false]);
      expect([many(shownAt(s, 60, 'herald').on), shownAt(s, 60, 'herald').open]).toEqual([6, true]);
    }
  });
});

describe('how it comes', () => {
  it('has the first out of his sleeve in four seconds of play, and not while somebody talks to him', () => {
    const g = at(2);
    setStage(g, 3);
    g.player.listening = 1 as unknown as typeof g.player.listening;
    run(g, 3);
    expect([growthDue(g), out(g)]).toEqual([true, 0]);
    g.player.listening = null;
    run(g, COMING.withdrawn + 2);
    expect(growthNow(g).limbs[0].out).toBeGreaterThan(0.1);
    expect(out(g)).toBe(0);
    run(g, 2.2);
    expect([growthDue(g), out(g)]).toEqual([false, 1]);
    expect(growthNow(g).heard.length, 'and it is heard').toBeGreaterThan(0);
  });

  it('has those of the Name wait for the next rest', () => {
    const g = at(3);
    setStage(g, 4);
    run(g, 20);
    expect(out(g)).toBe(1);
    g.events.emit('Rested', {} as never);
    run(g, 12);
    expect(out(g)).toBe(onHim(4, 0) + many(shownAt(4, 40).on.map((on, i) => on && !shownAt(4, 0).on[i] && growthNow(g).limbs[i].flesh)));
    expect(growthNow(g).bent).toBe(1);
  });

  it('has those of the throne come before one’s eyes, when the scene asks for them', () => {
    const g = at(4);
    holdGrowth(g, true);
    setStage(g, 5);
    run(g, 5);
    expect([growthDue(g), growthNow(g).open]).toEqual([true, 0]);
    bringGrowth(g, 'eyes');
    run(g, 7);
    expect([growthDue(g), out(g), growthNow(g).open]).toEqual([false, 6, 1]);
    holdGrowth(g, false);
  });

  it('falls from him when the hand is opened, and draws back when a step is undone', () => {
    const g = at(5);
    setStage(g, 0);
    g.events.emit('HandOpened', {} as never);
    run(g, 0.5);
    expect(growthNow(g).limbs[0].fell).toBeGreaterThan(0);
    run(g, 4);
    expect(growthNow(g).limbs.every((l) => !l.flesh && l.out === 0)).toBe(true);
    const h = at(3);
    setStage(h, 1);
    run(h, 1);
    expect(growthNow(h).limbs[0].fell).toBe(-1);
    expect(growthNow(h).limbs[0].out).toBeLessThan(1);
    run(h, 5);
    expect(growthNow(h).limbs[0].out).toBe(0);
  });

  it('is gone in the very frame an ending of a man’s begins, and does not stir while the game stands still', () => {
    const g = at(5);
    g.overworld!.ending = 'seal';
    stepGrowth(g, DT);
    expect(growthNow(g).limbs.every((l) => l.out === 0 && !l.flesh)).toBe(true);
    expect([growthNow(g).bent, growthNow(g).open]).toEqual([0, 0]);
    const h = at(2);
    setStage(h, 3);
    for (let i = 0; i < 600; i++) stepGrowth(h, 0);
    expect(out(h)).toBe(0);
  });
});

describe('what is asked of it', () => {
  it('keeps time a little behind his step, and with nobody’s step when he stands', () => {
    const b: Beat = { time: 0, much: 0 };
    const hz = 0.9;
    let phase = 1;
    for (let i = 0; i < 600; i++) keepBeat(b, (phase += 2 * Math.PI * hz * DT), hz, 1.9, false, DT);
    const behind = phase - b.time - 2 * Math.PI * Math.round((phase - b.time) / (2 * Math.PI));
    expect(behind / (2 * Math.PI * hz)).toBeCloseTo(BEAT.late, 1);
    const walking = b.much;
    for (let i = 0; i < 300; i++) keepBeat(b, phase, hz, 0, false, DT);
    expect(b.much).toBeLessThan(walking / 2);
    for (let i = 0; i < 300; i++) keepBeat(b, phase, hz, 0, true, DT);
    expect(b.much, 'at the last the drums are in it').toBeCloseTo(BEAT.struck, 1);
  });

  it('draws them back from light, from his hand and before a wall, and never to nothing', () => {
    expect([foldAt(3), foldAt(0.2)]).toEqual([0, 1]);
    expect(mindsLight(1, 8)).toBeGreaterThan(mindsLight(6, 8));
    expect(mindsLight(20, 8)).toBe(0);
    expect(lengthFor(0, 0, 0, 0, 0)).toBe(1);
    for (const one of [[1, 0, 0, 0, 0], [0, 1, 0, 0, 0], [0, 0, 1, 0, 0], [0, 0, 0, 1, 0], [0, 0, 0, 0, 1]] as [number, number, number, number, number][]) expect(lengthFor(...one)).toBeLessThan(1);
    expect(lengthFor(1, 1, 1, 1, 1)).toBeGreaterThan(0.3);
  });
});
