/**
 * The first steps' card (round 102, ui/firstSteps.ts): at the lower left, a small head and a row for each control it teaches, the
 * key or button for the device in hand, drawn as the menus draw it, and the words beside it; a row done is ticked and dimmed. It comes in and
 * goes with a fade. Drawn only when what it says changes.
 */

import { deviceInUse } from '../core/device';
import { localeId, t } from '../core/i18n';
import type { Key } from '../data/lang';
import { TIP_ROWS, type TipView } from './firstSteps';
import { glyph } from './glyphs';
import { BRASS, INK } from './hudCss';
import { el } from './hudKit';
import { reducedMotion } from './menuFx';
import { box } from './menuParts';

/** 'the mouse', 'the left stick': a key's face begins with a capital. */
const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
/** Strips a leading article for compact mouse keycap labels ('the mouse' → 'Mouse'). */
export const shortMouse = (s: string): string => cap(s.replace(/^(the|die|la|el)\s+/i, ''));

const MOUSE = `<svg width="11" height="15" viewBox="0 0 11 15" fill="none" aria-hidden="true"><rect x="1" y="1" width="9" height="13" rx="4.5" stroke="${INK}" stroke-width="1.3"/><path d="M5.5 3.6v3" stroke="${BRASS}" stroke-width="1.5" stroke-linecap="round"/></svg>`;

/** What the card shows, as one string: the card, its ticks, the buttons in hand and the language (a change of any redraws it). */
export const cardKey = (view: TipView | null): string =>
  view ? `${localeId()}|${view.id}|${view.rows.join()}|${TIP_ROWS[view.id].map((row) => glyph(row.act)).join()}` : '';

export interface TipCard {
  show(view: TipView | null): void;
}

export function createTipCard(parent: HTMLElement): TipCard {
  const card = el('', '', parent);
  card.className = 'card';
  card.setAttribute('role', 'status');
  card.setAttribute('aria-live', 'polite');
  const head = box(card, 'head');
  const list = box(card, 'steps');
  let drawn = '';
  let was: TipView | null = null;
  return {
    show(view) {
      const on = view ? '1' : '0';
      if (card.dataset.on !== on) card.dataset.on = on;
      const key = cardKey(view);
      if (!view || key === drawn) return;
      drawn = key;
      const pad = deviceInUse() === 'pad';
      head.textContent = t(`tip.head.${view.id}` as Key);
      list.textContent = '';
      TIP_ROWS[view.id].forEach((row, i) => {
        const done = view.rows[i];
        const line = box(list, 'step');
        line.dataset.done = done ? '1' : '0';
        const mouse = row.act === 'look' && !pad;
        const face = box(line, pad ? 'pad' : '', mouse ? shortMouse(glyph(row.act)) : cap(glyph(row.act)), 'kbd');
        if (mouse) face.insertAdjacentHTML('afterbegin', MOUSE);
        box(line, 'words', t(row.label));
        if (!done) return;
        const tick = box(line, 'tick', '✓');
        if (was?.id === view.id && !was.rows[i] && !reducedMotion()) tick.animate?.([{ transform: 'scale(2)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300, easing: 'cubic-bezier(.16,.84,.3,1)' });
      });
      was = { ...view, rows: [...view.rows] };
    },
  };
}
