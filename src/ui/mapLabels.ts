/**
 * The map's names, set without overlapping (playtest round 12: sign names lay over the people's).
 * Each name tries the right of its mark, then the left, above and below (drawn in from the chart's edge), and above and below but off
 * to one side or a little further away; one that finds no free spot is left out, so the names asked for first (the Elder Signs') show
 * before the others. A region's has its whole land to stand in: it goes to the free spot nearest to the middle of its upper edge.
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
  land?: Box; // a region's name: the land it stands in, canvas pixels; it is written in the period face, its capitals spaced as an old chart's
}

export interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** Where a region's name looks for room: steps aside and down from where it is asked for, each as long as its letters are high, the nearest first. */
const AWAY: readonly (readonly [number, number])[] = Array.from({ length: 41 * 41 }, (_, i) => [(i % 41) - 20, Math.floor(i / 41)] as const)
  .sort((a, b) => Math.hypot(...a) - Math.hypot(...b));

const clear = (b: Box, taken: readonly Box[]): boolean => taken.every((t) => b.x1 <= t.x0 || b.x0 >= t.x1 || b.y1 <= t.y0 || b.y0 >= t.y1);

/** Where in its `land` a region's name of `w` by `h` pixels stands: the nearest `free` spot to where it is asked for, if there is one (there, it may be wider than its land). */
function inLand(l: MapLabel, land: Box, w: number, h: number, free: (x: number, y: number) => boolean): [number, number] | undefined {
  for (const [aside, down] of AWAY) {
    const [x, y] = [l.x - w / 2 + aside * h, l.y + down * h];
    const within = x >= land.x0 && x + w <= land.x1 && y + h <= land.y1;
    if ((within || (!aside && !down)) && free(x, y)) return [x, y];
  }
  return undefined;
}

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
    const spread = l.land ? l.size * 0.2 : l.size * 0.012;
    ctx.font = l.land ? `${l.size}px ${canvasPeriod()}` : `500 ${l.size}px ${canvasSerif()}`; // (small names in the face the menus are read in)
    ctx.letterSpacing = `${spread}px`;
    ctx.lineWidth = Math.max(2.5, l.size * 0.27);
    const [w, h] = [ctx.measureText(l.text).width - spread, l.size];
    const [air, over] = l.land ? [h, h * 0.3] : [0, 0]; // kept about a region's name, at its sides (or it reads as one line with the name beside it) and over and under it
    const free = (x: number, y: number): boolean => clear({ x0: x - air, y0: y - over, x1: x + w + air, y1: y + h + over }, taken);
    const along = [inward(l.x, w), l.x - w * 0.3, l.x - w * 0.7, l.x - l.gap / 2, l.x + l.gap / 2 - w]; // over or under its mark: in the middle, then further and further to the right and to the left
    const beside: readonly [number, number][] = [
      [l.x + l.gap, l.y - h / 2], [l.x - l.gap - w, l.y - h / 2],
      ...[l.gap, l.gap + h * 0.4, l.gap + h * 0.8].flatMap((off) => along.flatMap((x): [number, number][] => [[x, l.y - off - h], [x, l.y + off]])),
    ];
    const spot = l.land ? inLand(l, l.land, w, h, free) : beside.find(([x, y]) => x >= 4 && x + w <= wide - 4 && free(x, y)); // (a name the chart's edge would cut is left out; a region's goes off the chart with its land)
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
