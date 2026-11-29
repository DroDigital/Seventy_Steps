/**
 * What the grimoire is drawn with (2026-11-29; ui/skins/tome.ts): a rounded board of mottled hide with its tooled lines and brass corners, the
 * Elder Sign as a path, and the glyphs of no alphabet that stand down its margins. Canvas paths and fills only.
 */

import { rng, type Pt } from './skinKit';

export const GILT = '196,160,92';
export const VIOLET = '150,108,232';
/** A rounded rectangle's path. */
export function rounded(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

/** The Elder Sign about (x, y): the five-pointed star, the ring about it and the eye at its heart whose pupil is a flame. A path only. */
export function elderSign(g: CanvasRenderingContext2D, x: number, y: number, r: number, turn = 0): void {
  g.beginPath();
  for (let i = 0; i <= 5; i++) {
    const a = turn - Math.PI / 2 + (i * 4 * Math.PI) / 5;
    g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  g.moveTo(x + r * 1.12, y);
  g.arc(x, y, r * 1.12, 0, Math.PI * 2);
  const e = r * 0.3;
  g.moveTo(x - e, y);
  g.quadraticCurveTo(x, y - e * 0.8, x + e, y);
  g.quadraticCurveTo(x, y + e * 0.8, x - e, y);
  g.moveTo(x, y + e * 0.3);
  g.quadraticCurveTo(x - e * 0.3, y, x, y - e * 0.42);
  g.quadraticCurveTo(x + e * 0.3, y, x, y + e * 0.3);
}

/** A glyph of no alphabet: a few strokes between the nine points of a small square, the same for the same seed. A path only. */
export function glyph(g: CanvasRenderingContext2D, x: number, y: number, s: number, seed: number): void {
  const r = rng(seed * 2654435761);
  const node = (): Pt => [x + (Math.floor(r() * 3) - 1) * s, y + (Math.floor(r() * 3) - 1) * s];
  g.beginPath();
  let [px, py] = node();
  g.moveTo(px, py);
  for (let i = 0; i < 4; i++) {
    const [nx, ny] = node();
    if (r() < 0.3) g.quadraticCurveTo(px, ny, nx, ny);
    else g.lineTo(nx, ny);
    [px, py] = [nx, ny];
  }
  if (r() < 0.5) {
    g.moveTo(x + s * 0.5, y - s * 1.3);
    g.arc(x, y - s * 1.3, s * 0.5, 0, Math.PI * 2);
  }
}

/** Leather: a dark hide, mottled, with the tooled double line and a brass plate and rivet at each corner. */
export function board(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, seed: number): void {
  const hide = g.createLinearGradient(x, y, x + w, y + h);
  hide.addColorStop(0, '#231512');
  hide.addColorStop(0.5, '#170e0c');
  hide.addColorStop(1, '#0d0807');
  rounded(g, x, y, w, h, 9);
  g.fillStyle = hide;
  g.fill();
  g.save();
  g.clip();
  const r = rng(seed);
  for (let i = 0; i < 60; i++) { // the hide's mottle, and where hands have worn it
    const [cx, cy, rad] = [x + r() * w, y + r() * h, 14 + r() * 60];
    const s = g.createRadialGradient(cx, cy, 0, cx, cy, rad);
    s.addColorStop(0, r() < 0.45 ? 'rgba(96,52,36,.13)' : 'rgba(0,0,0,.2)');
    s.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = s;
    g.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
  }
  g.restore();
  for (const [inset, a] of [[6, 0.34], [10, 0.16]] as const) { // the tooled lines
    rounded(g, x + inset, y + inset, w - inset * 2, h - inset * 2, 5);
    g.strokeStyle = `rgba(${GILT},${a})`;
    g.lineWidth = 1;
    g.stroke();
  }
  for (const [cx, cy, sx, sy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]] as const) { // brass corners
    const plate = g.createLinearGradient(cx, cy, cx + sx * 26, cy + sy * 26);
    plate.addColorStop(0, '#6f5a34');
    plate.addColorStop(1, '#2e2516');
    g.beginPath();
    g.moveTo(cx + sx * 3, cy + sy * 3);
    g.lineTo(cx + sx * 30, cy + sy * 3);
    g.quadraticCurveTo(cx + sx * 14, cy + sy * 14, cx + sx * 3, cy + sy * 30);
    g.closePath();
    g.fillStyle = plate;
    g.fill();
    g.strokeStyle = 'rgba(0,0,0,.5)';
    g.stroke();
    g.beginPath();
    g.arc(cx + sx * 10, cy + sy * 10, 2.2, 0, Math.PI * 2);
    g.fillStyle = '#a58a52';
    g.fill();
  }
}
