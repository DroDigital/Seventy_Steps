/**
 * Live Stat & Consequence Inspector for the Elder Sign Sanctuary (Obsidian Veil):
 * attaches rich before → after stat preview bars, relic effect chips, and Veil-passage warnings
 * to Sanctuary rows and updates the right-hand borderless column on hover or keyboard/pad focus.
 */

import { story, t } from '../core/i18n';
import { PLAYER_MOVES } from '../data/moves';
import { GUN, LEVELS, REINFORCE, UPGRADES, type LevelId, type UpgradeId } from '../data/tuning';
import { WEAPONS, type WeaponId } from '../data/weapons';
import { edgeAt } from '../systems/arms';
import type { Game } from '../systems/components';
import { gunEdge } from '../systems/gun';
import { upgradeName } from '../systems/insight';
import { levelName, might } from '../systems/levels';
import { healthAt, mightAt, staminaAt } from '../systems/levelWorth';
import { boon } from '../systems/relicLoadout';
import { levelGain } from './levelGains';
import { BLOOD, GOLD, LEAF } from './hudKit';
import { chips, type Chip } from './menuChips';
import { reducedMotion } from './menuFx';
import { ACCENT, BAD, BRIGHT, GOOD, INK, el } from './menuParts';

export interface InspectBar {
  label: string;
  before: number;
  after: number;
  max: number;
  color: string;
  suffix?: string;
}

export interface InspectSpec {
  kicker: string;
  title: string;
  subtitle?: string;
  bars?: readonly InspectBar[];
  chips?: readonly Chip[];
  note?: string;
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
  const [hb, sb] = [boon(g, 'health'), boon(g, 'stamina')];
  const [hp0, hp1] = [Math.round(healthAt(g.player.levels.vigour) * hb), Math.round(healthAt(g.player.levels.vigour + (id === 'vigour' && !full ? 1 : 0)) * hb)];
  const [st0, st1] = [Math.round(staminaAt(g.player.levels.endurance) * sb), Math.round(staminaAt(g.player.levels.endurance + (id === 'endurance' && !full ? 1 : 0)) * sb)];
  const [m0, m1] = [Math.round((mightAt(g.player.levels.might) - 1) * 100), Math.round((mightAt(g.player.levels.might + (id === 'might' && !full ? 1 : 0)) - 1) * 100)];
  return {
    kicker: t('sign.body'),
    title: `${levelName(id)}  ${bought}/${LEVELS[id].max}`,
    bars: [
      { label: levelName('vigour'), before: hp0, after: hp1, max: Math.round(healthAt(LEVELS.vigour.max) * hb), color: BAR_COLOR.health },
      { label: levelName('endurance'), before: st0, after: st1, max: Math.round(staminaAt(LEVELS.endurance.max) * sb), color: BAR_COLOR.stamina },
      { label: levelName('might'), before: m0, after: m1, max: Math.round((mightAt(LEVELS.might.max) - 1) * 100), color: BAR_COLOR.might, suffix: '%' },
    ],
    note: full ? t('sign.grown', { name: levelName(id) }) : levelGain(id, bought, hb, sb),
  };
}

/** Preview spec for a Mind upgrade row (Resolve, Draught), including Insight veil closure warning. */
export function mindInspect(g: Game, id: UpgradeId, level: number, full: boolean, can: boolean, gainText: string, warning?: string): InspectSpec {
  const u = UPGRADES[id];
  const [res0, res1] = [Math.round(level * (u.resist ?? 0) * 100), Math.round((level + (full ? 0 : 1)) * (u.resist ?? 0) * 100)];
  const [dos0, dos1] = [g.player.laudanum, g.player.laudanum + (full ? 0 : (u.doses ?? 0))];
  return {
    kicker: t('sign.mind'),
    title: `${upgradeName(id)}  ${level}/${u.max}`,
    bars: [
      id === 'resolve'
        ? { label: upgradeName(id), before: res0, after: res1, max: Math.round(u.max * (u.resist ?? 0.1) * 100), color: BAR_COLOR.sanity, suffix: '%' }
        : { label: upgradeName(id), before: dos0, after: dos1, max: Math.max(dos1, 6), color: BAR_COLOR.stamina },
      { label: t('sign.insightLabel'), before: g.mind.insight, after: can ? g.mind.insight - u.cost : g.mind.insight, max: Math.max(g.mind.insight, u.cost, 12), color: BAR_COLOR.insight },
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
    title: `${t('sign.revolver')}  +${level}`,
    bars: [
      { label: t('sign.revolver'), before: shot(level), after: hasNext ? shot(level + 1) : shot(level), max: shot(GUN.level.max), color: BAR_COLOR.might },
      { label: 'm', before: whole(level), after: hasNext ? whole(level + 1) : whole(level), max: whole(GUN.level.max), color: BAR_COLOR.sanity, suffix: ' m' },
    ],
    note: hasNext ? t('sign.shot', { a: shot(level), b: shot(level + 1) }) : t('sign.gunFull'),
  };
}

/** Preview spec for a melee weapon reinforcement row. */
export function weaponInspect(g: Game, id: WeaponId, level: number, hasNext: boolean): InspectSpec {
  const w = WEAPONS[id];
  const light = (n: number): number => Math.round((w.moves.light1?.hit?.damage ?? 0) * might(g, g.player.id) * edgeAt(n));
  const heavy = (n: number): number => Math.round((w.moves.heavy1?.hit?.damage ?? 0) * might(g, g.player.id) * edgeAt(n));
  return {
    kicker: t('sign.tab.weapons'),
    title: `${story(w.name)}  +${level}`,
    bars: [
      { label: 'Light', before: light(level), after: hasNext ? light(level + 1) : light(level), max: light(REINFORCE.max), color: BAR_COLOR.might },
      { label: 'Heavy', before: heavy(level), after: hasNext ? heavy(level + 1) : heavy(level), max: heavy(REINFORCE.max), color: BAR_COLOR.health },
    ],
    note: story(w.note),
  };
}

/** Creates the right-hand inspector host and wires focus/hover updates from `list`. */
export function createInspector(parent: HTMLElement, list: HTMLElement, fallback: InspectSpec): HTMLElement {
  const pane = el(parent, 'div');
  pane.className = 'sanctuary-inspector';
  let current: InspectSpec | null = null;

  const draw = (spec: InspectSpec): void => {
    if (spec === current) return;
    current = spec;
    pane.replaceChildren();
    el(pane, 'div', spec.kicker, `font-size:11px;font-weight:600;letter-spacing:2.4px;text-transform:uppercase;color:${ACCENT}`);
    el(pane, 'div', spec.title, `font-size:18px;font-weight:600;letter-spacing:.6px;color:${BRIGHT};margin-top:4px`);
    if (spec.subtitle) el(pane, 'div', spec.subtitle, `font-size:12.5px;font-weight:600;color:${GOLD};opacity:.9;margin-top:2px`);

    if (spec.bars?.length) {
      const barsBox = el(pane, 'div', '', 'margin-top:14px;display:flex;flex-direction:column;gap:11px');
      for (const b of spec.bars) {
        const row = el(barsBox, 'div');
        const head = el(row, 'div', '', 'display:flex;justify-content:space-between;align-items:baseline;font-size:11.5px;letter-spacing:.6px;font-variant-numeric:lining-nums tabular-nums');
        el(head, 'span', b.label, `color:${INK}c2;text-transform:uppercase;font-weight:600;letter-spacing:1.4px;font-size:10.5px`);
        const nums = el(head, 'span');
        const suf = b.suffix ?? '';
        const fmt = (n: number): string => (Number.isInteger(n) ? String(n) : n.toFixed(1));
        const delta = Math.round((b.after - b.before) * 10) / 10;
        el(nums, 'span', `${fmt(b.before)}${suf}`, `color:${INK}cc;font-weight:600`);
        if (delta !== 0) {
          el(nums, 'span', ' → ', 'opacity:.55');
          el(nums, 'span', `${fmt(b.after)}${suf}`, `color:${BRIGHT};font-weight:600`);
          el(nums, 'span', ` (${delta > 0 ? '+' : ''}${fmt(delta)}${suf})`, `color:${delta > 0 ? GOOD : BAD};font-weight:600`);
        }
        const track = el(row, 'div');
        track.className = 'stat-bar';
        const pBefore = Math.max(0, Math.min(100, (b.before / (b.max || 1)) * 100));
        const pAfter = Math.max(0, Math.min(100, (b.after / (b.max || 1)) * 100));
        if (delta > 0) {
          const gain = el(track, 'i', '', `width:${pAfter.toFixed(1)}%;background:${GOOD};opacity:.78`);
          gain.dataset.gain = '';
        }
        el(track, 'i', '', `width:${Math.min(pBefore, pAfter).toFixed(1)}%;background:${b.color}`);
        if (delta < 0) el(track, 'i', '', `left:${pAfter.toFixed(1)}%;width:${(pBefore - pAfter).toFixed(1)}%;background:${BAD};opacity:.85`);
      }
    }

    if (spec.chips?.length) chips(pane, spec.chips, 'margin-top:12px;gap:4px 12px');
    if (spec.note) el(pane, 'div', spec.note, `margin-top:14px;font-size:13px;font-style:italic;line-height:1.55;white-space:pre-line;color:${INK}c8`);
    if (spec.warning) el(pane, 'div', spec.warning, `margin-top:10px;padding-top:8px;border-top:1px solid ${BAD}44;font-size:12.5px;font-weight:600;line-height:1.48;color:${BAD}`);

    if (!reducedMotion() && typeof pane.animate === 'function') {
      pane.animate([{ opacity: 0.45, transform: 'translateY(3px)' }, { opacity: 1, transform: 'none' }], { duration: 160, easing: 'ease-out' });
    }
  };

  const inspectFrom = (target: EventTarget | null): void => {
    const btn = (target as HTMLElement | null)?.closest?.<HTMLElement>('button');
    draw((btn && specs.get(btn)) || fallback);
  };
  list.addEventListener('focusin', (e) => inspectFrom(e.target));
  list.addEventListener('pointerover', (e) => inspectFrom(e.target));
  draw(fallback);
  return pane;
}
