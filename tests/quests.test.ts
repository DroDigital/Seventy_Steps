import { describe, expect, it } from 'vitest';
import { ASKS } from '../src/data/asks';
import type { Asks } from '../src/data/asks/types';
import { DOCUMENTS } from '../src/data/documents';
import { ACTS } from '../src/data/npcActs';
import { linesOf, NPCS } from '../src/data/npcs';
import { QUESTS, type QuestDef } from '../src/data/quests';
import { getEntity } from '../src/data/registry';
import { ERRANDS } from '../src/data/errands';
import { SPEAKERS } from '../src/data/speakers';
import { SHUT_INS } from '../src/data/shutIns';
import { SEALS, WORLD } from '../src/data/tuning';
import { answer, openAsks } from '../src/systems/answers';
import type { Game } from '../src/systems/components';
import { createWorldGame } from '../src/systems/game';
import { insightSystem } from '../src/systems/insight';
import { npcEntity, npcPlace, talk } from '../src/systems/npcs';
import { asked, canTrack, isDone, stageOf, startQuest, UNSTARTED } from '../src/systems/quests';
import { parseSave, snapshot } from '../src/systems/save';
import { SEAL_REGIONS } from '../src/systems/sealCount';
import { resolveCapsule } from '../src/world/colliders';
import { worldLayout } from '../src/world/placements';
import { createWorldCollision } from '../src/world/worldCollision';
import { regionAt } from '../src/world/worldMap';
import { record, run } from './worldHelpers';

const say = (g: Game, npc: string): readonly string[] => {
  const heard = record(g, 'Talked');
  talk(g, npc);
  return heard[0].lines;
};

describe('the people met in the dream', () => {
  it('each stands on open ground by their Elder Sign, and everything they talk about exists', () => {
    const w = worldLayout();
    const world = createWorldCollision();
    for (const n of NPCS) {
      const at = npcPlace(n)!;
      const sign = w.signs.find((s) => s.id === n.sign)!;
      expect(at, n.id).toBeDefined();
      expect(regionAt(at.x, at.z)?.id, n.id).toBe(sign.region);
      expect(Math.hypot(at.x - sign.rest.x, at.z - sign.rest.z), n.id).toBeGreaterThan(WORLD.reach);
      expect(Math.hypot(at.x - sign.rest.x, at.z - sign.rest.z), n.id).toBeLessThan(ACTS[n.id]?.post ? 16 : 6); // the two with a chair or a post of their own are across the quad
      const p = { x: at.x, y: world.ground(at.x, at.z), z: at.z };
      resolveCapsule(world, p, 0.35, 1.8);
      expect(Math.hypot(p.x - at.x, p.z - at.z), `${n.id} stands in something`).toBeLessThan(0.01);
    }
    for (const n of SPEAKERS) { // (and those behind the lit doors, whose places are tests/shutIns.test.ts's: 2026-12-27)
      for (const t of n.topics) {
        for (const c of t.when ?? []) expect(QUESTS[c.quest], `${n.id}: ${c.quest}`).toBeDefined();
        for (const boss of [t.slain ?? []].flat()) expect(getEntity(boss), `${n.id}: ${boss}`).toBeDefined();
        if (t.starts) expect(QUESTS[t.starts], `${n.id} starts ${t.starts}`).toBeDefined();
      }
      if (n.thanks) expect(QUESTS[n.thanks.quest], `${n.id} gives thanks for ${n.thanks.quest}`).toBeDefined();
      for (const line of linesOf(n)) expect(line.length, `${n.id}: ${line}`).toBeLessThan(300);
    }
    for (const [id, q] of Object.entries(QUESTS)) {
      for (const { goal } of q.stages) {
        if (goal.kind === 'talk' || goal.kind === 'give') expect(SPEAKERS.some((n) => n.id === goal.npc), `${id}: ${goal.npc}`).toBe(true);
        if (goal.kind === 'slay') expect(w.spawns.some((s) => s.unique && s.entity === goal.boss) && !!getEntity(goal.boss), `${id}: ${goal.boss}`).toBe(true);
        if (goal.kind === 'reach') expect(w.signs.some((s) => s.id === goal.sign), `${id}: ${goal.sign}`).toBe(true);
        if (goal.kind === 'fetch') expect(ERRANDS[goal.thing], `${id}: ${goal.thing}`).toBeDefined();
        if (goal.kind === 'hunt') for (const k of goal.kinds) expect(w.spawns.some((s) => s.entity === k && s.region === goal.region), `${id}: ${k} of ${goal.region}`).toBe(true);
      }
      if (q.after) expect(QUESTS[q.after], `${id} after ${q.after}`).toBeDefined();
      if (q.next) expect(QUESTS[q.next], `${id} leads to ${q.next}`).toBeDefined();
    }
  });

  it('the main line runs from Peaslee to Gilman, through the Witch House, down to Kuranes and on to the Gate', () => {
    const g = createWorldGame();
    const ow = g.overworld!;
    expect(npcEntity(g, 'peaslee')).toBeDefined();
    const changes = record(g, 'QuestChanged');
    say(g, 'gilman'); // too early: he sends the investigator to Peaslee first
    expect(stageOf(g, 'sleepers')).toBe(UNSTARTED);
    expect(say(g, 'peaslee').join(' ')).toContain('Gilman');
    expect(stageOf(g, 'sleepers')).toBe(0);
    const echoes = g.player.echoes;
    say(g, 'gilman');
    expect(isDone(g, 'sleepers')).toBe(true);
    expect(g.player.echoes).toBe(echoes + QUESTS.sleepers.reward.echoes!);
    expect(stageOf(g, 'witch_house')).toBe(0);
    ow.slain.add('boss:keziah_mason');
    run(g, 31);
    expect(isDone(g, 'witch_house')).toBe(true);
    expect(stageOf(g, 'descent')).toBe(0); // the stair opens as she falls: no one need ask (round 12)
    expect(say(g, 'gilman').join(' ')).toContain('Kuranes');
    say(g, 'kuranes');
    expect(isDone(g, 'descent')).toBe(true);
    expect(stageOf(g, 'kadath')).toBe(0); // first, Kadath's seals
    ow.discovered.add('beyond_threshold');
    run(g, 31);
    expect(stageOf(g, 'kadath')).toBe(0); // the Threshold means nothing while the door is sealed
    for (const r of SEAL_REGIONS.filter((x) => x.id !== 'arkham').slice(0, SEALS.kadath - 1)) ow.slain.add(`boss:${r.bosses[0]}`);
    run(g, 31);
    expect(stageOf(g, 'kadath')).toBe(1);
    run(g, 31);
    expect(isDone(g, 'kadath')).toBe(true);
    expect(changes.filter((c) => c.done).map((c) => c.id)).toEqual(['sleepers', 'witch_house', 'descent', 'kadath']);
  });

  it('Zadok talks for a swallow of Laudanum and gives a Silver Vial for it', () => {
    const g = createWorldGame();
    say(g, 'zadok');
    expect(stageOf(g, 'zadok')).toBe(0);
    g.player.laudanum = 0;
    expect(say(g, 'zadok')[0]).toContain('No drink');
    expect(stageOf(g, 'zadok')).toBe(0);
    g.player.laudanum = 2;
    const most = g.player.reagentMax;
    say(g, 'zadok');
    expect(isDone(g, 'zadok')).toBe(true);
    expect(g.player.laudanum).toBe(1);
    expect(g.player.reagentMax).toBe(most + 1);
  });

  it('quests and the people met are saved', () => {
    const g = createWorldGame();
    say(g, 'peaslee');
    say(g, 'wilmarth');
    const loaded = createWorldGame({ save: parseSave(JSON.stringify(snapshot(g)))! });
    expect(stageOf(loaded, 'sleepers')).toBe(0);
    expect(stageOf(loaded, 'akeley')).toBe(0);
    expect([...loaded.overworld!.met].sort()).toEqual(['peaslee', 'wilmarth']);
  });

  it('every tome and note in the world has its text, and every text lies somewhere', () => {
    const placed = worldLayout().tomes.filter((t) => !t.vial && !t.echoes && !t.weapon && !t.rounds).map((t) => t.name);
    for (const name of placed) expect(DOCUMENTS[name], name).toBeDefined();
    for (const name of Object.keys(DOCUMENTS)) expect(placed, name).toContain(name);
    for (const t of worldLayout().tomes.filter((x) => x.note)) expect(DOCUMENTS[t.name].kind).toBe('note');
  });

  it("Lillibridge's notes lie by his bones in the steeple, and wait until the horror of that hall leaves one time to read", () => {
    const name = "Lillibridge's Notes";
    const at = worldLayout().tomes.find((t) => t.name === name)!.at;
    const g = createWorldGame();
    const horror = worldLayout().spawns.find((s) => s.id === 'boss:haunter_of_the_dark')!;
    expect(Math.hypot(at.x - horror.at.x, at.z - horror.at.z)).toBeGreaterThan(12); // (off in the corner by the ladder, not in the middle of the fight)
    const read: string[] = [];
    g.events.on('Read', (e) => read.push(e.name));
    Object.assign(g.ecs.c.transform.get(g.player.id)!.pos, { x: at.x, z: at.z });
    const fight = { engaged: true } as never;
    const foe = g.ecs.spawn();
    g.ecs.c.fight.set(foe, fight);
    insightSystem(g);
    expect(read).toEqual([]);
    g.ecs.c.fight.delete(foe);
    insightSystem(g);
    expect(read).toEqual([name]);
  });
});

describe('the quests of those who wait, and what an answer closes (2026-12-28)', () => {
  /** Lends the game a quest whose word with Wilmarth ends in a question of his. */
  const lent = (play: (g: Game) => void): void => {
    const [quests, asks] = [QUESTS as Record<string, QuestDef>, ASKS as Record<string, Asks>];
    const was = asks.wilmarth;
    quests.lent = {
      title: 'Lent',
      stages: [
        { goal: { kind: 'talk', npc: 'wilmarth' }, waits: true, note: 'A word with him.' },
        { goal: { kind: 'answer', npc: 'wilmarth', question: 'lent' }, note: 'He has asked me something.' },
      ],
      done: 'He has his answer.',
      reward: {},
    };
    asks.wilmarth = { inquiries: [], questions: [{ id: 'lent', asks: ['Did you see it?'], replies: [{ id: 'yes', say: 'I saw it.', then: ['Ah.'] }, { id: 'no', say: 'I saw nothing.', then: ['Oh.'] }] }] };
    try {
      play(createWorldGame());
    } finally {
      delete quests.lent;
      if (was) asks.wilmarth = was;
      else delete asks.wilmarth;
    }
  };

  it('a talk that ends in a question of theirs is had, though nobody has answered; the question is the next stage, and the answer closes it', () => {
    lent((g) => {
      startQuest(g, 'lent');
      say(g, 'wilmarth');
      expect(stageOf(g, 'lent'), 'the word with him has been had: he is not come upon twice').toBe(1);
      const back = createWorldGame({ save: parseSave(JSON.stringify(snapshot(g)))! });
      say(back, 'wilmarth');
      expect(stageOf(back, 'lent'), 'whoever leaves without a word has settled nothing').toBe(1);
      answer(back, 'wilmarth', openAsks(back, 'wilmarth').rows.find((r) => r.id === 'no')!);
      expect(isDone(back, 'lent')).toBe(true);
    });
  });

  it('nobody is sent back to somebody already spoken with: the word has been had', () => {
    const g = createWorldGame();
    g.overworld!.met.add('ed');
    asked(g, 'three_and_two', 'operator');
    expect(stageOf(g, 'three_and_two')).toBe(1);
    const strange = createWorldGame();
    asked(strange, 'three_and_two', 'operator');
    expect(stageOf(strange, 'three_and_two')).toBe(0);
  });

  it('the map turns to what was just asked from a door nobody has knocked at yet, and back to it afterwards; what the player follows is left alone', () => {
    const g = createWorldGame();
    const ow = g.overworld!;
    const [first, second] = SHUT_INS.map((s) => s.quest).filter((id) => QUESTS[id]);
    startQuest(g, first!);
    ow.tracked = first!;
    asked(g, 'three_and_two', 'operator');
    expect(ow.tracked).toBe('three_and_two');
    ow.told.add('laid:last_letter.dan');
    run(g, 61);
    say(g, 'ed');
    run(g, 61);
    expect(isDone(g, 'three_and_two')).toBe(true);
    expect(canTrack(g, first!)).toBe(true);
    expect(ow.tracked).toBe(first);
    expect(second).toBeDefined();

    const chosen = createWorldGame();
    startQuest(chosen, 'sleepers');
    chosen.overworld!.tracked = 'sleepers';
    asked(chosen, 'three_and_two', 'operator');
    expect(chosen.overworld!.tracked).toBe('sleepers');
  });
});
