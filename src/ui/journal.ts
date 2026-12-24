/**
 * The journal (playtest round 1, Obsidian Veil editorial layout): active quests, the Journey,
 * tomes & notes, Field Guide, and Bestiary presented in a wide, serene mist-veiled dossier.
 */

import { DOCUMENTS } from '../data/documents';
import { QUESTS } from '../data/quests';
import type { Game } from '../systems/components';
import { parts } from '../systems/journey';
import { mainLead } from '../systems/lead';
import { canTrack, isDone, stageOf, track, UNSTARTED } from '../systems/quests';
import { ENTITIES } from '../data/registry';
import { bestiaryPage, beheld } from './bestiaryPage';
import { documentPage, showDocument } from './dialogue';
import { fieldGuideBody } from './fieldGuide';
import { journeyBody, partName, roman } from './journeyPage';
import { keyLayout } from '../core/bindings';
import { story, t } from '../core/i18n';
import { GOLD } from './hudKit';
import { elderAstrolabeSvg } from './menuFx';
import { actionButton, button, el, footer, heading, tabs, title, type Page } from './menuKit';
import { ACCENT, BRIGHT, INK } from './menuParts';

const TABS = (): string[] => [t('journal.tab.quests'), t('journal.tab.journey'), t('journal.tab.docs'), t('journal.tab.guide'), t('journal.tab.bestiary')];

export function journalPage(g: Game, back: () => void, show: (p: Page) => void, at = 0): Page {
  const page: Page = { back, wide: 780, build() {}, get backKeys() { return [keyLayout.journal]; } }; // its own key closes it, as the map's does
  const open = (i: number): void => show(journalPage(g, back, show, i));
  page.build = (p) => {
    p.dataset.body = '360'; // generous uniform height across all five tabs
    const astro = el(p, 'div');
    astro.className = 'sanctuary-astrolabe';
    astro.dataset.pin = '';
    astro.innerHTML = elderAstrolabeSvg(120);
    title(p, t('journal.title'));
    tabs(p, TABS(), at, open, page);
    const body = el(p, 'div');
    if (at === 0) {
      const begun = Object.keys(QUESTS).filter((id) => stageOf(g, id) !== UNSTARTED);
      const now = begun.filter((id) => !isDone(g, id)).sort((a, b) => Number(!!QUESTS[b].main) - Number(!!QUESTS[a].main));
      const done = begun.filter((id) => isDone(g, id));
      const part = parts(g).find((x) => x.state === 'now');
      if (part) {
        el(body, 'div', `${t('journey.part', { n: roman(part.n) })}  ·  ${partName(part.def.id).toUpperCase()}`, `color:${GOLD};font-size:11px;letter-spacing:2.8px;padding:0 14px 4px;-webkit-text-stroke:.16px currentColor`);
        el(body, 'div', '', `height:1px;margin:2px 14px 12px;background:linear-gradient(90deg,${GOLD}66,transparent 65%)`);
      }
      if (!now.length) el(body, 'div', mainLead(g)?.text ?? t('journal.nothing'), `color:${INK}cc;line-height:1.55;padding:4px 14px;font-style:italic`);
      const followed = g.overworld?.tracked;
      for (const id of now) {
        const q = QUESTS[id];
        const card = el(body, 'div', '', `padding:10px 14px;border-bottom:1px solid;border-image:linear-gradient(90deg,transparent,${ACCENT}26 16%,${ACCENT}26 84%,transparent) 1`);
        el(card, 'div', `${q.main ? '◆ ' : followed === id ? '◇ ' : ''}${story(q.title)}`, `color:${BRIGHT};font-size:16px;letter-spacing:.6px;-webkit-text-stroke:.18px currentColor`);
        const lead = q.main ? mainLead(g) : null;
        el(card, 'div', lead && lead.title === q.title ? lead.text : story(q.stages[stageOf(g, id)].note), `color:${INK}d4;line-height:1.55;margin-top:4px;font-size:14px`);
        if (canTrack(g, id)) {
          const trackBtn = actionButton(card, followed === id ? t('journal.following') : t('journal.follow'), followed === id ? t('journal.stop') : t('journal.pin'), () => (track(g, id), show(journalPage(g, back, show, 0))), followed === id ? t('journal.storyAgain') : t('journal.leadsHere'));
          trackBtn.style.margin = '8px 0 0';
        }
      }
      if (done.length) {
        heading(body, t('journal.done', { n: done.length })).style.margin = '18px 14px 6px';
        for (const id of done) el(body, 'div', t('journal.doneLine', { title: story(QUESTS[id].title), done: story(QUESTS[id].done) }), `color:${INK}9c;line-height:1.5;margin:5px 14px 0;font-size:13px`);
      }
    } else if (at === 1) {
      journeyBody(body, g);
    } else if (at === 2) {
      const read = [...(g.overworld?.read ?? [])].filter((n) => DOCUMENTS[n]);
      el(body, 'div', t('journal.read', { n: read.length, of: Object.keys(DOCUMENTS).length }), `color:${ACCENT};font-size:11px;letter-spacing:2.2px;text-transform:uppercase;padding:0 14px 8px`);
      if (!read.length) el(body, 'div', t('journal.noDocs'), `color:${INK}9e;font-style:italic;padding:4px 14px`);
      for (const [kind, head] of [['tome', 'journal.tomes'], ['note', 'journal.notes']] as const) {
        const some = read.filter((n) => DOCUMENTS[n].kind === kind);
        if (!some.length) continue;
        heading(body, t(head, { n: some.length })).style.margin = '12px 14px 4px';
        for (const name of some) button(body, story(name), () => void (showDocument(name, t('keys.back')) || show(documentPage(name, () => show(page)))));
      }
    } else if (at === 3) {
      fieldGuideBody(body, g, show, page);
    } else {
      el(body, 'div', t('journal.beheld', { n: beheld(g).length, of: ENTITIES.length }), `color:${ACCENT};font-size:11px;letter-spacing:2.2px;text-transform:uppercase;padding:0 14px 8px`);
      actionButton(body, t('journal.creatures'), '›', () => show(bestiaryPage(g, () => show(page), show)), t('journal.creaturesNote'));
    }
    footer(p, '', back);
  };
  return page;
}
