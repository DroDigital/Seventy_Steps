import { describe, expect, it } from 'vitest';
import { NPCS } from '../src/data/npcs';
import { PLACE_PEOPLE } from '../src/data/placePeople';
import { QUESTS, type QuestDef } from '../src/data/quests';
import { getRegion } from '../src/data/regions';
import { SHUT_INS } from '../src/data/shutIns';
import { createWorldGame } from '../src/systems/game';
import { nearer, nearerName } from '../src/systems/guidance';
import { named, noted } from '../src/systems/known';
import { goalPlace, mainLead, underway } from '../src/systems/lead';
import { wayTo } from '../src/systems/leadWay';
import { npcPlace, speakerPlace, talk } from '../src/systems/npcs';
import { canTrack, isDone, questSystem, stageOf, startQuest, track, UNSTARTED } from '../src/systems/quests';
import { goalLine } from '../src/ui/questBrief';
import { worldLayout } from '../src/world/placements';
import { regionRect } from '../src/world/worldMap';
import { goTo } from './worldHelpers';

const placeOf = (id: string): { x: number; z: number } => {
  const at = npcPlace(NPCS.find((n) => n.id === id)!)!;
  return { x: at.x, z: at.z };
};

describe('where the story leads (systems/lead.ts)', () => {
  it('points a new investigator to whoever asks the first main quest', () => {
    const g = createWorldGame();
    const lead = mainLead(g)!;
    expect(lead.text).toContain('Peaslee');
    expect(lead.at).toEqual(placeOf('peaslee'));
  });

  it("then follows the open stage's goal", () => {
    const g = createWorldGame();
    startQuest(g, 'sleepers');
    const lead = mainLead(g)!;
    expect(lead.text).toBe(QUESTS.sleepers.stages[0].note);
    expect(lead.at).toEqual(placeOf('gilman'));
  });

  it('counts what is under way as the journal lists it: the story from its first step, before its quest is begun', () => {
    const g = createWorldGame();
    const sides = [...g.overworld!.quests.keys()].filter((id) => !QUESTS[id].main).length; // (what a new journey begins with)
    expect(underway(g)).toBe(sides + 1);
    startQuest(g, 'sleepers');
    expect(underway(g)).toBe(sides + 1);
    startQuest(g, Object.keys(QUESTS).find((id) => !QUESTS[id].main && !g.overworld!.quests.has(id))!);
    expect(underway(g)).toBe(sides + 2);
  });

  it('places every goal of the main line, and falls silent once it is done', () => {
    for (const q of Object.values(QUESTS).filter((x) => x.main)) {
      for (const s of q.stages) if (s.goal.kind !== 'seals') expect(goalPlace(s.goal), `${q.title}: ${s.note}`).not.toBeNull(); // the seals: sealLead
    }
    const g = createWorldGame();
    for (const [id, q] of Object.entries(QUESTS)) g.overworld!.quests.set(id, q.stages.length);
    expect(mainLead(g)).toBeNull();
  });

  it("finds a boss's fight where its ring or room is", () => {
    const arena = worldLayout().arenas.find((a) => a.bosses.includes('colour_out_of_space'))!;
    expect(goalPlace({ kind: 'slay', boss: 'colour_out_of_space' })).toEqual({ x: arena.x, z: arena.z });
  });

  describe('a goal in another realm is marked where the way to it begins (round 17)', () => {
    const w = worldLayout();
    const sleeper = w.signs.find((x) => x.dream)!;
    const gate = (id: string) => ({ x: w.gates.find((x) => x.id === id)!.x, z: w.gates.find((x) => x.id === id)!.z });
    const afterKeziah = () => {
      const g = createWorldGame();
      for (const id of ['sleepers', 'witch_house']) g.overworld!.quests.set(id, QUESTS[id].stages.length);
      g.overworld!.slain.add('boss:keziah_mason');
      startQuest(g, 'descent');
      return g;
    };

    it("the descent's lead, in the waking world, marks the Sleeper's Sign; on the sealed stairs, their gate; out in the dream, Kuranes", () => {
      const g = afterKeziah();
      expect(mainLead(g)!.at).toEqual({ x: sleeper.x, z: sleeper.z });
      goTo(g, w.dream!.x, w.dream!.z);
      expect(mainLead(g)!.at).toEqual(gate('dream_deeper'));
      const wood = w.gates.find((x) => x.id === 'dream_wood_gate')!.arrive;
      goTo(g, wood.x, wood.z);
      expect(mainLead(g)!.at).toEqual(placeOf('kuranes'));
    });

    it('the stair stays unmarked until it opens; the far realms are reached by their gates, the Beyond by the stair and then the Ultimate Gate', () => {
      const g = createWorldGame();
      const here = { x: sleeper.x + 3, z: sleeper.z + 3 };
      const beyond = w.signs.find((x) => x.region === 'beyond')!;
      expect(wayTo(g, here, placeOf('kuranes'))).not.toEqual({ x: sleeper.x, z: sleeper.z }); // shut: no way down (the nearest lit sign, if any)
      g.overworld!.slain.add('boss:keziah_mason');
      expect(wayTo(g, here, beyond)).toEqual({ x: sleeper.x, z: sleeper.z });
      expect(wayTo(g, w.dream!, beyond)).toEqual(gate('dream_deeper')); // out of the sealed stairs first
      const wood = w.gates.find((x) => x.id === 'dream_wood_gate')!.arrive;
      expect(wayTo(g, wood, beyond)).toEqual(gate('dream_ultimate'));
      const rlyeh = w.signs.find((x) => x.region === 'rlyeh')!;
      expect(wayTo(g, here, rlyeh)).toEqual(gate('innsmouth_alert'));
      expect(wayTo(g, rlyeh, placeOf('peaslee'))).toEqual(gate('rlyeh_gate'));
    });

    it('from the dream, the waking world is reached by a lit Elder Sign (its travel crosses realms), and the seals lead there', () => {
      const g = afterKeziah();
      g.overworld!.quests.set('descent', QUESTS.descent.stages.length);
      startQuest(g, 'kadath');
      const wood = w.signs.find((x) => x.region === 'dreamlands' && !x.dream)!;
      goTo(g, wood.x + 2, wood.z + 2);
      expect(mainLead(g)!.at).toBeNull(); // no sign lit here yet
      g.overworld!.discovered.add(wood.id);
      expect(mainLead(g)!.at).toEqual({ x: wood.x, z: wood.z });
    });
  });

  describe('to those who wait at the places of interest (2026-12-28)', () => {
    /** Everybody else's favours done, so that only what is asked about is left. */
    const quiet = (g: ReturnType<typeof createWorldGame>, but: string): void => {
      for (const s of SHUT_INS) g.overworld!.met.add(s.id);
      for (const [id, q] of Object.entries(QUESTS)) if (id !== but) g.overworld!.quests.set(id, q.stages.length);
    };

    it('whoever is out of their depth is told of somebody near who has something to ask, and not by a name nobody has told', () => {
      for (const p of PLACE_PEOPLE) {
        const g = createWorldGame();
        const at = speakerPlace(p.id, g)!;
        const land = regionRect(getRegion(p.region)!);
        goTo(g, (land.x0 + land.x1) / 2, (land.z0 + land.z1) / 2);
        Object.assign(g.player.levels, { vigour: 12, might: 12 });
        quiet(g, p.quest);
        const to = nearer(g);
        if (to?.kind !== 'person') continue; // (the land is past them, or they past it)
        expect(to).toEqual({ kind: 'person', id: p.id, at: { x: at.x, z: at.z } });
        if (!named(g, p.id)) expect(nearerName(to, g)).not.toContain(p.name);
        g.overworld!.met.add(p.id);
        expect(nearer(g)?.id, 'spoken with: not to them again').not.toBe(p.id);
      }
      const g = createWorldGame();
      const ed = PLACE_PEOPLE.find((p) => p.id === 'ed')!;
      const land = regionRect(getRegion(ed.region)!);
      goTo(g, (land.x0 + land.x1) / 2, (land.z0 + land.z1) / 2);
      quiet(g, ed.quest);
      expect(nearer(g), 'ed is for a beginner in Arkham').toMatchObject({ kind: 'person', id: 'ed' });
    });

    it('follows their quest once one is sent, by what anybody would call them, and stands where they stand', () => {
      const g = createWorldGame();
      startQuest(g, 'three_and_two');
      track(g, 'three_and_two');
      expect(canTrack(g, 'three_and_two')).toBe(true);
      const goal = QUESTS.three_and_two!.stages[0]!.goal;
      const at = speakerPlace('ed', g)!;
      expect(goalPlace(goal, g)).toEqual({ x: at.x, z: at.z });
      expect(goalLine(g, goal, 'three_and_two')).not.toContain('Edward');
    });

    it('a name is known once the journal has it, and a family name is not that of everybody who bears it', () => {
      const all = QUESTS as Record<string, QuestDef>;
      const g = createWorldGame();
      const told = (note: string, name: string): boolean => {
        all.lent = { title: 'Lent', stages: [{ goal: { kind: 'talk', npc: 'ed' }, note }, { goal: { kind: 'talk', npc: 'ed' }, note: 'Old Whateley and Lavinia Whateley.' }], done: '', reward: {} };
        try {
          g.overworld!.quests.set('lent', 0);
          return noted(g, name);
        } finally {
          delete all.lent;
        }
      };
      expect(told('Lavinia Whateley has not been seen.', 'Lavinia Whateley')).toBe(true);
      expect(told('Curtis Whateley sold him a cow.', 'Old Whateley')).toBe(false);
      expect(told('It is for old Whateley, among the stones.', 'Old Whateley')).toBe(true);
      expect(told('Nobody has a name here.', 'Lavinia Whateley'), 'nor does a stage tell what the next one says').toBe(false);
    });

    it('whoever was sent away for an answer goes back with it', () => {
      for (const p of PLACE_PEOPLE)
        p.tale.stages.forEach(({ goal }, i) => {
          if (goal.kind !== 'answer') return;
          const g = createWorldGame();
          g.overworld!.met.add(p.id);
          g.overworld!.quests.set(p.quest, i);
          const away = !['talk', 'answer'].includes(p.tale.stages[i - 1]!.goal.kind);
          expect(goalLine(g, goal, p.quest).startsWith('Go back'), `${p.id} ${i}`).toBe(away);
        });
    });

    it('is not taken back to somebody who was found first', () => {
      const g = createWorldGame();
      talk(g, 'ed'); // (found: their own words begin it)
      expect(stageOf(g, 'three_and_two')).not.toBe(UNSTARTED);
      g.frame = Math.ceil(g.frame / 30) * 30;
      questSystem(g);
      expect(isDone(g, 'three_and_two')).toBe(false);
    });
  });
});
