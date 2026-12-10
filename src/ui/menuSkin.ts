/**
 * The menus' skin (round 38; the panel was a flat box): a panel is drawn behind its words on a canvas of its own,
 * with art that moves while it is open and its own way of opening. Five were made (burnt paper, a gothic window,
 * a standing stone, a tattered shroud, mist) and one chosen: the mist, which has no frame, no edge and no box, only
 * a dark ground feathered into drifting mist. The panel itself keeps its words and its scrolling; the skin gives
 * it its padding and its look. `?debug` lets a script seek an opening (`window.skins`).
 */

import { mist } from './skins/mist';

export interface SkinArt {
  /** Draws the art for `ms` since the screen opened; (0,0) is the panel's top left, and the art may reach `bleed` past it. `open` is 0 to 1 over the opening; `stir` (0 to 1) is a page changing: it swells and settles smoothly, never in a step; `pulse` (0 to 1) is a ritual shimmer on upgrade or rest. */
  draw(ctx: CanvasRenderingContext2D, ms: number, open: number, stir: number, pulse?: number): void;
  /** Sets how the words come in at `open` (0 to 1): styles on the panel, whose resting transform is `base`. */
  words(panel: HTMLElement, open: number, base: string): void;
}

export interface Skin {
  id: string;
  name: string;
  bleed: number; // pixels the art reaches past the panel's box
  pad: string; // the panel's padding: where its words may stand within the art
  openMs: number;
  maxRatio?: number; // the most the canvas is drawn finer than the layout (else 2)
  maxVh?: number; // the most of the window's height the panel may take (else 95)
  build(w: number, h: number): SkinArt;
}

/** The menus' one skin (round 38: chosen from five that were shown: burnt paper, a gothic window, a standing stone, a shroud, and this). */
export const SKIN: Skin = mist;

export const BASE = 'translate(-50%,-50%)'; // the panel's resting transform (menuKit's panelCss)
const FPS = 60;
const CLOSE_MS = 560; // how long the mist takes to roll away and the words to dissolve when a screen closes (its opening, played backwards)
const STIR_MS = 320; // how long a surge is held at its height when it is not told to hold longer
const STIR_RISE = 0.14; // seconds (time constant) it takes to swell
const STIR_FALL = 0.3; // and to settle
const PULSE_MS = 720; // duration of a ritual shimmer wave on level-up, reinforcement, or attunement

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
  let [stirLevel, stirAt] = [0, 0]; // how far it has swelled, eased toward its goal each frame: a surge that began in a step moved every bank of mist at once
  let ratio = 1;
  let [closeAt, closed] = [-1, null as (() => void) | null]; // when the closing fade began, and what is done at its end

  const stopLoop = (): void => {
    clearTimeout(timer);
    timer = 0;
    if (rafId && typeof window !== 'undefined' && typeof window.cancelAnimationFrame === 'function') window.cancelAnimationFrame(rafId);
    rafId = 0;
  };
  const elapsed = (): number => (still >= 0 ? still : performance.now() - t0);
  const frame = (): void => {
    if (!art) return;
    const ms = elapsed();
    const open = closeAt >= 0 ? 1 - Math.min(1, Math.max(0, (performance.now() - closeAt) / CLOSE_MS)) : Math.min(1, ms / skin.openMs);
    ctx.setTransform(ratio, 0, 0, ratio, skin.bleed * ratio, skin.bleed * ratio);
    ctx.clearRect(-skin.bleed, -skin.bleed, canvas.width / ratio, canvas.height / ratio);
    const now = performance.now();
    const dt = Math.min(0.1, (now - (stirAt || now)) / 1000);
    stirAt = now;
    const goal = now < stirUntil ? 1 : 0;
    stirLevel = stirStep(stirLevel, goal, dt);
    const stir = stirLevel * stirLevel * (3 - 2 * stirLevel); // smoothstep: no kink at either end
    const pulseAge = now - pulseAt;
    const pulse = pulseAge >= 0 && pulseAge < PULSE_MS ? 1 - pulseAge / PULSE_MS : 0;
    art.draw(ctx, ms, open, stir, pulse);
    art.words(panel, open, BASE);
    if (closeAt >= 0 && open <= 0) {
      const end = closed;
      [closeAt, closed] = [-1, null];
      stopLoop();
      end?.();
    }
  };
  const loop = (): void => {
    if (useRaf) rafId = window.requestAnimationFrame(loop);
    else timer = window.setTimeout(loop, 1000 / FPS); // (set first: a fade that ends inside the frame clears it, where it had been set again after the clear and ran on, hidden, for good)
    frame();
  };
  const fit = (): void => {
    // in layout units (a transform on the panel, while its words come in, must not move the art): the panel is centred in its layer
    const [w, h] = [Math.round(panel.offsetWidth / 4) * 4, Math.round(panel.offsetHeight / 4) * 4];
    if (!w) return;
    const k = layer.getBoundingClientRect().width / (layer.offsetWidth || 1); // the layer is drawn at the UI scale
    Object.assign(canvas.style, { left: `${(layer.offsetWidth - panel.offsetWidth) / 2 - skin.bleed}px`, top: `${(layer.offsetHeight - panel.offsetHeight) / 2 - skin.bleed}px`, width: `${w + skin.bleed * 2}px`, height: `${h + skin.bleed * 2}px` });
    ratio = Math.min(skin.maxRatio ?? 2, Math.max(1, k * (window.devicePixelRatio || 1)));
    canvas.width = Math.ceil((w + skin.bleed * 2) * ratio);
    canvas.height = Math.ceil((h + skin.bleed * 2) * ratio);
    if (size !== `${w}x${h}`) [size, art] = [`${w}x${h}`, skin.build(w, h)];
    frame();
  };
  new ResizeObserver(() => panel.isConnected && layer.offsetParent !== null && fit()).observe(panel);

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
      panel.style.transform = BASE;
    },
    stir(holdMs = STIR_MS) {
      stirUntil = Math.max(stirUntil, performance.now() + holdMs); // (another while one is on goes on from where it is: no restart)
    },
    pulse() {
      pulseAt = performance.now();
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
