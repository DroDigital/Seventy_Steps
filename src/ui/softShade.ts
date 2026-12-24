/**
 * The dark that words over the picture stand in (2026-12-23, asked: the grounds behind the great words were "overly rigid" boxes). It was
 * the background of the words' own box, and a box ends where its words do: whatever dark was left there was cut off in a straight line.
 * This is a layer of its own, behind the words and wider than they are, whose dark has thinned to nothing, with no slope left, by the time
 * its edge comes.
 */

import { el } from './hudKit';

/** The dark that hugs the letters themselves, a great word's and a small line's: in ems, so it grows with them. It does the most for their reading; the shade behind is only a dimming of the place. */
export const HALO = '0 .02em .08em #000,0 0 .3em #000c,0 0 .8em #000a';
export const HALO_SMALL = '0 .07em .2em #000,0 0 .7em #000d,0 0 1.8em #000b';

export const SHADE_STOPS = 12;

/** The share of the dark left at `r`, 0 the middle and 1 the edge: level at both ends, so neither a core nor a rim is seen. */
export const shadeAt = (r: number): number => (1 - Math.min(1, r) ** 2) ** 2;

/** That dark as a CSS ground, `strength` (0..1) in its middle: an ellipse that touches the four sides of its box and is cut by none. */
export function shadeGround(strength: number): string {
  const stops = Array.from({ length: SHADE_STOPS + 1 }, (_, i) => `rgba(6,5,10,${(strength * shadeAt(i / SHADE_STOPS)).toFixed(3)}) ${Math.round((100 * i) / SHADE_STOPS)}%`);
  return `radial-gradient(closest-side,${stops.join(',')})`;
}

/** Lays the shade behind what `parent` holds, reaching `x` and `y` (CSS lengths) past its sides. */
export function softShade(parent: HTMLElement, x: string, y: string, strength = 0): HTMLDivElement {
  parent.style.isolation = 'isolate'; // (so that behind its words is not behind the page)
  const shade = el(`position:absolute;z-index:-1;pointer-events:none;inset:calc(-1 * ${y}) calc(-1 * ${x})`, '', parent);
  if (strength > 0) shade.style.background = shadeGround(strength);
  return shade;
}
