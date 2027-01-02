/**
 * The journal (playtest round 1; drawn anew on 2026-12-23): five tabs, each a list at the left and what the chosen line is about at the
 * right. The quests under way, each shown by whom it asks to speak with, what it asks to slay or where it leads, and the steps of it already
 * taken; the journey's shape (journeyPage.ts); what has been read, to be read again beside its name; the hints given (fieldGuide.ts); and the
 * creatures beheld, idling (bestiaryPage.ts). Choosing a favour under way has the map and minimap lead to it; choosing the story lets it go.
 * 2026-12-28: among what has been read lie the pages people handed over in a talk (data/asks/pages.ts), in their hands and under their names, and
 * counted by themselves: nobody finds them, so they are no share of what there is to find. 2027-01-02: and before both lie the leaves of his own
 * notebook (systems/notebook.ts), in the order in which he began them.
 */

import { keyLayout } from '../core/bindings';
import { story, t } from '../core/i18n';
import { HANDED, type Handed } from '../data/asks/pages';
import type { Key } from '../data/lang';
import { DOCUMENTS } from '../data/documents';
import { QUESTS, type Goal } from '../data/quests';
import { speakerDef, SPEAKERS } from '../data/speakers';
import type { Game } from '../systems/components';
import { COURT_SIGN } from '../systems/endings';
import { parts } from '../systems/journey';
import { currentLead, mainLead, noteOf, underway } from '../systems/lead';
import { canTrack, closingLine, endedInLoss, isDone, isRoad, stageOf, track, UNSTARTED } from '../systems/quests';
import { followedRoad, leaveRoad } from '../systems/roads';
import { waysOut } from '../systems/roadWords';
import { beastIcon, isPictured } from './beastView';
import { bestiaryTab } from './bestiaryPage';
import { captionSize } from './captions';
import { closeNotebook, openNotebook, paperNow, wrongPaper } from '../systems/wrongThings';
import { documentPage, showDocument, showHanded } from './dialogue';
import { opensAt, writeMargin, writeParagraph } from './hisPages';
import { fieldGuideTab } from './fieldGuide';
import { handOf } from './hands';
import { empty } from './journalKit';
import { journeyTab, partName, roman } from './journeyPage';
import { icon, item, mark, personArt, personIcon, sign, type LeafArt, type ShowId } from './leafArt';
import { resources } from './menuChips';
import type { Page } from './menuKit';
import { box, button, columns, el, footer, heading, pictured, tabs, title } from './menuParts';
import { plateOf } from './plates';
import { briefLine, goalLine } from './questBrief';
import { createInspector, tagInspect, type InspectSpec } from './signInspector';
import { bookTitle } from '../systems/bookWords';
import { followsUntold } from '../systems/confide';
import { leavesOf, type Leaf } from '../systems/notebook';
import { openBook, writeBook } from './bookPage';
import { openDiary, writeDiary } from './diaryPage';
import { openStood, writeStood } from './stoodPage';
import { openSung, writeSung } from './sungPage';
import { sungPage, wonderOf, wonders } from '../systems/sungPage';
import { waysPage, writeWays } from './waysOut';

const TABS = (): string[] => [t('journal.tab.quests'), t('journal.tab.journey'), t('journal.tab.docs'), t('journal.tab.guide'), t('journal.tab.bestiary')];

/** The horror or the creature a goal goes to, if one that has a picture: the seals' is the next of them (`boss`, systems/lead.ts). */
function horrorOf(goal: Goal, boss?: string): string | null {
  const id = goal.kind === 'slay' || goal.kind === 'step' ? goal.boss : goal.kind === 'hunt' ? goal.kinds[0] : goal.kind === 'seals' ? boss : undefined;
  return id && isPictured(id) ? id : null;
}

/** What a goal is about, shown: whom to speak with, what to put down (a shape only until it has been seen), the ground of a sign. */
function goalArt(g: Game, goal: Goal, boss?: string): LeafArt {
  const horror = horrorOf(goal, boss);
  if (horror) return { kind: 'beast', key: horror, dark: !g.mind.seen.has(horror) };
  switch (goal.kind) {
    case 'talk':
    case 'answer':
    case 'give': return personArt(goal.npc);
    case 'visit': return sign('book'); // (what is to be seen there is in the note)
    case 'road': return sign('key');
    case 'lay': return item(`errand:${goal.thing}`);
    case 'slay':
    case 'hunt':
    case 'step': return sign('horror');
    case 'fetch': return item(`errand:${goal.thing}`); // (as it was told of: one is sent to look for it)
    case 'reach': return { kind: 'plate', src: plateOf(goal.sign) };
    case 'read': return sign('book');
    case 'care': return personArt(goal.who);
    case 'seals': return sign('gate');
    case 'ending': return g.overworld?.discovered.has(COURT_SIGN) ? { kind: 'plate', src: plateOf(COURT_SIGN) } : sign('key');
  }
}

/** The same, small, before the quest's name. */
function goalIcon(g: Game, goal: Goal, boss?: string): HTMLElement {
  const horror = horrorOf(goal, boss);
  if (horror) return beastIcon(horror, 42, !g.mind.seen.has(horror));
  if (goal.kind === 'talk' || goal.kind === 'give' || goal.kind === 'answer') return personIcon(goal.npc);
  if (goal.kind === 'care') return personIcon(goal.who);
  if (goal.kind === 'fetch' || goal.kind === 'lay') return icon(`errand:${goal.thing}` satisfies ShowId, false, 42);
  return mark(goal.kind === 'read' || goal.kind === 'visit' ? 'book' : goal.kind === 'seals' ? 'gate' : goal.kind === 'reach' ? 'elder' : goal.kind === 'ending' || goal.kind === 'road' ? 'key' : 'horror');
}

/** Who asked it of the investigator, if anyone did. */
const giver = (id: string): string | undefined => SPEAKERS.find((n) => n.topics.some((x) => x.starts === id))?.name;

/** The steps of a quest, those behind struck off and the one that is open last. */
function steps(host: HTMLElement, g: Game, id: string): void {
  const [at, all] = [stageOf(g, id), QUESTS[id].stages];
  if (at < 1) return;
  const list = box(host, 'steps');
  for (let i = Math.max(0, Math.min(at, all.length - 1) - 3); i <= Math.min(at, all.length - 1); i++) box(list, i < at ? 'done' : 'now', i < at ? briefLine(all[i].goal, Infinity) : goalLine(g, all[i].goal, id)); // (what is behind was done in full)
}

function questsTab(p: HTMLElement, g: Game, again: () => void, openWays: () => void, openLeaf: (leaf: Leaf) => void): void {
  const begun = Object.keys(QUESTS).filter((id) => !isRoad(id) && stageOf(g, id) !== UNSTARTED); // (the two that carry a way out are written on its own page: waysOut.ts)
  const open = begun.filter((id) => !isDone(g, id));
  const done = begun.filter((id) => isDone(g, id));
  const [followed, lead, part] = [g.overworld?.tracked ?? null, mainLead(g), parts(g).find((x) => x.state === 'now')];
  const aside = !!followed || !!followedRoad(g) || followsUntold(g); // whether something is followed in place of the story
  const chapter = part ? `${t('journey.part', { n: roman(part.n) })}  ·  ${partName(part.def.id)}` : t('journal.story');
  if (underway(g)) resources(p, [{ label: t('journal.tab.quests'), value: underway(g), hot: true, mark: 'quill' }]);
  const { split, list } = columns(p);
  split.style.setProperty('--widest', '168px'); // (its picture lower than on other pages: under the note stand the steps, and the open one, the last, was cut off below)
  list.classList.add('emblems');
  const at = opensAt(g);
  let first: InspectSpec | undefined; // the leaf the page opens on: where something new stands in the margin, what is followed, else the topmost
  const put = (row: HTMLElement, spec: InspectSpec, held = false): void => (tagInspect(row, spec), void (first = held ? spec : first ?? spec));

  const line = (id: string): void => {
    const q = QUESTS[id];
    const stage = q.stages[stageOf(g, id)];
    const led = q.main ? !aside && lead?.title === q.title : followed === id;
    const goal = q.main && lead?.title === q.title ? lead.goal : stage.goal;
    const boss = goal.kind === 'seals' ? lead?.boss : undefined;
    const row = button(list, story(q.title), () => {
      if (q.main ? !aside : !canTrack(g, id)) return;
      if (!q.main || followed) track(g, q.main ? followed! : id); // (the story leads whenever nothing else is followed)
      else leaveRoad(g);
      again();
    }, true, led && !q.main ? t('journal.storyAgain') : q.main ? (aside ? t('journal.storyAgain') : '') : t('journal.leadsHere'), goalLine(g, goal, id));
    pictured(row, goalIcon(g, goal, boss));
    if (led || !q.main) box(row, led ? 'held on' : 'held', t(led ? 'journal.tracked' : 'journal.track'), 'span');
    const from = giver(id);
    put(row, {
      kicker: q.main ? chapter : from ? t('journal.favour', { name: story(from) }) : t('journal.side'),
      title: story(q.title),
      art: goalArt(g, goal, boss),
      note: q.main && lead?.title === q.title ? lead.text : story(noteOf(g, stage)),
      body(host) {
        steps(host, g, id);
        writeMargin(host, g, id);
      },
    }, at ? at === id : followed === id);
  };
  const [main, side] = [open.filter((id) => QUESTS[id].main), open.filter((id) => !QUESTS[id].main)];
  if (main.length || lead) heading(list, t('journal.story'));
  main.forEach(line);
  if (!main.length && lead) { // the story waits on someone to ask it, or on the next step of a part begun by itself
    const row = button(list, story(lead.title), () => undefined, true, '', goalLine(g, lead.goal, lead.quest));
    pictured(row, goalIcon(g, lead.goal, lead.boss));
    put(row, { kicker: chapter, title: story(lead.title), art: goalArt(g, lead.goal, lead.boss), note: lead.text });
  }
  const ways = waysOut(g);
  if (ways || wonders(g)) heading(list, t('ways.head'));
  if (wonders(g)) { // what he goes about with since the night of the thing in the sky: a question, and it leads nowhere (docs/OUTSIDENESS.md 4.6)
    const leaf = sungPage(g) ? 'sung' : 'diary';
    const { title: named, asks } = wonderOf();
    const row = button(list, named, () => openLeaf(leaf), true, t(LEAVES[leaf].open));
    pictured(row, mark('quill'));
    put(row, { kicker: t('ways.own'), title: named, subtitle: asks, body: (host) => LEAVES[leaf].write(host, g) });
  }
  if (ways) { // the page of the ways out of the dream: one line here, whatever stands on it
    const [now, led] = [ways.parts[0]!, !!currentLead(g)?.road];
    const row = button(list, t('ways.title'), openWays, true, t('ways.open'), now.heading);
    pictured(row, mark('quill'));
    if (led) box(row, 'held on', t('journal.tracked'), 'span');
    put(row, { kicker: t('ways.own'), title: t('ways.title'), body: (host) => writeWays(host, g) });
  }
  if (side.length) heading(list, t('journal.sides'));
  side.forEach(line);
  if (done.length) heading(list, t('journal.done', { n: done.length }));
  for (const id of [...done].reverse()) {
    const row = button(list, story(QUESTS[id].title), () => undefined);
    const lost = endedInLoss(g, id); // (no laurel for it, and no word more than his own line)
    pictured(row, mark(lost ? 'book' : 'laurel'));
    row.classList.add('past');
    const from = giver(id);
    put(row, { kicker: QUESTS[id].main ? t('journal.story') : from ? t('journal.favour', { name: story(from) }) : t('journal.side'), title: story(QUESTS[id].title), art: lost ? sign('book') : { kind: 'sign', sign: 'laurel', won: true }, note: story(closingLine(g, id)), body: (host) => writeMargin(host, g, id) }, at === id);
  }
  if (first) createInspector(split, list, first);
  else empty(split, 'quill', t('journal.nothing'));
}

/** A page of a book or a letter, set as it was printed or written. */
function leafOf(host: HTMLElement, g: Game, name: string): void {
  const page = box(host, 'leaf');
  for (const para of DOCUMENTS[name].text) writeParagraph(page, para, paperNow(g, name)); // (as it was read last)
}

/** The pages somebody has handed over, the last of them first. */
function handedTo(g: Game): Handed[] {
  const by = new Map(HANDED.map((h) => [h.key, h]));
  return [...(g.overworld?.told ?? [])].flatMap((k) => by.get(k) ?? []).reverse();
}

/** The leaves of the investigator's own notebook: how each is called, what is under its name, how it lies in the journal and how it is held open. */
const LEAVES: Readonly<Record<Leaf, { title(g: Game): string; open: Key; write(host: HTMLElement, g: Game): void; page(g: Game, back: () => void): Page }>> = {
  book: { title: bookTitle, open: 'book.open', write: (host, g) => void writeBook(host, g, true), page: openBook },
  stood: { title: () => t('stood.title'), open: 'stood.open', write: (host, g) => void writeStood(host, g), page: openStood },
  sung: { title: () => t('sung.title'), open: 'sung.open', write: (host, g) => void writeSung(host, g, true), page: openSung },
  diary: { title: () => t('diary.title'), open: 'diary.open', write: (host, g) => writeDiary(host, g, true), page: openDiary },
};

function documentsTab(p: HTMLElement, g: Game, open: (name: string) => void, openLeaf: (leaf: Leaf) => void): void {
  const read = [...(g.overworld?.read ?? [])].filter((n) => DOCUMENTS[n]);
  const handed = handedTo(g);
  resources(p, [
    { label: t('journal.readHead'), value: `${read.length} / ${Object.keys(DOCUMENTS).length}`, hot: true, mark: 'book' },
    ...(handed.length ? [{ label: t('journal.handed'), value: handed.length, mark: 'quill' as const }] : []),
  ]);
  const { split, list } = columns(p);
  let first: InspectSpec | undefined;
  const leaves = leavesOf(g); // the pages in the investigator's own hand (docs/OUTSIDENESS.md 3.4, 8.1), before everybody else's
  if (leaves.length) heading(list, t('ways.own'));
  for (const leaf of leaves) {
    const { title: named, open: hint, write } = LEAVES[leaf];
    const row = button(list, named(g), () => openLeaf(leaf), true, t(hint));
    pictured(row, mark('quill'));
    if (leaf === 'stood' && followsUntold(g)) box(row, 'held on', t('journal.tracked'), 'span'); // (the map leads to somebody who is named on it)
    const spec: InspectSpec = { kicker: t('ways.head'), title: named(g), body: (host) => write(host, g), atEnd: leaf !== 'sung' }; // (a rhyme is read from its first line)
    first ??= spec;
    tagInspect(row, spec);
  }
  if (handed.length) heading(list, t('journal.handedHead', { n: handed.length }));
  for (const { who, page } of handed) {
    const from = t('talk.from', { name: story(speakerDef(who)?.name ?? '') });
    const row = button(list, story(page.title), () => showHanded(page, who, t('keys.back')), true, t('journal.openIt'), from);
    pictured(row, mark('quill'));
    const spec: InspectSpec = {
      kicker: from,
      title: story(page.title),
      body(host) {
        const hand = handOf(who);
        const leaf = box(host, 'leaf by-hand');
        Object.assign(leaf.style, { fontFamily: hand.face, fontSize: captionSize(16.5 * hand.size) });
        for (const para of page.text) el(leaf, 'p', story(para));
      },
    };
    first ??= spec;
    tagInspect(row, spec);
  }
  for (const [kind, head, one] of [['tome', 'journal.tomes', 'read.tome'], ['note', 'journal.notes', 'read.note']] as const) {
    const some = read.filter((n) => DOCUMENTS[n].kind === kind);
    if (!some.length) continue;
    heading(list, t(head, { n: some.length }));
    for (const name of some) {
      const row = button(list, story(name), () => open(name), true, t('journal.openIt'));
      pictured(row, mark(kind === 'tome' ? 'book' : 'quill'));
      const spec: InspectSpec = { kicker: t(one), title: story(name), body: (host) => leafOf(host, g, name) };
      first ??= spec;
      tagInspect(row, spec);
    }
  }
  if (first) createInspector(split, list, first);
  else empty(split, 'book', t('journal.noDocs'));
}

/** The notebook is opened. */
export function journalPage(g: Game, back: () => void, show: (p: Page) => void, at = 0): Page {
  openNotebook(g);
  const closed = (): void => {
    closeNotebook(g);
    back();
  };
  return journalAt(g, closed, show, at);
}

function journalAt(g: Game, back: () => void, show: (p: Page) => void, at: number): Page {
  const page: Page = { back, wide: 1120, high: 690, build() {}, get backKeys() { return [keyLayout.journal]; } }; // its own key closes it, as the map's does
  const open = (i: number): void => show(journalAt(g, back, show, i));
  const openLeaf = (leaf: Leaf): void => show(LEAVES[leaf].page(g, () => show(page)));
  page.build = (p) => {
    title(p, t('journal.title'));
    tabs(p, TABS(), at, open, page);
    if (at === 0) questsTab(p, g, () => open(0), () => show(waysPage(g, () => show(page))), openLeaf);
    else if (at === 1) journeyTab(p, g);
    else if (at === 2) documentsTab(p, g, (name) => {
      const wrong = wrongPaper(g, name); // (asked once, as it is opened)
      if (!showDocument(name, t('keys.back'), wrong)) show(documentPage(name, () => show(page), undefined, wrong));
    }, openLeaf);
    else if (at === 3) fieldGuideTab(p, g);
    else bestiaryTab(p, g);
    footer(p, at === 1 ? t('journey.standingNote') : at === 4 ? t('journal.creaturesNote') : '\u00a0', back); // (a line kept for a hint on every tab, so that the foot stays where it is from one to the next)
  };
  return page;
}
