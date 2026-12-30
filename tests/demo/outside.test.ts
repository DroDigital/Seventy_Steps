/**
 * The Tall Man's path and those who wait, in the demo's own build of the sources (`vitest --mode demo`: __DEMO__ true, the rest pruned out;
 * docs/OUTSIDENESS.md 12, docs/THOSE_WHO_WAIT.md): the first of the three steps can be had there and nothing beyond it, by what its two lands
 * have, and nothing of it points past them.
 */

import { describe, expect, it } from 'vitest';
import { DEEDS } from '../../src/data/deeds.ts';
import { KEEP } from '../../src/data/demoContent.ts';
import { OUTSIDE } from '../../src/data/outside.ts';
import { deedKey, slippedKey, stepTaken } from '../../src/data/outsideKeys.ts';
import { everybody } from '../../src/data/placeFolk.ts';
import { QUESTS } from '../../src/data/quests.ts';
import { getEntity } from '../../src/data/registry.ts';
import { SHUT_INS } from '../../src/data/shutIns.ts';
import type { Game } from '../../src/systems/components.ts';
import { bookFoot, bookPage, signBook } from '../../src/systems/bookWords.ts';
import { copyDue } from '../../src/systems/fairCopy.ts';
import { createWorldGame } from '../../src/systems/game.ts';
import { offered } from '../../src/systems/offers.ts';
import { claim, deed, heldBy, heraldOpen, outsideness, outsideStage, takeStep, turn } from '../../src/systems/outsideness.ts';
import { setStage } from '../../src/systems/outsideLever.ts';
import { nextStep, readNames, stepDue } from '../../src/systems/steps.ts';
import { worldLayout } from '../../src/world/placements.ts';

const begun = (): Game => {
  const g = createWorldGame({ demo: true });
  claim(g);
  return g;
};

describe("the demo's part of the Tall Man's path", () => {
  it('has the deeds of its two lands, and those who wait there', () => {
    expect(Object.keys(DEEDS).sort()).toEqual([...KEEP.deeds].sort());
    expect(everybody().map(({ who }) => who.id).sort()).toEqual([...KEEP.placePeople].sort());
  });

  it('asks for no horror, no quest and no person it has not', () => {
    for (const { who } of everybody()) {
      if (!('tale' in who)) continue;
      expect(QUESTS[who.quest], who.id).toBe(who.tale);
      for (const s of who.tale.stages) if (s.goal.kind === 'slay') expect(getEntity(s.goal.boss), `${who.id}: ${s.goal.boss}`).toBeDefined();
    }
  });

  it('comes to the first step by what is offered there, and to no second', () => {
    const g = begun();
    for (const s of SHUT_INS) g.overworld!.quests.set(s.quest, QUESTS[s.quest]!.stages.length);
    const horrors = worldLayout().spawns.filter((s) => s.id.startsWith('boss:')).map((s) => s.id);
    expect(offered(g).length).toBeGreaterThan(0);
    let step: number | null = null;
    while (outsideStage(g) < 3) {
      const next = offered(g)[0];
      if (!next) {
        expect(horrors.length, 'something is left to do').toBeGreaterThan(0);
        g.overworld!.slain.add(horrors.shift()!);
        continue;
      }
      if (next.realm) expect(KEEP.regions as readonly string[]).toContain(next.realm);
      if (next.kind === 'step') expect(takeStep(g, (step = next.n!))).toBe(true);
      else expect(deed(g, next.id), next.id).toBe(true);
    }
    expect(step).toBe(1);
    for (const id of horrors) g.overworld!.slain.add(id);
    for (const o of offered(g)) deed(g, o.id);
    expect(outsideness(g)).toBeGreaterThan(OUTSIDE.asks[1]);
    expect([nextStep(g), stepDue(g), readNames(g), heraldOpen(g), outsideStage(g)]).toEqual([null, null, false, false, 3]);
    expect(offered(g).filter((o) => o.kind === 'step' || o.kind === 'names')).toEqual([]);
  });

  it('lets go of the first step when enough is well done or put right, at a rest; and there is no fair copy, for his road ends elsewhere', () => {
    const g = begun();
    setStage(g, 3);
    expect(bookPage(g)!.lines.some((l) => l.step)).toBe(true);
    for (const id of Object.keys(DEEDS)) turn(g, id);
    expect([outsideStage(g), heldBy(g)! < 0, copyDue(g)]).toEqual([3, true, false]);
    g.events.emit('Rested', { sign: 'x', name: 'x' });
    expect([outsideStage(g), g.overworld!.told.has(slippedKey(1))]).toEqual([1, true]);
    for (const line of [...bookFoot(g), ...signBook(g).lines]) expect(line).not.toMatch(/^[a-z]+\.[a-z]|[{}]/);
  });

  it('takes from a save of the full game what it knows, and is at the Mark at most', () => {
    const g = begun();
    for (const key of [deedKey('stone_nug'), deedKey('at_rest'), stepTaken(1), stepTaken(2), stepTaken(3)]) g.overworld!.told.add(key);
    expect([outsideStage(g), outsideness(g)]).toEqual([3, 14]);
    setStage(g, 5);
    expect(outsideStage(g)).toBe(3);
  });
});
