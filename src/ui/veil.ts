/**
 * The veil (playtest round 2): the dark that falls over the screen while the world is made
 * elsewhere (journeys.ts). Ink creeps in from the edges along noise, its fringe dithered and
 * faintly Cosmic Purple; once it covers everything, Lovecraft's branch-like Elder Sign glows at the
 * centre over the name of where the investigator is bound; then it draws back. It is drawn at low
 * resolution and upscaled like the game, so it shares its look. Over the title it only haunts the
 * edges, breathing. While the world is made under it, a line beneath the name fills from its middle
 * outwards as the making goes (playtest round 10: a start was seconds of black with nothing to say
 * that anything was happening). Round 80: the name is larger and inks in a letter at a time once the dark covers all (ui/inkTitle.ts),
 * and the line beneath it comes a moment after the last letter. 2026-11-27: its breathing over the title begins from
 * nothing and grows in as the dark draws back (it began mid-swell, a step in the ink's edge as the first breath
 * took over: `hauntCoverage`), the receding dark leaves a brighter violet rim, its words fade rather than vanish,
 * and a call (the title's "press any key") is inked in like a name and then breathes.
 */

import { fbm } from '../core/noise';
import { VEIL } from '../data/uiMood';
import { nextLore } from './loreLine';
import { BONE, PERIOD, SERIF } from './hudKit';
import { bySentence } from './menuParts';
import { typeset } from './typeset';
import { inkLetters, inkSeed, playIn } from './inkTitle';

const H = 135; // pixels from top to bottom, upscaled nearest-neighbour; from side to side as many as keep them square (`acrossFor`)
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const FRINGE = 0.05; // field units of purple beyond the ink's edge
const HAUNT = 0.24; // coverage while haunting the title's edges
const LINE = { y: 97, clear: 5, half: 34, ease: 5 }; // the making's line: its row (lower by `clear` rows than the words where they reach so far), half its length (pixels), how fast it follows (1/s)
const BREATH = { depth: 0.03, period: 900 }; // the haunting's swell: coverage either way, and ms per radian
const RIM = 1.6; // how much wider the purple fringe is as the dark first draws back from the title (none once it rests)
const WORDS_OUT = 0.4; // seconds the words take to fade as the dark breaks

/** The line beneath the place's name: a line of lore, small and italic in the period face, or what the last blow teaches, in the face and size the menus are read in. */
const UNDER = 'margin:calc(22px * var(--ui, 1)) auto 0;max-width:min(calc(640px * var(--ui, 1)),80vw);';
const LORE = 'font-style:italic;letter-spacing:.04em;font-size:calc(13px * var(--ui, 1));line-height:1.6;text-wrap:balance;';
const TAUGHT = `font:400 calc(16px * var(--ui, 1))/1.55 ${SERIF};letter-spacing:.2px;text-wrap:balance;`;

export interface Veil {
  /** Draws the dark over the screen; resolves once it covers everything and has been shown. */
  cover(words?: string, seconds?: number, line?: string, light?: Light, taught?: boolean): Promise<void>; // `line`: said under the words (else the next lore line: loreLine.ts); `light`: a gate's journey (round 60): the dark wells up from the middle of the screen behind a ring of that light, wound into a vortex; `taught`: that line is there to be acted on (what the last blow teaches), and stands larger and brighter than a line of lore
  /** Draws it back; resolves once it has gone. */
  lift(seconds?: number): Promise<void>;
  /** Covers at once (over a screen that is already dark); `call`: the words ask for something (the title's key), and breathe once inked. */
  darken(words?: string, call?: boolean): void;
  /** Haunts the edges (the title) or stops. */
  haunt(on: boolean): void;
  /** While it covers, the line beneath the name shows the making `share` (0..1) done; it never draws back until the next cover. */
  progress(share: number): void;
  readonly fill: number; // the share last shown (0 without a line)
  readonly covered: boolean;
  readonly active: boolean; // any of it showing
}

/** The light a gate's journey falls in (0..1 a channel): the realm beyond's. */
export type Light = readonly [number, number, number];

/** A gate's journey (round 60): how far the dark has come out from the middle at a pixel, wound into a vortex that turns with `t` seconds (0 at the middle, 1 at the corners). */
export function portalReach(u: number, v: number, t: number): number {
  const r = Math.hypot(u * 1.4, v) / Math.hypot(1.4, 1);
  return r - 0.08 * Math.sin(Math.atan2(v, u) * 5 + r * 11 - t * 5);
}

/** Where the ink reaches first: high at the edges and corners, low at the centre, broken into tendrils by noise. */
export function veilField(w: number, h: number, seed = 1928): Float32Array {
  const f = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const [u, v] = [(x / (w - 1)) * 2 - 1, (y / (h - 1)) * 2 - 1];
      const r = Math.max(Math.abs(u) ** 3, Math.abs(v) ** 3, Math.hypot(u, v) / Math.SQRT2);
      const warp = fbm(x * 0.025, y * 0.025, seed, 2);
      const n = fbm(x * 0.05 + warp * 4, y * 0.05 - warp * 4, seed + 7, 3);
      f[y * w + x] = 0.6 * r + 0.4 * n;
    }
  }
  return f;
}

/** How much of the field the ink covers at `coverage` 0..1: the field values above it are dark. */
export const inkLine = (coverage: number): number => 1.08 - 1.2 * coverage;

/** The row the making's line is drawn on, where the words end at `foot` (a share of the screen's height): its own, or clear below them (2026-12-29: it ran through the second line of whatever took two). */
export const lineRow = (foot: number): number => Math.min(H - 4, Math.max(LINE.y, Math.ceil(foot * H) + LINE.clear));

/** The line's light at `dx` pixels from its middle, `fill` 0..1 of it made: 1 lit, 0.5 its glinting tip, 0 the dim track. */
export function lineLight(dx: number, fill: number): number {
  const reach = fill * LINE.half;
  if (Math.abs(dx) > LINE.half) return -1;
  if (Math.abs(dx) <= reach - 1) return 1;
  return Math.abs(dx) <= reach + 0.5 && fill > 0 ? 0.5 : 0;
}

/** How many pixels the dark is wide in a window of `w` by `h`: an even number of square ones (2026-12-29: at 240 everywhere the sign was drawn narrow at 4:3 and squat on an ultrawide screen). */
export const acrossFor = (w: number, h: number): number => Math.max(H + 1, 2 * Math.round((H * w) / Math.max(1, h) / 2));

/** The Elder Sign as pixels, on a field `w` wide: a stem with two pairs of branches and a twig at its crown. */
function glyphMask(w: number): Float32Array {
  const m = new Float32Array(w * H);
  const [cx, cy] = [w / 2, H / 2 - 8];
  const line = (x0: number, y0: number, angle: number, len: number): void => {
    for (let s = 0; s <= len; s += 0.25) {
      const [x, y] = [Math.round(x0 + Math.sin(angle) * s), Math.round(y0 - Math.cos(angle) * s)];
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          const i = (y + dy) * w + x + dx;
          const glow = dx === 0 && dy === 0 ? 1 : 0.35 / (Math.abs(dx) + Math.abs(dy));
          if (i >= 0 && i < m.length) m[i] = Math.max(m[i], glow);
        }
      }
    }
  };
  line(cx, cy + 15, 0, 29);
  line(cx, cy - 4, 0.65, 11);
  line(cx, cy - 4, -0.65, 11);
  line(cx, cy + 5, 0.8, 9);
  line(cx, cy + 5, -0.8, 9);
  return m;
}

const ease = (t: number): number => t * t * (3 - 2 * t);

/** The haunting's coverage `ms` after it began, `p` (0..1) of the way from `from` to `to`: its breath grows in with the motion, so it starts from nothing and no step is seen where the motion gives way to it (both come to rest with no slope at p = 1). */
export const hauntCoverage = (from: number, to: number, p: number, ms: number): number => {
  const k = 1 - (1 - p) ** 3; // out at once, settling softly (a smoothstep held the screen black for a second after the key)
  return from + (to - from) * k + BREATH.depth * Math.sin(ms / BREATH.period) * k;
};

export function createVeil(): Veil {
  const canvas = document.createElement('canvas');
  canvas.dataset.veil = '';
  canvas.height = H;
  canvas.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:8;pointer-events:none;image-rendering:pixelated;display:none';
  const words = document.createElement('div');
  const lore = document.createElement('div'); // a line under the place's name (round 14)
  words.style.cssText = `position:fixed;left:0;right:0;top:61%;z-index:8;pointer-events:none;text-align:center;font:calc(17px * var(--ui, 1)) ${PERIOD};letter-spacing:calc(6px * var(--ui, 1));color:${BONE};opacity:0`;
  const said = document.createElement('span');
  said.style.paddingLeft = 'calc(6px * var(--ui, 1))'; // (the gap its spacing leaves after the last letter, before the first: the name stands on the middle)
  words.append(said, lore);
  let name = ''; // the words as said, inked in once the dark covers all
  let inked: Animation[] = [];
  let beckon = false; // the words are a call, and breathe once inked
  let strength = VEIL.lore; // how strongly the line beneath the name stands
  const say = (text: string, line?: string, taught = false): void => {
    for (const a of inked) a.cancel();
    inked = [];
    name = text;
    said.textContent = text;
    lore.textContent = text ? typeset(line ?? nextLore()) : '';
    strength = taught ? VEIL.taught : VEIL.lore;
    lore.style.cssText = `${UNDER}${taught ? TAUGHT : LORE}opacity:${strength}`;
    if (taught) bySentence(lore);
  };
  /** The name comes out of the dark a letter at a time, and the line beneath it a moment after the last (round 80). */
  const ink = (): void => {
    for (const a of inked) a.cancel();
    inked = playIn(inkLetters(said, name), inkSeed(name));
    if (beckon && inked.length) inked.push(said.animate([{ opacity: 1 }, { opacity: 0.4 }], { duration: 1500, delay: VEIL.loreDelay + 400, direction: 'alternate', iterations: Infinity, easing: 'ease-in-out' }));
    if (lore.textContent && inked.length) inked.push(lore.animate([{ opacity: 0 }, { opacity: strength }], { duration: VEIL.loreRise, delay: VEIL.loreDelay, easing: 'ease-out', fill: 'both' }));
  };
  document.body.append(canvas, words);
  const ctx = canvas.getContext('2d');
  let W = 0;
  let image: ImageData | undefined;
  let [field, phase, glyph]: [Float32Array, Float32Array, Float32Array] = [new Float32Array(), new Float32Array(), new Float32Array()];
  /** The dark cut to the shape of the window as it is now (it may change on the title, where the edges are never without it). */
  const cut = (): void => {
    const across = acrossFor(innerWidth, innerHeight);
    if (across === W) return;
    W = canvas.width = across;
    image = ctx?.createImageData(W, H);
    [field, phase, glyph] = [veilField(W, H), veilField(W, H, 77), glyphMask(W)];
  };
  cut();

  let coverage = 0;
  let from = 0;
  let to = 0;
  let startedAt = 0;
  let seconds = 1;
  let haunting = false;
  let shownAt = -1; // when full cover was first drawn (for the glyph's fade and the promise)
  let running = false;
  let settle: (() => void) | null = null;
  let [made, shownMade, lastAt] = [-1, 0, 0]; // the making's share (-1: no line), as drawn, and the last frame's time
  let wordsShown = 0; // how far the words and the sign show (0..1)
  let rim = 0; // the fringe's widening as the dark draws back (0..1)
  let light: Light | null = null; // a gate's journey: the dark wells up from the middle behind a ring of this light

  /** The line beneath the name: a dim purple track, lit bone from the middle outwards in a purple glow, its tips glinting. */
  function drawLine(px: Uint8ClampedArray, k: number): void {
    const at = lineRow(words.getBoundingClientRect().bottom / innerHeight);
    const row = (y: number, x: number, [r, g, b]: readonly number[], a: number): void => {
      const o = (y * W + x) * 4;
      [px[o], px[o + 1], px[o + 2], px[o + 3]] = [px[o] + (r - px[o]) * a, px[o + 1] + (g - px[o + 1]) * a, px[o + 2] + (b - px[o + 2]) * a, 255];
    };
    for (let dx = -LINE.half; dx <= LINE.half; dx++) {
      const [x, light] = [W / 2 + dx, lineLight(dx, shownMade)];
      if (light === 1) {
        row(at, x, [217, 208, 184], k);
        for (const y of [at - 1, at + 1]) row(y, x, [106, 13, 173], 0.45 * k);
      } else if (light === 0.5) {
        row(at, x, [255, 246, 226], k);
        for (const y of [at - 1, at + 1]) row(y, x, [150, 60, 210], 0.7 * k);
      } else if (dx % 2 === 0) row(at, x, [106, 13, 173], 0.4 * k);
    }
  }

  function paint(now: number): void {
    if (!ctx || !image) return;
    const px = image.data;
    const t = now / 1000;
    const line = inkLine(coverage);
    const fringe = FRINGE * (1 + RIM * rim);
    const sign = wordsShown * (0.75 + 0.25 * Math.sin(t * 2.2)); // (it fades with the words as the dark breaks, where it went out in a frame)
    for (let y = 0, i = 0; y < H; y++) {
      for (let x = 0; x < W; x++, i++) {
        const dither = (BAYER[(y & 3) * 4 + (x & 3)] / 16 - 0.5) * 0.05;
        if (light && shownAt < 0) { // a gate's: the light runs out from the middle, the dark between the worlds behind it
          const o = i * 4;
          const v = 1.08 - portalReach((x / (W - 1)) * 2 - 1, (y / (H - 1)) * 2 - 1, t) + dither - line;
          const k = v > 0 ? Math.max(0, 1 - v / 0.22) : v > -FRINGE * 2 ? 0.55 * (1 + v / (FRINGE * 2)) : 0;
          if (v > 0 || k > 0) [px[o], px[o + 1], px[o + 2], px[o + 3]] = [255 * light[0] * k + (v > 0 ? 6 : 0), 255 * light[1] * k + (v > 0 ? 2 : 0), 255 * light[2] * k + (v > 0 ? 12 : 0), v > 0 ? 255 : 255 * k];
          else px[o + 3] = 0;
          continue;
        }
        const v = field[i] + 0.02 * Math.sin(t * 1.3 + phase[i] * 14) + dither - line;
        const o = i * 4;
        const g = Math.min(1, glyph[i] * sign * 1.6); // the sign: a bone core in a purple glow
        const k = g * g;
        if (v > 0) [px[o], px[o + 1], px[o + 2], px[o + 3]] = [(106 + 111 * k) * g, (13 + 195 * k) * g, (173 + 11 * k) * g, 255];
        else if (v > -fringe) [px[o], px[o + 1], px[o + 2], px[o + 3]] = [106 + 60 * rim, 13 + 30 * rim, 173 + 40 * rim, 150 * (1 + v / fringe) * (1 + 0.5 * rim)];
        else px[o + 3] = 0;
      }
    }
    if (made >= 0 && sign > 0) drawLine(px, Math.min(1, sign * 1.15));
    ctx.putImageData(image, 0, 0);
  }

  function frame(now: number): void {
    const p = Math.min(1, (now - startedAt) / (seconds * 1000));
    const dt = Math.min(0.1, (now - lastAt) / 1000);
    shownMade += (Math.max(0, made) - shownMade) * Math.min(1, dt * LINE.ease);
    lastAt = now;
    coverage = haunting ? hauntCoverage(from, to, p, now - startedAt) : from + (to - from) * ease(p);
    rim = haunting && from > to ? Math.sin(Math.PI * Math.min(1, p * 1.4)) : 0; // a violet rim swells and fades on the dark's edge as it draws back
    const full = coverage >= 1;
    if (full && shownAt < 0) {
      shownAt = now;
      ink();
    } else if (!full) shownAt = -1;
    wordsShown = full ? Math.min(1, (now - shownAt) / 450) : Math.max(0, wordsShown - dt / WORDS_OUT);
    words.style.opacity = `${wordsShown}`;
    words.style.filter = full || !wordsShown ? '' : `blur(${(1 - wordsShown) * 4}px)`;
    canvas.style.display = coverage > 0 ? 'block' : 'none';
    if (coverage > 0) {
      cut();
      paint(now);
    }
    if (p >= 1 && settle && (!full || now > shownAt)) {
      const done = settle; // a full cover resolves only once it has been shown
      settle = null;
      done();
    }
    running = haunting || coverage > 0 || p < 1 || settle !== null || wordsShown > 0;
    if (running) requestAnimationFrame(frame);
  }

  function go(target: number, secs: number): Promise<void> {
    settle?.(); // a journey superseded is done
    [from, to, seconds, startedAt] = [coverage, target, Math.max(0.01, secs), performance.now()];
    if (!running) {
      running = true;
      requestAnimationFrame(frame);
    }
    return new Promise((resolve) => (settle = resolve));
  }

  return {
    cover(text = '', secs = 0.9, line, through, taught) {
      haunting = false;
      beckon = false;
      light = through ?? null;
      say(text, line, taught);
      [made, shownMade] = [-1, 0];
      return go(1, secs * (1 - coverage));
    },
    lift(secs = 1.2) {
      haunting = false;
      beckon = false;
      light = null; // it opens as any journey does, from the middle out
      made = -1;
      return go(0, secs);
    },
    darken(text = '', call = false) {
      haunting = false;
      beckon = call;
      say(text);
      if (shownAt >= 0 && text) ink(); // already dark: the words come out of it as a name does
      void go(1, 0.01);
    },
    haunt(on) {
      haunting = on;
      void go(on ? HAUNT : 0, on ? 2.5 : 0.6);
    },
    progress(share) {
      if (made < 0) shownMade = 0;
      made = Math.max(made, Math.min(1, Math.max(0, share)));
    },
    get fill() {
      return Math.max(0, made);
    },
    get covered() {
      return coverage >= 1 && to === 1;
    },
    get active() {
      return coverage > 0 && !haunting;
    },
  };
}
