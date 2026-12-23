/** Architectural relief under the cornice of a roofed hall, leaving the doorways clear. */

import type { Rng } from '../core/rng';
import type { Frieze } from '../data/dungeonLooks';
import { DUNGEON } from '../data/tuning';
import type { DungeonLayout, RoomLayout } from '../world/dungeonKit';
import type { Out, Wall } from './dungeonFurniture';
import { scaleRgb, type Rgb } from './palette';
import { doorsOn, SIDES, slab, stroke, wallOf } from './roomWalls';

const BAND = { low: 4.2, high: 4.9 } as const;
const WOOD: Rgb = [0.4, 0.33, 0.27];

type Mark = (w: Wall, y: number, s: number, c: Rgb, out: Out) => void;

/** One repeat of each motif about `s`, and how far apart they stand. */
const MOTIFS: Record<Exclude<Frieze, 'none' | 'boards'>, { pitch: number; mark: Mark }> = {
  dentils: { pitch: 0.42, mark: (w, y, s, c, out) => void out.trim.push(slab(w, y, s, 0.0725, 0.193, 0.145, 0.24, BAND.low + 0.1, scaleRgb(c, 0.9))) },
  meander: {
    pitch: 1.2,
    mark: (w, y, s, c, out) => {
      const [a, b, k] = [BAND.low + 0.08, BAND.high - 0.08, scaleRgb(c, 0.88)];
      const seg = (s0: number, y0: number, s1: number, y1: number): number => out.trim.push(stroke(w, y, s + s0, y0, s + s1, y1, 0.065, 0.07, 0.1, k));
      seg(-0.6, a, 0.45, a); seg(0.45, a, 0.45, b); seg(0.45, b, -0.35, b); seg(-0.35, b, -0.35, a + 0.24); seg(-0.35, a + 0.24, 0.2, a + 0.24); seg(0.2, a + 0.24, 0.2, b - 0.22);
    },
  },
  waves: {
    pitch: 0.9,
    mark: (w, y, s, c, out) => {
      const mid = (BAND.low + BAND.high) / 2;
      for (let k = 0; k < 6; k++) { // a running scroll: a crest that curls back on itself
        const [t0, t1] = [(k / 6) * Math.PI * 1.6, ((k + 1) / 6) * Math.PI * 1.6];
        const at = (t: number): [number, number] => [s - 0.4 + t * 0.2 + Math.sin(t) * 0.12, mid - Math.cos(t) * 0.2];
        const [[s0, y0], [s1, y1]] = [at(t0), at(t1)];
        out.trim.push(stroke(w, y, s0, y0, s1, y1, 0.065, 0.07, 0.1, scaleRgb(c, 0.86)));
      }
    },
  },
};

/** The free stretches of a wall: from one end to the other, less a doorway's breadth and a pace either side of each. */
function stretches(d: DungeonLayout, r: RoomLayout, side: (typeof SIDES)[number], inner: number): [number, number][] {
  const doors = doorsOn(d, r, side).sort((a, b) => a - b);
  const out: [number, number][] = [];
  let from = -inner + 0.3;
  for (const s of doors) {
    if (s - DUNGEON.door / 2 - 0.4 > from) out.push([from, s - DUNGEON.door / 2 - 0.4]);
    from = s + DUNGEON.door / 2 + 0.4;
  }
  if (inner - 0.3 > from) out.push([from, inner - 0.3]);
  return out;
}

/** A hall's frieze round its four walls (or its wainscot), into `out`. */
export function frieze(kind: Frieze, d: DungeonLayout, r: RoomLayout, c: Rgb, out: Out, rng: Rng): void {
  if (kind === 'none') return;
  const inner = r.half - DUNGEON.wall / 2;
  for (const side of SIDES) {
    const w = wallOf(r, side, inner);
    for (const [a, b] of stretches(d, r, side, inner)) {
      if (kind === 'boards') { // a wainscot: a rail and a skirting, boards between
        // Bring the wainscot's skirting in front of the wall's 8 cm plinth.
        out.beam.push(slab(w, r.level, (a + b) / 2, 0.0525, b - a, 0.105, 0.1, 1.1, scaleRgb(WOOD, 1.1)), slab(w, r.level, (a + b) / 2, 0.0625, b - a, 0.125, 0.2, 0, scaleRgb(WOOD, 0.8)));
        for (let s = a + 0.35; s < b - 0.2; s += 0.7) out.beam.push(slab(w, r.level, s, 0.0325, 0.62, 0.065, 0.9, 0.2, scaleRgb(WOOD, 0.9 + rng() * 0.2)));
        continue;
      }
      const m = MOTIFS[kind];
      out.trim.push(slab(w, r.level, (a + b) / 2, 0.0425, b - a, 0.085, 0.08, BAND.low - 0.12, scaleRgb(c, 0.85)), slab(w, r.level, (a + b) / 2, 0.0425, b - a, 0.085, 0.08, BAND.high + 0.04, scaleRgb(c, 0.85))); // the band's fillets
      const n = Math.floor((b - a - 0.4) / m.pitch);
      const start = (a + b) / 2 - ((n - 1) * m.pitch) / 2 + 0.021; // (off the round centimetres the wall's own posts stand at: a mark's side lay in one's)
      for (let k = 0; k < n; k++) m.mark(w, r.level, start + k * m.pitch, c, out);
    }
  }
}
