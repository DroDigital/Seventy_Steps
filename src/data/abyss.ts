/**
 * The title's ground (2026-12-28, asked for: "a deep, abyssal blue-black"): blue in the middle, where there is still water to see, and all
 * but black toward the edges. One place for its colours: the page's first paint (index.html says them again, before any script has run), the
 * desktop window (desktop/main.js), the water drawn before and behind the menu (render/deep/water.ts) and the crash screen; tests/abyss.test.ts
 * holds them alike.
 */

type Rgb = readonly [number, number, number];

export const ABYSS: { readonly heart: Rgb; readonly edge: Rgb } = { heart: [8, 17, 40], edge: [2, 3, 9] };

export const hexOf = (c: Rgb): string => `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`;

/** The same ground as a style, for what stands in for the water where it is not drawn (before it, or where the graphics cannot). */
export const ABYSS_GROUND = `radial-gradient(ellipse 60% 74% at 50% 43%,${hexOf(ABYSS.heart)},${hexOf(ABYSS.edge)})`;
