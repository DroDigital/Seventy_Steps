/**
 * The lantern's row on the HUD (2026-12-28; docs/LANTERN.md): under the flasks to be thrown, its own small glass font in brass, in which the oil
 * that burns stands in its colour and runs down, a flame at the wick's end of it; then the oil's name as it is known, and what would be poured next
 * and how many of it there are. While plain oil burns and nothing else is carried there is nothing to say, and no row. Under the hood the font is dark.
 */
import { LANTERN_OILS } from '../data/lanternOils';
import { t } from '../core/i18n';
import type { Game } from '../systems/components';
import { lanternLit, lanternOf, strengthOf } from '../systems/lanternLight';
import { carriesLanternOil, lanternOilColour, lanternOilName, lanternShare } from '../systems/lanternOil';
import { BONE, el, GOLD, setStyle, setText } from './hudKit';

const FONT = { wide: 58, high: 10 }; // pixels
const PLAIN = '#e0a04c'; // lamp oil in the glass
const FEW = 8; // seconds left at which it is seen to fail

const CSS = `
.l-font{position:relative;flex:none;width:${FONT.wide}px;height:${FONT.high}px;box-sizing:border-box;padding:1px;border-radius:2px 5px 5px 2px;background:linear-gradient(180deg,#d8c38d 0%,${GOLD} 44%,#584828 100%);box-shadow:0 0 0 1px rgba(0,0,0,.82)}
.l-glass{position:relative;height:100%;overflow:hidden;border-radius:1px 4px 4px 1px;background:linear-gradient(180deg,#05040a 0%,#0c0a14 54%,#040308 100%);box-shadow:inset 0 1px 2px #000}
.l-oil{position:absolute;left:0;top:0;bottom:0;transition:width .3s linear}
.l-oil::before{content:'';position:absolute;inset:0;background:linear-gradient(180deg,rgba(255,252,240,.5) 0%,rgba(255,250,236,.1) 34%,rgba(0,0,0,.12) 60%,rgba(0,0,0,.5) 100%)}
.l-oil::after{content:'';position:absolute;right:0;top:0;bottom:0;width:2px;background:rgba(255,250,236,.8)}
.l-flame{position:absolute;left:-3.5px;top:-5px;width:7px;height:10px;border-radius:50% 50% 46% 46%/68% 68% 32% 32%;transform-origin:50% 92%;animation:l-burn 1.1s ease-in-out infinite}
.l-row[data-lit='0'] .l-flame{display:none}
.l-row[data-lit='0'] .l-oil{filter:saturate(.5) brightness(.45)}
.l-row[data-few='1'] .l-oil,.l-row[data-few='1'] .l-flame{animation:l-fail .5s ease-in-out infinite}
@keyframes l-burn{0%,100%{transform:scale(1,1) skewX(0)}22%{transform:scale(.9,1.14) skewX(3deg)}47%{transform:scale(1.06,.92) skewX(-2deg)}71%{transform:scale(.94,1.08) skewX(-4deg)}}
@keyframes l-fail{0%,100%{opacity:1}50%{opacity:.38}}
@media (prefers-reduced-motion:reduce){.l-flame,.l-oil{animation:none!important}}`;

let styled = false;
function dress(): void {
  if (styled || typeof document === 'undefined') return;
  styled = true;
  const s = document.createElement('style');
  s.id = 'lantern-row-css';
  s.textContent = CSS;
  document.head.append(s);
}

/** What the row says: what burns, what would be poured next, and what else is to be known. Pure. */
export interface LanternSays {
  shown: boolean; // there is something to say without its being asked for
  lit: boolean;
  share: number; // of the font that is full
  colour: string; // the oil's in the glass
  name: string; // what burns, or, while plain oil does, what would be poured
  ink: string; // the colour the name is written in
  after: string; // what follows it
  few: boolean; // it is about to fail
}

export function lanternSays(g: Game): LanternSays {
  const l = lanternOf(g);
  const lit = lanternLit(g);
  const next = l.next !== null && l.flasks[l.next] > 0 ? l.next : null;
  const parts: string[] = [];
  if (l.hooded) parts.push(t('lantern.hooded'));
  if (next !== null && l.oil !== null && next !== l.oil) parts.push(t('lantern.next', { name: lanternOilName(g, next), n: l.flasks[next] }));
  const shown = l.oil !== null || l.hooded || carriesLanternOil(g);
  const own = l.oil ?? next;
  const count = own === null ? 0 : l.flasks[own];
  return {
    shown, lit, share: lanternShare(g),
    colour: l.oil === null ? PLAIN : LANTERN_OILS[l.oil].flame,
    name: own === null ? t('lantern.plain') : lanternOilName(g, own) + (count > 0 ? ` ×${count}` : ''),
    ink: own === null ? BONE : lanternOilColour(g, own),
    after: parts.map((p) => `· ${p}`).join(' '),
    few: lit && l.oil !== null && strengthOf(g) < 1 && l.left > 0 && l.left < FEW * 60,
  };
}

/** All of it in a word: when it changes the quiet HUD wakes (hud.ts). The time left is not in it: it runs down by itself. */
export function lanternWord(g: Game): string {
  const l = lanternOf(g);
  return [l.oil, l.next, l.hooded, ...Object.values(l.flasks)].join('/');
}

export interface LanternRow {
  readonly row: HTMLElement;
  /** `asked`: it is shown though there is nothing to say (its button was pressed). */
  update(g: Game, asked: boolean): void;
}

export function createLanternRow(parent: HTMLElement): LanternRow {
  dress();
  const row = el('display:none;align-items:center;gap:7px;height:16px;margin-top:3.5px;font-size:10.5px;letter-spacing:1.45px', '', parent);
  row.className = 'l-row';
  const label = el('opacity:.88;width:78px;flex:none;color:#d6cdb6', '', row);
  const font = el('', '', row);
  font.className = 'l-font';
  const glass = el('', '', font);
  glass.className = 'l-glass';
  const oil = el('', '', glass);
  oil.className = 'l-oil';
  const flame = el('', '', font);
  flame.className = 'l-flame';
  const words = 'white-space:nowrap;font-size:11.5px;letter-spacing:.4px;-webkit-text-stroke:.18px currentColor;transition:color .25s ease';
  const name = el(`${words};opacity:.95;margin-left:2px`, '', row);
  const after = el(`${words};opacity:.8;margin-left:-3px;color:${BONE}`, '', row);
  return {
    row,
    update(g, asked) {
      const s = lanternSays(g);
      setStyle(row, 'display', s.shown || asked ? 'flex' : 'none');
      if (!s.shown && !asked) return;
      setText(label, t('hud.lantern'));
      row.dataset.lit = s.lit ? '1' : '0';
      row.dataset.few = s.few ? '1' : '0';
      setStyle(oil, 'width', `${(s.share * 100).toFixed(1)}%`);
      setStyle(oil, 'background', s.colour);
      setStyle(flame, 'background', `radial-gradient(ellipse at 50% 72%,#fffdf0 0%,#fff3cf 24%,${s.colour} 58%,${s.colour}00 100%)`);
      setStyle(flame, 'boxShadow', `0 0 5px 1px ${s.colour}70`);
      setText(name, s.name);
      setStyle(name, 'color', s.ink);
      setText(after, s.after);
      setStyle(after, 'display', s.after ? 'block' : 'none');
    },
  };
}
