/**
 * The shape of a gate's veil (2026-12-24; docs/PORTALS.md): it was one flat rectangle in every frame, whose square corners showed past a leaning lintel and
 * under a round arch. Each frame now says its opening (render/gateOpenings.ts), and the veil fills it: the shader reads, from a small texture, how far
 * every point of the opening is from the stone about it, which is where its rim burns, its edge frays and its lens bends. Pure but for the texture.
 */

import * as THREE from 'three';
import { GATE_FRAMES, type GateFrame } from '../data/gateFrames';
import { GATE_OPENING } from './gateOpenings';

export type Outline = readonly (readonly [x: number, y: number])[];

/** What is kept of an outline: the box it is drawn over (a margin past the outline, for the light on its edge), and metres inside it (negative without) over the box. */
export interface OutlineField {
  x0: number;
  y0: number;
  w: number;
  h: number;
  cols: number;
  rows: number;
  /** 0..1: (metres inside + 0.5) / 2.5 */
  data: Uint8Array;
}

/** Metres from (x, y) to the outline, positive inside it. */
export function insideBy(outline: Outline, x: number, y: number): number {
  let [best, inside] = [Infinity, false];
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
    const [[ax, ay], [bx, by]] = [outline[j]!, outline[i]!];
    const [dx, dy] = [bx - ax, by - ay];
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    best = Math.min(best, Math.hypot(x - ax - dx * t, y - ay - dy * t));
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
  }
  return inside ? best : -best;
}

export const FIELD = { cell: 0.05, margin: 0.1, low: 0.5, span: 2.5 } as const;

export function outlineField(outline: Outline): OutlineField {
  const [xs, ys] = [outline.map((p) => p[0]), outline.map((p) => p[1])];
  const [x0, y0] = [Math.min(...xs) - FIELD.margin, Math.min(...ys) - FIELD.margin];
  const [w, h] = [Math.max(...xs) + FIELD.margin - x0, Math.max(...ys) + FIELD.margin - y0];
  const [cols, rows] = [Math.ceil(w / FIELD.cell), Math.ceil(h / FIELD.cell)];
  const data = new Uint8Array(cols * rows);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const d = insideBy(outline, x0 + ((i + 0.5) / cols) * w, y0 + ((j + 0.5) / rows) * h);
    data[j * cols + i] = Math.round(Math.min(1, Math.max(0, (d + FIELD.low) / FIELD.span)) * 255);
  }
  return { x0, y0, w, h, cols, rows, data };
}

const kept = new Map<GateFrame, OutlineField>();

/** A frame's opening, measured once: ahead and off the page's own thread (2026-12-28; render/madeAhead.ts), or where it is first wanted. */
export function openingOf(frame: GateFrame): OutlineField {
  let f = kept.get(frame);
  if (!f) kept.set(frame, (f = outlineField(GATE_OPENING[frame])));
  return f;
}

export const everyOpening = (): (readonly [GateFrame, OutlineField])[] => GATE_FRAMES.map((frame) => [frame, outlineField(GATE_OPENING[frame])]);

/** One measured ahead, kept unless it was wanted before it came. */
export function keepOpening(frame: GateFrame, field: OutlineField): void {
  if (!kept.has(frame)) kept.set(frame, field);
}

export function outlineTexture(f: OutlineField): THREE.DataTexture {
  const tex = new THREE.DataTexture(f.data, f.cols, f.rows, THREE.RedFormat);
  tex.minFilter = tex.magFilter = THREE.LinearFilter;
  tex.unpackAlignment = 1;
  tex.needsUpdate = true;
  return tex;
}
