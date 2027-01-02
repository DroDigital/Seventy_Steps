/**
 * The list of what has been picked up from the slain (2026-12-28, docs/LOOT.md), at the right over the Insight and the Echoes: a line for
 * each thing, its mark in the colour it lay in, its name, how many, and what the pockets now hold of how many they can (or the Echoes or
 * the Insight it was worth). The newest stands lowest, next to the counts; one more of what is still up adds to its line. What there was
 * no room for says so, dimmer. A star-stone or a shard is told in the middle of the screen as well (ui/hud.ts). In local co-op it stands
 * over the companion's vitals (ui/coopHud.ts), and what went into the companion's own pocket bears its mark, "II", and its own count.
 * `addLine` and the rest above the DOM are pure (tests/lootFeed.test.ts).
 */
import { grouped, t } from '../core/i18n';
import type { LootId } from '../data/foeLoot';
import { LOOT_FEED, LOOT_HUES } from '../data/foeLootTuning';
import type { Game } from '../systems/components';
import { heldOf, lootName } from '../systems/foeLoot';
import { isCompanion } from '../systems/seats';
import { el, setStyle, setText } from './hudKit';
import { reducedMotion } from './menuFx';
import { createNoticeClock } from './noticeFade';
import { SIGNS, type SignName } from './signs';

export const LOOT_SIGN: Readonly<Record<LootId, SignName>> = {
  reagent: 'reagent', laudanum: 'laudanum', oil: 'oil', rounds: 'rounds', copper: 'salts', verdigris: 'salts', potash: 'salts',
  leech: 'oiled', aconite: 'oiled', phosphorus: 'oiled', rime: 'oiled', moontree: 'oiled',
  olibanum: 'lantern', petrol: 'lantern', sanctuary: 'lantern', river: 'lantern', ghazi: 'lantern', dothur: 'lantern',
  gold: 'coins', ruby: 'ruby', leaf: 'leaf', star_stone: 'stone', shard: 'shard',
};

/** A line of the list. */
export interface FeedLine {
  id: LootId;
  refused: boolean;
  n: number;
  worth: number;
  theirs?: boolean; // it went into the companion's own pocket (local co-op)
  at: number; // when it was last added to, milliseconds of the list's clock
}

/** Adds what was taken (or refused) to the list, on the line that already tells of it if one is still up; the oldest goes when there are too many. */
export function addLine(lines: FeedLine[], add: Omit<FeedLine, 'at'>, now: number): void {
  const i = lines.findIndex((l) => l.id === add.id && l.refused === add.refused && !l.theirs === !add.theirs);
  const had = i < 0 ? undefined : lines.splice(i, 1)[0];
  lines.push({ ...add, n: add.n + (had?.n ?? 0), worth: add.worth + (had?.worth ?? 0), at: now });
  while (lines.length > LOOT_FEED.most) lines.shift();
}

/** How strongly a line is written `ms` after it was last added to: 1, then fading to 0. */
export const lineAlpha = (ms: number): number => Math.min(1, Math.max(0, 1 - (ms - LOOT_FEED.hold) / LOOT_FEED.fade));

/** What stands after a line's name. */
export function lineTail(g: Game, l: FeedLine): string {
  if (l.refused) return t('loot.full');
  if (l.id === 'leaf') return t('loot.insight', { n: l.n });
  const held = heldOf(g, l.id, l.theirs ? g.coop?.seat.id : undefined);
  if (!held) return t('loot.echoes', { n: grouped(l.worth) });
  return held[1] ? t('loot.held', { n: held[0], most: held[1] }) : t('loot.carried', { n: held[0] });
}

/** A hue as the interface writes it: lighter, so that a small mark reads on the dark. */
const inked = (id: LootId): string => `rgb(${LOOT_HUES[id].map((v) => Math.round(255 * (0.3 + 0.7 * v))).join(',')})`;

/** Where its lowest line stands: over the counts, or over the companion's vitals. */
const bottomOf = (g: Game): number => (g.coop ? LOOT_FEED.bottom.companion : LOOT_FEED.bottom.alone);

export interface LootFeed {
  /** How far up the screen it reaches from the lower edge, in the interface's own pixels; 0 while no line is up. */
  readonly reach: number;
  /**
   * `held`: the list's clock stands, for it cannot be read now: something lies over it (the great words in a narrow picture: ui/hud.ts), or a screen or a cutscene is on. What was picked up as somebody began
   * to speak is still told when they have done.
   */
  update(page: number, held?: boolean): void;
  clear(): void;
}

/** The list, in `parent`; `poke` wakes the quiet walk's HUD (ui/calm.ts) so that a line is seen. */
export function createLootFeed(g: Game, parent: HTMLElement, poke: () => void): LootFeed {
  const part = (cls: string, into: HTMLElement, text = ''): HTMLDivElement => {
    const e = el('', text, into);
    e.className = cls;
    return e;
  };
  const box = part('loot', parent);
  const lines: FeedLine[] = [];
  let drawn = -Infinity; // the clock as it was last drawn
  let [counted, tall] = [0, 0]; // its lines as they last were, and how high they stood then
  const rows = Array.from({ length: LOOT_FEED.most }, () => {
    const row = part('row', box);
    return { row, whose: part('whose', row, t('coop.tag')), sign: part('sign', row), name: part('name', row), count: part('many', row), tail: part('tail', row), shown: '' };
  });
  const flag = (e: HTMLElement, name: string, on: boolean): void => {
    if ((e.dataset[name] === '1') !== on) e.dataset[name] = on ? '1' : '0';
  };
  const clock = createNoticeClock(performance.now());
  const tell = (add: Omit<FeedLine, 'at'>): void => {
    addLine(lines, add, clock.now);
    poke();
  };
  g.events.on('Looted', ({ item, n, worth, into }) => tell({ id: item, refused: false, n, worth, theirs: isCompanion(g, into) }));
  g.events.on('LootRefused', ({ item }) => tell({ id: item, refused: true, n: 0, worth: 0 }));
  return {
    get reach() {
      return counted ? tall + bottomOf(g) : 0;
    },
    update(page, held = false) {
      clock.set(page, held);
      const { now } = clock;
      while (lines.length && lineAlpha(now - lines[0].at) <= 0) lines.shift();
      setStyle(box, 'bottom', `${bottomOf(g)}px`);
      flag(box, 'on', lines.some((l) => lineAlpha(now - l.at) >= 1)); // (its dark goes as the last of them does)
      const first = rows.length - lines.length; // the newest is always the lowest row
      rows.forEach((r, i) => {
        const l = lines[i - first];
        setStyle(r.row, 'display', l ? 'flex' : 'none');
        if (!l) return void (r.shown = '');
        setStyle(r.row, 'opacity', lineAlpha(now - l.at).toFixed(2));
        setStyle(r.whose, 'display', l.theirs ? 'block' : 'none');
        setText(r.sign, SIGNS[LOOT_SIGN[l.id]]);
        setStyle(r.sign, 'color', l.refused ? '#a89c8a' : inked(l.id));
        flag(r.row, 'refused', l.refused);
        setText(r.name, lootName(g, l.id));
        setText(r.count, l.n > 1 ? `×${l.n}` : '');
        setStyle(r.count, 'display', l.n > 1 ? 'block' : 'none');
        setText(r.tail, lineTail(g, l));
        const key = `${l.id}${l.refused}${l.at}`;
        if (key === r.shown) return;
        r.shown = key;
        if (l.at < drawn || reducedMotion()) return; // (a line that only went up by one is not new: it stays as it stands)
        r.row.animate([{ transform: 'translateX(14px)', filter: 'brightness(1.9)' }, { transform: 'none', filter: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.8,.3,1)' });
        r.sign.animate([{ transform: 'scale(1.7)' }, { transform: 'scale(1)' }], { duration: 340, easing: 'cubic-bezier(.2,.8,.3,1)' });
      });
      drawn = now;
      if (lines.length !== counted) [counted, tall] = [lines.length, lines.length ? box.offsetHeight : 0]; // (the page is asked only when a line comes or goes)
    },
    clear: () => void (lines.length = 0),
  };
}
