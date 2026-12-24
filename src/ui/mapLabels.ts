/**
 * The map's names, set without overlapping (playtest round 12: sign names lay over the people's).
 * Each name tries the right of its mark, then the left, above and below (drawn in from the chart's edge); one that finds no free
 * spot is left out, so the names asked for first (the regions, then the Elder Signs) always show.
 * Marks are kept clear as well, and no mark's name is cut by the chart's edge.
 */

import { canvasPeriod, canvasSerif } from './hudKit';

export interface MapLabel {
  text: string;
  x: number; // the mark it names, in canvas pixels
  y: number;
  size: number; // font size, pixels
  color: string;
  gap: number; // pixels between the mark and the name
  centred?: boolean; // a region's name: only where it is asked for, in the period face, its capitals spaced as an old chart's
}

interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

const clear = (b: Box, taken: readonly Box[]): boolean => taken.every((t) => b.x1 <= t.x0 || b.x0 >= t.x1 || b.y1 <= t.y0 || b.y0 >= t.y1);

/** Draws `labels` in order, each where it overlaps no earlier name, none of `marks` (centres, `r` pixels about) and not the corner a `title` stands in. */
export function drawLabels(ctx: CanvasRenderingContext2D, labels: readonly MapLabel[], marks: readonly { x: number; y: number; r: number }[], title?: { w: number; h: number }): void {
  const taken: Box[] = marks.map(({ x, y, r }) => ({ x0: x - r, y0: y - r, x1: x + r, y1: y + r }));
  if (title) taken.push({ x0: 0, y0: 0, x1: title.w, y1: title.h });
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.lineJoin = 'round';
  const wide = ctx.canvas?.width ?? Infinity;
  const inward = (x: number, w: number): number => (x < 0 || x > wide ? x - w / 2 : Math.max(4, Math.min(wide - 4 - w, x - w / 2))); // over or under its mark, and whole where the mark stands by an edge
  ctx.strokeStyle = 'rgba(5,5,6,0.8)';
  for (const l of labels) {
    const spread = l.centred ? l.size * 0.2 : l.size * 0.012;
    ctx.font = l.centred ? `${l.size}px ${canvasPeriod()}` : `500 ${l.size}px ${canvasSerif()}`; // (small names in the face the menus are read in)
    ctx.letterSpacing = `${spread}px`;
    ctx.lineWidth = Math.max(2.5, l.size * 0.27);
    const [w, h] = [ctx.measureText(l.text).width - spread, l.size];
    const spots: readonly [number, number][] = l.centred
      ? [[l.x - w / 2, l.y]]
      : [[l.x + l.gap, l.y - h / 2], [l.x - l.gap - w, l.y - h / 2], [inward(l.x, w), l.y - l.gap - h], [inward(l.x, w), l.y + l.gap]];
    const free = spots.filter(([x, y]) => clear({ x0: x, y0: y, x1: x + w, y1: y + h }, taken));
    const spot = l.centred ? free[0] : free.find(([x]) => x >= 4 && x + w <= wide - 4); // (a name the chart's edge would cut is left out; a region's goes off the chart with its land)
    if (!spot) continue;
    const [x, y] = spot;
    taken.push({ x0: x - 1, y0: y - 1, x1: x + w + 1, y1: y + h + 1 });
    ctx.strokeText(l.text, x, y); // a dark edge, so a name reads over lit ground
    ctx.fillStyle = l.color;
    ctx.fillText(l.text, x, y);
  }
  ctx.textBaseline = 'alphabetic';
  ctx.letterSpacing = '0px';
}
