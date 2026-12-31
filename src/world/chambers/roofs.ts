/**
 * How high a chamber's roof is over each place of its floor (2026-12-31, docs/CHAMBERS.md §2 `Roof`): the underside of its vault, dome, rafters or rock, in metres over the floor,
 * as a function of (u, v) in the chamber's own frame. The lens, the flight of a shot, the walls' height and the drawing all take it from here, so that what is seen is what
 * is met. An open court answers Infinity, though its walls end at `high`.
 *
 * A vault over an outline that is not a rectangle is the vault over the rectangle about it, met by the walls where they stand: as a mason builds it. A dome, a corbelled roof and a
 * cave's take their curve from the outline itself: how far out a place is, from the middle (0) to the wall (1). Pure: no Three.js.
 */

import { valueNoise } from '../../core/noise';
import type { Roof, UV } from '../../data/chambers';

export type RoofFn = (u: number, v: number) => number;

const COURSE = 0.35; // metres of a corbelled roof's course

/** How far out a place is in an outline, from its middle (0) to its edge (1), along the line from the middle through it. */
export function farOut(line: readonly UV[], mid: UV, u: number, v: number): number {
  const [du, dv] = [u - mid[0], v - mid[1]];
  if (Math.hypot(du, dv) < 1e-6) return 0;
  let edge = 0; // the farthest crossing of the ray, in lengths of (du, dv)
  for (let i = 0; i < line.length; i++) {
    const [a, b] = [line[i]!, line[(i + 1) % line.length]!];
    const [eu, ev] = [b[0] - a[0], b[1] - a[1]];
    const k = du * ev - dv * eu;
    if (Math.abs(k) < 1e-12) continue;
    const t = ((a[0] - mid[0]) * ev - (a[1] - mid[1]) * eu) / k;
    const s = ((a[0] - mid[0]) * dv - (a[1] - mid[1]) * du) / k;
    if (t > 0 && s >= -1e-9 && s <= 1 + 1e-9) edge = Math.max(edge, t);
  }
  return edge > 0 ? Math.min(1, 1 / edge) : 1;
}

/** Metres from a place to an outline's edge, in its own frame. */
function toEdge(line: readonly UV[], u: number, v: number): number {
  let d = Infinity;
  for (let i = 0; i < line.length; i++) {
    const [a, b] = [line[i]!, line[(i + 1) % line.length]!];
    const [eu, ev] = [b[0] - a[0], b[1] - a[1]];
    const t = Math.min(1, Math.max(0, ((u - a[0]) * eu + (v - a[1]) * ev) / (eu * eu + ev * ev || 1)));
    d = Math.min(d, Math.hypot(u - a[0] - eu * t, v - a[1] - ev * t));
  }
  return d;
}

/** The arch of a vault across its span, `p` from -1 to 1: 0 at its springing, 1 at its crown. */
const roundArch = (p: number): number => Math.sqrt(Math.max(0, 1 - p * p));
const pointedArch = (p: number): number => Math.sqrt(Math.max(0, 4 - (1 + Math.abs(p)) ** 2)) / Math.sqrt(3);
const clamp1 = (p: number): number => Math.min(1, Math.max(-1, p));

/** The box about an outline in its own frame: its middle and half its breadth and length. */
export function frameBox(line: readonly UV[]): { mid: UV; hu: number; hv: number } {
  const [us, vs] = [line.map((p) => p[0]), line.map((p) => p[1])];
  const [u0, u1, v0, v1] = [Math.min(...us), Math.max(...us), Math.min(...vs), Math.max(...vs)];
  return { mid: [(u0 + u1) / 2, (v0 + v1) / 2], hu: (u1 - u0) / 2, hv: (v1 - v0) / 2 };
}

/** The roof over an outline. */
export function roofOver(roof: Roof, high: number, line: readonly UV[]): RoofFn {
  const { mid, hu, hv } = frameBox(line);
  const across = (u: number): number => clamp1((u - mid[0]) / hu);
  const alongV = (v: number): number => clamp1((v - mid[1]) / hv);
  switch (roof.kind) {
    case 'flat':
    case 'beams':
    case 'slabs':
    case 'night':
      return () => high;
    case 'sky':
      return () => Infinity;
    case 'truss':
      return (u) => high + roof.rise * (1 - Math.abs(across(u)));
    case 'barrel':
      return roof.across ? (_, v) => high + roof.rise * roundArch(alongV(v)) : (u) => high + roof.rise * roundArch(across(u));
    case 'groin': {
      const arch = roof.pointed ? pointedArch : roundArch;
      const inBay = (p: number, bays: number): number => {
        const at = ((p + 1) / 2) * bays;
        return clamp1((at - Math.min(bays - 1, Math.floor(at))) * 2 - 1);
      };
      return (u, v) => high + roof.rise * Math.max(arch(inBay(across(u), roof.bays[0])), arch(inBay(alongV(v), roof.bays[1])));
    }
    case 'dome':
      return (u, v) => (roof.eye && Math.hypot(u - mid[0], v - mid[1]) < roof.eye ? Infinity : high + roof.rise * roundArch(farOut(line, mid, u, v)));
    case 'corbel': {
      const n = Math.max(2, Math.round(roof.rise / COURSE));
      return (u, v) => high + (roof.rise * Math.floor((1 - farOut(line, mid, u, v)) * n + 1e-6)) / n;
    }
    case 'cave': {
      const reach = Math.min(hu, hv, 5);
      return (u, v) => {
        const w = Math.min(1, toEdge(line, u, v) / reach);
        return high + roof.rise * (w * (2 - w) * 0.85 + 0.15 * valueNoise(u * 0.31 + 9.7, v * 0.31 - 4.1, 77));
      };
    }
    case 'slant': {
      const share: RoofFn = roof.toward === 'u+' ? across : roof.toward === 'u-' ? (u) => -across(u) : roof.toward === 'v+' ? (_, v) => alongV(v) : (_, v) => -alongV(v);
      return (u, v) => high + ((roof.low - high) * (1 + share(u, v))) / 2;
    }
  }
}

/** The highest a roof goes over its floor; an open court's walls. */
export const crownOf = (roof: Roof, high: number): number => ('rise' in roof ? high + roof.rise : roof.kind === 'slant' ? Math.max(high, roof.low) : high);
