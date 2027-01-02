// The smaller line under a favour that could be kept (systems/keepIt.ts): when it stands, and when it does not.
import { describe, expect, it } from 'vitest';
import { errandName } from '../src/data/errands';
import { createWorldGame } from '../src/systems/game';
import { mayKeep } from '../src/systems/keepIt';
import { setStage } from '../src/systems/outsideLever';
import { stageOf } from '../src/systems/quests';
import { standingAt } from '../src/systems/standing';
import { setStanding } from '../src/systems/standingLever';
import { QUESTS } from '../src/data/quests';

const QUEST = 'black_book';
const made = (stage: 0 | 1 | 2 | 3) => {
  const g = createWorldGame({ seed: 2 });
  if (stage) setStage(g, stage);
  const at = QUESTS[QUEST]!.stages.findIndex((s) => s.goal.kind === 'fetch') + 1;
  g.overworld!.quests.set(QUEST, at);
  g.overworld!.read.add(errandName('signed_leaf'));
  expect(stageOf(g, QUEST)).toBe(at);
  return g;
};

describe('"Or keep it."', () => {
  it('stands under the way back from the second stage on, while the thing is in the bag', () => {
    expect(mayKeep(made(0), QUEST)).toBe(false);
    expect(mayKeep(made(1), QUEST)).toBe(false);
    const g = made(2);
    expect(mayKeep(g, QUEST)).toBe(true);
    expect(mayKeep(g, undefined)).toBe(false);
    g.overworld!.read.delete(errandName('signed_leaf'));
    expect(mayKeep(g, QUEST)).toBe(false);
  });

  it('does not while he is still looking for it, nor for whoever stands by everybody', () => {
    const g = made(2);
    g.overworld!.quests.set(QUEST, 1);
    expect(mayKeep(g, QUEST)).toBe(false);
    const good = made(2);
    setStanding(good, 4);
    setStage(good, 2);
    expect(standingAt(good)).toBe(4);
    good.overworld!.read.add(errandName('signed_leaf'));
    expect(mayKeep(good, QUEST)).toBe(false);
  });
});
