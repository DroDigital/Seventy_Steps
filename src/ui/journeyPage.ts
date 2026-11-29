/**
 * The journal's Journey page (2026-11-28; asked: the game "lacks sufficient direction to function as a cohesive game"): the shape of
 * the whole, on one page. The journey's parts (data/journey.ts), those behind ticked, the one under way with what it asks, those
 * ahead named only; then the investigator's standing (Vigour and Might together) and the realms as they deepen, each with the
 * standing it asks and how that stands to the investigator now (systems/threat.ts): where to go next, and where not yet. A realm is listed
 * once it has been walked, or lies no more than a ring past the deepest walked (data/journey.ts `REALM_RING`), so the page opens
 * as the world does. Reading only: the arrows scroll it.
 */

import { story, t } from '../core/i18n';
import { PARTS, REALM_RING, type PartId } from '../data/journey';
import { REGIONS } from '../data/regions';
import type { Game } from '../systems/components';
import { parts } from '../systems/journey';
import { landGrade, realmDepth, standing, type Grade } from '../systems/threat';
import { BONE, GOLD } from './hudKit';
import { el, heading } from './menuKit';

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
/** A part's number as it is printed. */
export const roman = (n: number): string => ROMAN[n - 1] ?? String(n);

/** A part's name, and the line of what it asks, in the language chosen. */
export const partName = (id: string): string => t(`part.${id as PartId}`);
export const partLine = (id: string): string => t(`part.${id as PartId}.line`);

/** The colour a grade is written in: bone, old brass, rust (no anomaly hue: nothing here is wrong, only deep). */
export const GRADE_COLOUR: Readonly<Record<Grade, string>> = { within: BONE, hard: GOLD, beyond: '#b0483a' };

export interface RealmRow {
  id: string;
  depth: number;
  grade: Grade | null; // null: its seal is broken
  here: boolean;
}

/** The realms the page lists, shallowest first: those walked, and those no more than a ring past the deepest walked. */
export function realmRows(g: Game): RealmRow[] {
  const ow = g.overworld;
  if (!ow) return [];
  const seen = (id: string): boolean => ow.told.has(`seen:${id}`) || ow.region === id;
  const reach = Math.max(0, ...REGIONS.filter((r) => seen(r.id)).map((r) => REALM_RING[r.id] ?? 0)) + 1;
  const rows: RealmRow[] = [];
  for (const r of REGIONS) {
    const depth = realmDepth(r.id);
    if (depth === null || !(seen(r.id) || (REALM_RING[r.id] ?? Infinity) <= reach)) continue;
    rows.push({ id: r.id, depth, grade: landGrade(g, r.id), here: ow.region === r.id });
  }
  return rows.sort((a, b) => a.depth - b.depth);
}

/** The tab's body. */
export function journeyBody(body: HTMLElement, g: Game): void {
  const pad = 'padding:0 14px';
  heading(body, t('journey.parts')).style.margin = '0 14px 2px';
  const all = parts(g);
  for (const p of all) {
    const now = p.state === 'now';
    const row = el(body, 'div', '', `display:flex;gap:10px;align-items:baseline;margin-top:3px;font-size:14px;${pad};opacity:${now ? 1 : p.state === 'done' ? 0.55 : 0.4}`);
    el(row, 'span', roman(p.n), `flex:none;width:26px;text-align:right;font-size:12px;letter-spacing:1px;color:${now ? GOLD : BONE}`);
    el(row, 'span', partName(p.def.id), `flex:1;color:${BONE}`);
    el(row, 'span', p.state === 'done' ? '✓' : now ? '◆' : '', `flex:none;color:${GOLD};font-size:12px`);
    if (now) el(body, 'div', partLine(p.def.id), 'opacity:.75;line-height:1.45;font-size:13px;padding:1px 14px 2px 50px');
  }
  if (all.length === PARTS.length && all.every((p) => p.state === 'done')) el(body, 'div', t('journey.ended'), `opacity:.65;line-height:1.5;margin-top:6px;${pad}`);

  heading(body, t('journey.realms')).style.margin = '14px 14px 4px'; // (the parts above are kept short, so this heading shows above the fold and the page is seen to go on)
  el(body, 'div', t('journey.standing', { n: standing(g) }), `color:${GOLD};letter-spacing:2px;font-size:13px;${pad}`);
  el(body, 'div', t('journey.standingNote'), `opacity:.55;font-size:12px;line-height:1.45;${pad}`);
  for (const r of realmRows(g)) {
    const row = el(body, 'div', '', `display:flex;gap:10px;align-items:baseline;margin-top:5px;${pad};font-size:14px`);
    el(row, 'span', `${story(REGIONS.find((x) => x.id === r.id)!.name)}${r.here ? `  ·  ${t('journey.here')}` : ''}`, `flex:1;color:${BONE};opacity:${r.grade ? 1 : 0.55}`);
    const words = r.grade ? `${t('journey.asks', { n: r.depth })}  ·  ${t(`threat.${r.grade}`)}` : t('journey.sealBroken');
    el(row, 'span', words, `flex:none;text-align:right;font-size:12px;color:${r.grade ? GRADE_COLOUR[r.grade] : BONE};opacity:${r.grade ? 0.95 : 0.45}`);
  }
  el(body, 'div', t('journey.note'), `opacity:.45;font-size:12px;line-height:1.45;margin-top:12px;${pad}`);
}
