// The last page's fates (2026-12-29; docs/OUTSIDENESS.md 9.6): eight of the people met at most, the weightiest first, one of each kind there is;
// those behind the lit doors and at the places among them, and the lines of the fifteen as they always were.
import { describe, expect, it } from 'vitest';
import { asksOf } from '../src/data/asks';
import { DEEDS } from '../src/data/deeds';
import { FATES, fateOf, FATES_TOLD, fatesOf } from '../src/data/epilogues';
import { MORE_FATES } from '../src/data/epiloguesMore';
import { ENDING_IDS } from '../src/data/endings';
import { NPCS } from '../src/data/npcs';
import { deedKey, laidKey, replyKey, turnedKey } from '../src/data/outsideKeys';
import { PLACE_PEOPLE } from '../src/data/placePeople';
import { QUESTS } from '../src/data/quests';
import { SHUT_INS } from '../src/data/shutIns';
import { closeCare, openCare } from '../src/systems/careLedger';
import type { Game } from '../src/systems/components';
import { toldFates } from '../src/systems/fates';
import { createWorldGame } from '../src/systems/game';
import { remeasure, standBy } from '../src/systems/outsideness';
import { favourOf, voiceOf } from '../src/systems/roads';

const EVERYBODY = [...NPCS, ...SHUT_INS, ...PLACE_PEOPLE].map((p) => p.id);
const finish = (g: Game, quest: string): void => void g.overworld!.quests.set(quest, QUESTS[quest]!.stages.length);
const met = (...who: string[]): Game => {
  const g = createWorldGame();
  for (const id of who) g.overworld!.met.add(id);
  return g;
};
const wrong = (g: Game, ...deeds: string[]): void => {
  for (const d of deeds) g.overworld!.told.add(deedKey(d));
  remeasure(g);
};

describe('what the last page can tell', () => {
  it('everybody behind a lit door and at a place has a line for their favour done and one for it left', () => {
    for (const { id } of [...SHUT_INS, ...PLACE_PEOPLE]) {
      const f = fatesOf(id);
      expect(f, id).toBeDefined();
      expect(f!.undone, id).toBeTruthy();
      expect(favourOf(id), id).toBeDefined();
    }
    for (const id of Object.keys(MORE_FATES)) expect([EVERYBODY.includes(id), id in FATES], id).toEqual([true, false]);
  });

  it('whoever something can be done to has a line for it, and nobody has one for nothing', () => {
    const about = new Set(Object.values(DEEDS).flatMap((d) => (d.about ? [d.about] : [])));
    for (const who of about) if (fatesOf(who)) expect(fatesOf(who)!.wronged ?? fatesOf(who)!.care?.gave, who).toBeTruthy();
    for (const who of EVERYBODY) if (fatesOf(who)?.wronged) expect(about.has(who), who).toBe(true);
  });

  it('what is told of a favour by what was done in it is something that can be done in it', () => {
    for (const [who, f] of Object.entries(MORE_FATES)) {
      if (!f.by) continue;
      const p = PLACE_PEOPLE.find((x) => x.id === who)!;
      const all = [who, 'nathaniel', 'peaslee', 'derby', 'dan'];
      const replies = (asksOf(who)?.questions ?? []).flatMap((q) => q.replies.map((r) => replyKey(who, q.id, r.id)));
      const text = JSON.stringify([p, all.map((x) => asksOf(x))]);
      for (const [key] of f.by) {
        const [, thing, spot] = /^laid:(.+)\.(.+)$/.exec(key) ?? [];
        if (thing) expect([Object.keys(p.things ?? {}).includes(thing), text.includes(`"${spot}"`) || text.includes(key)], key).toEqual([true, true]);
        else expect(replies, key).toContain(key);
      }
    }
  });
});

describe('whose is told', () => {
  /** Everybody met; four wronged, three helped, the rest left. */
  function full(): Game {
    const g = met(...EVERYBODY);
    wrong(g, 'rest_zadok', 'candle_kept', 'a_rat', 'left_gilman');
    for (const who of ['mamie', 'mazurewicz', 'manton']) finish(g, favourOf(who)!);
    standBy(g, 'manton');
    return g;
  }

  it('with everybody met: eight, the weightiest first, of each kind one, nobody twice', () => {
    const told = toldFates(full(), 'seal');
    expect(told).toHaveLength(FATES_TOLD);
    expect(new Set(told.map((t) => voiceOf(t.who))).size).toBe(FATES_TOLD);
    expect(told.map((t) => t.weight)).toEqual([...told.map((t) => t.weight)].sort((a, b) => b - a));
    expect(told.slice(0, 4).map((t) => t.who)).toEqual(['zadok', 'gilman', 'merluzzo', 'morgan']);
    expect(told[4]!.who).toBe('manton'); // stood by besides
    expect(new Set(told.map((t) => t.kind))).toEqual(new Set(['wronged', 'helped', 'left']));
  });

  it('nine wronged leave room for one that was helped and one that was left', () => {
    const g = full();
    wrong(g, 'cold_doctor', 'kept_leaf', 'amulet_kept', 'quiet_now', 'report_taken', 'paper_given', 'kept_back', 'proofs_returned');
    const kinds = toldFates(g, 'herald').map((t) => t.kind);
    expect(kinds).toEqual(['wronged', 'wronged', 'wronged', 'wronged', 'wronged', 'wronged', 'helped', 'left']);
  });

  it('nobody who was not met, and nothing at all where nobody was', () => {
    expect(toldFates(createWorldGame(), 'seal')).toEqual([]);
    expect(toldFates(met('gilman', 'ammi'), 'seal').map((t) => t.who).sort()).toEqual(['ammi', 'gilman']);
  });

  it('the fifteen have the lines they always had, under each ending, their favour done or not', () => {
    for (const who of Object.keys(FATES)) {
      for (const done of [false, true]) {
        for (const id of ENDING_IDS) {
          const g = met(who);
          const quest = FATES[who]!.quest;
          if (done && quest) finish(g, quest);
          expect(toldFates(g, id).map((t) => t.line), `${who} ${id}`).toEqual([fateOf(who, id, done || !quest)]);
        }
      }
    }
  });

  it('of somebody who was only met, and whose favour was never done, the line for that, and never the thanks', () => {
    for (const who of EVERYBODY) {
      const [line] = [fatesOf(who)?.undone];
      if (!line || !favourOf(who) || FATES[who]) continue;
      expect(toldFates(met(who), 'seal').map((t) => [t.kind, t.line]), who).toEqual([['left', line]]);
    }
  });

  it('what was done to somebody is told until it is put right', () => {
    const g = met('willett');
    finish(g, 'curwen');
    wrong(g, 'no_word_of_it');
    expect(toldFates(g, 'seal')[0]).toMatchObject({ kind: 'wronged', line: FATES.willett!.wronged });
    g.overworld!.told.add(turnedKey('no_word_of_it'));
    remeasure(g);
    expect(toldFates(g, 'seal')[0]).toMatchObject({ kind: 'helped', line: FATES.willett!.done });
  });

  it('whoever was lost is told of as lost', () => {
    const g = met('zadok');
    expect(openCare(g, 'zadok')).toBe(true);
    expect(closeCare(g, 'zadok', 'lost', 'tried')).toBe(true);
    const lost = toldFates(g, 'seal')[0]!;
    expect([lost.kind, lost.line]).toEqual(['wronged', FATES.zadok!.care!.lost]);
    for (const d of Object.keys(DEEDS)) if (DEEDS[d]!.about === 'zadok') g.overworld!.told.add(turnedKey(d)); // and it has been told truly since
    remeasure(g);
    const told = toldFates(g, 'seal')[0]!;
    expect([told.kind, told.line]).toEqual(['left', FATES.zadok!.care!.told]);
  });

  it('a favour that could end in more than one way is told of as it ended', () => {
    const g = met('alice');
    finish(g, favourOf('alice')!);
    expect(toldFates(g, 'seal')[0]!.line).toBe(MORE_FATES.alice!.done);
    g.overworld!.told.add(laidKey('left_hand_glove', 'wingate'));
    expect(toldFates(g, 'seal')[0]!.line).toMatch(/^Wingate Peaslee has bought new shoes/);
  });

  it('two who are one man are told of once', () => {
    const g = met('derby', 'ed');
    expect(toldFates(g, 'seal')).toHaveLength(1);
    finish(g, favourOf('ed')!);
    expect(toldFates(g, 'seal').map((t) => t.who)).toEqual(['ed']);
  });
});
