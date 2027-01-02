/**
 * What goes by the meeting with somebody (2026-12-28; systems/meetings.ts, data/asks/types.ts `Cond.again` and `just`): a talk left and begun again at
 * once, after ninety seconds, after a rest, a journey and a fall, and after the game was loaded; and what those who wait at the places of interest, and
 * whoever sends one to them, say in each of these: nothing that can only have happened in the meantime, nothing twice, and one matter at a meeting.
 */

import { afterEach, describe, expect, it } from 'vitest';
import { ASKS } from '../src/data/asks';
import type { Asks, Cond } from '../src/data/asks/types';
import { BLESSED_FIRED, laidKey } from '../src/data/outsideKeys';
import { PLACE_PEOPLE } from '../src/data/placePeople';
import { QUESTS } from '../src/data/quests';
import { answer, openAsks, openQuestion } from '../src/systems/answers';
import { startMove } from '../src/systems/actions';
import { interactable } from '../src/systems/checkpoints';
import type { Game } from '../src/systems/components';
import { stands } from '../src/systems/conditions';
import { takeErrand } from '../src/systems/errands';
import { createWorldGame } from '../src/systems/game';
import { sameMeeting } from '../src/systems/meetings';
import { npcEntity, speakerPlace, talk } from '../src/systems/npcs';
import { stageOf } from '../src/systems/quests';
import { parseSave, snapshot } from '../src/systems/save';
import { press, steps } from './helpers';
import { goTo, record, run, sendAway, slay } from './worldHelpers';

const table = ASKS as Record<string, Asks>;
const before = { ...table };
afterEach(() => {
  for (const who of Object.keys(table)) if (!(who in before)) delete table[who];
  Object.assign(table, before);
});

/** The investigator before `who`, at a place of interest, within reach. */
function beforeThem(g: Game, who: string): void {
  const p = speakerPlace(who, g)!;
  for (let k = 0; k < 8 && interactable(g)?.id !== who; k++) {
    const a = (k * Math.PI) / 4;
    goTo(g, p.x + Math.sin(a) * 1.6, p.z + Math.cos(a) * 1.6, a + Math.PI);
    alone(g, 40);
  }
}
/** What they say, one after the other. */
function say(g: Game, npc: string): string {
  const heard = record(g, 'Talked');
  talk(g, npc);
  return heard[0]!.lines.join(' ');
}
/** Takes the row whose words begin so. */
function take(g: Game, who: string, words: string): string {
  const row = openAsks(g, who).rows.find((r) => r.say.startsWith(words));
  expect(row, `${who}: "${words}" stands`).toBeDefined();
  return answer(g, who, row!).lines.join(' ');
}
const canSay = (g: Game, who: string, words: string): boolean => openAsks(g, who).rows.some((r) => r.say.startsWith(words));
const finish = (g: Game, quest: string): void => void g.overworld!.quests.set(quest, QUESTS[quest]!.stages.length);
/** The world goes on for `n` frames, and nothing hunts anybody. */
const alone = (g: Game, n: number): void => {
  for (let i = 0; i < n; i++) {
    run(g, 1);
    sendAway(g);
  }
};
const loaded = (g: Game): Game => createWorldGame({ save: parseSave(JSON.stringify(snapshot(g)))! });

/** Every way from one word with somebody to the next. `another`: it is another meeting then. */
const WAYS: Readonly<Record<string, { another: boolean; go: (g: Game) => Game }>> = {
  'at once': { another: false, go: (g) => g },
  'after a minute': { another: false, go: (g) => ((g.overworld!.tally.frames += 60 * 60), g) },
  'after ninety seconds': { another: true, go: (g) => ((g.overworld!.tally.frames += 90 * 60), g) },
  'after a rest': { another: true, go: (g) => (g.events.emit('Rested', { sign: 'x', name: 'X' }), g) },
  'after a journey': { another: true, go: (g) => (g.events.emit('Travelled', { via: 'sign', to: 'x', name: 'X' }), g) },
  'after a fall': {
    another: true,
    go: (g) => {
      const back = record(g, 'Respawned');
      g.player.peace = null;
      slay(g, npcEntity(g, 'peaslee')!); // (whose blow it is does not matter)
      for (let i = 0; i < 1200 && !back.length; i++) run(g, 1);
      expect(back.length, 'they rise again').toBe(1);
      return g;
    },
  },
  'after a load': { another: true, go: loaded },
};

describe('one meeting and the next', () => {
  for (const [name, { another, go }] of Object.entries(WAYS)) {
    it(`${name}: ${another ? 'another meeting' : 'the same'}, for a remark, a token, an open question and what is only said then`, () => {
      const thing = { id: 'thing', told: 'reply:gilman.q.yes', lines: ['Take it.'], token: true as const };
      table.gilman = { inquiries: [], questions: [{ id: 'q', asks: ['Well?'], replies: [{ id: 'yes', say: 'Yes.', then: ['Good.'] }] }], remarks: [thing] };
      let g = createWorldGame();
      g.overworld!.met.add('gilman');
      expect(openQuestion(g, 'gilman')?.id).toBe('q');
      say(g, 'gilman');
      g = go(g);
      expect(openQuestion(g, 'gilman')?.id, 'what is not answered stands open, whenever one comes').toBe('q');
      take(g, 'gilman', 'Yes');
      expect([sameMeeting(g, 'gilman'), stands(g, { just: true }, 'gilman'), stands(g, { just: false }, 'gilman')]).toEqual([true, true, false]);
      g = go(g);
      expect([sameMeeting(g, 'gilman'), stands(g, { just: true }, 'gilman'), stands(g, { just: false }, 'gilman')]).toEqual([!another, !another, another]);
      expect(openQuestion(g, 'gilman'), 'what is answered is not asked again').toBeNull();
      expect(say(g, 'gilman').includes('Take it.')).toBe(another);
      expect(say(g, 'gilman').includes('Take it.'), 'and it is given once').toBe(false);
    });

    it(`${name}: whoever took a thing of somebody's has ${another ? 'done with it what they said' : 'had no time for it yet'}`, () => {
      let g = createWorldGame();
      say(g, 'peaslee');
      say(g, 'alice');
      take(g, 'alice', 'Yes, I am');
      g = go(g);
      expect(take(g, 'peaslee', 'Do you know this glove')).toContain("I'll go over there");
      g = go(g);
      expect(say(g, 'peaslee').includes('I went over'), 'Wingate').toBe(another);
      expect(say(g, 'peaslee').includes('I went over'), 'and says it once').toBe(false);

      g = createWorldGame();
      say(g, 'clapham_lee');
      say(g, 'assistant');
      expect(take(g, 'assistant', 'There is a case on your step')).toContain('Go away now');
      g = go(g);
      expect(say(g, 'assistant').includes('We get on very well'), 'the assistant').toBe(another);
    });

    it(`${name}: Alice has ${another ? 'had her son with her' : 'only now heard of him'}`, () => {
      let g = createWorldGame();
      say(g, 'alice');
      take(g, 'alice', 'I could not swear');
      say(g, 'peaslee');
      take(g, 'peaslee', 'Do you know this glove');
      expect(say(g, 'alice')).toContain('And Wingate never told me');
      g = go(g);
      alone(g, 60); // (he is at home again once the world has looked: systems/sitsAway.ts)
      const said = say(g, 'alice');
      expect(said.includes('Wingate has been')).toBe(another);
      expect(said).not.toContain('Four doctors');
      expect(said.length).toBeGreaterThan(5);
    });

    it(`${name}: Father Iwanicki asks after his rounds${another ? '' : ', and not as if they had been out all night'}`, () => {
      for (const way of ['Bless the bullets', 'Put it in the wall']) {
        let g = createWorldGame();
        g.overworld!.slain.add('boss:keziah_mason');
        say(g, 'iwanicki');
        takeErrand(g, 'nickel_cross');
        expect(say(g, 'iwanicki')).toContain('He wipes his hands before he takes it');
        take(g, 'iwanicki', way);
        g = go(g);
        const said = say(g, 'iwanicki');
        expect(said.includes(way.startsWith('Put') ? 'Three people have slept here' : 'I have had no letter')).toBe(another);
        expect(said.includes(way.startsWith('Put') ? 'Now nobody has to carry it' : 'And kindly tell me what they did')).toBe(!another);
        expect(canSay(g, 'iwanicki', 'I have used one of your bullets'), 'none has been fired').toBe(false);
      }
    });
  }

  it('nobody puts a question about a thing that was not handed over yet, whoever found it before it was asked for', () => {
    const found: string[] = [];
    for (const p of PLACE_PEOPLE) {
      const { stages } = p.tale;
      const k = stages.findIndex(({ goal }, i) => goal.kind === 'fetch' && stages[i + 1]?.goal.kind === 'answer');
      if (k !== 1) continue;
      const [fetch, asks] = [stages[k]!.goal, stages[k + 1]!.goal] as [{ thing: string }, { question: string }];
      const g = createWorldGame();
      for (const w of p.leads[0].asks.find((q) => q.starts)!.when ?? []) if (w.quest !== p.quest) finish(g, w.quest);
      for (const b of [p.leads[0].asks.find((q) => q.starts)!.slain ?? []].flat()) g.overworld!.slain.add(`boss:${b}`);
      takeErrand(g, fetch.thing);
      goTo(g, speakerPlace(p.id, g)!.x + 1.5, speakerPlace(p.id, g)!.z); // (they are set down as one comes near)
      alone(g, 40);
      const wanted = say(g, p.id);
      expect(g.player.listening, p.id).not.toBeNull();
      g.sheltered = true; // the talk is open: the world goes on through it
      alone(g, 90);
      expect([stageOf(g, p.quest), openQuestion(g, p.id)], `${p.id} has asked for ${fetch.thing}, and has not been given it`).toEqual([k, null]);
      g.sheltered = false;
      const handed = say(g, p.id); // (and though one speaks again at once, it is known)
      expect(stageOf(g, p.quest), p.id).toBe(k + 1);
      expect(handed, p.id).not.toBe(wanted);
      expect(openQuestion(g, p.id)?.id, p.id).toBe(asks.question);
      found.push(p.id);
    }
    expect(found).toContain('iwanicki');
  });

  it('whoever sends one to somebody says nothing of them before they would have spoken of them at all', () => {
    const g = createWorldGame();
    const [quest, thing] = ['three_and_two', 'last_letter'];
    say(g, 'operator'); // her own line: "Every line out of Arkham is dead but one", and it is not Ed's
    say(g, 'ed');
    g.overworld!.told.add(laidKey(thing, 'dan'));
    finish(g, quest);
    g.events.emit('Rested', { sign: 'x', name: 'X' });
    expect(say(g, 'operator'), 'that line has not stopped').not.toContain("That line's stopped");
    finish(g, 'light_on_the_board');
    g.events.emit('Rested', { sign: 'x', name: 'X' });
    expect(say(g, 'operator')).toContain("That line's stopped");
  });

  it('one matter at a meeting: what came of somebody goes before what they have noticed, and that waits for the next', () => {
    table.peaslee = { ...(before.peaslee ?? { inquiries: [], questions: [] }), remarks: [{ id: 'arm', lines: ['What is the matter with your arm?'] }] };
    const g = createWorldGame();
    say(g, 'peaslee');
    say(g, 'alice');
    take(g, 'alice', 'Yes, I am');
    take(g, 'alice', 'Keep it');
    g.events.emit('Rested', { sign: 'x', name: 'X' });
    const first = say(g, 'peaslee');
    expect([first.includes("She isn't cold?"), first.includes('your arm')]).toEqual([true, false]);
    expect(say(g, 'peaslee')).not.toContain('your arm');
    g.events.emit('Rested', { sign: 'x', name: 'X' });
    expect(say(g, 'peaslee')).toContain('your arm');
  });

  it('is known of whoever is spoken with, in what is on their mind and in what can be answered', () => {
    table.peaslee = {
      instead: [{ again: true, lines: ['You are back.'] }],
      inquiries: [],
      questions: [{ id: 'well', asks: ['Well?'], replies: [{ id: 'first', say: 'I have only just come.', then: ['So.'] }, { id: 'later', say: 'I have thought about it.', again: true, then: ['And?'] }] }],
    };
    const g = createWorldGame();
    expect(say(g, 'peaslee')).not.toContain('You are back.');
    expect([canSay(g, 'peaslee', 'I have only just come'), canSay(g, 'peaslee', 'I have thought about it')]).toEqual([true, false]);
    g.events.emit('Rested', { sign: 'x', name: 'X' });
    expect(say(g, 'peaslee')).toContain('You are back.');
    expect(canSay(g, 'peaslee', 'I have thought about it'), 'at another meeting').toBe(true);
  });

  it('goes only by somebody who speaks: of a place, a door or a hush there is no meeting', () => {
    const where: string[] = [];
    const goes = (what: string, c: Cond): void => void ((c.again !== undefined || c.just !== undefined) && where.push(what));
    for (const p of PLACE_PEOPLE) {
      for (const c of [...p.at, ...(p.company ?? []).flatMap((x) => x.at)]) goes(`${p.id}: where they stand`, c);
      for (const c of [p.quietAfter ?? {}, p.hush ?? {}, ...(p.placeSays ?? [])]) goes(`${p.id}: their place`, c);
      for (const { goal } of p.tale.stages) if (goal.kind === 'lay') for (const l of goal.at) if (l.kind !== 'with') goes(`${p.id}: ${l.id}`, l);
    }
    expect(where, 'such a condition never holds there (systems/conditions.ts)').toEqual([]);
  });

  it('a press begins no talk while one falls, dies or strikes, is drawn through a gate, or a scene holds the lens', () => {
    const at: Record<string, (g: Game) => void> = {
      'on the way down': (g) => void (g.player.falling = { frame: 0, vy: 0, vx: 0, vz: 0, spin: 1, lip: { ...g.ecs.c.transform.get(g.player.id)!.pos }, water: null }),
      'under a scene': (g) => void (g.cutscene = true),
      dying: (g) => {
        g.ecs.c.health.get(g.player.id)!.hp = 0;
        startMove(g.ecs.c.actor.get(g.player.id)!, 'death');
      },
      'in a blow': (g) => steps(g, 1, press('light')),
    };
    const g = createWorldGame();
    beforeThem(g, 'alice');
    const heard = record(g, 'Talked');
    steps(g, 1, press('interact'));
    expect(heard.map((e) => e.npc)).toEqual(['alice']);
    for (const [when, set] of Object.entries(at)) {
      const h = createWorldGame();
      beforeThem(h, 'alice');
      expect(interactable(h)?.id, when).toBe('alice');
      const said = record(h, 'Talked');
      set(h);
      steps(h, 1, press('interact'));
      expect(said.length, when).toBe(0);
    }
  });

  it('a round of his is only said to have been used when one was fired', () => {
    const g = createWorldGame();
    g.overworld!.slain.add('boss:keziah_mason');
    const fire = (silver: boolean): void => {
      Object.assign(g.player, { ammo: 6, silvered: silver });
      const shots = record(g, 'Shot');
      steps(g, 60);
      steps(g, 1, press('shoot'));
      steps(g, 90);
      expect(!!shots[0]?.silver).toBe(silver);
    };
    fire(true);
    expect(g.overworld!.told.has(BLESSED_FIRED), 'silver of somebody else').toBe(false);
    say(g, 'iwanicki');
    takeErrand(g, 'nickel_cross');
    say(g, 'iwanicki');
    take(g, 'iwanicki', 'Bless the bullets');
    fire(false);
    expect(canSay(g, 'iwanicki', 'I have used one')).toBe(false);
    fire(true);
    expect(take(g, 'iwanicki', 'I have used one')).toContain('Were you hurt?');
    expect(say(g, 'iwanicki')).toContain('five that I have not heard of');
    expect(canSay(g, 'iwanicki', 'I have used one'), 'he writes it down once').toBe(false);
  });
});
