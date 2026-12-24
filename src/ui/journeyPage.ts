/**
 * The journal's Journey page (2026-11-28; asked: the game "lacks sufficient direction to function as a cohesive game"): the shape of
 * the whole, on one page. The journey's parts (data/journey.ts), those behind ticked, the one under way with what it asks, those
 * ahead named only; then the investigator's standing (Vigour and Might together) and the realms as they deepen, each with the
 * standing it asks and how that stands to the investigator now (systems/threat.ts): where to go next, and where not yet. A realm is listed
 * once it has been walked, or lies no more than a ring past the deepest walked (data/journey.ts `REALM_RING`), so the page opens
 * as the world does. 2026-12-23: the parts are a stair, and beside the list stands a view of what is chosen (plates.ts): a realm not yet
 * walked, and a part not yet begun, show none.
 */

import { story, t } from '../core/i18n';
import { PARTS, REALM_RING, type PartId } from '../data/journey';
import { epigraphKey } from '../data/regionEpigraphs';
import { REGIONS } from '../data/regions';
import type { Game } from '../systems/components';
import { parts } from '../systems/journey';
import { landGrade, realmDepth, standing, type Grade } from '../systems/threat';
import { sign } from './leafArt';
import { resources } from './menuChips';
import { ACCENT, box, BRASS, button, columns, el, GOOD, heading, pictured } from './menuParts';
import { plateOf, regionPlate, viewIcon } from './plates';
import { createInspector, tagInspect, type InspectSpec } from './signInspector';
import { SIGNS } from './signs';

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
/** A part's number as it is printed. */
export const roman = (n: number): string => ROMAN[n - 1] ?? String(n);

/** A part's name, and the line of what it asks, in the language chosen. */
export const partName = (id: string): string => t(`part.${id as PartId}`);
export const partLine = (id: string): string => t(`part.${id as PartId}.line`);

/** The colour a grade is written in: a quiet green, old brass, rust (no anomaly hue: nothing here is wrong, only deep). */
export const GRADE_COLOUR: Readonly<Record<Grade, string>> = { within: GOOD, hard: BRASS, beyond: '#e0705c' };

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

const nameOf = (region: string): string => story(REGIONS.find((r) => r.id === region)?.name ?? region);

/** The tab: the parts as a stair going down, those behind lit, and the realms as they deepen; at the right the part or the realm chosen. */
export function journeyTab(p: HTMLElement, g: Game): void {
  const mine = standing(g);
  resources(p, [{ label: t('journey.yours'), value: mine, hot: true, mark: 'might' }]);
  const { split, list } = columns(p);
  const all = parts(g);
  let first: InspectSpec | undefined;

  heading(list, t('journey.parts'));
  const stair = box(list, 'stair');
  for (const x of all) {
    const [now, done] = [x.state === 'now', x.state === 'done'];
    const row = button(stair, partName(x.def.id), () => undefined);
    row.style.setProperty('--n', String(x.n - 1));
    row.classList.add(now ? 'now' : done ? 'done' : 'ahead');
    const n = document.createElement('span');
    n.className = 'mark';
    n.textContent = roman(x.n);
    pictured(row, n);
    if (done) box(row, 'held', SIGNS.laurel, 'span');
    const reached = now || done;
    const spec: InspectSpec = {
      kicker: t('journey.part', { n: roman(x.n) }),
      title: partName(x.def.id),
      art: reached ? { kind: 'plate', src: plateOf(x.def.view) } : sign('steps'),
      note: reached ? partLine(x.def.id) : t('journey.ahead'),
    };
    if (now) first = spec;
    tagInspect(row, spec);
  }
  if (all.length === PARTS.length && all.every((x) => x.state === 'done')) box(list, 'prose', t('journey.ended'));

  heading(list, t('journey.realms'));
  for (const r of realmRows(g)) {
    const walked = r.here || !!g.overworld?.told.has(`seen:${r.id}`);
    const row = button(list, nameOf(r.id), () => undefined, true, t('journey.note'));
    const says = box(row, 'sub', '', 'span');
    if (r.grade) {
      says.append(`${t('journey.asks', { n: r.depth })}  ·  `);
      el(says, 'i', t(`threat.${r.grade}`), `font-style:normal;color:${GRADE_COLOUR[r.grade]}`);
    } else says.textContent = t('journey.sealBroken');
    const unseen = document.createElement('i');
    unseen.className = 'icon view unseen';
    unseen.textContent = SIGNS.gate;
    pictured(row, walked ? viewIcon(regionPlate(r.id)) : unseen);
    row.classList.toggle('past', !r.grade);
    if (r.here) box(row, 'held on', t('journey.here'), 'span');
    const lines = epigraphKey(r.id);
    const spec: InspectSpec = {
      kicker: r.here ? t('journey.here') : walked ? '' : t('journey.unwalked'),
      title: nameOf(r.id),
      subtitle: r.grade ? undefined : t('journey.sealBroken'),
      art: walked ? { kind: 'plate', src: regionPlate(r.id) } : sign('gate'),
      bars: r.grade ? [
        { label: t('journey.its'), before: r.depth, after: r.depth, max: Math.max(r.depth, mine), color: GRADE_COLOUR[r.grade] },
        { label: t('journey.yours'), before: mine, after: mine, max: Math.max(r.depth, mine), color: ACCENT },
      ] : undefined,
      body: (host) => r.grade && el(host, 'div', t(`threat.${r.grade}`).replace(/^./u, (c) => c.toUpperCase()), `margin-top:12px;font-size:16px;color:${GRADE_COLOUR[r.grade]}`),
      quote: walked && lines ? t(lines) : undefined,
    };
    first ??= spec;
    tagInspect(row, spec);
  }
  if (first) createInspector(split, list, first);
}
