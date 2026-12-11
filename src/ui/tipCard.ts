/**
 * The first steps' card (round 102, ui/firstSteps.ts): at the lower left, a small head and a row for each control it teaches, the
 * button for the device in hand boxed as a key, the words beside it; a row done is ticked and dimmed. It comes in and goes with a fade.
 * Drawn only when what it says changes.
 */

import { deviceInUse } from '../core/device';
import { localeId, t } from '../core/i18n';
import type { Key } from '../data/lang';
import { glyph } from './glyphs';
import { BONE, el, GOLD, LEAF, setStyle } from './hudKit';
import { TIP_ROWS, type TipView } from './firstSteps';

/** 'the mouse', 'the left stick': a key's face begins with a capital. */
const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
/** Strips a leading article for compact mouse keycap labels ('the mouse' → 'Mouse'). */
const shortMouse = (s: string): string => cap(s.replace(/^(the|die|la|el)\s+/i, ''));

/** Shared architectural 1928 brass-rimmed obsidian keycap styling across tip card, interact prompt, and map hints. */
export const HUD_KEYCAP_CSS = `display:inline-flex;align-items:center;justify-content:center;gap:4px;min-width:24px;padding:2px 8px;border:1px solid rgba(236,233,226,.28);border-radius:4px;background:rgba(14,13,18,.86);box-shadow:inset 0 1px 0 rgba(255,255,255,.1),0 1px 2px rgba(0,0,0,.7);color:#ece9e2;font-size:12px;letter-spacing:.02em;text-align:center;line-height:1.35`;

function mouseIcon(): SVGSVGElement {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('width', '10');
  svg.setAttribute('height', '13');
  svg.setAttribute('viewBox', '0 0 10 13');
  svg.style.cssText = 'display:block;flex:none';
  const body = document.createElementNS(ns, 'rect');
  body.setAttribute('x', '1');
  body.setAttribute('y', '1');
  body.setAttribute('width', '8');
  body.setAttribute('height', '11');
  body.setAttribute('rx', '4');
  body.setAttribute('fill', 'none');
  body.setAttribute('stroke', BONE);
  body.setAttribute('stroke-width', '1.1');
  const wheel = document.createElementNS(ns, 'line');
  wheel.setAttribute('x1', '5');
  wheel.setAttribute('y1', '3');
  wheel.setAttribute('x2', '5');
  wheel.setAttribute('y2', '5.8');
  wheel.setAttribute('stroke', GOLD);
  wheel.setAttribute('stroke-width', '1.25');
  wheel.setAttribute('stroke-linecap', 'round');
  svg.append(body, wheel);
  return svg;
}

/** What the card shows, as one string: the card, its ticks, the buttons in hand and the language (a change of any redraws it). */
export const cardKey = (view: TipView | null): string =>
  view ? `${localeId()}|${view.id}|${view.rows.join()}|${TIP_ROWS[view.id].map((row) => glyph(row.act)).join()}` : '';

export interface TipCard {
  show(view: TipView | null): void;
}

export function createTipCard(parent: HTMLElement): TipCard {
  const card = el('position:absolute;left:16px;bottom:48px;min-width:192px;max-width:320px;padding:4px 0 4px 12px;opacity:0;transform:translateY(6px);transition:opacity 240ms cubic-bezier(0.22,1,0.36,1),transform 240ms cubic-bezier(0.22,1,0.36,1)', '', parent);
  el(`position:absolute;left:0;top:4px;bottom:4px;width:1px;background:linear-gradient(180deg,transparent,${GOLD}88 24%,${GOLD}88 76%,transparent)`, '', card);
  card.setAttribute('role', 'status');
  card.setAttribute('aria-live', 'polite');
  const head = el(`font-size:12px;letter-spacing:.04em;color:${GOLD};margin-bottom:8px`, '', card);
  const list = el('', '', card);
  let drawn = '';
  return {
    show(view) {
      const key = cardKey(view);
      setStyle(card, 'opacity', view ? '1' : '0');
      card.style.transform = view ? 'none' : 'translateY(6px)';
      if (!view || key === drawn) return;
      drawn = key;
      head.textContent = t(`tip.head.${view.id}` as Key);
      list.textContent = '';
      TIP_ROWS[view.id].forEach((row, i) => {
        const done = view.rows[i];
        const line = el(`display:flex;align-items:center;gap:8px;margin-top:4px;opacity:${done ? '.5' : '1'};transition:opacity 180ms cubic-bezier(0.22,1,0.36,1)`, '', list);
        const capEl = el(`flex:none;${HUD_KEYCAP_CSS}`, '', line);
        if (row.act === 'look' && deviceInUse() !== 'pad') {
          capEl.append(mouseIcon(), document.createTextNode(shortMouse(glyph(row.act))));
        } else {
          capEl.textContent = cap(glyph(row.act));
        }
        el('font-size:13px;color:#e4dcc8', t(row.label), line);
        if (done) el(`color:${LEAF};font-size:13px`, '✓', line);
      });
    },
  };
}
