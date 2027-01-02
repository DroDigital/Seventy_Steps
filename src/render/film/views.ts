/**
 * What hangs and lies about a compartment of 1928 (2026-12-26): the brown prints of the line's resorts under their glass, and the linen with a worked edge where heads
 * rest. Drawn on canvases (paper.ts), so the lamps light them as they light the rest. Render only.
 */

import * as THREE from 'three';
import { createRng } from '../../core/rng';
import { agedPaper, drawnOn, drawnSheet, type Drawn } from './paper';

type Ctx = CanvasRenderingContext2D;
type Rng = () => number;

const INK = (dark: number, much = 1): string => `rgba(${Math.round(214 - 172 * dark)},${Math.round(194 - 166 * dark)},${Math.round(150 - 134 * dark)},${much})`;

/** The line of a hill or a shore from `x0` to `x1`: halved and halved again, each half a little off. */
function skyline(rng: Rng, x0: number, x1: number, y0: number, y1: number, rough: number): [number, number][] {
  let line: [number, number][] = [[x0, y0], [x1, y1]];
  for (let k = 0, off = rough; k < 7; k++, off *= 0.52)
    line = line.flatMap((p, i) => (i ? [[(line[i - 1][0] + p[0]) / 2, (line[i - 1][1] + p[1]) / 2 + (rng() - 0.5) * off] as [number, number], p] : [p]));
  return line;
}

function land(ctx: Ctx, line: readonly [number, number][], foot: number, dark: string): void {
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.moveTo(line[0][0], foot);
  for (const [x, y] of line) ctx.lineTo(x, y);
  ctx.lineTo(line[line.length - 1][0], foot);
  ctx.fill();
}

/** A pine, its boughs in tiers. */
function pine(ctx: Ctx, rng: Rng, x: number, foot: number, tall: number): void {
  ctx.fillStyle = INK(0.9 + 0.08 * rng());
  ctx.fillRect(x - tall * 0.012, foot - tall, tall * 0.024, tall);
  for (let k = 0; k < 13; k++) {
    const [y, wide] = [foot - tall * (0.98 - 0.066 * k), tall * (0.02 + 0.017 * k)];
    ctx.beginPath();
    ctx.moveTo(x, y - tall * 0.05);
    ctx.lineTo(x - wide * (0.8 + 0.4 * rng()), y + tall * 0.045);
    ctx.lineTo(x + wide * (0.8 + 0.4 * rng()), y + tall * (0.035 + 0.02 * rng()));
    ctx.fill();
  }
}

function sky(ctx: Ctx, rng: Rng, w: number, horizon: number): void {
  const g = ctx.createLinearGradient(0, 0, 0, horizon);
  g.addColorStop(0, INK(0.42));
  g.addColorStop(1, INK(0.02));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, horizon + 1);
  for (let i = 0; i < 90; i++) { // banks of cloud, lit from over the horizon
    const [x, y, r] = [rng() * w, horizon * (0.12 + 0.7 * rng() ** 1.3), w * (0.02 + 0.06 * rng())];
    const puff = ctx.createRadialGradient(x, y, 0, x, y, r);
    const tone = INK(rng() < 0.6 ? 0 : 0.5, 0.16);
    puff.addColorStop(0, tone);
    puff.addColorStop(1, INK(0, 0));
    ctx.fillStyle = puff;
    ctx.fillRect(x - r, y - r * 0.4, 2 * r, r * 0.8);
  }
}

function water(ctx: Ctx, rng: Rng, w: number, h: number, from: number): void {
  const g = ctx.createLinearGradient(0, from, 0, h);
  g.addColorStop(0, INK(0.2));
  g.addColorStop(1, INK(0.72));
  ctx.fillStyle = g;
  ctx.fillRect(0, from, w, h - from);
  for (let i = 0; i < 900; i++) {
    const near = rng();
    const y = from + (h - from) * near ** 1.6;
    ctx.fillStyle = rng() < 0.5 ? INK(0, 0.22) : INK(0.9, 0.16);
    ctx.fillRect(rng() * w, y, w * (0.008 + 0.05 * near), 1 + 1.6 * near);
  }
}

/** A headland with its light and a great wooden hotel, and boats before it. */
function shore(ctx: Ctx, rng: Rng, w: number, h: number): void {
  const level = h * 0.56;
  sky(ctx, rng, w, level);
  land(ctx, skyline(rng, -2, w * 0.7, level * 0.84, level, h * 0.07), level, INK(0.3));
  water(ctx, rng, w, h, level);
  const cliff = skyline(rng, w * 0.45, w + 2, level + h * 0.02, h * 0.3, h * 0.12);
  land(ctx, cliff, level + h * 0.05, INK(0.66));
  for (let i = 0; i < 260; i++) { // the cliff's own cracks
    const [x, y] = cliff[Math.floor(rng() * cliff.length)];
    ctx.strokeStyle = INK(rng() < 0.4 ? 0.25 : 0.95, 0.4);
    ctx.beginPath();
    ctx.moveTo(x, y + rng() * h * 0.05);
    ctx.lineTo(x + (rng() - 0.5) * w * 0.02, Math.min(level + h * 0.04, y + h * (0.05 + 0.2 * rng())));
    ctx.stroke();
  }
  const top = (x: number): number => cliff.reduce((best, p) => (Math.abs(p[0] - x) < Math.abs(best[0] - x) ? p : best))[1];
  const lamp = w * 0.62;
  ctx.fillStyle = INK(0.05);
  ctx.beginPath();
  ctx.moveTo(lamp - w * 0.013, top(lamp) + 4);
  ctx.lineTo(lamp - w * 0.008, top(lamp) - h * 0.16);
  ctx.lineTo(lamp + w * 0.008, top(lamp) - h * 0.16);
  ctx.lineTo(lamp + w * 0.013, top(lamp) + 4);
  ctx.fill();
  ctx.fillStyle = INK(0.92);
  ctx.fillRect(lamp - w * 0.01, top(lamp) - h * 0.2, w * 0.02, h * 0.04);
  const [left, wide, foot] = [w * 0.74, w * 0.22, top(w * 0.8) + h * 0.04];
  ctx.fillStyle = INK(0.12);
  ctx.fillRect(left, foot - h * 0.13, wide, h * 0.15);
  ctx.fillStyle = INK(0.8);
  ctx.fillRect(left - 3, foot - h * 0.155, wide + 6, h * 0.03);
  for (const x of [left, left + wide * 0.82]) {
    ctx.fillStyle = INK(0.18);
    ctx.fillRect(x, foot - h * 0.2, wide * 0.18, h * 0.2);
    ctx.fillStyle = INK(0.86);
    ctx.beginPath();
    ctx.moveTo(x - 3, foot - h * 0.2);
    ctx.lineTo(x + wide * 0.09, foot - h * 0.29);
    ctx.lineTo(x + wide * 0.18 + 3, foot - h * 0.2);
    ctx.fill();
  }
  for (let r = 0; r < 3; r++) for (let i = 0; i < 17; i++) ctx.fillRect(left + wide * (0.02 + 0.058 * i), foot - h * (0.108 - 0.04 * r), wide * 0.022, h * 0.022);
  for (const [x, y, s] of [[0.2, 0.7, 1], [0.34, 0.62, 0.55], [0.09, 0.6, 0.42]]) {
    ctx.fillStyle = INK(0.02);
    ctx.beginPath();
    ctx.moveTo(w * x, h * (y - 0.17 * s));
    ctx.lineTo(w * x, h * y);
    ctx.lineTo(w * (x + 0.06 * s), h * y);
    ctx.fill();
    ctx.fillStyle = INK(0.95);
    ctx.fillRect(w * (x - 0.03 * s), h * (y + 0.008), w * 0.09 * s, h * 0.02 * s);
  }
  land(ctx, skyline(rng, -2, w * 0.42, h * 0.84, h * 1.02, h * 0.08), h, INK(0.94));
}

/** Hills one behind another, a lake that lies under them, and pines before it. */
function hills(ctx: Ctx, rng: Rng, w: number, h: number): void {
  const level = h * 0.62;
  sky(ctx, rng, w, level);
  [0.18, 0.34, 0.5].forEach((dark, i) => land(ctx, skyline(rng, -2, w + 2, h * (0.3 + 0.1 * i + 0.08 * rng()), h * (0.34 + 0.08 * i), h * (0.34 - 0.06 * i)), level, INK(dark)));
  water(ctx, rng, w, h, level);
  land(ctx, skyline(rng, -2, w + 2, h * 0.9, h * 0.8, h * 0.08), h, INK(0.9));
  for (let i = 0; i < 26; i++) {
    const x = rng();
    if (x < 0.3 || x > 0.68) pine(ctx, rng, w * x, h * (0.93 + 0.05 * rng()), h * (0.3 + 0.42 * rng()));
  }
}

/** A brown print in its mount, `w` by `h` metres, facing +z. */
export function resort(w: number, h: number, of: 'shore' | 'hills'): THREE.Mesh {
  const { mesh, ctx, changed } = drawnSheet(w, h, 2600);
  const rng = createRng(of === 'shore' ? 1908 : 1911);
  agedPaper(ctx, '#c9b98f', false);
  const [W, H, by] = [ctx.canvas.width, ctx.canvas.height, Math.round(ctx.canvas.height * 0.1)];
  ctx.save();
  ctx.beginPath();
  ctx.rect(by, by, W - 2 * by, H - 2.5 * by);
  ctx.clip();
  ctx.translate(by, by);
  (of === 'shore' ? shore : hills)(ctx, rng, W - 2 * by, H - 2.5 * by);
  for (let y = 0; y < H; y += 3) { // ruled as a print is
    ctx.fillStyle = INK(y % 2, 0.09);
    ctx.fillRect(0, y, W, 1);
  }
  ctx.restore();
  ctx.strokeStyle = INK(0.8, 0.6);
  ctx.lineWidth = 2;
  ctx.strokeRect(by, by, W - 2 * by, H - 2.5 * by);
  ctx.strokeStyle = INK(0.7, 0.35);
  ctx.strokeRect(by * 0.55, by * 0.55, W - 1.1 * by, H - 1.1 * by);
  changed();
  return mesh;
}

const SCALLOPS = 17;

/** Linen with a drawn hem and a crocheted edge, `w` by `h` metres, hung before a face that stands `lies(x, y)` metres out (its own middle at 0, 0). */
export function headCloth(w: number, h: number, lies: (x: number, y: number) => number): Drawn {
  const geo = new THREE.PlaneGeometry(w, h, SCALLOPS * 6, 28);
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const [x, y] = [pos.getX(i), pos.getY(i)];
    const low = Math.min(1, Math.max(0, 0.5 - y / h)); // 0 at its top, 1 at its hem
    const hem = y + 0.011 * low ** 6 * (1 - Math.abs(Math.sin((x / w + 0.5) * SCALLOPS * Math.PI)));
    pos.setY(i, hem);
    pos.setZ(i, lies(x, hem) + 0.004 + 0.0035 * low * (1 + Math.sin(x * 61 + 0.8 * Math.sin(y * 22))) + 0.002 * Math.sin(x * 23 + y * 31));
  }
  geo.computeVertexNormals();
  const drawn = drawnOn(geo, w * 2600, h * 2600, w);
  const { ctx } = drawn;
  const [W, H, rng] = [ctx.canvas.width, ctx.canvas.height, createRng(77)];
  ctx.fillStyle = 'rgb(200,192,170)';
  ctx.fillRect(0, 0, W, H);
  for (let x = 0; x < W; x += 3) {
    ctx.fillStyle = rng() < 0.5 ? `rgba(96,84,60,${0.05 + 0.08 * rng()})` : `rgba(255,250,236,${0.05 + 0.09 * rng()})`;
    ctx.fillRect(x, 0, 1.6, H);
  }
  for (let y = 0; y < H; y += 3) {
    ctx.fillStyle = rng() < 0.5 ? `rgba(96,84,60,${0.05 + 0.08 * rng()})` : `rgba(255,250,236,${0.05 + 0.09 * rng()})`;
    ctx.fillRect(0, y, W, 1.6);
  }
  const worn = ctx.createRadialGradient(W / 2, H * 0.36, 0, W / 2, H * 0.36, W * 0.34); // where heads have been
  worn.addColorStop(0, 'rgba(120,96,56,.22)');
  worn.addColorStop(1, 'rgba(120,96,56,0)');
  ctx.fillStyle = worn;
  ctx.fillRect(0, 0, W, H);
  const lace = H * 0.8;
  ctx.fillStyle = 'rgba(38,46,36,.62)'; // the plush between its threads
  for (let r = 0; r < 4; r++)
    for (let i = 0; i < SCALLOPS * 4; i++) {
      ctx.beginPath();
      ctx.ellipse(((i + (r % 2 ? 0.5 : 0) + 0.5) * W) / (SCALLOPS * 4), lace + H * (0.03 + 0.043 * r), W * 0.0048, H * (r === 3 ? 0.013 : 0.0165), 0, 0, 7);
      ctx.fill();
    }
  for (const [y, tall] of [[lace - H * 0.035, H * 0.016], [H * 0.05, H * 0.012]]) for (let x = 0; x < W; x += W / 150) ctx.fillRect(x, y, W / 330, tall); // the threads drawn out of it
  ctx.strokeStyle = 'rgba(255,250,234,.5)';
  ctx.lineWidth = 3;
  for (const y of [lace - H * 0.045, lace - H * 0.01]) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }
  drawn.changed();
  return drawn;
}
