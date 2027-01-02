/**
 * What the quests stand on in which somebody is in the investigator's care (docs/IN_YOUR_CARE.md 3, 6.3, 6.4; systems/careKept.ts, careLedger.ts,
 * sayAloud.ts): that a loss and a giving up are each written once and never both, that whoever is lost is nowhere any more, that the main road and
 * the ways out need none of the seven, that the quest ends one way or another and pays for one, that what was done can be told or said aloud, and
 * that a save keeps what was decided and nothing of what is under way.
 */

import { afterEach, describe, expect, it } from 'vitest';
import { setLocale, story } from '../src/core/i18n';
import { asksOf } from '../src/data/asks';
import { STAYS } from '../src/data/care';
import { CARES, type Care, type CareId } from '../src/data/careFolk';
import { CARE_IDS, type LostHow } from '../src/data/careFolk/types';
import { careOfDeed, DEEDS, gaveDeed, lostDeed } from '../src/data/deeds';
import { FATES, fateOf } from '../src/data/epilogues';
import { ERRANDS } from '../src/data/errands';
import { LANGS } from '../src/data/lang';
import { npcDef } from '../src/data/npcs';
import { OUTSIDE, WEIGHT } from '../src/data/outside';
import { broughtKey, careKey, CLAIM, keptKey, stoodKey, truceKey } from '../src/data/outsideKeys';
import { leadsOf } from '../src/data/placePeople';
import { QUESTS, type QuestDef } from '../src/data/quests';
import { speakerDef, SPEAKERS } from '../src/data/speakers';
import { unmarked } from '../src/data/speech';
import { answer, openAsks, openQuestion } from '../src/systems/answers';
import { interactable } from '../src/systems/checkpoints';
import { careAsked, careOpen, careOver, isAway, isGone, isGiven, isKept, isLost } from '../src/systems/careKept';
import { careFate, closeCare, haltReached, letsPass, openCare, secondShadow, truceIn } from '../src/systems/careLedger';
import type { Game } from '../src/systems/components';
import { nearer } from '../src/systems/guidance';
import { momentStands } from '../src/systems/moments';
import { couldAnswer } from '../src/systems/wrongThings';
import { createWorldGame } from '../src/systems/game';
import { goalPlace, trackedLead } from '../src/systems/lead';
import { handsNow } from '../src/systems/laying';
import { npcEntity, npcPlace, speakerPlace, talk } from '../src/systems/npcs';
import { foundIn, offered } from '../src/systems/offers';
import { deed, isDone as deedDone, isTurned, lineOf, outsideness, outsideStage, remeasure, standBy, takeStep } from '../src/systems/outsideness';
import { closingLine, endedInLoss, isDone, questSystem, stageOf } from '../src/systems/quests';
import { questMarks } from '../src/systems/questMarks';
import { remarkNow } from '../src/systems/remarks';
import { standing, voices } from '../src/systems/roads';
import { aloudNow, leftNow, sayAloud, takeLeft } from '../src/systems/sayAloud';
import { parseSave, snapshot } from '../src/systems/save';
import { stepDue } from '../src/systems/steps';
import { personSpot } from '../src/world/personAt';
import { press, steps } from './helpers';
import { goTo, record, run, sendAway } from './worldHelpers';

const HOW: readonly LostHow[] = ['tried', 'away', 'near'];
const GIVEN = CARE_IDS.filter((id) => gaveDeed(id));

const game = (): Game => createWorldGame();
const loaded = (g: Game): Game => createWorldGame({ save: parseSave(JSON.stringify(snapshot(g)))! });
const tell = (g: Game, ...keys: string[]): void => {
  for (const k of keys) g.overworld!.told.add(k);
  remeasure(g);
};
const done = (g: Game, id: string): void => void g.overworld!.quests.set(id, QUESTS[id]!.stages.length);
function halfSecond(g: Game): void {
  g.frame += 30 - (g.frame % 30);
  questSystem(g);
}
/** Everything done that can be, and everybody met: the most that anybody could have to say, to ask or to mark. */
function wholeRoad(g: Game): Game {
  const ow = g.overworld!;
  for (const [id, q] of Object.entries(QUESTS)) if (q.stages[0]?.goal.kind !== 'road') done(g, id);
  for (const s of SPEAKERS) ow.met.add(s.id);
  tell(g, CLAIM);
  return g;
}

afterEach(() => setLocale(0));

describe('the seven', () => {
  it('have a deed each and three lines for it, in the investigator\'s own hand; and three can be given up', () => {
    const seen = new Set<string>();
    for (const id of CARE_IDS) {
      const d = DEEDS[lostDeed(id)]!;
      expect([d.weight, careOfDeed(lostDeed(id))], id).toEqual([WEIGHT.wrong, { id, how: 'lost' }]);
      for (const how of HOW) {
        const line = d.lines![how];
        expect(line, `${id}.${how}`).toMatch(/^I .+\.$/);
        expect(line).not.toMatch(/n't|n’t|, but /);
        expect(line.length).toBeLessThan(110);
        expect(seen.has(line), line).toBe(false);
        seen.add(line);
        for (let l = 1; l < LANGS.length; l++) {
          setLocale(l);
          expect(story(line), `${l}: ${line}`).not.toBe(line);
        }
        setLocale(0);
      }
      expect(Object.values(d.lines!)).toContain(d.line);
    }
    expect(GIVEN).toEqual(['ward_father', 'zadok', 'b67']);
    for (const id of GIVEN) expect([DEEDS[gaveDeed(id)!]!.weight, careOfDeed(gaveDeed(id)!)]).toEqual([WEIGHT.betrayal, { id, how: 'gave' }]);
  });

  it('are each written so that everybody finds them: by one name, with a quest that ends in their care and closes in words for each way it can', () => {
    for (const c of CARES) {
      expect(c.who, 'whoever is lost is looked for by the name of the care').toBe(c.id);
      expect(speakerDef(c.who), c.who).toBeDefined();
      expect(c.lost.deed).toBe(lostDeed(c.id));
      expect(c.gave?.deed).toBe(gaveDeed(c.id));
      expect(c.sender ?? c.id, 'whose loss it is').toBe(DEEDS[lostDeed(c.id)]!.about);
      expect(ERRANDS[c.lost.leaves] ?? !c.sender, `${c.lost.leaves}: what is brought to whoever sent one is a thing one can carry`).toBeTruthy();
      expect(!c.sender || c.lost.back, `${c.sender} can be told`).toBeTruthy();
      const q = QUESTS[c.quest]!;
      expect(q.stages.at(-1)!.goal).toEqual({ kind: 'care', who: c.id });
      const words = [q.done, q.lostDone, ...(c.gave ? [q.gaveDone] : [])];
      expect(words.every(Boolean), c.quest).toBe(true);
      expect(new Set(words).size).toBe(words.length);
      for (const w of words) expect(w).not.toMatch(/\bfail/i);
      expect(q.main).toBeFalsy();
    }
  });
});

describe('a loss', () => {
  it('writes one deed and one line, of three; and nothing after it can write another', () => {
    for (const { id } of CARES) {
      for (const how of HOW) {
        const g = game();
        tell(g, CLAIM);
        const deeds = record(g, 'Deed');
        expect(closeCare(g, id, 'lost', how), 'nobody is lost who was not in his care').toBe(false);
        expect(openCare(g, id)).toBe(true);
        expect(closeCare(g, id, 'lost', how)).toBe(true);
        for (const end of ['lost', 'gave', 'kept'] as const) expect(closeCare(g, id, end)).toBe(false);
        expect(openCare(g, id), 'and nobody is taken into it twice').toBe(false);
        for (const d of [lostDeed(id), gaveDeed(id)]) if (d) expect(deed(g, d)).toBe(false);
        expect(deeds.map((d) => [d.id, d.weight])).toEqual([[lostDeed(id), WEIGHT.wrong]]);
        expect([isLost(g, id), isGiven(g, id), isKept(g, id)]).toEqual([true, false, false]);
        expect(lineOf(g, lostDeed(id))).toBe(DEEDS[lostDeed(id)]!.lines![how]);
        expect(lineOf(loaded(g), lostDeed(id)), 'over a night').toBe(DEEDS[lostDeed(id)]!.lines![how]);
        expect(outsideness(g)).toBe(WEIGHT.wrong);
      }
    }
  });

  it('is never a giving up as well, whichever is written first, and by whatever way', () => {
    for (const id of GIVEN) {
      for (const [first, second] of [[lostDeed(id), gaveDeed(id)!], [gaveDeed(id)!, lostDeed(id)]] as const) {
        const g = game();
        expect(deed(g, first)).toBe(true);
        expect(deed(g, second), `${second} after ${first}`).toBe(false);
        expect(isGone(g, id)).toBe(true);
      }
      const g = game();
      tell(g, keptKey(id));
      expect([deed(g, lostDeed(id)), deed(g, gaveDeed(id)!)], 'and whoever was brought through is neither').toEqual([false, false]);
    }
  });

  it('is of one at a time, and of nobody once an ending has been told', () => {
    const [a, b] = CARES;
    const g = game();
    expect(openCare(g, a!.id)).toBe(true);
    expect(openCare(g, b!.id)).toBe(false);
    expect(careOpen(g)).toBe(a!.id);
    g.overworld!.ending = 'seal';
    expect(closeCare(g, a!.id, 'lost')).toBe(false);
    expect([careOver(g, a!.id), deedDone(g, lostDeed(a!.id))]).toEqual([false, false]);
  });
});

describe('whoever is lost, or given up', () => {
  /** Every place where anybody is looked for, and what is found of `who` there. */
  function found(g: Game, who: string): string[] {
    const out: string[] = [];
    const is = (where: string, yes: unknown): void => void (yes && out.push(where));
    is('a voice', standing(g).includes(who) || voices(g).includes(who));
    is('an offer', offered(g).some((o) => o.who === who || o.id === lostDeed(who as CareId) || o.id === gaveDeed(who as CareId)));
    is('a mark over them', questMarks(g).has(who));
    is('a question', openQuestion(g, who));
    is('something to ask', openAsks(g, who).rows.some((r) => r.kind === 'ask'));
    is('a remark', remarkNow(g, who));
    is('guidance', nearer(g)?.id === who);
    g.overworld!.met.add(who);
    is('an answer that is not his', couldAnswer(g, who));
    is('a line of the voice', (['person_ahead', 'question_ahead', 'door_ahead', 'dark_door'] as const).some((m) => momentStands(g, m, who)));
    for (const s of SPEAKERS) {
      const sent = new Set(leadsOf(s.id).filter((p) => p.id === who).flatMap((p) => p.leads.flatMap((l) => l.asks.map((q) => q.id))));
      const rows = openAsks(g, s.id).rows.filter((r) => sent.has(r.id));
      for (const r of rows) {
        const told = asksOf(s.id)!.inquiries.find((q) => q.id === r.id)!.told;
        is(`the way to them, from ${s.id}`, !JSON.stringify(told ?? '').includes(who));
      }
    }
    if ((STAYS as readonly string[]).includes(who)) return out;
    is('a land', foundIn(g, who));
    is('a place', speakerPlace(who, g) ?? personSpot(who, g));
    is('a figure', npcEntity(g, who) !== undefined);
    const words = record(g, 'Talked');
    talk(g, who);
    is('words', words.length);
    return out;
  }

  it('is in none of the lists of people any more, in play or after a load, with everything done that can be', () => {
    for (const id of CARE_IDS) {
      for (const by of [lostDeed(id), gaveDeed(id)]) {
        if (!by) continue;
        for (const g of [game(), wholeRoad(game())]) {
          standBy(g, id);
          expect(deed(g, by)).toBe(true);
          for (const [how, h] of [['at once', g], ['loaded', loaded(g)]] as const) {
            run(h, 40);
            const there = found(h, id);
            // (in play the figure goes as soon as nobody could see it: far off from him, that is now)
            expect(there, `${by}, ${how}`).toEqual([]);
          }
        }
      }
    }
  }, 240000);

  it('while whoever was not is found in many of them, by the same looking', () => {
    const g = wholeRoad(game());
    run(g, 40);
    for (const id of ['zadok', 'nathaniel']) expect(found(g, id).length, id).toBeGreaterThan(0);
    const h = game();
    run(h, 40);
    expect(found(h, 'zadok')).toEqual(expect.arrayContaining(['a land', 'a place', 'a figure', 'words']));
    expect(found(h, 'surveyor')).toEqual(expect.arrayContaining(['a land', 'a place', 'words']));
  });

  it('is asked of by nobody\'s quest: the open stages that would want them are passed over, and nothing of the main road is one of them', () => {
    const wants = Object.entries(QUESTS).flatMap(([id, q]) => q.stages.flatMap((s, k) => {
      const goal = s.goal;
      const who = goal.kind === 'talk' || goal.kind === 'give' || goal.kind === 'answer' ? [goal.npc] : goal.kind === 'lay' ? goal.at.flatMap((l) => (l.kind === 'with' ? [l.npc] : [])) : [];
      return who.filter((w) => (CARE_IDS as readonly string[]).includes(w)).map((w) => ({ id, k, who: w, goal }));
    }));
    expect(wants.filter((w) => QUESTS[w.id]!.main), 'the main road').toEqual([]);
    // Each by its name, so that whoever writes another has thought of it: Zadok's own favour, which must be done before he asks; the diggers' and
    // the glove's, which go on without Nathaniel Peaslee (he stays, and speaks: his care begins when his own are done, docs/IN_YOUR_CARE.md 4.5);
    // and the letter that the gentleman in B-67 dictates himself, which is written before anybody offers to carry him.
    expect([...new Set(wants.map((w) => `${w.id}:${w.who}`))].sort()).toEqual(['all_painless:b67', 'left_glove:nathaniel', 'low_ceilings:nathaniel', 'one_more_reading:surveyor', 'zadok:zadok']);
    for (const w of wants) {
      const g = game();
      g.overworld!.quests.set(w.id, w.k);
      deed(g, lostDeed(w.who as CareId));
      halfSecond(g);
      const goal = QUESTS[w.id]!.stages[stageOf(g, w.id)]?.goal;
      if (goal?.kind === 'lay') expect(goalPlace(goal, g), 'there is somewhere else for it').not.toBeNull();
      else if (goal && (STAYS as readonly string[]).includes(w.who)) expect(npcPlace(npcDef(w.who)!), 'he is still to be spoken with').toBeDefined();
      else if (goal) expect(JSON.stringify(goal), `${w.id} waits for them`).not.toContain(`"npc":"${w.who}"`);
    }
  });

  it('takes no voice with them but their own, and that of whoever sent one until it is told', () => {
    for (const c of CARES) {
      const g = wholeRoad(game());
      const before = standing(g);
      openCare(g, c.id);
      closeCare(g, c.id, 'lost');
      expect(before.filter((x) => !standing(g).includes(x)).sort(), c.id).toEqual([...new Set([c.id, c.sender ?? c.id])].filter((x) => before.includes(x)).sort());
    }
  });
});

describe('all seven', () => {
  it('lost weigh 35; signed for as far as he is asked, 51, and the throne is not spoken of', () => {
    const g = game();
    tell(g, CLAIM);
    for (const id of CARE_IDS) expect(deed(g, lostDeed(id))).toBe(true);
    expect(outsideness(g)).toBe(35);
    takeStep(g, 1);
    takeStep(g, 2);
    expect(outsideness(g)).toBe(51);
    expect(outsideness(g)).toBeLessThan(OUTSIDE.asks[2]!);
    wholeRoad(g);
    for (const q of Object.values(QUESTS)) for (const s of q.stages) if (s.goal.kind === 'slay') g.overworld!.slain.add(`boss:${s.goal.boss}`);
    expect(stepDue(g), 'the throne').not.toBe(3);
    expect(outsideStage(g)).toBe(4);
  });
});

describe('the quest', () => {
  const pays = (g: Game): number => g.player.echoes;

  it('is over one way or another, and pays, and is stood by, for whoever was brought through alone', () => {
    for (const c of CARES) {
      for (const end of ['kept', 'lost', ...(c.gave ? ['gave' as const] : [])] as const) {
        const g = game();
        const changes = record(g, 'QuestChanged');
        openCare(g, c.id);
        expect(QUESTS[c.quest]!.stages[stageOf(g, c.quest)]!.goal, 'taken into care, the quest is there, sent or not').toEqual({ kind: 'care', who: c.id });
        const had = pays(g);
        closeCare(g, c.id, end);
        expect(isDone(g, c.quest)).toBe(true);
        expect(pays(g) - had, `${c.id} ${end}`).toBe(end === 'kept' ? QUESTS[c.quest]!.reward.echoes : 0);
        expect(g.overworld!.told.has(stoodKey(c.id))).toBe(end === 'kept');
        expect(endedInLoss(g, c.quest)).toBe(end !== 'kept');
        const q = QUESTS[c.quest]!;
        expect(closingLine(g, c.quest)).toBe(end === 'kept' ? q.done : end === 'lost' ? q.lostDone : q.gaveDone);
        expect(changes.filter((x) => x.id === c.quest && x.done).map((x) => !!x.lost)).toEqual([end !== 'kept']);
        const again = pays(g);
        for (let i = 0; i < 4; i++) halfSecond(g);
        expect(pays(g), 'once').toBe(again);
      }
    }
  });

  it('what comes after it in a chain comes either way', () => {
    for (const end of ['kept', 'lost'] as const) {
      const c = CARES[0]!;
      const q = QUESTS[c.quest]! as { next?: string };
      const was = q.next;
      try {
        q.next = 'black_book';
        const g = game();
        openCare(g, c.id);
        closeCare(g, c.id, end);
        expect(stageOf(g, 'black_book'), end).toBe(0);
      } finally {
        if (was === undefined) delete q.next;
        else q.next = was;
      }
    }
  });

  it('is followed as it begins, and the tracker leads to them', () => {
    for (const c of CARES) {
      const g = game();
      openCare(g, c.id);
      expect(g.overworld!.tracked).toBe(c.quest);
      const lead = trackedLead(g)!;
      expect([lead.quest, lead.at !== null], c.id).toEqual([c.quest, true]);
      closeCare(g, c.id, 'lost');
      expect(g.overworld!.tracked, 'and no farther').not.toBe(c.quest);
    }
  });
});

describe('the way back', () => {
  const doneTo = (c: Care, end: 'lost' | 'gave'): Game => {
    const g = game();
    for (const [id, q] of Object.entries(QUESTS) as [string, QuestDef][]) if (id !== c.quest && q.stages[0]?.goal.kind !== 'road' && !(CARES as readonly Care[]).some((x) => x.quest === id)) done(g, id);
    if (c.sender) g.overworld!.met.add(c.sender);
    tell(g, CLAIM);
    openCare(g, c.id);
    closeCare(g, c.id, end);
    return g;
  };

  it('is to whoever had sent one, with what was left: the kinder word strikes nothing, and the true one can still be said', () => {
    for (const c of CARES.filter((x) => x.sender)) {
      const who = c.sender!;
      const g = doneTo(c, 'lost');
      expect(secondShadow(g)).toBe(c.id);
      expect(aloudNow(g).filter((x) => careOfDeed(x.deed)), 'there is somebody to say it to').toEqual([]);
      const theirs = openAsks(g, who); // (a question of their own is put first, and nothing is told them before it is answered: Ammi's, of the sky)
      if (theirs.question) answer(g, who, theirs.rows.find((r) => r.kind === 'reply' && !theirs.question!.replies.find((x) => x.id === r.id)!.deed)!);
      const rows = (): string[] => openAsks(g, who).rows.map((r) => r.id);
      expect(rows().filter((r) => /^(told|kind)_/.test(r)), 'nothing in his hand yet').toEqual([]);
      const [left] = leftNow(g);
      expect(left?.thing).toBe(c.lost.leaves);
      expect(handsNow(g).some((h) => h.kind === 'left')).toBe(true);
      expect(takeLeft(g, left!)).toBe(true);
      expect(leftNow(g)).toEqual([]);
      expect(rows()).toEqual(expect.arrayContaining([`told_${c.id}`, `kind_${c.id}`]));
      const say = (id: string) => answer(g, who, openAsks(g, who).rows.find((r) => r.id === id)!);
      expect(say(`kind_${c.id}`).lines).toEqual(c.lost.back!.kind!.then);
      expect([isTurned(g, lostDeed(c.id)), secondShadow(g), standing(g).includes(who)], 'kind, and not true').toEqual([false, c.id, false]);
      expect(careFate(g, c.id)).toBe('lost');
      expect(rows().filter((r) => /^(told|kind)_/.test(r))).toEqual([`told_after_${c.id}`]);
      expect(say(`told_after_${c.id}`).lines).toEqual((c.lost.back!.late ?? c.lost.back!.true).then);
      expect([isTurned(g, lostDeed(c.id)), secondShadow(g), standing(g).includes(who), standing(g).includes(c.id)]).toEqual([true, null, true, false]);
      expect(careFate(g, c.id)).toBe('told');
      expect(g.overworld!.told.has(broughtKey(c.id, 'true'))).toBe(true);
      expect(isAway(g, c.id), 'the lost stay lost').toBe(true);
    }
  });

  it('is said aloud where they stood, where nobody had sent one: one press, once, and it is heard as it is written', () => {
    for (const c of CARES.filter((x) => !x.sender)) {
      for (const end of ['lost', ...(c.gave ? ['gave' as const] : [])] as const) {
        const g = doneTo(c, end);
        const id = end === 'lost' ? lostDeed(c.id) : gaveDeed(c.id)!;
        const [x] = aloudNow(g);
        expect(x?.deed).toBe(id);
        const press = handsNow(g).filter((h) => h.kind === 'aloud');
        expect(press).toHaveLength(1);
        expect(press[0]!.press).not.toMatch(/hud\./);
        const said = record(g, 'SaidAloud');
        expect(secondShadow(g)).toBe(c.id);
        expect(sayAloud(g, x!)).toBe(true);
        const back = end === 'lost' ? c.lost.back?.true : c.gave!.back; // (the true words written for them, where there are any; else the line of the book)
        expect(said.map((s) => [s.deed, s.words])).toEqual([[id, back?.say ?? lineOf(g, id)]]);
        expect(said[0]!.then ?? '').toBe(unmarked(back?.then[0] ?? ''));
        expect([isTurned(g, id), secondShadow(g), aloudNow(g), sayAloud(g, x!)]).toEqual([true, null, [], false]);
        expect(isAway(g, c.id)).toBe(true);
        expect(standing(g)).not.toContain(c.id);
      }
    }
  });

  it('is a press of the hand there, in the running game: what was left is taken up, and what is to be said is said', () => {
    for (const c of CARES) {
      const g = doneTo(c, 'lost');
      const hand = handsNow(g).find((h) => h.kind === (c.sender ? 'left' : 'aloud'))!;
      const level = g.world.ground(hand.at.x, hand.at.z);
      const [x, z] = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [hand.at.x + 1.1 * a!, hand.at.z + 1.1 * b!] as const).find(([a, b]) => Math.abs(g.world.ground(a, b) - level) < 0.4)!; // (the bottle stands near the edge of the pier)
      goTo(g, x, z, Math.atan2(hand.at.x - x, hand.at.z - z));
      sendAway(g);
      run(g, 5);
      expect(interactable(g)?.name, c.id).toBe(hand.press);
      const said = record(g, 'SaidAloud');
      steps(g, 1, press('interact'));
      for (let i = 0; i < 300; i++) {
        sendAway(g);
        steps(g, 1);
      }
      if (c.sender) expect(leftNow(g), `${c.lost.leaves} is in his hand`).toEqual([]);
      else expect(said).toHaveLength(1);
      expect(isTurned(g, lostDeed(c.id))).toBe(!c.sender);
    }
  });

  it('is said aloud too where whoever had sent one is gone themselves; at the last step as well; and not to anybody\'s face, nor after the end', () => {
    const c = CARES.find((x) => !x.sender)!;
    const g = doneTo(c, 'lost');
    for (const n of [1, 2, 3] as const) takeStep(g, n);
    expect(aloudNow(g).map((a) => a.deed), 'what is put right counts at the last step too (2026-12-29: docs/OUTSIDENESS.md 3.3)').toContain(lostDeed(c.id));
    const h = doneTo(c, 'lost');
    h.overworld!.ending = 'seal';
    expect(aloudNow(h)).toEqual([]);
    const k = game(); // (whoever still stands where they stood is told to their face)
    for (const [id, d] of Object.entries(DEEDS)) if (d.about && !careOfDeed(id)) deed(k, id);
    for (const x of aloudNow(k)) expect(foundIn(k, DEEDS[x.deed]!.about!), x.deed).toBeNull();
  });

  it('a second shadow is of the last of them not told of', () => {
    const g = game();
    expect(secondShadow(g)).toBeNull();
    deed(g, lostDeed('zadok'));
    deed(g, lostDeed('surveyor'));
    expect(secondShadow(g)).toBe('surveyor');
    expect(secondShadow(loaded(g)), 'over a night').toBe('surveyor');
    tell(g, `turned:${lostDeed('surveyor')}`);
    expect(secondShadow(g)).toBe('zadok');
  });
});

describe('the truce', () => {
  it('is of the land where somebody was given up, for those who had asked, and until the next rest', () => {
    for (const c of CARES) {
      for (const end of ['lost', 'kept', ...(c.gave ? ['gave' as const] : [])] as const) {
        const g = game();
        openCare(g, c.id);
        closeCare(g, c.id, end);
        const land = DEEDS[lostDeed(c.id)]!.realm!;
        const lets = c.gave?.lets ?? [];
        expect(truceIn(g, land), `${c.id} ${end}`).toBe(end === 'gave');
        for (const who of lets) expect([letsPass(g, who, land), letsPass(g, who, 'arkham')]).toEqual([end === 'gave', false]);
        expect(letsPass(g, 'dagon_himself', land)).toBe(false);
        g.events.emit('Rested', { sign: 'innsmouth_square' } as never);
        expect([truceIn(g, land), [...g.overworld!.told].filter((k) => k.startsWith(truceKey('')))]).toEqual([false, []]);
      }
    }
  });
});

describe('what a save knows', () => {
  it('is whether they were asked for, which halt was reached and how it ended; and nothing of what is under way', () => {
    for (const c of CARES) {
      const g = game();
      openCare(g, c.id);
      const last = c.halts.at(-1)!.id;
      haltReached(g, c.id, last);
      const s = JSON.stringify(snapshot(g));
      expect(s).toContain(careKey(c.id, last));
      expect(s).not.toMatch(/"(minute|trouble|wanter|asleep)"/);
      const h = loaded(g);
      expect([careOpen(h), careAsked(h, c.id), careOver(h, c.id)]).toEqual([c.id, true, false]);
      expect(h.overworld!.told.has(careKey(c.id, last))).toBe(true);
      closeCare(h, c.id, 'lost', 'away');
      const k = loaded(h);
      expect([isLost(k, c.id), careOpen(k), isDone(k, c.quest), pay(k)]).toEqual([true, null, true, pay(h)]);
      expect(outsideness(k)).toBe(outsideness(h));
    }
  });
  const pay = (g: Game): number => g.player.echoes;

  it('and one from before any of this is loaded as it was, with nobody in his care and nobody gone', () => {
    const g = wholeRoad(game());
    const s = JSON.parse(JSON.stringify(snapshot(g))) as { quests?: [string, number][] | Record<string, number> };
    const without = JSON.parse(JSON.stringify(s).replaceAll(/"(one_more_reading|till_the_tide_turns)"/g, '"not_there_yet"'));
    const h = createWorldGame({ save: parseSave(JSON.stringify(without))! });
    halfSecond(h);
    expect(careOpen(h)).toBeNull();
    for (const id of CARE_IDS) expect([careAsked(h, id), isGone(h, id)]).toEqual([false, false]);
    for (const c of CARES) expect(stageOf(h, c.quest), c.quest).toBe(-1);
    expect(h.ecs.c.npc.size).toBeGreaterThan(0);
  });
});

describe('the last card', () => {
  it('says of whoever was in his care how it ended, by a line of its own', () => {
    for (const c of CARES.filter((x) => FATES[x.who]?.care)) {
      const lines = (['kept', 'lost', 'told', ...(c.gave ? ['gave' as const] : [])] as const).map((f) => fateOf(c.who, 'seal', true, f));
      expect(new Set(lines).size, c.id).toBe(lines.length);
      expect(lines.slice(1), 'and nobody who was lost reads as if nothing had been').not.toContain(fateOf(c.who, 'seal', true));
    }
  });
});
