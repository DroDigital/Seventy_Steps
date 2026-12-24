/**
 * Achievements as they are earned (playtest round 12; systems/achievements.ts): once a second the
 * dream is looked over, and what it has newly earned is kept with the records, said on the HUD and
 * passed to the desktop shell, which hands it to Steam (round 47: desktop/steam.js). The pause
 * menu's page lists them all in Obsidian Veil editorial styling with a chamfered progress bar.
 */

import { story, t } from '../core/i18n';
import { ACHIEVEMENT_IDS, ACHIEVEMENTS } from '../data/achievements';
import { newlyEarned } from '../systems/achievements';
import type { Game } from '../systems/components';
import { loadRecords, noteAchievements } from '../systems/records';
import type { SaveStore } from '../systems/save';
import { desktop } from './desktop';
import { GOLD } from './hudKit';
import { elderAstrolabeSvg } from './menuFx';
import { el, footer, title, type Page } from './menuKit';
import { ACCENT, BRIGHT, INK } from './menuParts';

export function watchAchievements(g: Game, store: SaveStore | null): void {
  let records = loadRecords(store);
  for (const id of records.achievements) void desktop?.achieve?.(id); // Steam is told again of what was earned before (round 47: one earned offline, or before the shell spoke to Steam); it ignores what it has
  setInterval(() => {
    const got = newlyEarned(g, new Set(records.achievements), records.endings.length);
    if (!got.length) return;
    records = noteAchievements(store, got);
    for (const id of got) {
      g.events.emit('Notice', { text: `✦ ${story(ACHIEVEMENTS[id].name).toUpperCase()}` });
      void desktop?.achieve?.(id);
    }
  }, 1000);
}

/** Every achievement, the earned ones marked. */
export function achievementsPage(store: SaveStore | null, back: () => void): Page {
  return {
    back,
    wide: 720,
    build(p) {
      const held = new Set(loadRecords(store).achievements);
      const earned = ACHIEVEMENT_IDS.filter((id) => held.has(id)).length;
      const pct = ACHIEVEMENT_IDS.length ? (100 * earned) / ACHIEVEMENT_IDS.length : 0;

      const astro = el(p, 'div');
      astro.className = 'sanctuary-astrolabe';
      astro.dataset.pin = '';
      astro.innerHTML = elderAstrolabeSvg(120);
      title(p, t('ach.title'));

      const prog = el(p, 'div', '', 'margin:-4px 20px 14px');
      prog.dataset.pin = '';
      const head = el(prog, 'div', '', 'display:flex;justify-content:space-between;align-items:baseline;font-size:11px;letter-spacing:2.2px;text-transform:uppercase;font-variant-numeric:lining-nums tabular-nums');
      el(head, 'span', `${earned} / ${ACHIEVEMENT_IDS.length}`, `color:${GOLD};-webkit-text-stroke:.16px currentColor`);
      el(head, 'span', `${Math.round(pct)}%`, `color:${ACCENT}`);
      const bar = el(prog, 'div');
      bar.className = 'stat-bar';
      el(bar, 'i', '', `width:${pct.toFixed(1)}%;background:linear-gradient(90deg,${ACCENT},${GOLD})`);

      for (const id of ACHIEVEMENT_IDS) {
        const a = ACHIEVEMENTS[id];
        const got = held.has(id);
        const row = el(p, 'div');
        row.className = 'ach-row';
        const line = el(row, 'div', '', 'display:flex;align-items:baseline;gap:10px');
        el(line, 'span', got ? '✦' : '◇', `font-size:11px;color:${got ? GOLD : `${INK}66`};${got ? `text-shadow:0 0 10px ${GOLD}88` : ''}`);
        el(line, 'span', story(a.name), `font-size:15.5px;letter-spacing:.4px;color:${got ? BRIGHT : `${INK}88`};${got ? '-webkit-text-stroke:.16px currentColor' : ''}`);
        el(row, 'div', story(a.note), `color:${got ? `${INK}cc` : `${INK}6e`};font-size:13px;line-height:1.48;margin:2px 0 0 21px`);
      }
      footer(p, '', back);
    },
  };
}
