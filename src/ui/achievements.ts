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
import { el, footer, title, type Page } from './menuKit';
import { ACCENT, BRIGHT, INK, MUTED } from './menuParts';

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

      title(p, t('ach.title'));

      const prog = el(p, 'div', '', 'margin:0 16px 16px');
      prog.dataset.pin = '';
      const head = el(prog, 'div', '', 'display:flex;justify-content:space-between;align-items:baseline;font-size:12px;letter-spacing:.03em;font-variant-numeric:lining-nums tabular-nums');
      el(head, 'span', `${earned} / ${ACHIEVEMENT_IDS.length}`, `color:${BRIGHT}`);
      el(head, 'span', `${Math.round(pct)}%`, `color:${MUTED}`);
      const bar = el(prog, 'div');
      bar.className = 'stat-bar';
      el(bar, 'i', '', `width:${pct.toFixed(1)}%;background:${ACCENT}`);

      for (const id of ACHIEVEMENT_IDS) {
        const a = ACHIEVEMENTS[id];
        const got = held.has(id);
        const row = el(p, 'div');
        row.className = 'ach-row';
        const line = el(row, 'div', '', 'display:flex;align-items:baseline;gap:8px');
        el(line, 'span', got ? '◆' : '◇', `font-size:11px;color:${got ? GOLD : MUTED}`);
        el(line, 'span', story(a.name), `font-size:15px;letter-spacing:.01em;color:${got ? BRIGHT : MUTED}`);
        el(row, 'div', story(a.note), `color:${got ? INK : MUTED};font-size:13px;line-height:1.48;margin:4px 0 0 20px`);
      }
      footer(p, '', back);
    },
  };
}
