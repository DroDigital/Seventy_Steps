/**
 * The leaf beside a list (Obsidian Veil; drawn anew on 2026-12-23): what the chosen line is about, shown and said. Its picture (leafArt.ts:
 * a thing turning in the light, a view of a realm, the investigator), its name, what the choice would change as bars with the figure before
 * and after, its gifts and its price as coloured figures, a note, and in red what it would cost beyond its price. It follows the focus and
 * the mouse; the picture stays while the lines are about the same thing.
 */

import { grouped, percentSign, story, t } from '../core/i18n';
import { PLAYER_MOVES } from '../data/moves';
import { GUN, LEVELS, REINFORCE, UPGRADES, type LevelId, type UpgradeId } from '../data/tuning';
import { WEAPONS, type WeaponId } from '../data/weapons';
import { edgeAt } from '../systems/arms';
import { asItBurns } from '../render/lanternLife';
import type { Game } from '../systems/components';
import { gunEdge } from '../systems/gun';
import { upgradeName } from '../systems/insight';
import { levelName, might, nameHurt } from '../systems/levels';
import { healthAt, mightAt, staminaAt } from '../systems/levelWorth';
import { boon } from '../systems/relicLoadout';
import { levelGain } from './levelGains';
import { BLOOD, GOLD, LEAF } from './hudKit';
import { keyed } from './keyCaps';
import { chips, type Chip } from './menuChips';
import { elderAstrolabeSvg, reducedMotion } from './menuFx';
import { item, showArt, type LeafArt } from './leafArt';
import { ACCENT, BAD, GOOD, box, el, fades, titled } from './menuParts';

export interface InspectBar {
  label: string;
  before: number;
  after: number;
  max: number;
  color: string;
  prefix?: string;
  suffix?: string;
}

export interface InspectSpec {
  kicker: string;
  title: string;
  subtitle?: string;
  /** What it is a leaf of, shown. */
  art?: LeafArt;
  bars?: readonly InspectBar[];
  /** Plain facts: each a name and what it is. */
  facts?: readonly (readonly [name: string, value: string])[];
  chips?: readonly Chip[];
  note?: string;
  /** What a page writes on its leaf itself, under the note (the steps of a quest, a letter's own words, a hint with its keys). */
  body?: (host: HTMLElement) => void;
  /** It is shown at its end, where its last lines are (else from its beginning). */
  atEnd?: boolean;
  /** A line of the tales, about the place. */
  quote?: string;
  warning?: string;
}

export const BAR_COLOR = {
  health: BLOOD,
  stamina: LEAF,
  might: GOLD,
  sanity: '#5f94b8',
  insight: ACCENT,
} as const;

const specs = new WeakMap<HTMLElement, InspectSpec>();

/** Associates a live preview spec with a menu row button. */
export function tagInspect(row: HTMLElement, spec: InspectSpec): void {
  specs.set(row, spec);
}

/** Preview spec for a Body attribute row (Vigour, Endurance, Might). */
export function bodyInspect(g: Game, id: LevelId, bought: number, full: boolean): InspectSpec {
  const [hb, sb] = [boon(g, 'health') * nameHurt(g), boon(g, 'stamina')];
  const [hp0, hp1] = [Math.round(healthAt(g.player.levels.vigour) * hb), Math.round(healthAt(g.player.levels.vigour + (id === 'vigour' && !full ? 1 : 0)) * hb)];
  const [st0, st1] = [Math.round(staminaAt(g.player.levels.endurance) * sb), Math.round(staminaAt(g.player.levels.endurance + (id === 'endurance' && !full ? 1 : 0)) * sb)];
  const [m0, m1] = [Math.round((mightAt(g.player.levels.might) - 1) * 100), Math.round((mightAt(g.player.levels.might + (id === 'might' && !full ? 1 : 0)) - 1) * 100)];
  return {
    kicker: t('sign.body'),
    title: levelName(id),
    subtitle: `${bought} / ${LEVELS[id].max}`,
    art: { kind: 'figure', weapon: g.player.weapon, burns: asItBurns(g) },
    bars: [
      { label: t('stat.health'), before: hp0, after: hp1, max: Math.round(healthAt(LEVELS.vigour.max) * hb), color: BAR_COLOR.health },
      { label: t('stat.stamina'), before: st0, after: st1, max: Math.round(staminaAt(LEVELS.endurance.max) * sb), color: BAR_COLOR.stamina },
      { label: t('stat.damage'), before: m0, after: m1, max: Math.round((mightAt(LEVELS.might.max) - 1) * 100), color: BAR_COLOR.might, prefix: '+', suffix: percentSign() },
    ],
    note: `${full ? t('sign.grown', { name: levelName(id) }) : levelGain(id, bought, hb, sb)}\n${t('sign.measure')}`, // (systems/measure.ts)
  };
}

/** Preview spec for a Mind upgrade row (Resolve, Draught), including Insight veil closure warning. */
export function mindInspect(g: Game, id: UpgradeId, level: number, full: boolean, can: boolean, gainText: string, warning?: string): InspectSpec {
  const u = UPGRADES[id];
  const [res0, res1] = [Math.round(level * (u.resist ?? 0) * 100), Math.round((level + (full ? 0 : 1)) * (u.resist ?? 0) * 100)];
  const [dos0, dos1] = [g.player.laudanum, g.player.laudanum + (full ? 0 : (u.doses ?? 0))];
  return {
    kicker: t('sign.mind'),
    title: upgradeName(id),
    subtitle: `${level} / ${u.max}`,
    art: id === 'draught' ? item('laudanum') : { kind: 'figure', weapon: g.player.weapon, burns: asItBurns(g) },
    bars: [
      id === 'resolve'
        ? { label: upgradeName(id), before: res0, after: res1, max: Math.round(u.max * (u.resist ?? 0.1) * 100), color: BAR_COLOR.sanity, suffix: percentSign() }
        : { label: upgradeName(id), before: dos0, after: dos1, max: Math.max(dos1, 6), color: BAR_COLOR.stamina },
      { label: titled(t('sign.insightLabel')), before: g.mind.insight, after: can ? g.mind.insight - u.cost : g.mind.insight, max: Math.max(g.mind.insight, u.cost, 12), color: BAR_COLOR.insight },
    ],
    note: full ? t('sign.grown', { name: upgradeName(id) }) : gainText,
    warning: warning || undefined,
  };
}

/** Preview spec for the Revolver row. */
export function gunInspect(g: Game, level: number, hasNext: boolean): InspectSpec {
  const shot = (n: number): number => Math.round(PLAYER_MOVES.shoot.shot.damage * might(g, g.player.id) * gunEdge(n));
  const whole = (n: number): number => GUN.reach.near + n * GUN.level.reach;
  return {
    kicker: t('arms.sidearm'),
    title: `${t('sign.revolver')} +${level}`,
    art: item('gun'),
    bars: [
      { label: t('arms.shot'), before: shot(level), after: hasNext ? shot(level + 1) : shot(level), max: shot(GUN.level.max), color: BAR_COLOR.might },
      { label: t('arms.reach'), before: whole(level), after: hasNext ? whole(level + 1) : whole(level), max: whole(GUN.level.max), color: BAR_COLOR.sanity, suffix: ' m' },
    ],
    note: hasNext ? t('sign.shot', { a: shot(level), b: shot(level + 1) }) : t('sign.gunFull'),
  };
}

/** Preview spec for a melee weapon reinforcement row: its level now, and at `to` (the next, or one some levels on) where there is one. */
export function weaponInspect(g: Game, id: WeaponId, level: number, hasNext: boolean, to = level + 1): InspectSpec {
  const w = WEAPONS[id];
  const light = (n: number): number => Math.round((w.moves.light1?.hit?.damage ?? 0) * might(g, g.player.id) * edgeAt(n));
  const heavy = (n: number): number => Math.round((w.moves.heavy1?.hit?.damage ?? 0) * might(g, g.player.id) * edgeAt(n));
  return {
    kicker: id === g.player.weapon ? t('arms.held') : t('arms.carried'),
    title: `${story(w.name)} +${level}`,
    art: item(id),
    bars: [
      { label: t('arms.light'), before: light(level), after: hasNext ? light(to) : light(level), max: light(REINFORCE.max), color: BAR_COLOR.might },
      { label: t('arms.heavy'), before: heavy(level), after: hasNext ? heavy(to) : heavy(level), max: heavy(REINFORCE.max), color: BAR_COLOR.health },
    ],
    note: story(w.note),
  };
}

const figure = (n: number): string => grouped(n, Number.isInteger(n) ? 0 : 1);

/** One figure a choice would change: its name, what it is and what it would be, and the two as a bar. */
function statLine(parent: HTMLElement, b: InspectBar): void {
  const row = el(parent, 'div');
  const head = box(row, 'line');
  el(head, 'span', b.label);
  const nums = el(head, 'span');
  const [pre, suf] = [b.prefix ?? '', b.suffix ?? ''];
  const delta = Math.round((b.after - b.before) * 10) / 10;
  if (delta === 0) el(nums, 'b', `${pre}${figure(b.before)}${suf}`);
  else {
    nums.append(`${pre}${figure(b.before)}${suf} → `);
    el(nums, 'b', `${pre}${figure(b.after)}${suf}`);
    el(nums, 'i', `  ${delta > 0 ? '+' : '−'}${figure(Math.abs(delta))}${suf}`, `color:${delta > 0 ? GOOD : BAD}`);
  }
  const track = box(row, 'stat-bar');
  const [before, after] = [b.before, b.after].map((n) => Math.max(0, Math.min(100, (n / (b.max || 1)) * 100))) as [number, number];
  if (delta > 0) el(track, 'i', '', `width:${after.toFixed(1)}%;background:${GOOD};opacity:.85`).dataset.gain = '';
  el(track, 'i', '', `width:${Math.min(before, after).toFixed(1)}%;background:${b.color}`);
  if (delta < 0) el(track, 'i', '', `left:${after.toFixed(1)}%;width:${(before - after).toFixed(1)}%;background:${BAD};opacity:.85`);
}

/** What a leaf says under (or beside) its picture. */
function leafWords(pane: HTMLElement, spec: InspectSpec): void {
  if (spec.kicker) box(pane, 'kicker', spec.kicker);
  if (spec.title) el(pane, 'h2', spec.title);
  if (spec.subtitle) box(pane, 'under', spec.subtitle);
  if (spec.chips?.length) chips(pane, spec.chips);
  if (spec.bars?.length) {
    const bars = box(pane, spec.bars.length === 2 ? 'stats two' : 'stats');
    for (const b of spec.bars) statLine(bars, b);
  }
  if (spec.facts?.length) {
    const facts = box(pane, 'facts');
    for (const [name, value] of spec.facts) {
      el(facts, 'span', name);
      el(facts, 'b', value);
    }
  }
  if (spec.note) keyed(box(pane, 'note'), spec.note); // (a note may name a key)
  spec.body?.(pane);
  if (spec.quote) box(pane, 'quote', spec.quote);
  if (spec.warning) box(pane, 'warn', spec.warning);
}

/**
 * The leaf at the right of a list, which follows the line chosen in `list`. `beside`: its picture stands at its left, the height of the page (a
 * person), not over its words. `ringed`: the Elder Sign's astrolabe turns behind its picture, which an offering kindles (skins/offering.ts).
 */
export function createInspector(parent: HTMLElement, list: HTMLElement, fallback: InspectSpec, beside = false, ringed = false): HTMLElement {
  if (ringed) box(parent, 'sanctuary-astrolabe').innerHTML = elderAstrolabeSvg();
  const pane = box(parent, `sanctuary-inspector${beside ? ' beside' : ''}`);
  const [art, says] = [box(pane, 'art'), box(pane, 'says')];
  const reads = beside ? says : pane; // what turns where the leaf is longer than it shows (menuKit's `readOn`)
  reads.dataset.reads = '';
  const more = fades(reads);
  let current: InspectSpec | null = null;
  const draw = (spec: InspectSpec): void => {
    if (spec === current) return;
    const first = current === null;
    current = spec;
    showArt(art, spec.art);
    says.replaceChildren();
    leafWords(says, spec);
    reads.scrollTop = spec.atEnd ? reads.scrollHeight : 0;
    more();
    if (!first && !reducedMotion() && typeof says.animate === 'function') says.animate([{ opacity: 0.35, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }], { duration: 170, easing: 'ease-out' });
  };
  const inspectFrom = (target: EventTarget | null): void => {
    const on = (target as HTMLElement | null)?.closest?.<HTMLElement>('button, label, [data-row]');
    if (on) draw(specs.get(on) ?? fallback);
  };
  list.addEventListener('focusin', (e) => inspectFrom(e.target));
  list.addEventListener('pointerover', (e) => inspectFrom(e.target));
  draw(fallback);
  return pane;
}
