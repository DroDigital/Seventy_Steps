/**
 * What can be asked and answered, and who waits at the places (2026-12-28; docs/OUTSIDENESS.md 5, docs/THOSE_WHO_WAIT.md), as data: every
 * condition names something there is, every key asked for is one that something keeps, no list is ever left with a single answer, and
 * the words keep to the house's rules. `WHO=<id>[,<id>]` looks at some people only (for whoever is writing one).
 */
import { describe, expect, it } from 'vitest';
import { ASKS } from '../src/data/asks';
import type { Asks, Cond, Ids, Reply } from '../src/data/asks/types';
import { waysBackOf } from '../src/data/asks/waysBack';
import { CARE_IDS } from '../src/data/careFolk/types';
import { DEEDS } from '../src/data/deeds';
import { ERRANDS } from '../src/data/errands';
import * as K from '../src/data/outsideKeys';
import { PLACE_PEOPLE } from '../src/data/placePeople';
import type { PlacePerson } from '../src/data/placePeople/types';
import { POIS } from '../src/data/pois';
import { QUESTS } from '../src/data/quests';
import { getEntity } from '../src/data/registry';
import { REGIONS } from '../src/data/regions';
import { speakerDef, SPEAKERS } from '../src/data/speakers';
import { SITS_AWAY } from '../src/data/sitsAway';
import { mannerOf, shown, unmarked } from '../src/data/speech';

const env = (globalThis as unknown as { process?: { env: Record<string, string | undefined> } }).process?.env ?? {};
const only = env.WHO?.split(',');
const looked = (id: string): boolean => !only || only.includes(id);

interface Part {
  who: string; // the person whose file it stands in
  by: string; // who says it, or is asked
  asks: Asks;
}
const PARTS: readonly Part[] = [
  ...Object.entries(ASKS).map(([id, asks]) => ({ who: id, by: id, asks })),
  ...PLACE_PEOPLE.flatMap((p) => [{ who: p.id, by: p.id, asks: p.asks }, ...p.leads.map((l) => ({ who: p.id, by: l.by, asks: { inquiries: l.asks, questions: [] } }))]),
  ...SPEAKERS.flatMap((s) => (waysBackOf(s.id).length ? [{ who: s.id, by: s.id, asks: { inquiries: waysBackOf(s.id), questions: [] } }] : [])),
].filter((x) => looked(x.who));
const PEOPLE: readonly PlacePerson[] = PLACE_PEOPLE.filter((p) => looked(p.id));
const list = (ids: Ids | undefined): readonly string[] => (ids === undefined ? [] : [ids].flat());

/** Every key something keeps. */
const KEPT = new Set<string>([
  K.CLAIM, K.LOOKED_AWAY, K.CONFIDED, K.HE_SPOKE,
  K.BLESSED_FIRED, // (BLESSED is Father Iwanicki's to keep)
  ...Object.keys(DEEDS).flatMap((d) => [K.deedKey(d), K.turnedKey(d)]),
  ...[1, 2, 3].flatMap((n) => [K.stepTaken(n), K.stepStruck(n), K.byHandKey(n), K.slippedKey(n)]), // (undone, and by whom: with one's own hand, or by the page itself)
  ...REGIONS.flatMap((r) => [K.courtesyKey(r.id), K.declinedKey(r.id)]),
  ...POIS.map((p) => K.quietKey(p.id)),
  ...[1, 2, 3, 4].map((n) => K.sungKey(n)), // (systems/claimSung.ts: which of the song's couplets he has heard)
  ...CARE_IDS.flatMap((c) => [K.careKey(c, 'asked'), K.careKey(c, 'orchard'), K.keptKey(c), K.lostKey(c), K.lostKey(c, 'tried'), K.lostKey(c, 'away'), K.lostKey(c, 'near'), K.gaveKey(c), K.broughtKey(c, 'true'), K.broughtKey(c, 'kind')]), // (what becomes of somebody in one's care: systems/care.ts, docs/IN_YOUR_CARE.md)
]);
const everything = [...Object.entries(ASKS).map(([id, asks]) => ({ by: id, asks })), ...PLACE_PEOPLE.flatMap((p) => [{ by: p.id, asks: p.asks }, ...p.leads.map((l) => ({ by: l.by, asks: { inquiries: l.asks, questions: [] } as Asks }))])];
for (const { by, asks } of everything) {
  for (const q of asks.inquiries) {
    KEPT.add(K.askedKey(by, q.id));
    if (q.stood) KEPT.add(K.stoodKey(by));
    if (q.keeps) KEPT.add(q.keeps);
  }
  for (const q of asks.questions)
    for (const r of q.replies) {
      KEPT.add(K.replyKey(by, q.id, r.id)).add(K.stoodKey(by));
      if (r.keeps) KEPT.add(r.keeps);
    }
  for (const r of asks.remarks ?? []) {
    KEPT.add(K.heardKey(by, r.id));
    if (r.token) KEPT.add(K.tokenKey(by));
  }
  for (const t of asks.instead ?? []) if (t.keeps) KEPT.add(t.keeps);
}
for (const [id, q] of Object.entries(QUESTS))
  for (const s of q.stages) {
    if (s.goal.kind === 'lay') for (const at of s.goal.at) KEPT.add(K.laidKey(s.goal.thing, at.id));
    if (s.goal.kind === 'visit') for (const at of s.goal.spots) KEPT.add(K.visitKey(id, at.id));
  }
for (const away of Object.values(SITS_AWAY)) KEPT.add(away.been); // (somebody has been somewhere, and is home again: systems/sitsAway.ts)
for (const p of PLACE_PEOPLE) for (const t of [...p.topics, ...(p.company ?? []).flatMap((c) => c.topics)]) if (t.keeps) KEPT.add(t.keeps);

function sound(c: Cond, where: string): void {
  for (const w of c.when ?? []) {
    const q = QUESTS[w.quest];
    expect(q, `${where}: no quest ${w.quest}`).toBeDefined();
    if (typeof w.at === 'number') expect(w.at, `${where}: ${w.quest} has no such stage`).toBeLessThan(q!.stages.length);
  }
  for (const id of [...list(c.slain), ...list(c.alive)]) expect(getEntity(id)?.tier, `${where}: no horror ${id}`).toBeDefined();
  for (const id of [...list(c.met), ...list(c.unmet)]) expect(speakerDef(id), `${where}: nobody is called ${id}`).toBeDefined();
  for (const k of [...list(c.told), ...list(c.untold)]) expect(KEPT.has(k), `${where}: nothing ever keeps ${k}`).toBe(true);
  for (const id of list(c.undone)) expect(DEEDS[id], `${where}: no such deed ${id}`).toBeDefined();
}

/** Who may be named by nobody's sex or title, when words neither a voice nor a night like this has, and the winds, which a recorded line does not say. */
const HARSH: readonly (readonly [RegExp, string])[] = [
  [/\b(sir|mister|madam|ma'am|miss|young man|young lady|my boy|my girl|son)\b(?=[,.!?]|$)/i, 'nobody addresses the investigator by sex or title'],
  [/\b(this morning|good morning|good afternoon|noon|midday|sunrise|sunset|today)\b/i, 'it is always night'],
  [/\b(north|south|east|west)(-?(east|west))?(ern|ward|wards|erly)?\b(?! (Reagent|side of the|Street))/, 'a line names a place, not a wind'],
  [/[‘’“”]/, 'straight quotes and apostrophes: the typesetting curls them'],
  [/[;]|--/, 'nobody speaks a semicolon'],
];

/** Where a wind may be named: Gilman tells what helped him, which was to walk north against it, in the tale's own word, and the investigator can do it too (docs/OUTSIDENESS.md 3.3). */
const WINDS = new Set(['gilman.like']);

function words(line: string, where: string): void {
  const text = shown(unmarked(line));
  for (const [re, why] of HARSH) if (!(WINDS.has(where) && re.test('north'))) expect(text, `${where}: ${why}: "${text}"`).not.toMatch(re);
  const manner = mannerOf(line);
  if (manner === 'sheet') expect(text.length, `${where}: too long for a sheet held up: "${text}"`).toBeLessThanOrEqual(125);
  if (manner !== 'said') {
    expect(line, `${where}: only a voice has [tags]: "${text}"`).not.toMatch(/\[[a-z]/);
    expect(text.length, `${where}: "${text}"`).toBeLessThan(260);
    return;
  }
  expect(text.length, `${where}: too long to read under a voice: "${text}"`).toBeLessThan(280);
  expect(line.length, `${where}: "${text}"`).toBeLessThanOrEqual(520);
  const tags = line.match(/\[[^\]]*\]/g) ?? [];
  expect(tags.length, `${where}: how is it said? "${text}"`).toBeGreaterThan(0);
  expect(tags.length, `${where}: "${text}"`).toBeLessThanOrEqual(6);
  for (const t of tags) expect(t, `${where}: "${text}"`).toMatch(/^\[[a-z][a-z ']*[a-z]\]$/);
  expect(line, `${where}: a tag sits before words, never against a mark`).not.toMatch(/\[[^\]]*\][.,;:!?…]/);
}

/** The investigator's own words: one breath. */
const own = (say: string, where: string): void => {
  expect(say.length, `${where}: "${say}"`).toBeLessThanOrEqual(76);
  expect(say, where).toMatch(/[.?!]$/);
  for (const [re, why] of HARSH) expect(say, `${where}: ${why}`).not.toMatch(re);
};

describe('what can be asked and answered', () => {
  it('names only what there is, under names of its own', () => {
    for (const { who, by, asks } of PARTS) {
      expect(speakerDef(by), `${who}: nobody is called ${by}`).toBeDefined();
      const ids = asks.inquiries.map((q) => q.id);
      expect(new Set(ids).size, `${who}: two inquiries of one name`).toBe(ids.length);
      const names = asks.questions.map((q) => q.id);
      expect(new Set(names).size, `${who}: two questions of one name`).toBe(names.length);
      for (const q of asks.inquiries) {
        sound(q, `${who}.${q.id}`);
        if (q.starts) expect(QUESTS[q.starts], `${who}.${q.id} begins no quest`).toBeDefined();
        if (q.marks) expect(POIS.some((p) => p.id === q.marks), `${who}.${q.id} marks no place`).toBe(true);
        if (q.turn) expect(DEEDS[q.turn], `${who}.${q.id}: no such deed`).toBeDefined();
        else expect(q.stood ?? q.gives, `${who}.${q.id}: only what takes a deed back stands by somebody, or gives`).toBeUndefined();
      }
      const says = (asks.remarks ?? []).map((r) => r.id);
      expect(new Set(says).size, `${who}: two remarks of one name`).toBe(says.length);
      for (const r of asks.remarks ?? []) sound(r, `${who}.${r.id}`);
      for (const t of asks.instead ?? []) sound(t, `${who}: instead`);
      for (const q of asks.questions) {
        sound(q, `${who}.${q.id}`);
        expect(new Set(q.replies.map((r) => r.id)).size, `${who}.${q.id}`).toBe(q.replies.length);
        for (const r of q.replies) {
          sound(r, `${who}.${q.id}.${r.id}`);
          if (r.deed) expect(DEEDS[r.deed], `${who}.${q.id}.${r.id}: no such deed`).toBeDefined();
          if (r.turn) expect(DEEDS[r.turn], `${who}.${q.id}.${r.id}: no such deed`).toBeDefined();
          for (const id of [r.closes, r.passes]) {
            if (!id) continue;
            expect(QUESTS[id]?.stages.some((s) => s.goal.kind === 'talk' && s.goal.npc === by), `${who}.${q.id}.${r.id}: ${id} waits for no word with ${by}`).toBe(true);
          }
        }
      }
    }
  });

  it('keeps nothing of what was only asked back: the question still stands, and nothing hangs on it', () => {
    let back = 0;
    for (const { who, asks } of PARTS) for (const q of asks.questions) for (const r of q.replies) {
      if (!r.asking) continue;
      back++;
      const { id, say, then, asking, inTurn, page, ...rest } = r;
      const holds = (['when', 'slain', 'alive', 'told', 'untold', 'undone', 'met', 'unmet', 'again', 'just', 'claimed', 'in', 'from', 'upto', 'has', 'helped', 'free', 'carries', 'whole'] as const).filter((k) => k in rest);
      expect(Object.keys(rest).filter((k) => !(holds as readonly string[]).includes(k)), `${who}.${q.id}.${r.id}: it does something, and is no question`).toEqual([]);
      expect(say, `${who}.${q.id}.${id}: it is asked`).toMatch(/\?$/);
      expect(then.length > 0 && (!inTurn || then.length > 1) && (page === undefined || asking), `${who}.${q.id}.${id}: it is answered`).toBe(true);
    }
    if (!only) expect(back, 'somebody can be asked back').toBeGreaterThan(3);
  });

  it('writes other words into the journal only for something that can come to be', () => {
    for (const [id, q] of Object.entries(QUESTS)) for (const s of q.stages) for (const x of s.instead ?? []) {
      sound(x, `${id}: "${x.note}"`);
      expect(x.note, id).not.toBe(s.note);
      expect(x.note.length, `${id}: "${x.note}"`).toBeLessThan(420);
    }
  });

  // (one that can take somebody into the investigator's care may have the one answer and its leaving row, which then has words of its own: nobody is made to say that he will not. docs/IN_YOUR_CARE.md 4; and so may one that ends the dream, or opens the gate that does: whoever stands there has walked the whole road to it, the one answer is held, and the other is *Not yet.* docs/OUTSIDENESS.md 9.2, 9.3)
  it('never leaves a question with fewer than two answers, whatever has happened', () => {
    const free = (r: Reply): boolean => !(r.when?.length || r.slain || r.alive || r.told || r.untold || r.undone || r.asking || r.met || r.unmet || r.claimed !== undefined || r.from || r.upto !== undefined || r.has || r.costs);
    for (const { who, asks } of PARTS) for (const q of asks.questions) {
      const open = q.leave !== undefined && q.replies.some((r) => (r.cares || r.ends || r.opens) && free(r)) ? 1 : 0;
      expect(q.replies.filter(free).length + open, `${who}.${q.id}: answers that always stand`).toBeGreaterThanOrEqual(2);
    }
  });

  it('is said in words that a voice, a sheet or an eye can give, and that keep to this night and this land', () => {
    for (const { who, asks } of PARTS) {
      for (const q of asks.inquiries) {
        own(q.say, `${who}.${q.id}`);
        q.then.forEach((l) => words(l, `${who}.${q.id}`));
      }
      for (const q of asks.questions) {
        q.asks.forEach((l) => words(l, `${who}.${q.id}`));
        if (q.leave) own(q.leave, `${who}.${q.id}`);
        for (const r of q.replies) {
          own(r.say, `${who}.${q.id}.${r.id}`);
          r.then.forEach((l) => words(l, `${who}.${q.id}.${r.id}`));
        }
      }
      for (const r of asks.remarks ?? []) r.lines.forEach((l) => words(l, `${who}.${r.id}`));
      for (const t of asks.instead ?? []) t.lines.forEach((l) => words(l, `${who}: instead`));
    }
  });
});

describe('those who wait at the places', () => {
  it('stand at a place there is, in their own land, are sent for by somebody one can speak with, and are first of all to be spoken with', () => {
    for (const p of PEOPLE) {
      expect(REGIONS.some((r) => r.id === p.region), p.id).toBe(true);
      for (const at of p.at) {
        expect(POIS.find((x) => x.id === at.poi)?.region, `${p.id}: ${at.poi}`).toBe(p.region);
        sound(at, `${p.id} at ${at.poi}`);
      }
      for (const l of p.leads) {
        expect(speakerDef(l.by), `${p.id}: ${l.by}`).toBeDefined();
        expect(l.asks.some((q) => q.starts === p.quest), `${p.id}: ${l.by} begins nothing`).toBe(true);
        for (const x of l.after) sound(x, `${p.id}: ${l.by} afterwards`);
      }
      expect(p.tale.stages[0]?.goal, p.id).toEqual({ kind: 'talk', npc: p.id });
      expect(p.topics.some((t) => t.starts === p.quest), `${p.id}: whoever finds them first begins nothing`).toBe(true);
      expect(p.mutters.length, p.id).toBeGreaterThanOrEqual(3);
      expect(Object.keys(p.deeds ?? {}).length, `${p.id}: at most one deed of the Tall Man's path`).toBeLessThanOrEqual(1);
      for (const t of p.topics) sound(t, `${p.id}: a topic`);
      for (const c of p.company ?? []) {
        for (const at of c.at) {
          expect(POIS.find((x) => x.id === at.poi)?.region, `${c.id}: ${at.poi}`).toBe(p.region);
          sound(at, `${c.id} at ${at.poi}`);
        }
        for (const t of c.topics) sound(t, `${c.id}: a topic`);
        expect(c.topics.some((t) => t.starts), `${c.id} has no quest of their own`).toBe(false);
      }
      if (p.hush) sound(p.hush, p.id);
      if (p.quietAfter) sound(p.quietAfter, p.id);
      for (const x of p.placeSays ?? []) sound(x, p.id);
    }
  });

  it('send one only to what is there, with things that have a name', () => {
    for (const p of PEOPLE)
      p.tale.stages.forEach((s, i) => {
        const where = `${p.id}, stage ${i}`;
        expect(s.note.length, `${where}: "${s.note}"`).toBeLessThan(420);
        const g = s.goal;
        if (g.kind === 'fetch' || g.kind === 'lay') expect(ERRANDS[g.thing], `${where}: ${g.thing}`).toBeDefined();
        if (g.kind === 'fetch') expect(POIS.some((x) => x.id === ERRANDS[g.thing]!.poi), `${where}: ${g.thing} lies nowhere`).toBe(true);
        if (g.kind === 'answer') expect((g.npc === p.id ? p.asks : ASKS[g.npc])?.questions.some((q) => q.id === g.question), `${where}: ${g.question}`).toBe(true);
        if (g.kind === 'visit') for (const x of g.spots) expect(POIS.some((y) => y.id === x.poi), `${where}: ${x.poi}`).toBe(true);
        if (g.kind === 'lay')
          for (const x of g.at) {
            sound(x, `${where}: ${x.id}`);
            if (x.deed) expect(DEEDS[x.deed], `${where}: ${x.id}`).toBeDefined();
            if (x.kind === 'spot') expect(POIS.some((y) => y.id === x.poi), `${where}: ${x.poi}`).toBe(true);
            if (x.kind === 'door') expect(REGIONS.some((r) => r.id === x.region), where).toBe(true);
            if (x.kind !== 'with') continue;
            expect(speakerDef(x.npc), `${where}: ${x.npc}`).toBeDefined();
            own(x.say, `${where}: ${x.id}`);
            x.then.forEach((l) => words(l, `${where}: ${x.id}`));
          }
      });
  });

  it('say their words as those are said, and whoever sent one there too', () => {
    for (const p of PEOPLE) {
      for (const t of p.topics) t.lines.forEach((l) => words(l, p.id));
      for (const c of p.company ?? []) for (const t of c.topics) t.lines.forEach((l) => words(l, c.id));
      for (const m of p.mutters) for (const [re, why] of HARSH) expect(shown(unmarked(m)), `${p.id}: ${why}`).not.toMatch(re);
      for (const l of p.leads) for (const x of l.after) x.lines.forEach((y) => words(y, `${p.id}: ${l.by} afterwards`));
    }
  });
});
