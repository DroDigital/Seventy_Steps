/**
 * The journal (playtest round 1), from the pause menu: the quests under way with the line for what
 * is to be done next (before any, who will ask the first: systems/lead.ts), those done, every tome and note read, each of which opens again to be
 * reread, the Field Guide: every hint given, to be read again (ui/fieldGuide.ts), and (round 34) the Bestiary: every creature
 * beheld, with its field note (ui/bestiaryPage.ts). A side quest under way can be followed: the minimap and the map lead to it.
 * 2026-11-28: the Journey tab (ui/journeyPage.ts): the journey's parts, the investigator's standing, and the realms as they deepen.
 */

import { DOCUMENTS, documentSkin } from '../data/documents';
import { QUESTS } from '../data/quests';
import type { Game } from '../systems/components';
import { parts } from '../systems/journey';
import { mainLead } from '../systems/lead';
import { canTrack, isDone, stageOf, track, UNSTARTED } from '../systems/quests';
import { ENTITIES } from '../data/registry';
import { bestiaryPage, beheld } from './bestiaryPage';
import { documentPage, showNote } from './dialogue';
import { fieldGuideBody } from './fieldGuide';
import { journeyBody, partName, roman } from './journeyPage';
import { keyLayout } from '../core/bindings';
import { story, t } from '../core/i18n';
import { BONE, GOLD } from './hudKit';
import { actionButton, button, el, footer, heading, tabs, title, type Page } from './menuKit';

const TABS = (): string[] => [t('journal.tab.quests'), t('journal.tab.journey'), t('journal.tab.docs'), t('journal.tab.guide'), t('journal.tab.bestiary')];

export function journalPage(g: Game, back: () => void, show: (p: Page) => void, at = 0): Page {
  const page: Page = { back, build() {}, get backKeys() { return [keyLayout.journal]; } }; // its own key closes it, as the map's does
  const open = (i: number): void => show(journalPage(g, back, show, i));
  page.build = (p) => {
    p.dataset.body = '300'; // one height for the five tabs
    title(p, t('journal.title'));
    tabs(p, TABS(), at, open, page);
    const body = el(p, 'div');
    if (at === 0) {
      const begun = Object.keys(QUESTS).filter((id) => stageOf(g, id) !== UNSTARTED);
      const now = begun.filter((id) => !isDone(g, id)).sort((a, b) => Number(!!QUESTS[b].main) - Number(!!QUESTS[a].main));
      const done = begun.filter((id) => isDone(g, id));
      const part = parts(g).find((x) => x.state === 'now'); // the part of the journey this is (2026-11-28: the Journey tab has the whole of it)
      if (part) el(body, 'div', `${t('journey.part', { n: roman(part.n) })}  ·  ${partName(part.def.id).toUpperCase()}`, `color:${GOLD};font-size:11px;letter-spacing:3px;padding:0 14px 2px`);
      if (!now.length) el(body, 'div', mainLead(g)?.text ?? t('journal.nothing'), 'opacity:.65;line-height:1.5;padding:4px 14px');
      const followed = g.overworld?.tracked;
      for (const id of now) {
        const q = QUESTS[id];
        el(body, 'div', `${q.main ? '◆ ' : followed === id ? '◇ ' : ''}${story(q.title)}`, `color:${BONE};margin-top:8px;padding:0 14px`);
        const lead = q.main ? mainLead(g) : null; // the main line's own words, where it has more to say than the stage's note: how many seals have fallen and which horror is nearest the investigator's strength (2026-11-28), how a rite is kindled
        el(body, 'div', lead && lead.title === q.title ? lead.text : story(q.stages[stageOf(g, id)].note), 'opacity:.7;line-height:1.5;padding:0 14px;font-size:14px');
        if (canTrack(g, id)) {
          const trackBtn = actionButton(body, followed === id ? t('journal.following') : t('journal.follow'), followed === id ? t('journal.stop') : t('journal.pin'), () => (track(g, id), show(journalPage(g, back, show, 0))), followed === id ? t('journal.storyAgain') : t('journal.leadsHere'));
          trackBtn.style.margin = '6px 14px 4px';
          trackBtn.style.width = 'calc(100% - 28px)';
        }
      }
      if (done.length) {
        heading(body, t('journal.done', { n: done.length })).style.margin = '18px 14px 4px';
        for (const id of done) el(body, 'div', t('journal.doneLine', { title: story(QUESTS[id].title), done: story(QUESTS[id].done) }), 'opacity:.55;line-height:1.5;margin:4px 14px 0;font-size:13px');
      }
    } else if (at === 1) {
      journeyBody(body, g);
    } else if (at === 2) {
      const read = [...(g.overworld?.read ?? [])].filter((n) => DOCUMENTS[n]);
      el(body, 'div', t('journal.read', { n: read.length, of: Object.keys(DOCUMENTS).length }), 'opacity:.45;font-size:12px;letter-spacing:2px;padding:0 14px 6px');
      if (!read.length) el(body, 'div', t('journal.noDocs'), 'opacity:.6;padding:0 14px');
      for (const [kind, head] of [['tome', 'journal.tomes'], ['note', 'journal.notes']] as const) {
        const some = read.filter((n) => DOCUMENTS[n].kind === kind);
        if (!some.length) continue;
        heading(body, t(head, { n: some.length })).style.margin = '12px 14px 4px';
        for (const name of some) button(body, story(name), () => (documentSkin(DOCUMENTS[name]) === 'paper' ? showNote(name, t('keys.back')) : show(documentPage(name, () => show(page)))));
      }
    } else if (at === 3) {
      fieldGuideBody(body, g, show, page);
    } else {
      el(body, 'div', t('journal.beheld', { n: beheld(g).length, of: ENTITIES.length }), 'opacity:.45;font-size:12px;letter-spacing:2px;padding:0 14px 6px');
      button(body, t('journal.creatures'), () => show(bestiaryPage(g, () => show(page), show)), true, t('journal.creaturesNote'));
    }
    footer(p, '', back);
  };
  return page;
}
