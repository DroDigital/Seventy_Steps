/**
 * The menus' skin (round 38; the panel was a flat box): a panel is drawn behind its words on a canvas of its own,
 * with art that moves while it is open and its own way of opening. Five were made (burnt paper, a gothic window,
 * a standing stone, a tattered shroud, mist) and one chosen: the mist, which has no frame, no edge and no box, only
 * a dark ground feathered into drifting mist. The panel itself keeps its words and its scrolling; the skin gives
 * it its padding and its look. `?debug` lets a script seek an opening (`window.skins`).
 */

import { mist } from './skins/mist';

export interface PanelRect {
  x: number;
  y: number;
  w: number;
  h: number;
  full?: boolean;
  /** The Elder Sign of the panel's astrolabe, if it has one, from the panel's corner: its centre and the pixels to one unit of its drawing (elderAstrolabeSvg's frame is 112 units across). */
  crown?: { x: number; y: number; unit: number };
}

/** Where the panel's astrolabe stands within it (offsets, so the layer's scale does not enter), or undefined. */
function crownOf(panel: HTMLElement): PanelRect['crown'] {
  const svg = panel.querySelector?.<SVGSVGElement>('.sanctuary-astrolabe svg');
  const box = svg?.parentElement;
  if (!svg || !box?.offsetWidth) return undefined;
  let [x, y] = [box.offsetWidth / 2 - panel.scrollLeft, box.offsetHeight / 2 - panel.scrollTop]; // (as it stands on screen, the panel scrolled)
  let at: HTMLElement | null = box;
  for (; at && at !== panel; at = at.offsetParent as HTMLElement | null) [x, y] = [x + at.offsetLeft, y + at.offsetTop];
  return at ? { x, y, unit: (svg.clientHeight || box.offsetHeight) / 112 } : undefined;
}

export interface SkinArt {
  /** Draws the art for `ms` since the screen opened; for fullViewport skins (0,0) is the layer's top-left and `panel` gives the panel's box. `open` is 0..1, `stir` 0..1 on page changes, `pulse` 0..1 on upgrade/rest shimmer. */
  draw(ctx: CanvasRenderingContext2D, ms: number, open: number, stir: number, pulse?: number, panel?: PanelRect): void;
  /** Sets how the words come in at `open` (0 to 1): styles on the panel, whose resting transform is `base`. */
  words(panel: HTMLElement, open: number, base: string): void;
}

export interface Skin {
  id: string;
  name: string;
  bleed: number; // pixels the art reaches past the panel's box (0 when fullViewport)
  pad: string; // the panel's padding: where its words may stand within the art
  openMs: number;
  fullViewport?: boolean; // covers the entire layer so no canvas edge can ever be visible
  maxRatio?: number; // the most the canvas is drawn finer than the layout (else 2)
  restFps?: number; // how often it is drawn once it is open and nothing stirs it (else each frame)
  maxVh?: number; // the most of the window's height the panel may take (else 95)
  build(w: number, h: number): SkinArt;
}

/** The menus' one skin (round 38: chosen from five that were shown: burnt paper, a gothic window, a standing stone, a shroud, and this). */
export const SKIN: Skin = mist;

export const BASE = 'translate(-50%,-50%)'; // the panel's resting transform (menuKit's panelCss)
const FPS = 60;
const CLOSE_MS = 520; // how long the mist takes to roll away and the words to dissolve when a screen closes (its opening, played backwards)
const STIR_MS = 320; // how long a surge is held at its height when it is not told to hold longer
const STIR_RISE = 0.14; // seconds (time constant) it takes to swell
const STIR_FALL = 0.3; // and to settle
const PULSE_MS = 1650; // an offering taken at an Elder Sign (a level, reinforcement, attunement, a rest): skins/offering's OFFERING_MS

export interface Attached {
  /** The screen opens: the skin plays its opening. */
  open(): void;
  /** The screen closes at once. */
  close(): void;
  /** The screen closes the way it opened, backwards: the words blur away and the mist rolls off; `done` when it has. Opening it again cancels. */
  fade(done: () => void): void;
  /** A page changes: the art swells and settles (held at its height for `holdMs` first, for a change that takes longer: the intro's cards). */
  stir(holdMs?: number): void;
  /** Sends a luminous mist & mote shimmer outward (level-up, reinforcement, relic attunement, rest). */
  pulse(): void;
  /** The panel's size or contents changed. */
  fit(): void;
  /** For a script: the art as it is `ms` after opening (and still). */
  seek(ms: number): void;
}

/** A surge's level after `dt` seconds toward `goal` (1 swelling, 0 settling): eased, so it never steps. */
export function stirStep(level: number, goal: number, dt: number): number {
  const next = level + (goal - level) * (1 - Math.exp(-dt / (goal > level ? STIR_RISE : STIR_FALL)));
  return goal === 0 && next < 0.002 ? 0 : next;
}

/** Puts the skin's canvas behind `panel` in `layer`. */
export function attachSkin(layer: HTMLElement, panel: HTMLElement, skin: Skin): Attached {
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'position:absolute;pointer-events:none';
  layer.insertBefore(canvas, panel);
  const ctx = canvas.getContext('2d')!;
  const useRaf = typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function';
  let art: SkinArt | null = null;
  let size = '';
  let [t0, timer, rafId, still, stirUntil, pulseAt] = [0, 0, 0, -1, -1e9, -1e9];
  let [stirLevel, stirAt] = [0, 0];
  let ratio = 1;
  let rect: PanelRect = { x: 0, y: 0, w: 0, h: 0 };
  let [closeAt, closed] = [-1, null as (() => void) | null];

  let kindled: Element | null = null; // the astrolabe drawing the offering has brightened: a page drawn anew brings another, joined where the offering has got to
  const kindleAstrolabe = (age: number): void => {
    const svg = panel.querySelector?.('.sanctuary-astrolabe svg');
    if (!svg || svg === kindled || typeof svg.animate !== 'function') return;
    kindled = svg;
    // a filter on the drawing itself, so its box's resting opacity (menuParts' CSS) and bring()'s fade on that box are left alone
    svg.animate([{ filter: 'brightness(1)' }, { filter: 'brightness(1.8) drop-shadow(0 0 3px rgba(222,198,140,.5))', offset: 0.42 }, { filter: 'brightness(1)' }], { duration: PULSE_MS, delay: -age, easing: 'ease-in-out' });
  };

  const stopLoop = (): void => {
    clearTimeout(timer);
    timer = 0;
    if (rafId && typeof window !== 'undefined' && typeof window.cancelAnimationFrame === 'function') window.cancelAnimationFrame(rafId);
    rafId = 0;
  };
  const elapsed = (): number => (still >= 0 ? still : performance.now() - t0);
  const baseTransform = (): string => (panel.dataset?.full !== undefined ? 'none' : BASE);
  const frame = (): void => {
    if (!art) return;
    const ms = elapsed();
    const open = closeAt >= 0 ? 1 - Math.min(1, Math.max(0, (performance.now() - closeAt) / CLOSE_MS)) : Math.min(1, ms / skin.openMs);
    const pad = skin.fullViewport ? 0 : skin.bleed;
    ctx.setTransform(ratio, 0, 0, ratio, pad * ratio, pad * ratio);
    ctx.clearRect(-pad, -pad, canvas.width / ratio, canvas.height / ratio);
    const now = performance.now();
    const dt = Math.min(0.1, (now - (stirAt || now)) / 1000);
    stirAt = now;
    const goal = now < stirUntil ? 1 : 0;
    stirLevel = stirStep(stirLevel, goal, dt);
    const stir = stirLevel * stirLevel * (3 - 2 * stirLevel);
    const pulseAge = now - pulseAt;
    const pulse = pulseAge >= 0 && pulseAge < PULSE_MS ? 1 - pulseAge / PULSE_MS : 0;
    if (pulse > 0) {
      rect.crown = crownOf(panel); // looked for while an offering plays: the page may have been drawn anew under it
      kindleAstrolabe(pulseAge);
    }
    art.draw(ctx, ms, open, stir, pulse, rect);
    art.words(panel, open, baseTransform());
    if (closeAt >= 0 && open <= 0) {
      const end = closed;
      [closeAt, closed] = [-1, null];
      stopLoop();
      end?.();
    }
  };
  /** Open, and only drifting: no opening, closing, surge or offering plays. */
  const atRest = (now: number): boolean => closeAt < 0 && elapsed() > skin.openMs && stirLevel === 0 && now >= stirUntil && now - pulseAt > PULSE_MS;
  let drawnAt = -1e9;
  const loop = (): void => {
    if (useRaf) rafId = window.requestAnimationFrame(loop);
    else timer = window.setTimeout(loop, 1000 / FPS);
    const now = performance.now();
    if (skin.restFps && now - drawnAt < 1000 / skin.restFps - 4 && atRest(now)) return;
    drawnAt = now;
    frame();
  };
  const fit = (): void => {
    const pw = Math.round(panel.offsetWidth / 4) * 4;
    const ph = Math.round(panel.offsetHeight / 4) * 4;
    if (!pw) return;
    const lw = Math.max(pw, Math.round((layer.offsetWidth || pw) / 4) * 4);
    const lh = Math.max(ph, Math.round((layer.offsetHeight || ph) / 4) * 4);
    const k = layer.getBoundingClientRect().width / (layer.offsetWidth || 1);
    ratio = Math.min(skin.maxRatio ?? 2, Math.max(1, k * (window.devicePixelRatio || 1)));
    const isFull = panel.dataset?.full !== undefined;
    if (skin.fullViewport) {
      rect = { x: (lw - pw) / 2, y: (lh - ph) / 2, w: pw, h: ph, full: isFull };
      const cw = Math.ceil(lw * ratio);
      const ch = Math.ceil(lh * ratio);
      if (size !== `${lw}x${lh}` || canvas.width !== cw || canvas.height !== ch) {
        Object.assign(canvas.style, { left: '0px', top: '0px', width: `${lw}px`, height: `${lh}px` });
        canvas.width = cw;
        canvas.height = ch;
        if (size !== `${lw}x${lh}`) [size, art] = [`${lw}x${lh}`, skin.build(lw, lh)];
      }
    } else {
      rect = { x: 0, y: 0, w: pw, h: ph, full: isFull };
      const cw = Math.ceil((pw + skin.bleed * 2) * ratio);
      const ch = Math.ceil((ph + skin.bleed * 2) * ratio);
      Object.assign(canvas.style, { left: `${(layer.offsetWidth - panel.offsetWidth) / 2 - skin.bleed}px`, top: `${(layer.offsetHeight - panel.offsetHeight) / 2 - skin.bleed}px`, width: `${pw + skin.bleed * 2}px`, height: `${ph + skin.bleed * 2}px` });
      if (canvas.width !== cw) canvas.width = cw;
      if (canvas.height !== ch) canvas.height = ch;
      if (size !== `${pw}x${ph}`) [size, art] = [`${pw}x${ph}`, skin.build(pw, ph)];
    }
    frame();
  };
  const ro = new ResizeObserver(() => panel.isConnected && layer.offsetParent !== null && fit());
  ro.observe(panel);
  if (skin.fullViewport && typeof layer === 'object' && layer !== null && 'nodeType' in layer) ro.observe(layer);

  const api: Attached = {
    open() {
      [closeAt, closed] = [-1, null];
      [t0, still] = [performance.now(), -1];
      fit();
      stopLoop();
      loop();
    },
    fade(done) {
      [closeAt, closed] = [performance.now(), done];
    },
    close() {
      [closeAt, closed] = [-1, null];
      stopLoop();
      panel.style.cssText = panel.style.cssText.replace(/(?:opacity|clip-path|filter):[^;]*;?/g, '');
      panel.style.transform = baseTransform();
    },
    stir(holdMs = STIR_MS) {
      stirUntil = Math.max(stirUntil, performance.now() + holdMs);
    },
    pulse() {
      [pulseAt, kindled] = [performance.now(), null]; // a new offering kindles the drawing afresh, the same page or not
      stirUntil = Math.max(stirUntil, pulseAt + 260);
    },
    fit,
    seek(ms) {
      stopLoop();
      still = ms;
      fit();
    },
  };
  if (new URLSearchParams(location.search).has('debug')) ((window as unknown as { skins?: Attached[] }).skins ??= []).push(api);
  return api;
}
