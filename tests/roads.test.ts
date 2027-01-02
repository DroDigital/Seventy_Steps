/**
 * The three roads out of the dream (systems/roads.ts, roadLead.ts, roadWords.ts; docs/OUTSIDENESS.md 9): what is wanting for each and what is not,
 * who is a voice, that whatever was done before anybody asked counts, that a road can always be walked and the lead along it never falls silent or
 * changes its mind, and that the page in the journal is written, in four languages.
 */

import { afterEach, describe, expect, it } from 'vitest';
import { setLocale, story, t } from '../src/core/i18n';
import { waysBackOf } from '../src/data/asks/waysBack';
import { ASKS, asksOf } from '../src/data/asks';
import { CARES, careOf } from '../src/data/careFolk';
import { CARE_IDS } from '../src/data/careFolk/types';
import { careOfDeed, DEEDS, isChalk, lostDeed } from '../src/data/deeds';
import { ENDING_IDS, type EndingId } from '../src/data/endings';
import { LANGS } from '../src/data/lang';
import { CLAIM, deedKey, GUIDE_YIELDED, HE_SPOKE, KEY_TRIED, replyKey, stepTaken, turnedKey, turningKey } from '../src/data/outsideKeys';
import { QUESTS } from '../src/data/quests';
import { REGIONS } from '../src/data/regions';
import { CARTER_SAYS, ROAD_QUEST, ROADS, ROADS_ASKED, SAME_VOICE, SOLD, THE_WORDS } from '../src/data/roads';
import { SHUT_INS } from '../src/data/shutIns';
import { SPEAKERS } from '../src/data/speakers';
import { mannerOf } from '../src/data/speech';
import { NINTH, TURNINGS } from '../src/data/turnings';
import { answer, openAsks, openQuestion } from '../src/systems/answers';
import type { Game } from '../src/systems/components';
import { stands } from '../src/systems/conditions';
import { createDeveloperCommands } from '../src/systems/developerCommands';
import { COURT_SIGN, endGame } from '../src/systems/endings';
import { createWorldGame } from '../src/systems/game';
import { currentLead, mainLead } from '../src/systems/lead';
import { deed, isTurned, openHand, remeasure, standBy, takeStep, turn, undoStep } from '../src/systems/outsideness';
import { isDone, isRoad, questSystem, startQuest, stageOf, track } from '../src/systems/quests';
import { roadLead, roadWants, type Want } from '../src/systems/roadLead';
import {
  carterSays, courtEndings, dearest, errandsTo, favourOf, followedRoad, followRoad, heardOf, isVoice, needs, nearestRoad, ninthKnown, noWayYet, openEndings, picked, roadNow,
  standing, takeRoad, turningRow, turnings, voiceOf, voices, withheld, wordsKnown, wronged, wrongsTo, type Need,
} from '../src/systems/roads';
import { waysOut, type Line } from '../src/systems/roadWords';
import { parseSave, snapshot } from '../src/systems/save';
import { aloudNow, sayAloud } from '../src/systems/sayAloud';
import { liveOn, newLife } from './goodLives';
import { goTo, record } from './worldHelpers';

/** Half a second of the journal's own clock. */
function halfSecond(g: Game): void {
  g.frame += 30 - (g.frame % 30);
  questSystem(g);
}
const done = (g: Game, id: string): void => void g.overworld!.quests.set(id, QUESTS[id]!.stages.length);
const down = (g: Game, ...bosses: string[]): void => bosses.forEach((b) => g.overworld!.slain.add(`boss:${b}`));
const tell = (g: Game, ...keys: string[]): void => {
  for (const k of keys) g.overworld!.told.add(k);
  remeasure(g);
};
const loaded = (g: Game): Game => createWorldGame({ save: parseSave(JSON.stringify(snapshot(g)))! });
const kinds = (g: Game, id: EndingId): Need['kind'][] => needs(g, id).map((n) => n.kind);
const ASKED = replyKey(ROADS_ASKED.who, ROADS_ASKED.question, ASKS.kuranes!.questions.find((q) => q.id === ROADS_ASKED.question)!.replies[0]!.id);
const DOORS = SHUT_INS.filter((s) => s.region === 'hub' || s.region === 'arkham');
/** Favours of so many people behind the doors, done. */
const helped = (g: Game, n: number): void => DOORS.slice(0, n).forEach((s) => done(g, s.quest));
const others = TURNINGS.filter((x) => !x.doc).map((x) => turningKey(x.from));

/** The main road behind one, to Azathoth's fall. */
function main(g: Game): void {
  for (const [id, q] of Object.entries(QUESTS)) if (q.main && id !== 'silver_key') done(g, id);
  g.overworld!.quests.set('silver_key', QUESTS.silver_key!.stages.findIndex((s) => s.goal.kind === 'slay' && s.goal.boss === 'azathoth') + 1);
  down(g, 'keziah_mason', 'umr_at_tawil', 'yog_sothoth', 'azathoth');
  g.overworld!.met.add('carter');
  g.overworld!.met.add('kuranes');
}

afterEach(() => setLocale(0));

describe('what is wanting', () => {
  it('for a new investigator is all of it', () => {
    const g = createWorldGame();
    expect(needs(g, 'seal')).toEqual([{ kind: 'words' }, { kind: 'voices', have: 0, of: 7 }]);
    expect(needs(g, 'silver_key')).toEqual([{ kind: 'turnings', have: 0, of: 8 }, { kind: 'ninth' }]);
    expect(needs(g, 'herald')).toEqual([{ kind: 'sky' }]);
    expect(openEndings(g)).toEqual([]);
    expect([ROADS.voices, ROADS.turnings + 1]).toEqual([7, 9]);
  });

  it('to wake is seven voices and the words, and nothing else', () => {
    const g = createWorldGame();
    helped(g, 6);
    expect(needs(g, 'seal')).toEqual([{ kind: 'words' }, { kind: 'voices', have: 6, of: 7 }]);
    done(g, THE_WORDS.quest); // (his own voice is the seventh)
    expect(needs(g, 'seal')).toEqual([]);
    expect(openEndings(g)).toEqual(['seal']);
  });

  it('the words are on the leaf from Charles Ward as well, and what was kept from the doctor costs his voice and not the words', () => {
    const g = createWorldGame();
    tell(g, replyKey(...THE_WORDS.leaf));
    expect(wordsKnown(g)).toBe(true);
    const h = createWorldGame();
    done(h, THE_WORDS.quest);
    expect(isVoice(h, THE_WORDS.who)).toBe(true);
    deed(h, 'no_word_of_it');
    expect([wordsKnown(h), isVoice(h, THE_WORDS.who)]).toEqual([true, false]);
  });

  it('to go through is any eight of the others and the last from Carter', () => {
    for (const from of [0, 5, others.length - 8]) {
      const g = createWorldGame();
      tell(g, ...others.slice(from, from + 8));
      expect(kinds(g, 'silver_key')).toEqual(['ninth']);
      tell(g, turningKey(NINTH.from));
      expect(needs(g, 'silver_key')).toEqual([]);
    }
    const g = createWorldGame();
    tell(g, ...others.slice(0, 7), turningKey(NINTH.from));
    expect(needs(g, 'silver_key'), 'the last does not stand for one of them').toEqual([{ kind: 'turnings', have: 7, of: 8 }]);
  });

  it('a page of the restricted room is a turning, though it was read before Kuranes was met', () => {
    const g = createWorldGame();
    g.overworld!.read.add('Necronomicon');
    expect(turnings(g).map((x) => x.from)).toEqual(['necronomicon']);
    expect(turnings(loaded(g)).map((x) => x.from)).toEqual(['necronomicon']);
  });

  it('a step on his path shuts the other two until it is undone, and the last of them until the hand is opened at the throne', () => {
    const g = createWorldGame();
    helped(g, 7);
    done(g, THE_WORDS.quest);
    tell(g, CLAIM, ...others, turningKey(NINTH.from));
    expect(openEndings(g)).toEqual(['seal', 'silver_key']);
    takeStep(g, 1);
    expect([needs(g, 'seal'), needs(g, 'silver_key')]).toEqual([[{ kind: 'hand', step: 1 }], [{ kind: 'hand', step: 1 }]]);
    undoStep(g);
    expect(openEndings(g)).toEqual(['seal', 'silver_key']);
    for (const n of [1, 2, 3] as const) takeStep(g, n);
    expect(needs(g, 'seal')).toEqual([{ kind: 'hand', step: 3 }]);
    expect(undoStep(g), 'not where he would undo the others').toBeNull();
    main(g);
    expect(openHand(g)).toBe(true);
    expect(openEndings(g)).toEqual(['seal', 'silver_key']);
  });

  it('to go with him is the three steps, a full page, and nobody left to name', () => {
    const g = createWorldGame();
    tell(g, CLAIM);
    expect(kinds(g, 'herald')).toEqual(['step']);
    for (const id of Object.keys(DEEDS)) if (!isChalk(id) && !DEEDS[id]!.about) deed(g, id);
    down(g, ...REGIONS.flatMap((r) => r.bosses));
    for (const id of ['at_rest', 'cold_doctor', 'kept_leaf']) deed(g, id);
    standBy(g, 'peaslee');
    for (const n of [1, 2, 3] as const) {
      expect(needs(g, 'herald')[0]).toMatchObject({ kind: 'step', n });
      takeStep(g, n);
    }
    expect(kinds(g, 'herald')).toEqual(['names']);
    expect(openEndings(g)).toEqual([]);
    tell(g, deedKey('names'));
    expect(openEndings(g)).toEqual(['herald']);
    expect(voices(g), 'the names are read: nobody would call').toEqual([]);
    expect(standing(g), 'and they are still written down').toEqual(['peaslee']);
  });

  it('is nothing more once an ending has been told', () => {
    const g = createWorldGame();
    helped(g, 7);
    done(g, THE_WORDS.quest);
    main(g);
    expect(courtEndings(g, COURT_SIGN)).toEqual(['seal']);
    expect(courtEndings(g, 'hub_quad')).toEqual([]);
    endGame(g, 'seal');
    expect([openEndings(g), courtEndings(g, COURT_SIGN), waysOut(g)]).toEqual([[], [], null]);
  });

  it('is worked out once, and again when something of it changed: also when something was taken away', () => {
    const g = createWorldGame();
    helped(g, 3);
    const was = standing(g);
    expect(standing(g)).toBe(was);
    deed(g, 'kept_leaf');
    expect(standing(g)).not.toBe(was);
    tell(g, turningKey('kuranes'));
    expect(turnings(g)).toHaveLength(1);
    g.overworld!.told.delete(turningKey('kuranes'));
    remeasure(g);
    expect(turnings(g)).toHaveLength(0);
  });
});

describe('a voice', () => {
  it('is one stood by, or one whose favour is done; wronged he is none, and put right he is one again', () => {
    const g = createWorldGame();
    expect(isVoice(g, 'elwood')).toBe(false);
    done(g, 'black_book');
    expect(isVoice(g, 'elwood')).toBe(true);
    deed(g, 'kept_leaf');
    expect([isVoice(g, 'elwood'), wronged(g, 'elwood'), wrongsTo(g, 'elwood')]).toEqual([false, true, ['kept_leaf']]);
    turn(g, 'kept_leaf');
    expect(isVoice(g, 'elwood')).toBe(true);
    standBy(g, 'peaslee');
    expect(isVoice(g, 'peaslee')).toBe(true);
    expect(standing(g)).toEqual(['peaslee', 'elwood']);
  });

  it('counts whatever was done before anybody asked, also where the horror fell first; and what the main road asks is nobody\'s, but for Gilman', () => {
    const g = createWorldGame();
    down(g, 'black_man');
    done(g, 'black_book');
    helped(g, 2);
    const n = standing(g).length;
    tell(g, ASKED);
    halfSecond(g);
    expect(standing(g)).toHaveLength(n);
    const h = createWorldGame();
    main(h);
    expect(standing(h)).toEqual(['gilman']);
    expect(favourOf('gilman')).toBe('witch_house');
  });

  it('is one for one man, whichever door he speaks behind', () => {
    const g = createWorldGame();
    done(g, 'doorstep');
    done(g, 'three_and_two');
    expect(standing(g).map(voiceOf)).toEqual(['derby']);
    expect(SAME_VOICE).toEqual({ ed: 'derby' });
    deed(g, 'himself_again');
    expect(standing(g), 'and to wrong the one is to wrong the other').toEqual([]);
  });

  it('there are many more than seven to be had, and seven of them in the first two lands', () => {
    const has = (where: (region: string) => boolean): Set<string> => new Set(SPEAKERS.filter((s) => favourOf(s.id) && where(homeOf(s.id))).map((s) => voiceOf(s.id)));
    const homeOf = (id: string): string => SHUT_INS.find((s) => s.id === id)?.region ?? '';
    expect(has(() => true).size).toBeGreaterThan(30);
    expect(has((r) => r === 'hub' || r === 'arkham').size).toBeGreaterThanOrEqual(ROADS.voices);
  });

  it('those one did most for stand first at the key', () => {
    const g = createWorldGame();
    standBy(g, 'peaslee');
    done(g, 'black_book');
    done(g, 'loom_fixer');
    expect(dearest(g)[0]).toBe('elwood');
    expect([...dearest(g)].sort()).toEqual([...standing(g)].sort());
  });
});

/** What nobody can put right yet, because those who take it back are not built or not written: this list may only grow shorter. */
const NO_WAY_BACK: readonly string[] = [
  // with those who wait at the places
  'her_mail', 'red_for_ward', 'salt_wine', 'chant_learned', 'plates_given', 'on_his_step',
  // the tall man's errand with the instrument: there is no window-sill in Pickman Street yet, and nothing on it (docs/OUTSIDENESS.md 3.3)
  'instrument',
];

describe('everybody can be won back', () => {
  it('every deed that is somebody\'s hurt can be put right, but for those whose way back is not built yet', () => {
    const back = new Set(SPEAKERS.flatMap((s) => [
      ...(asksOf(s.id)?.inquiries ?? []).flatMap((q) => q.turn ?? []),
      ...(asksOf(s.id)?.questions ?? []).flatMap((q) => q.replies.flatMap((r) => r.turn ?? [])),
    ]));
    // (courtesies, stones and a word that hurt nobody are walked off in the night, and the names are given back at the throne)
    const hurts = Object.entries(DEEDS).filter(([id, d]) => d.about || id === 'instrument').map(([id]) => id);
    // (nobody can be lost out of the investigator's care, or given up, before there is a quest in which he has them: data/careFolk/. Whoever adds one adds their way back)
    const never = (id: string): boolean => !!careOfDeed(id) && !careOf(careOfDeed(id)!.id);
    // (and what was done to somebody who is nowhere any more is said aloud where they stood: systems/sayAloud.ts)
    const aloud = (id: string): boolean => {
      const g = createWorldGame();
      g.overworld!.slain.add('boss:keziah_mason'); // (the stair is open: whoever was wronged beyond it was wronged by somebody who could go there)
      return deed(g, id) && aloudNow(g).some((x) => x.deed === id && sayAloud(g, x)) && isTurned(g, id);
    };
    const missing = hurts.filter((id) => !back.has(id) && !never(id) && !aloud(id)).sort();
    expect(missing.filter((id) => !NO_WAY_BACK.includes(id)), 'a deed nobody could put right').toEqual([]);
    expect([...NO_WAY_BACK].sort().filter((id) => !missing.includes(id)), 'it can be put right now: strike it from the list').toEqual([]);
  });

  it('the sign on a door is drawn again by the hand that wiped it, and she who had the letter is told whose hand it was', () => {
    const g = createWorldGame();
    done(g, 'black_book');
    done(g, 'light_on_the_board');
    for (const who of ['elwood', 'operator']) g.overworld!.met.add(who);
    expect(openAsks(g, 'elwood').rows.filter((r) => r.held), 'nothing to put right').toEqual([]);
    const right = (who: string, id: string): void => {
      deed(g, id);
      expect(isVoice(g, who), id).toBe(false);
      const row = openAsks(g, who).rows[0]!;
      expect([row.kind, row.held], id).toEqual(['ask', true]);
      const { lines } = answer(g, who, row);
      if (waysBackOf(who).some((w) => w.id === row.id)) expect(lines.map(mannerOf), 'nobody has spoken it, and it is not shown as if somebody had').toEqual(['seen']); // (somebody whose own file has words for it, as the Night Operator's has since 2026-12-29, speaks them)
      else expect(lines.length, id).toBeGreaterThan(0);
      expect([isVoice(g, who), wrongsTo(g, who)], id).toEqual([true, []]);
      expect(openAsks(g, who).rows.some((r) => r.id === row.id), `${id}: said once`).toBe(false);
    };
    right('elwood', 'chalk_elwood');
    right('operator', 'at_rest');
    right('operator', 'chalk_operator');
    deed(g, 'chalk_elwood');
    expect(isVoice(g, 'elwood'), 'a deed is done once, and it was turned').toBe(true);
  });

  it('whoever was wronged keeps what they know of the key to themselves until then; what was sold is no wrong', () => {
    const g = createWorldGame();
    const row = turningRow('gilman')!;
    expect(withheld(g, 'gilman', row)).toBe(false);
    deed(g, 'left_gilman');
    expect(withheld(g, 'gilman', row)).toBe(true);
    turn(g, 'left_gilman');
    expect(withheld(g, 'gilman', row)).toBe(false);
    const [sold] = SOLD;
    deed(g, sold!);
    expect(withheld(g, DEEDS[sold!]!.about!, turningRow(DEEDS[sold!]!.about!)!)).toBe(false);
  });
});

/** Whose row about the key is not written yet: this list may only grow shorter. */
const ROW_WANTING: readonly string[] = ['edmund', 'sngac'];

describe('the turnings of the key', () => {
  it('each is told in a row that keeps it, but for those not written yet', () => {
    const missing = [...TURNINGS.filter((x) => !x.doc), NINTH].map((x) => x.from).filter((who) => !turningRow(who));
    expect(missing.filter((who) => !ROW_WANTING.includes(who))).toEqual([]);
    expect(ROW_WANTING.filter((who) => !missing.includes(who)), 'it is written now: strike it from the list').toEqual([]);
  });

  it('are more than are asked for by a good deal, so that no two of them can be missed for good', () => {
    const before = TURNINGS.filter((x) => !['edmund', 'sngac', 'zebulon'].includes(x.from) && !x.hidden);
    expect(before.length - 2).toBeGreaterThanOrEqual(ROADS.turnings);
    expect(new Set(TURNINGS.map((x) => x.line)).size).toBe(TURNINGS.length);
    for (const x of TURNINGS) expect(x.line, x.from).toMatch(/^One turn[ ,].*\.$/);
  });

  it('stand in the order in which they were told', () => {
    const g = createWorldGame();
    tell(g, turningKey('ward'), turningKey('kuranes'), turningKey('gilman'));
    expect(turnings(g).map((x) => x.from)).toEqual(['ward', 'kuranes', 'gilman']);
    expect(turnings(loaded(g)).map((x) => x.from)).toEqual(['ward', 'kuranes', 'gilman']);
  });

  it('Kuranes tells his in the same talk in which he asks', () => {
    const g = createWorldGame();
    const { sign } = SPEAKERS.find((s) => s.id === 'kuranes') as unknown as { sign: string };
    expect(sign).toBeTruthy();
    for (let i = 0; i < 6 && openQuestion(g, 'kuranes'); i++) answer(g, 'kuranes', openAsks(g, 'kuranes').rows[0]!);
    halfSecond(g);
    const row = openAsks(g, 'kuranes').rows.find((r) => r.id === turningRow('kuranes')!.id);
    expect(row, 'the row stands on his list as soon as he has been answered').toBeDefined();
    answer(g, 'kuranes', row!);
    expect(turnings(g).map((x) => x.from)).toEqual(['kuranes']);
  });
});

describe('the two quests', () => {
  it('begin with either answer to Kuranes, with one line on the screen and no card', () => {
    const question = ASKS.kuranes!.questions.find((q) => q.id === ROADS_ASKED.question)!;
    for (const reply of question.replies) {
      const g = createWorldGame();
      const [said, cards] = [record(g, 'Notice'), record(g, 'QuestChanged')];
      halfSecond(g);
      expect(heardOf(g)).toEqual([]);
      tell(g, replyKey('kuranes', question.id, reply.id));
      halfSecond(g);
      expect(heardOf(g), reply.id).toEqual(['seal', 'silver_key']);
      expect(said.map((n) => n.text)).toEqual([t('road.told')]);
      halfSecond(g);
      expect(said).toHaveLength(1);
      expect(cards).toEqual([]);
    }
  });

  it('begin by themselves once Kadath is behind one, also in an old save, which has what it did', () => {
    const g = createWorldGame();
    for (const [id, q] of Object.entries(QUESTS)) if (q.main && id !== 'silver_key') done(g, id);
    helped(g, 3);
    g.overworld!.read.add('Necronomicon');
    const h = loaded(g);
    const said = record(h, 'Notice');
    halfSecond(h);
    expect(heardOf(h)).toEqual(['seal', 'silver_key']);
    expect(said.map((n) => n.text)).toEqual([t('road.told')]);
    expect(needs(h, 'seal')).toEqual([{ kind: 'words' }, { kind: 'voices', have: 4, of: 7 }]);
    expect(turnings(h)).toHaveLength(1);
  });

  it('with Azathoth asleep already it is said once, at the first rest', () => {
    const g = createWorldGame();
    main(g);
    const h = loaded(g);
    const said = record(h, 'Notice');
    halfSecond(h);
    expect(said).toEqual([]);
    h.events.emit('Rested', { sign: 'hub_quad', name: 'Miskatonic Quad' });
    h.events.emit('Rested', { sign: 'hub_quad', name: 'Miskatonic Quad' });
    expect(said.map((n) => n.text)).toEqual([t('road.old')]);
  });

  it('stand in the journal as their roads do: a voice that is lost opens the first again; and they are not followed as a side quest', () => {
    const g = createWorldGame();
    tell(g, ASKED);
    helped(g, 7);
    done(g, THE_WORDS.quest);
    halfSecond(g);
    const quest = ROAD_QUEST.seal!;
    expect(isDone(g, quest)).toBe(true);
    for (const id of Object.values(ROAD_QUEST)) expect([isRoad(id), track(g, id)]).toEqual([true, false]);
    deed(g, 'cold_doctor');
    deed(g, 'no_word_of_it');
    halfSecond(g);
    expect(stageOf(g, quest)).toBe(0);
  });

  it('the third is heard of from him alone, and has no quest', () => {
    const g = createWorldGame();
    tell(g, HE_SPOKE);
    expect(heardOf(g)).toEqual(['herald']);
    expect(ROAD_QUEST.herald).toBeUndefined();
  });
});

describe('what is said of it as it goes on', () => {
  it('each voice is told of once, up to the seven, however often one is lost and won', () => {
    const g = createWorldGame();
    tell(g, ASKED);
    halfSecond(g);
    const said = record(g, 'Notice');
    const won = (): string[] => said.map((n) => n.text).filter((x) => /^Somebody who would notice/.test(x));
    for (const s of SHUT_INS) {
      done(g, s.quest);
      halfSecond(g);
      if (s.id === 'elwood') {
        deed(g, 'kept_leaf');
        halfSecond(g);
        turn(g, 'kept_leaf');
        halfSecond(g);
      }
    }
    expect(standing(g).length).toBeGreaterThan(ROADS.voices);
    expect(won()).toHaveLength(ROADS.voices);
    expect(won()[0]).toBe('Somebody who would notice. One of seven.');
    expect(won().at(-1)).toBe('Somebody who would notice. Seven of seven.');
  });

  it('the loss of one is told where there are too few with it, and what is whole is told once', () => {
    const g = createWorldGame();
    tell(g, ASKED);
    helped(g, 6);
    halfSecond(g);
    const said = record(g, 'Notice');
    deed(g, 'cold_doctor');
    halfSecond(g);
    expect(said.map((n) => n.text)).toEqual(['One voice fewer. Five of seven.']);
    turn(g, 'cold_doctor');
    done(g, THE_WORDS.quest);
    halfSecond(g);
    halfSecond(g);
    expect(said.map((n) => n.text).filter((x) => x === t('road.whole.seal'))).toHaveLength(1);
  });

  it('nothing is said on loading of what stood so already', () => {
    const g = createWorldGame();
    tell(g, ASKED);
    helped(g, 7);
    done(g, THE_WORDS.quest);
    halfSecond(g);
    const h = loaded(g);
    const said = record(h, 'Notice');
    halfSecond(h);
    halfSecond(h);
    expect(said).toEqual([]);
  });

  it('a hand that is one\'s own again is told of', () => {
    const g = createWorldGame();
    tell(g, CLAIM);
    takeStep(g, 1);
    halfSecond(g);
    const said = record(g, 'Notice');
    undoStep(g);
    halfSecond(g);
    expect(said.map((n) => n.text)).toContain(t('road.free'));
  });

  it('Carter says what comes first of what is wanting and that the Court will keep, and no more once it is ready', () => {
    const g = createWorldGame();
    expect(carterSays(g, 'seal')).toEqual([CARTER_SAYS.words, CARTER_SAYS.after]);
    done(g, THE_WORDS.quest);
    expect(carterSays(g, 'seal')).toEqual([CARTER_SAYS.voices, CARTER_SAYS.after]);
    expect(carterSays(g, 'silver_key')[0]).toBe(CARTER_SAYS.turnings);
    tell(g, ...others);
    expect(carterSays(g, 'silver_key'), 'it is his own to give').toEqual([CARTER_SAYS.ninth]);
    expect(carterSays(g, 'herald'), 'he urges nobody to pay').toEqual([CARTER_SAYS.third]);
    helped(g, 7);
    expect(carterSays(g, 'seal')).toEqual([CARTER_SAYS.whole]);
    tell(g, CLAIM, stepTaken(1));
    expect(carterSays(g, 'seal')[0]).toBe(CARTER_SAYS.hand);
  });

  it('Carter sends nobody down the tall man\'s road who has not taken it, though it is the nearest', () => {
    const g = createWorldGame();
    tell(g, CLAIM, HE_SPOKE, stepTaken(1), stepTaken(2), stepTaken(3));
    expect(nearestRoad(g)).toBe('herald');
    expect(carterSays(g)).toEqual([CARTER_SAYS.hand, CARTER_SAYS.after]); // (of either of the other two the hand comes first)
    takeRoad(g, 'herald');
    expect(carterSays(g)).toEqual([CARTER_SAYS.third]);
  });
});

/** Whatever they have asked is answered first, with nothing that hurts anybody, and nothing that leads elsewhere: one matter at a time. */
function plainly(g: Game, who: string, road: EndingId): void {
  for (let i = 0; i < 6; i++) {
    const q = openQuestion(g, who);
    const said = q?.replies.find((r) => stands(g, r, who) && !r.deed && !r.cares && !r.asking && (!r.leads || r.leads === road));
    const row = said && openAsks(g, who).rows.find((r) => r.id === said.id);
    if (!row) return;
    answer(g, who, row);
  }
}

/** Does what a road's lead names, as playing it would: helps, answers, asks, puts right, reads. (Asked which way they mean to go, they say the one they are on: any other answer would turn the lead to that.) */
function doIt(g: Game, w: Want, road: EndingId): void {
  const ow = g.overworld!;
  if (w.who) ow.met.add(w.who);
  if (w.how === 'page') ow.read.add(w.doc!);
  else if (w.how === 'ninth') { // (asked of the key he asks what he was offered, and gives it for a plain answer: data/asks/carter.ts)
    for (let i = 0; i < 6 && !ninthKnown(g); i++) {
      const { rows } = openAsks(g, NINTH.from);
      const q = openQuestion(g, NINTH.from);
      const said = q ? q.replies.find((r) => stands(g, r, NINTH.from) && !r.deed && (!r.leads || r.leads === road))!.id : 'silver_key';
      answer(g, NINTH.from, rows.find((x) => x.id === said)!);
    }
    expect(ninthKnown(g), 'Carter gives the last turn').toBe(true);
  }
  else if (w.how === 'key') tell(g, turningKey(w.who!));
  else if (w.how === 'undo') undoStep(g) ?? expect(openHand(g), 'the last one is opened at the throne').toBe(true);
  else if (w.how === 'right') { // (whoever is told it stands by him again, where their words say so)
    const back = asksOf(w.who!)?.inquiries.find((q) => q.turn === w.deed && stands(g, q, w.who!));
    const stood = back?.stood;
    if (back) plainly(g, w.who!, road);
    const row = back && openAsks(g, w.who!).rows.find((r) => r.id === back.id);
    if (row) answer(g, w.who!, row); // (as it is said: Carter gives the last turn with it)
    if (!isTurned(g, w.deed!)) turn(g, w.deed!);
    if (stood) standBy(g, w.who!);
  }
  else if (w.how === 'answer' || (w.how === 'ask' && !w.quest)) {
    const q = openQuestion(g, w.who!)!;
    const best = q.replies.filter((r) => !r.leads || r.leads === road).sort((a, b) => Number(!!b.stood || !!b.token) - Number(!!a.stood || !!a.token)).find((r) => stands(g, r, w.who!))!;
    answer(g, w.who!, openAsks(g, w.who!).rows.find((r) => r.id === best.id)!);
  } else if (w.quest) {
    if (w.boss) down(g, w.boss);
    done(g, w.quest);
  }
  g.frame += 30;
}

describe('each road can be walked, doing only what is named', () => {
  /** From a save as it is, along one road to its end; what was named, in turn. */
  function walkRoad(g: Game, id: EndingId): string[] {
    const named: string[] = [];
    takeRoad(g, id);
    for (let i = 0; needs(g, id).length; i++) {
      expect(i, `${id}: it comes to an end (${named.join(', ')})`).toBeLessThan(40);
      const lead = roadLead(g, id);
      expect(currentLead(g)?.text, 'the map leads along it').toBe(lead.text);
      expect(lead.text).not.toMatch(/[{}\u0001\u0002]/);
      const [w] = roadWants(g, id);
      expect(w, `${id}: somebody can be come to, after ${named.join(', ')}`).toBeDefined();
      expect(lead.at, `${id}: ${w!.id} is somewhere`).not.toBeNull();
      named.push(`${w!.how}:${w!.id}`);
      const far = errandsTo(g, id);
      doIt(g, w!, id);
      const now = errandsTo(g, id);
      if (w!.how === 'undo') expect(now, 'a step undone').toBeLessThanOrEqual(far); // (somebody may have had a question for him only as long as it stood: Dr. Morgan has)
      else expect(now, `${w!.how} ${w!.id} was of use`).toBeLessThan(far);
    }
    return named;
  }

  it('to wake: from the first night on, from the main road alone, and with everybody wronged that can be put right', () => {
    const g = createWorldGame();
    expect(walkRoad(g, 'seal').length).toBeGreaterThan(6);
    const h = createWorldGame();
    main(h);
    walkRoad(h, 'seal');
    const w = createWorldGame();
    main(w);
    for (const [id, d] of Object.entries(DEEDS)) if (d.about) deed(w, id);
    walkRoad(w, 'seal');
  }, 60000);

  it('to go through: those who have a row for it, and the last at the end', () => {
    const g = createWorldGame();
    main(g);
    tell(g, ...ROW_WANTING.filter((x) => x !== NINTH.from).slice(0, 5).map(turningKey)); // (whoever has none yet has told theirs)
    const named = walkRoad(g, 'silver_key');
    expect(named.at(-1)).toBe('ninth:carter');
  });

  it('with all seven lost who could be, and nobody told of it: to wake and to go through, whatever he has signed', () => { // (docs/IN_YOUR_CARE.md 3.1, 6.6)
    for (const n of [0, 1, 2] as const) {
      for (const id of ['seal', 'silver_key'] as const) {
        const g = createWorldGame();
        main(g);
        tell(g, CLAIM);
        for (const who of CARE_IDS) expect(deed(g, lostDeed(who)), who).toBe(true);
        if (n > 0) takeStep(g, 1);
        if (n > 1) takeStep(g, 2);
        if (id === 'silver_key') tell(g, ...ROW_WANTING.filter((x) => x !== NINTH.from && !CARE_IDS.some((c) => c === x)).slice(0, 5).map(turningKey)); // (as above: whoever has no row for it yet has told theirs)
        const named = walkRoad(g, id);
        for (const who of [...CARE_IDS, ...CARES.flatMap((c) => c.sender ?? [])]) expect(named.filter((x) => x.endsWith(`:${who}`)), `${who} is wanted by nobody`).toEqual([]);
        expect(standing(g).filter((x) => (CARE_IDS as readonly string[]).includes(x))).toEqual([]);
      }
    }
  }, 120000);

  it('from wherever a life made up at random stands, good and bad things in it and steps signed, let go and undone: to wake and to go through', () => { // (the third way: tests/good.test.ts)
    for (let seed = 1; seed <= 24; seed++) {
      for (const id of ['seal', 'silver_key'] as const) {
        const g = createWorldGame();
        main(g);
        tell(g, CLAIM);
        liveOn(newLife(g, seed), 20 + (seed % 4) * 30);
        if (id === 'silver_key') tell(g, ...ROW_WANTING.filter((x) => x !== NINTH.from && !CARE_IDS.some((c) => c === x)).slice(0, 5).map(turningKey)); // (as above)
        walkRoad(g, id);
      }
    }
  }, 300000);

  it('whom the lead has named it stays with, while they are wanted, however one walks about', () => {
    const g = createWorldGame();
    main(g);
    takeRoad(g, 'seal');
    const first = roadLead(g).text;
    for (const s of ['prov_benefit', 'innsmouth_square', 'dream_wood', 'arkham_streets', 'beyond_threshold']) g.overworld!.discovered.add(s);
    const texts = new Set<string>();
    for (const [x, z] of [[40, 40], [-60, 80], [10, -90]]) {
      goTo(g, x!, z!);
      g.frame += 90;
      texts.add(roadLead(g).text);
    }
    expect([...texts]).toEqual([first]);
  });
});

describe('which road the map leads along', () => {
  it('is none until the last hall is behind one; then the nearest, which is kept to till it is ready, though another comes nearer', () => {
    const g = createWorldGame();
    tell(g, ASKED);
    halfSecond(g);
    expect(mainLead(g)!.road).toBeUndefined();
    main(g);
    halfSecond(g);
    const led = mainLead(g)!.road!;
    expect(led).toBe(nearestRoad(g));
    const other = (['seal', 'silver_key'] as const).find((id) => id !== led)!;
    if (other === 'silver_key') tell(g, ...others.slice(0, 7), turningKey(NINTH.from));
    else helped(g, 6);
    halfSecond(g);
    expect(nearestRoad(g)).toBe(other);
    expect(mainLead(g)!.road, 'it does not change its road by itself').toBe(led);
    expect(mainLead(loaded(g))!.road, 'nor over a night').toBe(led);
  });

  it('goes to the end of whatever is ready', () => {
    const g = createWorldGame();
    main(g);
    halfSecond(g);
    tell(g, ...others, turningKey(NINTH.from));
    halfSecond(g);
    expect(openEndings(g)).toEqual(['silver_key']);
    expect(roadNow(g)).toBe('silver_key');
    expect(roadLead(g).text).toBe(t('ways.wholeKey'));
  });

  it('is whichever is followed on the page, with whom one picked; the same again lets go of it, and so does a side quest that is tracked', () => {
    const g = createWorldGame();
    tell(g, ASKED);
    halfSecond(g);
    const wants = roadWants(g, 'seal');
    const last = wants.at(-1)!;
    followRoad(g, 'seal', last.id);
    expect([followedRoad(g), picked(g)]).toEqual(['seal', last.id]);
    expect(currentLead(g)!.at).toEqual(roadLead(g, 'seal').at);
    expect(currentLead(g)!.road).toBe('seal');
    expect([followedRoad(loaded(g)), picked(loaded(g))]).toEqual(['seal', last.id]);
    followRoad(g, 'seal', last.id);
    expect([followedRoad(g), picked(g)]).toEqual([null, null]);
    expect(currentLead(g)!.road).toBeUndefined();
    followRoad(g, 'silver_key');
    startQuest(g, 'black_book');
    track(g, 'black_book');
    expect([followedRoad(g), g.overworld!.tracked]).toEqual([null, 'black_book']);
    followRoad(g, 'seal');
    expect([followedRoad(g), g.overworld!.tracked]).toEqual(['seal', null]);
  });

  it('whoever comes to the last hall with nothing ready is told so in the tracker from Carter on, and not once something is', () => {
    const g = createWorldGame();
    expect(noWayYet(g)).toBe(false);
    g.overworld!.met.add('carter');
    expect(noWayYet(g)).toBe(true);
    helped(g, 7);
    done(g, THE_WORDS.quest);
    expect(noWayYet(g)).toBe(false);
  });
});

describe("the developer's levers", () => {
  const lever = (g: Game) => createDeveloperCommands(g, { setFlight: () => undefined, flightEnabled: () => false });

  it('make a way out ready as play would have, whatever was done before, and say what is wanting', () => {
    for (const id of ENDING_IDS) {
      const g = createWorldGame();
      main(g);
      const c = lever(g);
      expect(c.execute('roads')).toMatch(/seal: words, voices \(1 of 7\); silver_key: turnings \(0 of 8\), ninth; herald: sky/);
      c.execute('outside 4');
      const now = c.execute(`road ${id}`);
      expect(kinds(g, id).filter((k) => k !== 'names'), now).toEqual([]);
      expect(needs(loaded(g), id)).toEqual(needs(g, id));
      expect(c.execute('road nowhere')).toContain('Usage');
      c.dispose();
    }
  });

  it('open the hand at the throne, and nowhere before', () => {
    const g = createWorldGame();
    const c = lever(g);
    c.execute('road herald');
    expect(c.execute('open hand')).toContain('It is opened at the throne');
    main(g);
    expect(c.execute('open hand')).toContain('The hand is open.');
    expect(c.execute('open')).toContain('Usage');
    expect(needs(g, 'seal').some((n) => n.kind === 'hand')).toBe(false);
  });
});

describe('the page Ways Out', () => {
  const textOf = (l: Line): string => l.bits.map((b) => b.text).join('');
  const all = (g: Game): string[] => {
    const page = waysOut(g)!;
    return [...page.head.map(textOf), ...page.parts.flatMap((p) => [p.heading, ...p.lines.map(textOf)])];
  };

  /** Journeys that bring out every kind of line there is. */
  const journeys: Readonly<Record<string, () => Game>> = {
    'just after Kuranes': () => {
      const g = createWorldGame();
      tell(g, ASKED);
      return g;
    },
    'half of everything': () => {
      const g = createWorldGame();
      tell(g, ASKED, CLAIM, HE_SPOKE, ...others.slice(0, 4), deedKey('a_rat'), deedKey('kept_leaf'));
      helped(g, 3);
      startQuest(g, 'black_book');
      down(g, 'black_man');
      for (const id of ['elwood', 'willett', 'carter', 'herrero']) g.overworld!.met.add(id);
      return g;
    },
    'at the Court with nothing': () => {
      const g = createWorldGame();
      main(g);
      tell(g, HE_SPOKE, KEY_TRIED, GUIDE_YIELDED);
      return g;
    },
    'a hand that is his': () => {
      const g = createWorldGame();
      tell(g, ASKED, CLAIM, HE_SPOKE, stepTaken(1), stepTaken(2));
      return g;
    },
    'more than enough': () => {
      const g = createWorldGame();
      tell(g, ASKED, ...others, turningKey(NINTH.from));
      helped(g, 9);
      done(g, THE_WORDS.quest);
      return g;
    },
    'more than enough told, and the last wanting': () => {
      const g = createWorldGame();
      tell(g, ASKED, ...others);
      return g;
    },
  };
  const open = (make: () => Game): Game => {
    const g = make();
    halfSecond(g);
    return g;
  };

  it('is not there before anybody has spoken of a way out', () => {
    expect(waysOut(createWorldGame())).toBeNull();
  });

  it('is written and not counted: no figure, no ending\'s name, no left-over word, three wants at most to a road; in every language', () => {
    for (const [name, make] of Object.entries(journeys)) {
      const g = open(make);
      for (const lang of LANGS) {
        setLocale(LANGS.indexOf(lang));
        for (const line of all(g)) {
          expect(line, `${lang.id}, ${name}`).not.toMatch(/\d|[{}\u0001\u0002]|undefined| {2}|\.\.|^\s*$/);
          expect(line.length, `${lang.id}, ${name}: ${line}`).toBeLessThan(260);
          for (const id of ENDING_IDS) expect(line.toLowerCase()).not.toContain(t(`ending.${id}.title` as 'ways.title').toLowerCase());
        }
        for (const p of waysOut(g)!.parts) expect(p.lines.filter((l) => l.bits.some((b) => b.pick)).length, `${lang.id}, ${name}: ${p.id}`).toBeLessThanOrEqual(5); // (three, the words, and the last of the nine)
      }
    }
  });

  it('has the road that stands first at its head, and everything on it that can be picked can be followed', () => {
    for (const make of Object.values(journeys)) {
      const g = open(make);
      const page = waysOut(g)!;
      expect(page.parts[0]!.id).toBe(roadNow(g));
      expect(page.parts.map((p) => p.id).sort()).toEqual([...heardOf(g)].sort());
      for (const p of page.parts) {
        for (const b of p.lines.flatMap((l) => l.bits)) if (b.pick) expect(roadWants(g, p.id).map((w) => w.id)).toContain(b.pick);
      }
    }
  });

  it('is not written anew under the reader\'s finger: what stood first when it was opened stays first, whatever is followed on it', () => {
    const g = open(journeys['half of everything']!);
    const before = waysOut(g)!.parts.map((p) => p.id);
    const last = before.at(-1)!;
    expect(followRoad(g, last)).toBe(true);
    expect(waysOut(g)!.parts[0]!.id, 'opened again').toBe(last);
    expect(waysOut(g, before[0])!.parts.map((p) => p.id), 'while it is open').toEqual(before);
  });

  it('a road that is ready is one line in darker ink, and beside a hand that is his the two others are shut', () => {
    const whole = waysOut(open(journeys['more than enough']!))!;
    for (const p of whole.parts) expect(p.lines.map((l) => l.kind)).toEqual(['whole']);
    const shut = waysOut(open(journeys['a hand that is his']!))!;
    for (const p of shut.parts.filter((x) => x.id !== 'herald')) expect(textOf(p.lines[0]!)).toBe(t('ways.notThis'));
  });

  it('names whoever would notice, and no longer whoever was wronged', () => {
    const g = open(journeys['half of everything']!);
    followRoad(g, 'seal');
    const names = (): string => waysOut(g)!.parts.find((p) => p.id === 'seal')!.lines.filter((l) => l.kind === 'names').map(textOf).join(' ');
    const elwood = story(SPEAKERS.find((s) => s.id === 'elwood')!.name);
    expect(names()).not.toContain(elwood);
    tell(g, turnedKey('kept_leaf'));
    done(g, 'black_book');
    expect(names()).toContain(elwood);
  });
});
