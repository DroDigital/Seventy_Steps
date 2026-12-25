/**
 * What a choice says beside its name, made quick to read (round 52): its effects as coloured figures (green for what favours the
 * investigator, red for what costs them), its price at the row's right (bright if it can be met, red if not, "MAX" once there is no more to
 * buy), how far it has come as a thin line under its name, and the purse at the head of the page: what is carried (Echoes, insight,
 * star-stones), each with its own sign, and the one the open tab spends lit. The Elder Sign's tabs, the relics, the arms and the merchant's
 * wares all say their numbers this way.
 */

import { grouped } from '../core/i18n';
import { animateCount } from './menuFx';
import { box, el, titled } from './menuParts';
import { SIGNS, type SignName } from './signs';

export interface Chip {
  text: string;
  tone?: 'good' | 'bad' | 'dim';
}

/** A figure stays with the word before it, and with its unit. */
const held = (text: string): string => text.replace(/ (?=[+−×]?\d)/g, '\u00A0').replace(/(\d) (?=[ms]\b)/g, '$1\u00A0');

/** A row of figures under a choice's name (or, with `style`, on a line of its own). */
export function chips(parent: HTMLElement, list: readonly Chip[], style = ''): void {
  if (!list.length) return;
  const row = el(parent.querySelector<HTMLElement>(':scope > .words') ?? parent, 'span', '', style);
  row.className = 'chips';
  for (const c of list) el(row, 'span', held(c.text)).className = c.tone ?? '';
}

/** The price at the right of a choice: `ok` can be paid, `no` cannot, `max` there is nothing more to buy. */
export function price(b: HTMLElement, text: string, state: 'ok' | 'no' | 'max' = 'ok'): void {
  b.classList.add('priced');
  el(b, 'span', text).className = `cost ${state === 'ok' ? '' : state}`;
}

/** What stands beside a choice's name, smaller. In a narrow row a long name keeps its line, and this goes under it. */
export function beside(b: HTMLElement, text = ''): HTMLElement {
  box(b, 'gap', ' ', 'span');
  return box(b, 'of', text, 'span');
}

/** How many of how many, after a choice's name: the first of them bright. */
export function count(b: HTMLElement, have: number | string, of?: number | string): void {
  const span = beside(b);
  el(span, 'b', String(have));
  if (of !== undefined) span.append(` / ${of}`);
}

/** How far something has come, as a thin line under a choice's words (`share` 0..1). */
export function meter(b: HTMLElement, share: number): void {
  const line = box(b.querySelector<HTMLElement>(':scope > .words') ?? b, 'meter', '', 'span');
  el(line, 'i', '', `width:${(Math.max(0, Math.min(1, share)) * 100).toFixed(1)}%`);
}

export interface Resource {
  label: string;
  value: number | string;
  /** The tab open spends it: its figure is lit. */
  hot?: boolean;
  /** Its own sign, before the figure. */
  mark?: SignName;
}

const lastValues = new WeakMap<HTMLElement, Map<string, number>>();

/** The purse: what is carried, at the right of the page's head (or on a line of its own under a head that stands on the middle). `lead` stands before it. */
export function resources(panel: HTMLElement, list: readonly Resource[], lead = ''): HTMLElement {
  const prev = lastValues.get(panel) ?? new Map<string, number>();
  lastValues.set(panel, prev);
  const crown = panel.querySelector<HTMLElement>(':scope > .crown:not(.centre)');
  const row = box(crown ?? panel, crown ? 'purse' : 'purse alone');
  if (!crown) row.dataset.pin = '';
  if (lead) box(box(row, '', '', 'span'), 'what', lead, 'span');
  for (const r of list) {
    const one = box(row, r.hot ? 'hot' : '', '', 'span');
    if (r.mark) box(one, 'mark', SIGNS[r.mark], 'i');
    const val = el(one, 'b', typeof r.value === 'number' ? grouped(r.value) : r.value);
    box(one, 'what', titled(r.label.replace(/^[^\p{L}]+/u, '')), 'span');
    if (typeof r.value === 'number') {
      const prior = prev.get(r.label);
      if (prior !== undefined && prior !== r.value) animateCount(val, prior, r.value, 420, grouped);
      prev.set(r.label, r.value);
    }
  }
  return row;
}
