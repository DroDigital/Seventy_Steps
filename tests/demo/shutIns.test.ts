/**
 * Those shut in behind the lit doors, in the demo's own build of the sources (`vitest --mode demo`: __DEMO__ true, the rest of the game pruned
 * out): the nine of the university and Arkham, their favours, what those send one to fetch and what each says, cut alike, so that nothing of
 * them points at someone, something or somewhere the demo has not; and the chain of their favours played from the first door to its end.
 */

import { describe, expect, it } from 'vitest';
import { KEEP } from '../../src/data/demoContent.ts';
import { ERRANDS } from '../../src/data/errands.ts';
import { linesOf } from '../../src/data/npcs.ts';
import { OVERHEARD } from '../../src/data/overheard.ts';
import { everybody } from '../../src/data/placeFolk.ts';
import { QUESTS } from '../../src/data/quests.ts';
import { SHUT_IN_QUESTS } from '../../src/data/questsShutIns.ts';
import { getEntity } from '../../src/data/registry.ts';
import { SHUT_IN_SAID, SHUT_INS } from '../../src/data/shutIns.ts';
import { shown } from '../../src/data/speech.ts';
import { ERRAND_IDS } from '../../src/render/errandCurios.ts';
import { spawnCreature } from '../../src/systems/creatures.ts';
import { takeErrand } from '../../src/systems/errands.ts';
import { createWorldGame } from '../../src/systems/game.ts';
import { nearer } from '../../src/systems/guidance.ts';
import { talk } from '../../src/systems/npcs.ts';
import { isDone, stageOf, UNSTARTED } from '../../src/systems/quests.ts';
import { poiSite } from '../../src/world/poiSites.ts';
import { shutInSpot } from '../../src/world/shutInAt.ts';
import { kill, record, run } from '../worldHelpers.ts';

const CHAIN: string[] = [];
for (let id: string | undefined = 'cold_room'; id; id = QUESTS[id]!.next) CHAIN.push(id);

describe("the demo's lit doors", () => {
  it('are the nine of its two realms, in the order of the full game, each with a house, a favour and lines of their own', () => {
    expect(SHUT_INS.map((s) => s.id)).toEqual([...KEEP.shutIns]);
    expect(Object.keys(SHUT_IN_SAID).sort()).toEqual([...KEEP.shutIns].sort());
    for (const s of SHUT_INS) {
      expect(shutInSpot(s.id), s.id).toBeDefined();
      expect(QUESTS[s.quest], s.id).toBeDefined();
      expect(OVERHEARD[s.id]?.length, s.id).toBeGreaterThan(0);
      const performed = SHUT_IN_SAID[s.id]!.map(shown);
      expect(linesOf(s).filter((l) => !performed.includes(l)), `${s.id}: said, and never performed`).toEqual([]);
    }
    const murmuring = everybody().filter(({ who }) => who.mutters?.length).map(({ who }) => who.id);
    expect(Object.keys(OVERHEARD).sort()).toEqual([...KEEP.npcs, ...KEEP.shutIns, ...murmuring].sort());
  });

  it('ask nothing that is not in the demo: whom to speak with, what to put down or fetch, and the door after', () => {
    for (const [id, q] of Object.entries(SHUT_IN_QUESTS)) {
      expect(KEEP.quests, id).toContain(id);
      if (q.next) expect(QUESTS[q.next], `${id}: the next`).toBeDefined();
      for (const { goal } of q.stages) {
        if (goal.kind === 'talk') expect(SHUT_INS.map((s) => s.id), id).toContain(goal.npc);
        else if (goal.kind === 'slay') expect(getEntity(goal.boss), `${id}: ${goal.boss}`).toBeDefined();
        else if (goal.kind === 'fetch') expect(ERRANDS[goal.thing], `${id}: ${goal.thing}`).toBeDefined();
        else if (goal.kind === 'hunt') for (const kind of goal.kinds) expect(getEntity(kind), `${id}: ${kind}`).toBeDefined();
        else expect.fail(`${id}: a goal of the kind '${goal.kind}' is held to nothing here`);
      }
    }
  });

  it('send one for six things, each of which lies at a place of the demo and has a figure', () => {
    expect(Object.keys(ERRANDS).sort()).toEqual([...KEEP.errands, ...KEEP.placeThings].sort()); // (the last are not sent for: they are given into one's hand by whoever waits at a place)
    expect([...ERRAND_IDS].sort()).toEqual([...KEEP.errands].sort());
    for (const id of KEEP.errands) expect(poiSite(ERRANDS[id]!.poi)?.errand, id).toBeDefined();
  });

  it('are what a new investigator is turned to', () => {
    const g = createWorldGame({ demo: true });
    expect(nearer(g)).toMatchObject({ kind: 'door', id: 'herrero' });
  });

  it('lead on from the first to the last, and there the chain ends', () => {
    expect(CHAIN).toEqual(SHUT_INS.map((s) => s.quest));
    const g = createWorldGame({ demo: true });
    const talked = record(g, 'Talked');
    for (const s of SHUT_INS) {
      talk(g, s.id);
      const q = QUESTS[s.quest]!;
      expect(stageOf(g, s.quest), `${s.id}: asked`).toBe(1);
      for (const { goal } of q.stages.slice(1)) {
        if (goal.kind === 'talk') talk(g, goal.npc);
        else if (goal.kind === 'fetch') takeErrand(g, goal.thing);
        else if (goal.kind === 'slay') g.overworld!.slain.add(`boss:${goal.boss}`);
        else if (goal.kind === 'hunt') {
          for (let i = 0; i < goal.n; i++) {
            const at = g.ecs.c.transform.get(g.player.id)!.pos;
            kill(g, spawnCreature(g, goal.kinds[0]!, { x: at.x + 2, z: at.z, yaw: 0 })!);
          }
        }
        run(g, 31);
      }
      expect(isDone(g, s.quest), s.quest).toBe(true);
      if (q.next) expect(stageOf(g, q.next), `${s.quest}: the next door is named`).not.toBe(UNSTARTED);
    }
    expect(g.overworld!.tracked, 'nothing more is asked for').toBeNull();
    talk(g, 'elwood');
    expect(talked.at(-1)!.lines.join(' ')).toContain('If you ever see another, knock.');
  });
});
