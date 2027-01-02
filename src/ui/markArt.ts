/**
 * The small sign of an affliction, as it stands beside a foe's line of life, a horror's name and the companion's instruments (ui/ailSigns.ts; docs/AFFLICTION_LOOKS.md §4, "The gauges"; 2027-01-02): the matter of the
 * investigator's own gauge in little. The sign fills from its foot with blood, bile, embers, ice or haze, each with its own edge; once it has hold, something of it leaves the sign: a drop under it, bubbles off it, flames over it,
 * needles round it, a second sign beside it. A dozen to twenty pixels, so all of it is drawn in a few strokes on a plain canvas.
 */

import { AIL_COLOUR, type AfflictionId } from '../data/afflictions';
import { MARK } from '../data/gaugeTuning';
import { blend } from './hudKit';
import type { PhialNow } from './phialMotion';
import { SIGNS } from './signs';

type Ctx = CanvasRenderingContext2D;

/** A sign cut out once for each size it is seen at: its shape, the dark it lies on, itself unlit; and where its foot and its head are. */
interface Cut {
  readonly shape: HTMLCanvasElement;
  readonly dark: HTMLCanvasElement;
  readonly dull: HTMLCanvasElement;
  readonly top: number;
  readonly tall: number;
  readonly left: number;
  readonly wide: number;
}

const { pad, halo } = MARK;
const TAU = Math.PI * 2;
const cuts = new Map<string, Cut>();
const h1 = (n: number): number => {
  const s = Math.sin(n * 91.3458 + 4.7) * 47453.5453;
  return s - Math.floor(s);
};

/** The colours of each matter: its depth, its body, its light edge. */
const MATTER: Readonly<Record<AfflictionId, readonly [deep: string, body: string, edge: string]>> = {
  bleed: ['#8e1a10', '#d63d2c', '#ffa48f'],
  poison: ['#6d6f1c', '#aeb43a', '#f0f0a0'],
  burn: ['#b93b0c', '#f28a30', '#ffe6a4'],
  frost: ['#7fa6ba', '#c4e2ef', '#ffffff'],
  delirium: ['#6d4690', '#b489d8', '#f0dcff'],
};

const sheet = (w: number, h: number): [HTMLCanvasElement, Ctx] => {
  const c = document.createElement('canvas');
  [c.width, c.height] = [w, h];
  return [c, c.getContext('2d')!];
};

function cut(kind: AfflictionId, size: number, sharp: number): Cut {
  const key = `${kind} ${size} ${sharp}`;
  const had = cuts.get(key);
  if (had) return had;
  const side = Math.round((size + pad * 2) * sharp);
  const font = `${size}px 'Seventy Signs'`;
  const sign = SIGNS[kind];
  let [x, y, top, tall, left, wide] = [0, 0, 0, size, 0, size];
  const draw = (style: string, line = 0): HTMLCanvasElement => {
    const [c, ctx] = sheet(side, side);
    ctx.setTransform(sharp, 0, 0, sharp, pad * sharp, pad * sharp);
    Object.assign(ctx, { font, fillStyle: style, strokeStyle: style, lineWidth: line, lineJoin: 'round' });
    const m = ctx.measureText(sign);
    [wide, tall] = [m.actualBoundingBoxLeft + m.actualBoundingBoxRight, m.actualBoundingBoxAscent + m.actualBoundingBoxDescent];
    x = (size - wide) / 2 + m.actualBoundingBoxLeft;
    y = (size - tall) / 2 + m.actualBoundingBoxAscent;
    [top, left] = [(size - tall) / 2, (size - wide) / 2];
    if (line) ctx.strokeText(sign, x, y);
    ctx.fillText(sign, x, y);
    return c;
  };
  const made: Cut = { dark: draw('rgba(5,4,8,.9)', halo * 2), dull: draw(blend(AIL_COLOUR[kind], '#8d8577', 0.66)), shape: draw('#fff'), top, tall, left, wide };
  if (document.fonts?.check?.(font, sign) !== false) cuts.set(key, made); // (kept once its face has come)
  return made;
}

/** The line its matter ends in over the sign, at `x` of 0..1 across it. */
function edge(kind: AfflictionId, x: number, s: PhialNow, time: number, size: number): number {
  const k = size / 17;
  if (kind === 'bleed') return -1.1 * k * Math.sin(x * Math.PI) * (1 + 0.8 * beat(s));
  if (kind === 'poison') return 0.7 * k * Math.sin(x * 7 + time * 1.7);
  if (kind === 'burn') return 2.3 * k * (h1(Math.floor(x * 7) + Math.floor(time * 5) * 0.37) - 0.5);
  if (kind === 'frost') return Math.floor(x * 9) % 2 ? 1.5 * k : -1.5 * k;
  return 1.3 * k * Math.sin(x * 5 - time * 1.9) + 0.6 * k * Math.sin(x * 11 + time * 2.7);
}

const beat = (s: PhialNow): number => {
  const at = s.beat % 1;
  return Math.exp(-at * 8) + 0.5 * Math.exp(-(((at - 0.25) / 0.06) ** 2));
};

const dot = (ctx: Ctx, x: number, y: number, r: number): void => {
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0, r), 0, TAU);
};

/** What fills the sign, up to `share` of it. */
function fills(ctx: Ctx, kind: AfflictionId, c: Cut, s: PhialNow, share: number, time: number, size: number): void {
  const [deep, body, light] = MATTER[kind];
  const level = c.top + c.tall * (1 - share);
  const foot = c.top + c.tall + 1;
  const g = ctx.createLinearGradient(0, Math.min(level, foot - 2), 0, foot);
  g.addColorStop(0, body);
  g.addColorStop(kind === 'burn' ? 1 : 0.55, body);
  g.addColorStop(1, deep);
  const steps = 18;
  const line = (by: number): void => {
    for (let i = 0; i <= steps; i++) ctx.lineTo(c.left - 1 + ((c.wide + 2) * i) / steps, level + (share < 1 ? edge(kind, i / steps, s, time, size) : -4) + by);
  };
  ctx.fillStyle = g;
  ctx.beginPath();
  line(0);
  ctx.lineTo(c.left + c.wide + 1, foot);
  ctx.lineTo(c.left - 1, foot);
  ctx.fill();
  const k = size / 17;
  if (kind === 'poison') {
    for (let i = 0; i < 4; i++) {
      const at = (time * (0.2 + 0.12 * h1(i)) + h1(i + 5)) % 1;
      ctx.fillStyle = light;
      dot(ctx, c.left + c.wide * (0.18 + 0.66 * h1(i + 9)), foot - (foot - level) * at, 1.15 * k * at);
      ctx.fill();
    }
  } else if (kind === 'burn') {
    for (let i = 0; i < 7; i++) {
      ctx.fillStyle = `rgba(${i % 2 ? '120,24,6' : '255,226,150'},${(0.3 + 0.35 * Math.sin(time * (2 + h1(i) * 3) + i)).toFixed(2)})`;
      dot(ctx, c.left + c.wide * h1(i + 2), level + (foot - level) * h1(i + 12), 2 * k);
      ctx.fill();
    }
  } else if (kind === 'frost') {
    ctx.strokeStyle = 'rgba(84,122,146,.75)';
    ctx.lineWidth = 0.8 * k;
    for (let i = -1; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(c.left + i * 5 * k, foot);
      ctx.lineTo(c.left + i * 5 * k + 9 * k, c.top);
      ctx.stroke();
    }
  } else if (kind === 'bleed') {
    ctx.fillStyle = `rgba(255,120,90,${(0.1 + 0.42 * beat(s) * (0.35 + 0.65 * s.lit)).toFixed(2)})`;
    ctx.fillRect(0, level - 2, size, foot);
  } else {
    ctx.strokeStyle = 'rgba(244,226,255,.5)';
    ctx.lineWidth = 1.1 * k;
    ctx.beginPath();
    for (let i = 0; i <= 10; i++) ctx.lineTo(c.left + (c.wide * i) / 10, foot - (foot - level) * (0.45 + 0.3 * Math.sin(i * 0.9 + time * 1.6)));
    ctx.stroke();
  }
  if (share >= 1) return;
  ctx.strokeStyle = light;
  ctx.lineWidth = 1.1 * k;
  ctx.beginPath();
  line(0.5);
  ctx.stroke();
}

/** What leaves the sign while it has hold: behind it where `front` is false. */
function about(ctx: Ctx, kind: AfflictionId, c: Cut, s: PhialNow, time: number, size: number, front: boolean): void {
  const on = s.lit * (1 - Math.min(1, s.ends * 2.5));
  if (on <= 0.02) return;
  const [deep, body, light] = MATTER[kind];
  const k = size / 17;
  const gust = Math.exp(-s.took * 3.5);
  const foot = c.top + c.tall;
  ctx.globalAlpha = Math.min(1, on * 1.4);
  if (kind === 'burn' && !front) {
    for (const [tint, tall] of [[deep, 1.25], [body, 1], [light, 0.55]] as const) {
      ctx.fillStyle = tint;
      for (let i = 0; i < 4; i++) {
        const x = c.left + c.wide * (0.16 + 0.225 * i);
        const up = (3.2 + 4.2 * (0.5 + 0.5 * Math.sin(time * (7 + i * 1.7) + i * 2.1)) * (0.6 + 0.4 * Math.sin(time * 11 + i)) + 5 * gust) * k * tall * on;
        const root = c.top + c.tall * (i === 1 || i === 2 ? 0.2 : 0.45);
        ctx.beginPath();
        ctx.moveTo(x - 2.5 * k, root);
        ctx.quadraticCurveTo(x - 2.1 * k, root - up * 0.55 - 2 * k, x + Math.sin(time * 6 + i) * 1.1 * k, root - up - 2.6 * k);
        ctx.quadraticCurveTo(x + 2.3 * k, root - up * 0.45 - 2 * k, x + 2.5 * k, root);
        ctx.fill();
      }
    }
  } else if (kind === 'frost' && !front) {
    ctx.fillStyle = light;
    const [mx, my, r] = [c.left + c.wide / 2, c.top + c.tall / 2, c.tall * 0.4];
    for (let i = 0; i < 14; i++) {
      const a = ((i + 0.5) / 14) * TAU;
      const long = r + (2.6 + 3.2 * h1(i + 3) + 5 * gust) * k * on;
      ctx.beginPath();
      ctx.moveTo(mx + Math.cos(a - 0.2) * r * 0.8, my + Math.sin(a - 0.2) * r * 0.8);
      ctx.lineTo(mx + Math.cos(a + 0.16) * long, my + Math.sin(a + 0.16) * long);
      ctx.lineTo(mx + Math.cos(a + 0.2) * r * 0.8, my + Math.sin(a + 0.2) * r * 0.8);
      ctx.fill();
    }
  } else if (kind === 'bleed' && front) {
    for (let i = 0; i < 2; i++) {
      const at = (s.beat * 0.55 + i * 0.5) % 1;
      const falls = Math.max(0, at - 0.5) * 2;
      const [x, y, r] = [c.left + c.wide * (i ? 0.69 : 0.34), foot - 1.2 * k + 5.5 * k * falls * falls, 1.7 * k * Math.min(1, at * 2) * (1 - 0.35 * falls)];
      ctx.globalAlpha = on * (1 - falls ** 3);
      ctx.fillStyle = 'rgba(5,4,8,.8)';
      dot(ctx, x, y, r + 0.7 * k);
      ctx.fill();
      ctx.fillStyle = body;
      dot(ctx, x, y, r);
      ctx.fill();
    }
  } else if (kind === 'poison' && front) { // they come loose from the cap and rise off it, so that it keeps its shape
    for (let i = 0; i < 3; i++) {
      const at = (time * (0.3 + 0.08 * h1(i + 4)) + i * 0.37) % 1;
      const rises = Math.max(0, at - 0.28) / 0.72;
      const bursts = at > 0.9;
      const r = (1.2 + 0.4 * h1(i + 6) + 0.5 * gust) * k * Math.min(1, at * 3.6) * (bursts ? 1.4 : 1) * on;
      const side = i - 1;
      const x = c.left + c.wide * (0.5 + 0.3 * side) + Math.sin(time * 2.2 + i * 2) * 0.5 * k * rises;
      const y = c.top + c.tall * 0.1 * side * side - (0.2 + (5.4 - 0.8 * Math.abs(side)) * rises) * k;
      ctx.globalAlpha = bursts ? 0.45 : 1;
      ctx.fillStyle = 'rgba(5,4,8,.8)';
      dot(ctx, x, y, r + 0.7 * k);
      ctx.fill();
      ctx.fillStyle = bursts ? light : body;
      dot(ctx, x, y, r);
      ctx.fill();
      ctx.fillStyle = light;
      dot(ctx, x - r * 0.25, y - r * 0.3, r * 0.45);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

/** The sheet a sign's matter is laid on before it is cut to the sign: one for all, made as the first is drawn. */
let laid: [HTMLCanvasElement, Ctx] | undefined;

/** Its matter, as far as it has come, cut to the sign; pale for the moment in which it takes hold. */
function filled(kind: AfflictionId, c: Cut, s: PhialNow, share: number, time: number, size: number, sharp: number): HTMLCanvasElement {
  const side = c.shape.width;
  laid ??= sheet(side, side);
  const [made, stuff] = laid;
  if (made.width !== side || made.height !== side) [made.width, made.height] = [side, side];
  stuff.setTransform(1, 0, 0, 1, 0, 0);
  stuff.globalCompositeOperation = 'source-over';
  stuff.clearRect(0, 0, side, side);
  stuff.setTransform(sharp, 0, 0, sharp, pad * sharp, pad * sharp);
  fills(stuff, kind, c, s, share, time, size);
  stuff.setTransform(1, 0, 0, 1, 0, 0);
  const flash = Math.exp(-s.took * 6);
  if (flash > 0.02) {
    stuff.fillStyle = `rgba(255,250,236,${(flash * 0.9).toFixed(3)})`;
    stuff.fillRect(0, 0, side, side);
  }
  stuff.globalCompositeOperation = 'destination-in';
  stuff.drawImage(c.shape, 0, 0);
  return made;
}

/** Draws the sign of `kind`, `size` pixels large, `sharp` of the canvas's to one of them, as `s` has it. */
export function drawMark(ctx: Ctx, kind: AfflictionId, s: PhialNow, time: number, size: number, sharp: number): void {
  const c = cut(kind, size, sharp);
  const side = c.shape.width;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, side, side);
  const place = (to: Ctx): void => to.setTransform(sharp, 0, 0, sharp, pad * sharp, pad * sharp);
  place(ctx);
  about(ctx, kind, c, s, time, size, false);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const share = Math.max(s.fill, s.rest, s.lit) * (s.ends > 0 && s.lit > 0.5 ? 1 - s.ends : 1);
  const matter = share > 0.01 ? filled(kind, c, s, share, time, size, sharp) : null;
  const apart = matter && kind === 'delirium' ? (s.lit * 2.6 + 7 * Math.exp(-s.took * 3.5) * s.lit) * (1 - s.ends) * (size / 17) * sharp : 0;
  if (matter && apart > 0.05) { // seen twice, and a third time, behind itself
    ctx.globalAlpha = 0.6;
    ctx.drawImage(matter, Math.sin(time * 1.3) * apart, Math.cos(time * 0.9) * apart * 0.9);
    ctx.globalAlpha = 0.42;
    ctx.drawImage(matter, Math.sin(time * 0.8 + 2.4) * apart, Math.cos(time * 1.5 + 1) * apart);
    ctx.globalAlpha = 1;
  }
  ctx.drawImage(c.dark, 0, 0);
  ctx.drawImage(c.dull, 0, 0);
  if (matter) ctx.drawImage(matter, 0, 0);
  place(ctx);
  about(ctx, kind, c, s, time, size, true);
}

/** How large the canvas of a sign is, in the HUD's pixels. */
export const markSide = (size: number): number => size + pad * 2;
