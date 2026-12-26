/**
 * The ending card (spec §5, Phase 5): when one of the three endings is chosen, its title and closing
 * words fill the screen, and the ending is remembered beyond the save (records.ts). Round 12: then
 * what became of the people met (data/epilogues.ts), the credits rolling, and the dream's numbers
 * (systems/tally.ts), with the choice: walk on in the world, or begin anew — asked first, then a new
 * game with its opening, as the title's New game, or a new journey carrying the investigator's
 * strength (NG+, systems/cycles.ts). Round 17: the title's theme sounds again under it, and its
 * words come out of the dark one after another. Round 20: the ending's cutscene plays first
 * (main.ts opens the card once it is done). 2026-12-23: the people stand beside what became of them, and the last page is the run's numbers
 * at the left and what comes next at the right.
 */

import { ENDINGS, type EndingId } from '../data/endings';
import { grouped, story, t as tr } from '../core/i18n';
import { fateOf } from '../data/epilogues';
import { NPCS } from '../data/npcs';
import { QUESTS } from '../data/quests';
import { REGIONS } from '../data/regions';
import { NEW_GAME_PLUS } from '../data/tuning';
import type { Game } from '../systems/components';
import { carryOf } from '../systems/cycles';
import { levelsBought } from '../systems/levels';
import { isDone } from '../systems/quests';
import { clearCarry, noteEnding, storeCarry, type Records } from '../systems/records';
import type { SaveStore } from '../systems/save';
import { runCard, savePng } from './keepsake';
import { bossesSlain, playTime } from '../systems/tally';
import { placesOf } from '../world/namedPlaces';
import type { Music } from '../render/audio/music';
import { creditsPage } from './credits';
import { ENDING_SIGNS } from './endingSigns';
import { personIcon } from './leafArt';
import { button, createScreen, heading, type Page } from './menuKit';
import { box, fades, title } from './menuParts';
import { SIGNS } from './signs';

/** Set before a reload: the page opens straight into a new game with its opening (main.ts). */
export const NEW_GAME_FLAG = 'lovecraft-souls-like/new-game';

export interface EndingCard {
  readonly open: boolean;
  /** Opens the card for an ending (main.ts: once its cutscene, render/cinema.ts, and its film, ui/filmPlayer.ts, are over); `filmed`: its words have been heard to the end there. */
  show(id: string, filmed?: boolean): void;
}

/** Leaves this dream only if the reload flag can be kept; false leaves the current journey open. */
export function beginAnew(): boolean {
  try {
    sessionStorage.setItem(NEW_GAME_FLAG, '1');
    if (sessionStorage.getItem(NEW_GAME_FLAG) !== '1') throw new Error('New game flag was not saved');
    location.href = location.pathname;
    return true;
  } catch {
    try { sessionStorage.removeItem(NEW_GAME_FLAG); } catch { /* Storage is unavailable. */ }
    return false;
  }
}

/** Brings `nodes` out of the dark one after another. */
function staged(nodes: Element[], first = 300, gap = 1100): void {
  nodes.forEach((n, i) => n.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 1600, delay: first + i * gap, easing: 'ease-out', fill: 'backwards' }));
}

/** The people met, each with what became of them under this ending. */
function fates(g: Game, id: EndingId): { who: string; line: string }[] {
  const met = g.overworld?.met ?? new Set<string>();
  return NPCS.filter((n) => met.has(n.id)).flatMap((n) => {
    const quest = n.topics.find((t) => t.starts)?.starts;
    const line = fateOf(n.id, id, !quest || !QUESTS[quest] || isDone(g, quest));
    return line ? [{ who: n.id, line: story(line) }] : [];
  });
}

/** The dream's numbers, a line each. */
function numbers(g: Game, records: Records): [string, string][] {
  const t = g.overworld!.tally;
  const [slain, of] = bossesSlain(g);
  return [
    [tr('end.journey'), String(g.player.cycle + 1)],
    [tr('end.time'), playTime(t.frames)],
    [tr('end.level'), String(levelsBought(g) + 1)],
    [tr('end.horrors'), tr('end.of', { n: slain, of })],
    [tr('end.kills'), grouped(t.kills)],
    [tr('end.deaths'), grouped(t.deaths)],
    [tr('end.echoes'), grouped(t.echoes)],
    [tr('end.places'), tr('end.of', { n: g.overworld!.places.size, of: REGIONS.reduce((n, r) => n + placesOf(r.id).length, 0) })], // round 18
    [tr('end.endings'), tr('end.of', { n: records.endings.length, of: 3 })],
  ];
}

/** `theme` sounds the title's theme (main.ts), from the ending until the investigator walks on. */
export function createEndingCard(g: Game, store: SaveStore | null, theme?: () => Music): EndingCard {
  const screen = createScreen(4, '#000', 'left:50%;top:50%;width:min(1000px,90%);max-height:90%;overflow:hidden auto;box-sizing:border-box;padding:14px;transform:translate(-50%,-50%)');
  let music: Music | undefined;
  let noted: Records | null = null; // the ending is remembered when it is chosen, not when the card opens (round 55: a quit during the scene lost it)
  g.events.on('Ending', ({ id }) => {
    if (ENDINGS[id as EndingId]) noted = noteEnding(store, id as EndingId);
  });
  const walkOn = (): void => {
    screen.close();
    music?.fadeOut(4);
    music = undefined;
  };
  const show = (id: string, filmed = false): void => {
    const e = ENDINGS[id as EndingId];
    if (!e || !g.overworld) return;
    music ??= theme?.();
    const records = noted ?? noteEnding(store, id as EndingId);
    const told = fates(g, id as EndingId);
    const sign = SIGNS[ENDING_SIGNS[id as EndingId] ?? 'elder'];
    const goOn = (p: HTMLElement, next: Page): void => {
      const list = box(p, 'pause go-on');
      button(list, tr('end.goOn'), () => screen.show(next));
    };
    const card: Page = {
      build(page) {
        const emblem = box(page, 'emblem', sign);
        const name = title(page, story(e.title), { centre: true, plain: true });
        const lines = box(page, 'closing');
        for (const line of e.lines) box(lines, '', story(line));
        goOn(page, told.length ? after : credits);
        staged([emblem, name, ...lines.children, page.lastElementChild!], 600, filmed ? 320 : 1500); // (its words have just been said over the film: they stand here to be read again)
      },
    };
    const after: Page = {
      back: () => screen.show(card),
      build(page) {
        const name = title(page, tr('end.afterwards'), { centre: true });
        const body = box(page, 'scroll'); // (with large text they are more than the screen holds: they turn under the heading, and the way on stays in sight)
        const all = box(body, 'fates');
        fades(body);
        const rows = told.map(({ who, line }) => {
          const row = box(all, 'fate');
          row.append(personIcon(who));
          box(row, '', line);
          return row;
        });
        goOn(page, credits);
        staged([name, ...rows, page.lastElementChild!], 200, 700);
      },
    };
    const credits = creditsPage(() => screen.show(end), tr('end.goOn'));
    const nextJourney = Math.min(g.player.cycle + 1, NEW_GAME_PLUS.most) + 1;
    const capped = g.player.cycle >= NEW_GAME_PLUS.most;
    const choice = (parent: HTMLElement, label: string, detail: string, next: Page, prominent = false): void => {
      const b = button(parent, label, () => screen.show(next));
      box(b, 'sub', detail, 'span');
      if (prominent) b.className = 'primary';
    };
    /** Every outcome is confirmed on its own page; returning or cancelling does not take the action. */
    const confirmation = (name: string, details: readonly string[], label: string, act: () => string | void): Page => {
      let error = '';
      const page: Page = {
        back: () => screen.show(end),
        build(panel) {
          title(panel, name, { centre: true });
          const said = box(panel, 'asked');
          for (const line of details) box(said, 'prose mid', line);
          if (error) box(said, 'prose mid warn', error);
          const buttons = box(panel, 'pause');
          button(buttons, tr('end.cancel'), () => screen.show(end));
          button(buttons, label, () => {
            const problem = act();
            if (problem) { error = problem; screen.show(page); }
          });
        },
      };
      return page;
    };
    const storageError = tr('end.storage');
    const saveCard = confirmation(tr('end.saveTitle'), [tr('end.saveLine')], tr('end.saveButton'), () => {
      savePng(runCard(story(e.title), numbers(g, records), sign), `dream-${g.player.cycle + 1}-${e.title.toLowerCase().replace(/\W+/g, '-')}`);
      screen.show(end);
    });
    const continueJourney = confirmation(tr('end.continueTitle'), [tr('end.continueLine')], tr('end.continueButton'), walkOn);
    const newGamePlus = confirmation(tr('end.plusTitle'), [
      `${capped ? tr('end.plusMax') : tr('end.plusBegin', { n: nextJourney })} ${tr('end.plusCarry')}`,
      tr('end.plusScale'),
      tr('end.plusReset'),
    ], tr('end.plusButton'), () => {
      if (!storeCarry(store, carryOf(g))) return storageError;
      if (beginAnew()) return;
      clearCarry(store);
      return storageError;
    });
    const freshStart = confirmation(tr('end.freshTitle'), [tr('end.freshLine'), tr('end.freshCleared')], tr('end.freshButton'), () => {
      if (!clearCarry(store) || !beginAnew()) return storageError;
    });
    const end: Page = {
      build(page) {
        title(page, story(e.title), { kicker: tr('end.afterwards') });
        const two = box(page, 'reckoning');
        const run = box(two, 'run');
        box(run, 'emblem', sign);
        const table = box(run, 'facts');
        for (const [k, v] of numbers(g, records)) (box(table, '', k, 'span'), box(table, '', v, 'b'));
        const next = box(two, 'next');
        heading(next, tr('end.whatNext'));
        choice(next, tr('end.plusChoice', { n: nextJourney }), tr('end.plusChoiceNote'), newGamePlus, true);
        choice(next, tr('end.continueChoice'), tr('end.continueChoiceNote'), continueJourney);
        choice(next, tr('end.freshChoice'), tr('end.freshChoiceNote'), freshStart);
        choice(next, tr('end.saveChoice'), tr('end.saveChoiceNote'), saveCard);
      },
    };
    screen.show(card);
  };
  return {
    show,
    get open() {
      return screen.open;
    },
  };
}
