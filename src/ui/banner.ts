/**
 * The great words (playtest round 14, refined in Obsidian Veil): realm arrivals, journey parts,
 * places discovered, night hours, boss falls, and death. Drawn in the period serif over a soft shade with
 * no edge of its own (`softShade.ts`) and a delicate diamond hairline. Entrance and exit are strictly choreographed so the
 * title always arrives before its subtitle/line and never vanishes ahead of them on fade-out; hold time
 * adapts to total text length; active cards dim gracefully behind open menus.
 */

import { captionSize } from './captions';
import { CARD, HOUR, INK, readSeconds } from '../data/uiMood';
import { BONE, GOLD, PERIOD } from './hudKit';
import { inkLetters, inkSeed, playIn, playOut } from './inkTitle';
import { HALO, HALO_SMALL, shadeGround, softShade } from './softShade';

export type Tone = 'death' | 'victory' | 'place' | 'realm' | 'part' | 'hour';

export interface Banner {
  show(text: string, tone: Tone, sub?: string, line?: string, tint?: string): void;
  hide(): void;
  /** Fades an active card quietly away while a menu covers the screen. */
  suppress(on: boolean): void;
}

interface Look {
  color: string;
  size: number;
  top: number;
  hold: number;
  band: number;
  rise: number;
  z: number;
  ink?: boolean;
  space?: readonly [from: number, to: number];
  rank: number;
}

const LOOK: Record<Tone, Look> = {
  death: { color: '#9b2a20', size: 54, top: 50, hold: Infinity, band: 0.5, rise: 1400, z: 9, rank: 4 },
  victory: { color: '#c9a45c', size: 40, top: 40, hold: 4.8, band: 0.42, rise: 850, z: 2, rank: 3 },
  realm: { color: BONE, size: 34, top: 20, hold: CARD.realmHold, band: 0.3, rise: 780, z: 2, ink: true, space: [0.14, 0.21], rank: 2 },
  part: { color: '#d4b472', size: 30, top: 20, hold: 3.8, band: 0.3, rise: 780, z: 2, ink: true, space: [0.14, 0.21], rank: 1.5 },
  place: { color: BONE, size: 26, top: 19, hold: 2.4, band: 0.24, rise: 650, z: 2, ink: true, space: [0.14, 0.2], rank: 1 },
  hour: { color: BONE, size: 20, top: 14, hold: HOUR.hold, band: 0, rise: 1100, z: 2, ink: true, space: [0.18, 0.24], rank: 0 },
};

const FADE_MS = 920; // synchronized dissolve duration
const FIT = 22;
/** The HUD's column at either side (the vitals, the compass and what is followed), in the layout's pixels; and how wide one letter of a title stands at the end of its spacing, in ems. */
const COLUMN = 306;
const LETTER = 0.78;

/**
 * How large `px` may be set for a title of `letters` that stands between the HUD's columns (2026-12-28: on a window of 4:3, and with a large
 * interface, a long one ran over the bars' ends). It gives way as far as it can still be read as a title.
 */
const between = (px: number, letters: number): string =>
  `max(calc(20px * var(--ui, 1)),min(calc(${px.toFixed(1)}px * var(--ui, 1)),calc((var(--view-w, 100vw) - ${2 * COLUMN}px * var(--ui, 1)) / ${(letters * LETTER).toFixed(2)})))`;

/** Fits visible hold duration (seconds) to total readable text length without lingering. */
export function bannerHold(tone: Tone, text: string, sub = '', line = ''): number {
  const L = LOOK[tone];
  if (!Number.isFinite(L.hold)) return Infinity;
  const body = `${text} ${sub} ${line}`.trim();
  const carded = tone === 'realm' || tone === 'part';
  if (carded) {
    if (!line) return Math.max(2.8, Math.min(4.4, 1.5 + text.length * 0.06));
    return Math.min(7.8, Math.max(3.6, 1.45 + readSeconds(body)));
  }
  return Math.min(5.2, Math.max(L.hold, 1.15 + body.length * 0.036));
}

type Args = Parameters<Banner['show']>;

export function createBanner(): Banner {
  const root = document.createElement('div');
  root.style.cssText = `position:fixed;left:0;right:0;display:flex;justify-content:center;pointer-events:none;text-align:center;opacity:0;font-family:${PERIOD};font-synthesis:none;-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility;font-kerning:normal;padding:calc(16px * var(--ui, 1)) 0;transition:visibility .25s`;
  const veil = document.createElement('div');
  veil.style.cssText = 'position:relative;flex:none'; // as wide as its words, and centred however wide they are: what is too wide runs out of both sides alike
  const shade = softShade(veil, 'calc(260px * var(--ui, 1))', 'calc(120px * var(--ui, 1))');
  const words = document.createElement('div');
  words.style.cssText = `text-shadow:${HALO};-webkit-text-stroke:.28px currentColor;white-space:nowrap;min-height:1.15em`;
  const ruleWrap = document.createElement('div');
  ruleWrap.style.cssText = `display:none;align-items:center;justify-content:center;gap:8px;margin:calc(9px * var(--ui, 1)) auto 0;width:min(calc(${INK.rule.width}px * var(--ui, 1)), 66vw)`;
  const ruleL = document.createElement('span');
  const ruleMid = document.createElement('span');
  const ruleR = document.createElement('span');
  ruleL.style.cssText = 'flex:1;height:1px';
  ruleMid.style.cssText = `width:4px;height:4px;transform:rotate(45deg);border:1px solid ${GOLD}aa;flex:none`;
  ruleR.style.cssText = 'flex:1;height:1px';
  ruleWrap.append(ruleL, ruleMid, ruleR);
  const sub = document.createElement('div');
  sub.style.cssText = `font-size:calc(12px * var(--ui, 1));letter-spacing:.28em;color:${BONE};opacity:.86;margin:calc(7px * var(--ui, 1)) auto 0;text-shadow:${HALO_SMALL};-webkit-text-stroke:.18px currentColor;max-width:min(calc(780px * var(--ui, 1)),90vw);padding-left:.28em;box-sizing:border-box`;
  const said = document.createElement('div');
  said.style.cssText = `font-size:${captionSize(15, true)};font-style:italic;color:${BONE};opacity:.88;max-width:min(calc(660px * var(--ui, 1)),84vw,max(calc(var(--view-w, 100vw) - ${2 * COLUMN + 60}px * var(--ui, 1)),calc(320px * var(--ui, 1))));margin:calc(9px * var(--ui, 1)) auto 0;line-height:1.6;text-wrap:balance;text-shadow:${HALO_SMALL}`;
  veil.append(words, ruleWrap, sub, said);
  root.append(veil);
  document.body.append(root);

  let anims: Animation[] = [];
  let ink: Animation[] = [];
  let letters: HTMLSpanElement[] = [];
  let seed = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let flushTimer: ReturnType<typeof setTimeout> | undefined;
  let current: Tone | null = null;
  let liveUntil = 0;
  let waiting: Args | null = null;
  let suppressed = false;

  const hide = (): void => {
    clearTimeout(timer);
    liveUntil = 0;
    const from = Number(getComputedStyle(root).opacity) || 0;
    if (from <= 0) { // not come yet, or gone: what was still to bring it in is taken back, or it would come in afterwards and stay
      for (const a of [...anims, ...ink]) a.cancel();
      return;
    }
    // Dissolve subtitle/line/rule first-or-together so the title is never missing above a lingering hairline
    for (const part of [said, sub, ruleWrap]) {
      if (part.style.display !== 'none') {
        anims.push(part.animate([{ opacity: Number(getComputedStyle(part).opacity) || 0.8 }, { opacity: 0, filter: 'blur(4px)', transform: 'translateY(-3px)' }], { duration: 540, easing: 'ease-out', fill: 'forwards' }));
      }
    }
    if (letters.length) ink.push(...playOut(letters, seed, 0.45));
    anims.push(root.animate([{ opacity: from, transform: 'translateY(-50%)' }, { opacity: 0, transform: 'translateY(calc(-50% - 5px))' }], { duration: FADE_MS, easing: 'ease-out', fill: 'forwards' }));
  };

  /** Its time is up. If no picture was drawn since it began (the page lay in the background, a land was being built) nobody has seen it: it has its time again. */
  const over = (hold: number): void => {
    if (!anims[0]?.pending) return hide();
    liveUntil = performance.now() + hold * 1000;
    timer = setTimeout(() => over(hold), hold * 1000);
  };

  const flush = (): void => {
    const next = waiting;
    waiting = null;
    if (next) self.show(...next);
  };

  const self: Banner = {
    suppress(on) {
      if (suppressed === on) return;
      suppressed = on;
      root.style.visibility = on && current !== 'death' ? 'hidden' : 'visible';
    },
    show(text, tone, under = '', line = '', tint) {
      const L = LOOK[tone];
      const now = performance.now();
      if (current && now < liveUntil && L.rank < LOOK[current].rank) {
        if (!waiting || L.rank >= LOOK[waiting[1]].rank) waiting = [text, tone, under, line, tint];
        clearTimeout(flushTimer);
        flushTimer = setTimeout(flush, liveUntil - now + FADE_MS + 100);
        return;
      }
      clearTimeout(timer);
      clearTimeout(flushTimer);
      if (L.rank >= 3) waiting = null;
      for (const a of [...anims, ...ink]) a.cancel();
      ink = [];
      const carded = tone === 'realm' || tone === 'part';
      const hold = bannerHold(tone, text, under, line);
      current = tone;
      liveUntil = Number.isFinite(hold) ? now + hold * 1000 : Infinity;
      if (waiting && Number.isFinite(hold)) flushTimer = setTimeout(flush, hold * 1000 + FADE_MS + 100);

      // Ink title letters FIRST (snappier 0.68s span so the title leads every banner cleanly)
      if (L.ink) {
        seed = inkSeed(text);
        letters = inkLetters(words, text);
        ink = playIn(letters, seed, 0.68);
      } else {
        letters = [];
        words.textContent = text;
      }

      sub.textContent = under;
      sub.style.display = under ? 'block' : 'none';
      said.textContent = line;
      said.style.display = line ? 'block' : 'none';

      const colour = tint && L.rank < 3 ? tint : L.color;
      ruleWrap.style.display = carded ? 'flex' : 'none';
      ruleL.style.background = `linear-gradient(90deg,transparent,${colour}aa)`;
      ruleR.style.background = `linear-gradient(270deg,transparent,${colour}aa)`;
      ruleMid.style.borderColor = `${colour}bb`;

      const top = tone === 'death' ? '50%' : `calc(var(--view-t, 0px) + var(--view-h, 100vh) * ${L.top / 100})`; // in the picture, as the rest of the HUD (ui/uiScale.ts), and not in a window taller than it
      Object.assign(root.style, { top, zIndex: String(L.z), transform: 'translateY(-50%)', visibility: suppressed && tone !== 'death' ? 'hidden' : 'visible' });
      shade.style.background = L.band > 0 ? shadeGround(L.band) : 'none';
      words.style.minHeight = tone === 'death' ? '0' : '1.15em';
      words.style.setProperty('text-box', tone === 'death' ? 'trim-both cap alphabetic' : 'normal'); // UNMADE stands on the middle of the screen: its capitals do, not the line they are set in
      const fit = L.ink ? Math.min(1, FIT / Math.max(1, text.length)) : 1;
      Object.assign(words.style, { color: colour, fontSize: L.ink ? between(L.size * fit, text.length) : `calc(${(L.size * fit).toFixed(1)}px * var(--ui, 1))` });

      const [from, to] = [`${L.space?.[0] ?? 0.24}em`, `${L.space?.[1] ?? 0.34}em`];
      const life = (Number.isFinite(hold) ? hold + 1.5 : 8) * 1000;
      anims = [
        root.animate([{ opacity: 0 }, { opacity: 1 }], { duration: L.rise, easing: 'ease-out', fill: 'forwards' }),
        words.animate([{ transform: 'scale(0.985)', letterSpacing: from, paddingLeft: from }, { transform: 'scale(1.02)', letterSpacing: to, paddingLeft: to }], { duration: life, easing: 'linear', fill: 'forwards' }), // (the spacing leaves a gap after the last letter: as much before the first keeps the word centred)
      ];
      if (carded) {
        anims.push(ruleWrap.animate([{ transform: 'scaleX(0)', opacity: 0 }, { transform: 'scaleX(1)', opacity: 0.85 }], { duration: 760, delay: 220, easing: 'cubic-bezier(.16,.84,.3,1)', fill: 'both' }));
      }
      if (under) anims.push(sub.animate([{ opacity: 0, filter: 'blur(3px)', transform: 'translateY(3px)' }, { opacity: 0.78, filter: 'blur(0)', transform: 'none' }], { duration: 520, delay: carded ? 380 : 240, easing: 'ease-out', fill: 'both' }));
      if (line) anims.push(said.animate([{ opacity: 0, filter: 'blur(3px)', transform: 'translateY(4px)' }, { opacity: 0.82, filter: 'blur(0)', transform: 'none' }], { duration: 640, delay: carded ? 620 : 380, easing: 'ease-out', fill: 'both' }));
      if (Number.isFinite(hold)) timer = setTimeout(() => over(hold), hold * 1000);
    },
    hide,
  };
  return self;
}
