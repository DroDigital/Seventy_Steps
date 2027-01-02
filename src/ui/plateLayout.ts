/**
 * Where foes' nameplates go so that none lies over another (playtest round 32: two foes standing
 * together wore their plates on one spot, and the names ran into one unreadable word). Plates are
 * placed in turn, the one that matters most first (the foe locked on to, then the nearest); one that
 * would lie over a plate already placed is lifted above it (or set under it, where a corner of the HUD is above), and one that finds no room within a few
 * lifts is left out (the bar of a foe far behind another's adds nothing), unless it is `keep`'s. Pure.
 */

export interface PlateIn {
  id: number;
  x: number; // the middle of its width, in HUD pixels
  y: number; // its top
  width: number;
  keep?: boolean; // shown wherever it falls
  least?: number; // its top goes no higher than this (the vitals' corner, and the compass's)
  signs?: number; // pixels the signs of what afflicts it take, to its left (`signsWidth`)
}

export interface PlateOut {
  id: number;
  x: number;
  y: number;
}

export const PLATE_HEIGHT = 27; // pixels: a name, its bar, what is worn of its poise, and the space between
export const PLATE_SIDE = 40; // pixels the damage a run of blows adds up to takes, to its right

/** How wide a plate is, by the length of its name (about 7 px a letter at the HUD's size, as little as the bar's 74). */
export const plateWidth = (name: string): number => Math.max(74, Math.round(name.length * 7 + 8));

/** What `signs` small signs of `size` pixels take beside a plate (`.plate .marks` in ui/hudCss.ts). */
export const signsWidth = (signs: number, size: number): number => (signs ? signs * (size + 5) + 4 : 0);

const SIGNS_APART = 5; // pixels more between two plates one over the other where one of them has signs: they are as high as the plate, and would else seem the other's

/** How far apart, one over the other, two plates stand from top to top. */
const clear = (a: PlateIn, b: PlateIn, gap: number): number => PLATE_HEIGHT + gap + (a.signs || b.signs ? SIGNS_APART : 0);

const overlaps = (a: PlateIn, b: PlateIn, gap: number): boolean => {
  const [left, right] = a.x < b.x ? [a, b] : [b, a];
  return right.x - left.x < (a.width + b.width) / 2 + PLATE_SIDE * 0.5 + (right.signs ?? 0) + gap && Math.abs(a.y - b.y) < clear(a, b, gap);
};

/** The plates that find a place, each at its own spot or lifted clear of those placed before it (none placed over another). */
export function layoutPlates(plates: readonly PlateIn[], gap = 2, lifts = 4): PlateOut[] {
  const placed: PlateIn[] = [];
  for (const p of plates) {
    const at = { ...p };
    for (let k = 0; k <= lifts; k++) {
      const over = placed.find((q) => overlaps(at, q, gap));
      if (!over) break;
      const by = clear(at, over, gap);
      const above = over.y - by; // the one it lay on, or under it where there is no going up
      at.y = above >= (p.least ?? -Infinity) ? above : over.y + by;
    }
    if (!p.keep && placed.some((q) => overlaps(at, q, gap))) continue;
    placed.push(at);
  }
  return placed.map(({ id, x, y }) => ({ id, x, y }));
}
