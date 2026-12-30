/**
 * The belt (docs/HUD.md; 2026-12-29): what the investigator carries, drawn, with how many of each; before it the HUD had a row of words for every one. A thing is
 * quiet until something is to be said of it: its key stands under it while it is called for (ui/hudCalls.ts), its word for a moment when it has changed or was asked for in vain, and under it a line
 * runs out as what it did wears off. `add` takes further things.
 */

import { BELT } from '../data/hudTuning';
import { deviceInUse } from '../core/device';
import { localeId } from '../core/i18n';
import type { Act } from './glyphs';
import { bulletArt, CHAMBERS, cylinderArt, flaskArt, oilArt, STROKE, syringeArt, TINCTURE, type Drawing } from './beltArt';
import { el, setStyle, setText } from './hudKit';
import { keyed } from './keyCaps';
import { reducedMotion } from './menuFx';

/** One thing on the belt. */
export interface Thing {
  readonly root: HTMLElement;
  /** Whether it is there at all (a can of oil, once one is carried). */
  show(on: boolean): void;
  /** How many. Told the word for it, a change of the number is said under it. */
  many(n: number | string, word?: string): void;
  /** How much of it is left, 0..1, in its drawing. */
  left(share: number): void;
  /** Its key, while it is called for (null: it is not). */
  call(act: Act | null): void;
  /** A word under it: for a while, or as long as it is `kept`. */
  say(word: string, seconds?: number): void;
  keep(word: string, colour?: string): void;
  /** What it did wears off: 1 just taken .. 0 gone. */
  lasts(share: number, colour?: string): void;
  /** Asked for, and there is none. */
  refuse(word: string): void;
  /** It wants looking after: the quiet walk leaves it. */
  wants(on: boolean): void;
}

export interface Belt {
  readonly root: HTMLElement;
  readonly syringe: Thing;
  readonly flask: Thing;
  readonly cylinder: Thing & { rounds(loaded: number, silver: boolean): void; other(n: number, silver: boolean): void };
  readonly oil: Thing & { tint(colour: string): void };
  add(art: Drawing, glow?: string): Thing;
  update(now: number): void;
}

const flag = (e: HTMLElement | SVGElement, name: string, on: boolean): void => {
  if ((e.dataset[name] === '1') !== on) e.dataset[name] = on ? '1' : '0';
};

export function createBelt(parent: HTMLElement): Belt {
  const root = el('', '', parent);
  root.className = 'belt';
  const ticks: ((now: number) => void)[] = [];
  const unsaid: (() => void)[] = [];

  const add = (art: Drawing, glow = 'rgba(255,220,150,.75)'): Thing => {
    const it = el('', '', root);
    it.className = 'thing';
    it.style.setProperty('--glow', glow);
    it.innerHTML = art.html;
    const many = el('', '', it);
    many.className = 'many';
    const count = document.createElement('span');
    many.append(count);
    const under = el('', '', it);
    under.className = 'under';
    const lasts = el(`width:${art.wide}px`, '', it);
    lasts.className = 'lasts';
    let was: number | string | null = null;
    let [said, until] = ['', -1]; // what is said of it for a while; -1: from the next frame on
    let [kept, keptIn] = ['', ''];
    let called: Act | null = null;
    let shown = '';
    let hold = 0;
    ticks.push((now) => {
      if (until < 0 && said) until = now + hold * 1000;
      if (said && now > until) said = '';
      const line = called ? `{${called}}` : said || kept;
      flag(under, 'on', line !== '');
      const as = `${line}|${called ? deviceInUse() + localeId() : ''}`; // (a key is drawn anew when another device is taken in hand)
      if (!line || as === shown) return; // (what goes, goes as it was)
      shown = as;
      under.replaceChildren();
      keyed(under, line);
      setStyle(under, 'color', !called && !said && keptIn ? keptIn : '');
    });
    const say = (word: string, seconds: number = BELT.said): void => void ([said, until, hold] = [word, -1, seconds]);
    const unsay = (): void => void (said = '');
    unsaid.push(unsay);
    return {
      root: it,
      show: (on) => void (it.hidden !== !on && (it.hidden = !on)),
      many(n, word) {
        if (n === was) return;
        if (was !== null && word) say(word);
        was = n;
        setText(count, String(n));
        flag(it, 'none', n === 0);
      },
      left: () => undefined,
      call(act) {
        called = act;
        flag(it, 'call', act !== null);
      },
      say,
      keep: (word, colour = '') => void ([kept, keptIn] = [word, colour]),
      lasts(share, colour) {
        setStyle(lasts, 'opacity', share > 0 ? '1' : '0');
        if (share <= 0) return;
        if (colour) setStyle(lasts, 'color', colour);
        setStyle(lasts, 'transform', `scaleX(${share.toFixed(3)})`);
      },
      refuse(word) {
        for (const other of unsaid) other(); // one answer at a time: "none left" is wider than the thing it stands under
        say(word, BELT.asked);
        const at = (x: number, k: number): Keyframe => ({ transform: reducedMotion() ? 'none' : `translateX(${x}px)`, filter: `brightness(${1 + 0.5 * k}) drop-shadow(0 0 ${6 * k}px rgba(236,88,66,${k}))` });
        it.animate?.([at(0, 1), at(-3, 1), at(3, 0.8), at(-2, 0.55), at(1, 0.3), at(0, 0)], { duration: 420, easing: 'ease-out' });
      },
      wants: (on) => flag(it, 'wants', on),
    };
  };

  const part = (t: Thing, name: string): SVGElement => t.root.querySelector(`.${name}`)!;
  const syringe = add(syringeArt(), 'rgba(140,240,170,.85)');
  const [liquid, plunger] = [part(syringe, 'liquid'), part(syringe, 'plunger')];
  syringe.left = (share) => {
    const out = `translateX(${(-(1 - share) * STROKE).toFixed(2)}px)`;
    if (plunger.style.transform === out) return;
    plunger.style.transform = out;
    liquid.style.transform = `scaleX(${share.toFixed(3)})`;
  };
  const flask = add(flaskArt(), 'rgba(255,170,96,.85)');
  const level = part(flask, 'level');
  flask.left = (share) => {
    const down = `translateY(${((1 - share) * (TINCTURE.gone - TINCTURE.full)).toFixed(2)}px)`;
    if (level.style.transform !== down) level.style.transform = down;
  };
  const gun = add(cylinderArt(), 'rgba(255,214,140,.85)');
  const rotor = part(gun, 'rotor');
  const chambers = [...gun.root.querySelectorAll<SVGElement>('.chamber')];
  const spare = document.createElement('span');
  spare.className = 'other';
  gun.root.querySelector('.many')!.append(spare);
  let [loaded, turned] = [-1, 0];
  let others = '';
  const cylinder: Belt['cylinder'] = Object.assign(gun, {
    /** The chamber to be struck next stands uppermost: each shot turns the next one there, and a filled cylinder is spun once about. */
    rounds(n: number, silver: boolean) {
      flag(gun.root, 'silver', silver);
      if (n === loaded) return;
      const place = -(Math.max(1, n) - 1) * (360 / CHAMBERS); // as it stands with so many in it
      if (loaded < 0) turned = place;
      else {
        const near = turned + ((((place - turned) % 360) + 360) % 360);
        turned = n > loaded ? near + 360 : near;
      }
      rotor.style.transition = loaded < 0 || reducedMotion() ? 'none' : n > loaded ? 'transform .8s cubic-bezier(.2,.7,.2,1)' : 'transform .15s cubic-bezier(.3,1.5,.5,1)';
      rotor.style.transform = `rotate(${turned}deg)`;
      loaded = n;
      chambers.forEach((c, i) => flag(c, 'on', i < n));
      flag(gun.root, 'dry', n === 0);
    },
    other(n: number, silver: boolean) {
      const text = n > 0 ? `${n}${silver}` : '';
      if (text === others) return;
      others = text;
      spare.innerHTML = text ? `${bulletArt(silver)}<span>${n}</span>` : '';
    },
  });
  const can = add(oilArt(), 'rgba(240,196,96,.8)');
  const oil: Belt['oil'] = Object.assign(can, {
    tint: (colour: string) => void (can.root.style.getPropertyValue('--oil') !== colour && (colour ? can.root.style.setProperty('--oil', colour) : can.root.style.removeProperty('--oil'))),
  });
  return { root, syringe, flask, cylinder, oil, add, update: (now) => ticks.forEach((tick) => tick(now)) };
}
