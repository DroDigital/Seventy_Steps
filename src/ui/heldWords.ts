/**
 * What the road was made of, while the hand is closed on the silver key (2026-12-29; docs/OUTSIDENESS.md 9.2): five lines of the words that shut a
 * gate come and go low on the screen, where somebody's words would stand, and over them, one with each low note, the names of seven who would
 * notice come out of the dark and stay. Nobody says them. Let go too early, they go out again, all of them at once, and the talk is as it was.
 *
 * Told by the share of the hold alone (data/held.ts), so that a hand that lets go and closes again begins at the first of both, and a picture of
 * any moment of it can be taken. The names are those he did most for, first of them first (systems/roads.ts `dearest`). It lies in the talk's own
 * screen, behind its words (ui/dialogue.ts tells it).
 *
 * 2027-01-02: and the other way about, beside the throne (docs/OUTSIDENESS.md 9.4). Whoever reads the tall man the names of those he stood by has all of
 * them before him as he begins, and they go out one after another, with a low note each. Nobody says anything: what stood on the page under them stays, and
 * is not read by anybody. Let go too early, and they are all there again.
 */

import { story } from '../core/i18n';
import { FORMULA } from '../data/finale';
import { HELD_COUNT, strokesBy, type HeldWhat } from '../data/held';
import { speakerDef } from '../data/speakers';
import type { Game } from '../systems/components';
import { heldCount, readAloud } from '../systems/courtTalk';
import { dearest } from '../systems/roads';
import { captionSize } from './captions';
import { DISPLAY, PERIOD } from './hudKit';

export interface HeldWords {
  /** The hold has run so far (0 to 1), in the talk whose page is `panel`; null: the hand is off it. */
  run(what: HeldWhat, share: number | null, panel: HTMLElement | null | undefined): void;
  /** All of it is gone at once: the talk is over. */
  clear(): void;
}

// (every name has its place from the first: what comes moves none of those that are there)
const EDGE = 0.24; // of a line's time on the screen: it comes, and goes, over so much of it

const CSS = `
.held-names{position:absolute;z-index:-1;left:50%;top:6%;width:min(780px,90%);transform:translateX(-50%);display:flex;flex-wrap:wrap;justify-content:center;gap:4px 38px;pointer-events:none;transition:opacity .7s ease-out}
.held-names b{font:italic 400 ${captionSize(23)}/1.3 ${PERIOD};color:#ece3cf;letter-spacing:.04em;white-space:nowrap;opacity:0;filter:blur(5px);transform:scale(1.07);text-shadow:0 0 12px #000,0 0 4px #000,0 1px 3px #000;transition:opacity .5s ease-out,filter .6s ease-out,transform 1.1s cubic-bezier(.2,.7,.3,1)}
.held-names b.said{opacity:1;filter:none;transform:none}
.held-names.read b{opacity:1;filter:none;transform:none;transition:opacity .9s ease-in,filter 1s ease-in,transform 1.2s ease-in}
.held-names.read b.said{opacity:0;filter:blur(6px);transform:translateY(7px)}
.held-line{position:absolute;left:0;right:0;top:0;font:400 ${captionSize(25)}/1.2 ${DISPLAY};letter-spacing:.13em;color:#f0e7d2;opacity:0;text-shadow:0 0 14px #000,0 0 5px #000,0 1px 3px #000;pointer-events:none}
[data-menu][data-held]>:is(.talk-name,.talk-title,.talk-line){opacity:0!important}
[data-menu]>:is(.talk-name,.talk-title,.talk-line){transition:opacity .35s ease-out}
[data-menu][data-held] .say:not(.runs){opacity:0!important}
[data-menu] .sayings .say:not(.runs){transition:color .16s ease,--ink .42s cubic-bezier(.3,.1,.3,1),opacity .35s ease-out}
@media (prefers-reduced-motion:reduce){.held-names b{filter:none!important;transform:none!important}}`;

/** How plainly a line stands, by how far its own part of the hold has run (0 to 1); the last of them stays. */
export const plainness = (part: number, last: boolean): number => {
  const ease = (x: number): number => {
    const k = Math.max(0, Math.min(1, x));
    return k * k * (3 - 2 * k);
  };
  return ease(part / EDGE) * (last ? 1 : ease((1 - part) / EDGE));
};

/** The names, as people are called: those he did most for first. */
export const heldNames = (g: Game): readonly string[] => dearest(g).slice(0, HELD_COUNT.voices).map((id) => story(speakerDef(id)?.name ?? id));

let styled = false;
function style(): void {
  if (styled) return;
  styled = true;
  document.head?.append(Object.assign(document.createElement('style'), { textContent: CSS }));
}

export function createHeldWords(g: Game): HeldWords {
  let names: HTMLElement | null = null;
  let line: HTMLElement | null = null;
  let held: HTMLElement | null = null; // the page whose words make room

  const off = (): void => {
    if (held?.dataset) delete held.dataset.held;
    held = null;
    line?.remove();
    line = null;
  };
  const put = (what: HeldWhat, panel: HTMLElement): void => {
    style();
    names?.remove();
    const going = what === 'names';
    names = Object.assign(document.createElement('div'), { className: going ? 'held-names read' : 'held-names' });
    for (const n of going ? readAloud(g).map((x) => story(x)) : heldNames(g)) names.append(Object.assign(document.createElement('b'), { textContent: n }));
    panel.parentElement?.append(names);
    held = panel;
    if (going) return;
    line = Object.assign(document.createElement('div'), { className: 'held-line' });
    line.style.left = `${panel.querySelector<HTMLElement>('.talk-name')?.offsetLeft ?? 0}px`; // (in the column of the words it stands in for)
    panel.dataset.held = '';
    panel.append(line);
  };

  return {
    run(what, share, panel) {
      if (share === null) {
        off();
        const gone = names;
        if (gone) gone.style.opacity = '0';
        names = null;
        setTimeout(() => gone?.remove(), 750);
        return;
      }
      if (!panel) return;
      if (held !== panel || !names?.isConnected) put(what, panel); // (or the page was drawn again: the other device was picked up)
      const all = [...(names?.children ?? [])];
      const of = heldCount(g, what);
      const said = what === 'names' ? Math.round((strokesBy(share, of) / of) * all.length) : strokesBy(share, of);
      all.forEach((n, k) => n.classList.toggle('said', k < said));
      const at = Math.min(FORMULA.length - 1, Math.floor(share * FORMULA.length));
      if (!line) return;
      if (line.textContent !== FORMULA[at]) line.textContent = FORMULA[at] ?? '';
      line.style.opacity = plainness(share * FORMULA.length - at, at === FORMULA.length - 1).toFixed(3);
    },
    clear() {
      off();
      names?.remove();
      names = null;
    },
  };
}
