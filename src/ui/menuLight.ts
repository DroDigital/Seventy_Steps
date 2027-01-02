/**
 * The light under the chosen thing (2026-12-23; made anew 2026-12-28, its look in ui/lightLook.ts): one light a panel, that lies under the words
 * themselves, however long they are, and swims from one thing to the next in the body they stand in. Its near edge sets out before its far one
 * comes after, so between two lines it is one drop drawn out along the way, and the thread lets go of the one word and takes hold of the other.
 * A tab keeps the thread under it, whichever thing is chosen (ui/menuParts.ts), and a line of plain words (`.quiet`) only brightens.
 */

import { THREAD_HIGH, THREAD_LOW } from './lightLook';
import { reducedMotion } from './menuFx';

export interface Light {
  /** The chosen thing's light goes to it (or out, where it has none). */
  follow(): void;
  /** The page has been drawn anew. If it is the `same` page the light stands where it stood, and goes on from there; on another it comes in with the words. */
  renew(same: boolean): void;
  /** Once a frame while the screen is open: it goes on its way, and after a line that has moved of itself (a picture above it has come in, a font). */
  tend(): void;
}

/** A box, in the pixels of the thing it stands in. */
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
/** How a thing holds its words: from its left (a line of a list), about its middle (the title's), or as one whole with its picture (a card). */
export type Hold = 'from' | 'about' | 'whole';
/** Where the light lies: its top and foot, where it is brightest, how far it goes out from there to each side; and the thread's beginning, end and height. */
export interface Lie {
  top: number;
  foot: number;
  at: number;
  left: number;
  right: number;
  from: number;
  to: number;
  under: number;
}

/** Where the light lies in a thing `w` by `h` whose words stand in `words` (its name first, in reading order). */
export function lieUnder(w: number, h: number, words: readonly Box[], hold: Hold): Lie {
  const name = words[0] ?? { x: 0, y: 0, w, h };
  const right = Math.max(...words.map((b) => b.x + b.w), name.x + name.w);
  const left = Math.min(...words.map((b) => b.x), name.x);
  const high = hold === 'from' ? THREAD_LOW : THREAD_HIGH;
  const under = Math.min(h - high / 2, Math.max(...words.map((b) => b.y + b.h), name.y + name.h) + 3.5); // (clear of the lowest word's tails, and within the thing: past its foot it would give a list more to scroll)
  if (hold === 'from') {
    const to = Math.min(w, name.x + name.w * 1.25 + 26);
    return { top: 0, foot: h, at: name.x, left: name.x + 10, right: Math.min(w - name.x, Math.max(190, name.w * 0.7 + 130)), from: name.x - 6, to, under };
  }
  const mid = hold === 'whole' ? w / 2 : name.x + name.w / 2;
  const reach = hold === 'whole' ? w / 2 + 12 : Math.min(w / 2 + 40, Math.max(120, name.w / 2 + 96));
  const long = Math.max(96, hold === 'whole' ? Math.min(right - left, w * 0.7) * 1.5 : name.w * 1.5);
  return { top: 0, foot: h, at: mid, left: reach, right: reach, from: mid - long / 2, to: mid + long / 2, under };
}

/** What stands in a line and is no word of its name: marks, pictures, keys, and the values at its right. */
const ASIDE = '.mark,.icon,.view,.light,kbd,.side,.cost,.held,.new-dot,.go,.act-right,.seg,.reel,.track-wrap,.way,.by,.tapped,label>span:last-child';
/** Its words as they stand: one box to a run of them; what follows the name on its own line counts with the name. */
function wordsIn(thing: HTMLElement, k: number): Box[] {
  const o = thing.getBoundingClientRect();
  const walk = document.createTreeWalker(thing, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  const out: Box[] = [];
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    if (!n.nodeValue?.trim() || n.parentElement?.closest(ASIDE)) continue;
    range.selectNodeContents(n);
    const r = range.getBoundingClientRect();
    if (!r.width) continue;
    const b = { x: (r.left - o.left) / k, y: (r.top - o.top) / k, w: r.width / k, h: r.height / k };
    const name = out[0];
    if (out.length === 1 && name && Math.abs(b.y + b.h / 2 - name.y - name.h / 2) < 6 && b.x - name.x - name.w < 30 && b.x > name.x) name.w = b.x + b.w - name.x;
    else out.push(b);
  }
  return out;
}

/** Half of what is left of the way is gone in so many ms: the edge that leads, the one that comes after, and the rest. */
const HALF = { lead: 38, trail: 82, rest: 58 };
/** Farther than this (px) it does not draw itself out: it goes over as it is. */
const DRAWN = 150;
const near = (from: number, to: number, ms: number, half: number): number => to + (from - to) * 2 ** (-ms / half);

const BODIES = '.scroll,.pause-rail,.pause,[data-lit]';
const WHOLE = '.card,.tile';

export function createLight(panel: HTMLElement): Light {
  const light = document.createElement('i');
  light.className = 'glide';
  const pool = document.createElement('b');
  const thread = document.createElement('u');
  light.append(pool, thread);
  light.setAttribute('aria-hidden', 'true');
  let home: HTMLElement | null = null; // the body it lies in
  let [under, stood]: [HTMLElement | null, string] = [null, '']; // the thing it lies under, and where that stood
  let now: Lie | null = null; // where it lies, in its body's pixels
  let goal: Lie | null = null; // and where it goes
  let then = 0;
  let keep = false; // the same page has been drawn again: the next body is the one it lay in
  const where = (e: HTMLElement): string => `${e.offsetTop},${e.offsetLeft},${e.offsetWidth},${e.offsetHeight}`;
  /** Puts its parts where `l` says; `loose`: how far the thread has let go (0 to 1). */
  const put = (l: Lie, loose: number): void => {
    light.style.transform = `translate(${l.at.toFixed(1)}px,${l.top.toFixed(1)}px)`;
    pool.style.height = `${(l.foot - l.top).toFixed(1)}px`;
    pool.style.setProperty('--l', `${l.left.toFixed(1)}px`);
    pool.style.setProperty('--r', `${l.right.toFixed(1)}px`);
    thread.style.left = `${(l.from - l.at).toFixed(1)}px`;
    thread.style.top = `${(l.under - l.top).toFixed(1)}px`; // (its middle: ui/lightLook.ts)
    thread.style.width = `${Math.max(0, l.to - l.from).toFixed(1)}px`;
    thread.style.opacity = (1 - 0.85 * loose).toFixed(2);
  };
  const out = (): void => {
    light.classList.remove('on');
    [under, goal] = [null, null];
  };
  const chosen = (): HTMLElement | null => {
    const on = document.activeElement as HTMLElement | null;
    if (!on || !panel.contains(on) || on.matches('.tab,.quiet')) return null;
    return on.closest<HTMLElement>('[data-row]') ?? on.closest<HTMLElement>('label') ?? (on.matches('button') ? on : null);
  };
  const lay = (): void => {
    const thing = chosen();
    if (!thing) return out();
    const body = thing.closest<HTMLElement>(BODIES) ?? panel;
    const [a, b] = [thing.getBoundingClientRect(), body.getBoundingClientRect()];
    const k = body.offsetWidth ? b.width / body.offsetWidth : 1; // the UI's scale: what is measured on the screen, in the layer's own pixels
    if (!a.width || !k) return out();
    [under, stood] = [thing, where(thing)];
    const { m41: aside, m42: down } = new DOMMatrixReadOnly(getComputedStyle(thing).transform); // (a line may still be coming in: the light lies where it rests)
    const x = (a.left - b.left) / k - aside + body.scrollLeft - body.clientLeft;
    const y = (a.top - b.top) / k - down + body.scrollTop - body.clientTop;
    const middle = body.classList.contains('pause') || body.dataset.lit === 'mid' || thing.matches('.tag');
    const hold: Hold = thing.matches(WHOLE) ? 'whole' : middle ? 'about' : 'from';
    const l = lieUnder(a.width / k, a.height / k, wordsIn(thing, k), hold);
    goal = { ...l, top: l.top + y, foot: l.foot + y, under: l.under + y, at: l.at + x, from: l.from + x, to: l.to + x };
    const goes = now !== null && (keep || (home === body && light.classList.contains('on'))) && !reducedMotion();
    if (light.parentElement !== body) body.prepend(light);
    [home, keep] = [body, false];
    light.className = `glide on ${hold}${thing.classList.contains('exit') ? ' ash' : ''}${thing.classList.contains('off') ? ' dim' : ''}`;
    if (goes) return;
    now = goal;
    put(now, 0);
    if (!reducedMotion()) light.animate?.([{ opacity: 0 }, {}], { duration: 420, easing: 'ease-out' });
  };
  /** A frame of its way. */
  const swim = (): void => {
    const t = performance.now();
    const ms = Math.min(50, t - then);
    then = t;
    if (!now || !goal || now === goal) return;
    const down = goal.top > now.top;
    const far = Math.abs(goal.top - now.top) > DRAWN;
    const [lead, trail] = far ? [HALF.rest, HALF.rest] : [HALF.lead, HALF.trail];
    const next: Lie = {
      top: near(now.top, goal.top, ms, down ? trail : lead),
      foot: near(now.foot, goal.foot, ms, down ? lead : trail),
      at: near(now.at, goal.at, ms, HALF.rest),
      left: near(now.left, goal.left, ms, HALF.rest),
      right: near(now.right, goal.right, ms, HALF.rest),
      from: near(now.from, goal.from, ms, HALF.rest),
      to: near(now.to, goal.to, ms, HALF.rest),
      under: near(now.under, goal.under, ms, HALF.lead),
    };
    const left = Math.max(...(Object.keys(goal) as (keyof Lie)[]).map((c) => Math.abs(next[c] - goal![c])));
    now = left < 0.3 ? goal : next;
    put(now, Math.min(1, (Math.abs(now.under - goal.under) + Math.abs(now.from - goal.from)) / 34));
  };
  panel.addEventListener('click', () => { // what is taken is lit through for a moment
    if (light.classList.contains('on') && !light.classList.contains('dim') && !reducedMotion()) light.animate?.([{ filter: 'brightness(1)' }, { filter: 'brightness(1.9)', offset: 0.22 }, { filter: 'brightness(1)' }], { duration: 460, easing: 'ease-out', composite: 'add' });
  });
  return {
    follow: lay,
    renew(same) {
      keep = same && light.classList.contains('on');
      lay();
    },
    tend() {
      if (under?.isConnected && where(under) !== stood) lay();
      swim();
    },
  };
}
