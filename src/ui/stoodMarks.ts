/**
 * The small things drawn beside the names on the page *Those I stood by* (ui/stoodPage.ts; data/stoodWords.ts says whose is which): each is something of
 * theirs, as somebody draws it who is no draughtsman and thinks of them while he does: a few pulls of a soft pencil on ruled paper. They are lines and
 * nothing filled, in a field of 48 by 48, with a little hatching where the shade would fall (`h`). Every one is drawn over twice, the second time a
 * hair beside the first, and through a filter which makes a line waver and gives it the paper's grain: no two come out alike, and each is always the same.
 */

import type { StoodMark } from '../data/stoodWords';

/** What it is drawn with: the lines of the thing, and the thinner ones of its shade. */
type Drawn = readonly [lines: string, h?: string];

export const MARKS: Readonly<Record<StoodMark, Drawn>> = {
  // a match, lit: for whoever has none of their own
  usual: ['M12 41 29 19M13.5 42 30 20M28 20c-2-5 1-7 2-13 5 4 7 9 4 13-2 2-5 2-6 0z', 'M30 17c0-2 1-3 1.500-5'],
  // --- the university and Arkham
  cup: ['M9 20c1 11 4 18 12 18s11-7 12-18M9 20c3-3 21-3 24 0-3 3-21 3-24 0zM32.500 23c7-2 8 8-1.500 8.500M5 40c7 4 25 4 33 0M17 13c-3-3 3-4 0-8M24 13c-3-3 3-4 0-8', 'M26 35l5-8M23 36.500l8-12M28 26l3-4'],
  chalk: ['M6 34 20 26 23 31 9 39zM20 26c2-1 5 4 3 5M25 36 42 8M25 36H43M31.500 26c3 2 4 6 3.500 10M34 20 44 27', 'M11 33l2 4M14 31.500l2 4'],
  lamp: ['M14 42h20M17 42c0-4 3-5 4-7h6c1 2 4 3 4 7M12 30c0 4 5 5 12 5s12-1 12-5-5-5-12-5-12 1-12 5zM19 25c-4-5-2-8 0-11 1-3 1-5 1-9h8c0 4 0 6 1 9 2 3 4 6 0 11M24 22c-3-3 0-5 0-8 2 3 3 6 0 8', 'M29 33l3-5M26 34l4-7M32.500 32l2-3'],
  bell: ['M9 35h30v4H9zM12 35c0-11 5-17 12-17s12 6 12 17M24 18v-4M20 13c1-3 7-3 8 0M15 11l-4-4M33 11l4-4M10 18H5M43 18h-5', 'M29 33c2-4 1-8-1-11M32 33c1-3 1-5 0-7'],
  tally: ['M8 12c1 8 0 16 1 24M14 11c0 8 1 16 0 25M20 12c1 8 0 16 1 24M26 11c0 9 1 16 0 25M5 32 30 15M34 13c1 8 0 15 1 23M40 12c0 8 1 15 0 24'],
  tube: ['M15 5h18M17 5v28c0 9 14 9 14 0V5M17 20c5 2 9-2 14 0M5 44l7-3M36 41l7 3', 'M19 30l9-8M19 34l11-10M22 37l8-8'],
  plug: ['M6 11l4-4 5 5-4 4zM11 16l4-4 9 9-4 4zM18 27l8-8 6 6-8 8zM28 29c6 5 13 3 13 8s-9 7-15 5-10-7-16-5', 'M24 30l6-6M21.500 27.500l6-6'],
  shuttle: ['M3 25C12 15 36 15 45 23 37 33 12 34 3 25zM14 22c6-3 15-3 20 0 1 2 1 4-1 5-6 2-13 2-18 0-2-1-2-4-1-5zM17 20.500v7M21 19.500v9M25 19.500v9M29 20v8', 'M9 27l4 2M12 29l4 1.500M34 29l4-2'],
  glove: ['M16 42 15 30C10 27 8 22 6 19c0-3 3-3 5-1l5 6L14 9c0-3 4-3 4 0l2 11V6c0-3 4-3 4 0l1 14 2-12c1-3 4-2 4 1l-1 13 3-7c1-3 4-2 4 1-1 7-3 12-4 16l-1 10zM15.500 36c5 1 11 1 16 0', 'M26 33l6-8M23 34l7-9M28.500 34l3-4'],
  roof: ['M3 34 18 15 33 34M18 15h13l14 19M8 34v9M40 34v9M30 15V6h6v15M15 43v-8h6v8M33 6c2-3 0-3 2-5', 'M24 20l4 5M27 18l8 11M23 25l6 8M30 19l9 13'],
  bull: ['M14 17C6 17 3 12 4 6c3 5 7 6 12 6M34 17c8 0 11-5 10-11-3 5-7 6-12 6M14 17c-4 1-7 3-9 2 1 4 5 5 9 4M34 17c4 1 7 3 9 2-1 4-5 5-9 4M15 13c5-3 13-3 18 0 2 8-1 14-2 20-1 8-13 8-14 0-1-6-4-12-2-20zM19 22l2 1M29 22l-2 1M20 35c1 2 2 1 2 0M28 35c-1 2-2 1-2 0M21 38c0 5 6 5 6 0', 'M29 30l3-6M27 33l4-8M17 15l3-1M22 14h4'],
  watch: ['M24 16c-9 0-14 6-14 14s5 14 14 14 14-6 14-14-5-14-14-14zM21 16v-4h6v4M20 9c0-5 8-5 8 0s-8 5-8 0M24 30V21M24 30l6 4M24 18.500v1.500M24 40v1.500M12.500 30H14M34 30h1.500M28 7c6-3 9 2 15-1', 'M31 40c3-2 5-6 5-9M28.500 41.500c2-1 3-2 4-3'],
  tripod: ['M24 20 11 44M24 20v24M24 20l13 24M17 33h14M17 12h14v6H17zM20 12V8h8v4M31 15l7-2M17 15l-4 1', 'M22 17l3-4M26 17l3-4'],
  // --- Innsmouth, Dunwich, Providence, Vermont
  whistle: ['M16 22c-7 0-12 5-11 11 1 7 14 9 18 1 1-3 1-6 1-8l18-2v-5L17 22M26 21v5M34 20v5M10 34c0-5 8-5 8 0s-8 4-8 0M5 27c-3-4 1-8 3-5s-1 7-2 5', 'M12 39l6-3M15 40l6-4M9 28l4-3'],
  bag: ['M6 20h36l2 20H4zM6 20c2-5 5-7 9-7h18c4 0 7 2 9 7M17 13c0-8 14-8 14 0M21 20v5h6v-5M4 32c12 3 28 3 40 0', 'M34 29l6-7M31 29l7-8M36.500 30l5-6'],
  knocks: ['M8 16c3-2 6 0 5 3s-6 3-6 0M19 14c3-2 6 0 5 3s-6 3-6 0M30 16c3-2 6 0 5 3s-6 3-6 0M15 32c3-2 6 0 5 3s-6 3-6 0M27 31c3-2 6 0 5 3s-6 3-6 0M5 9l2 3M20 6v4M37 9l-3 3M10 39l2-2M36 39l-3-2'],
  bar: ['M3 20c14-2 28 1 42-1v8c-14 2-28-1-42 1zM11 14v18M11 32h6V27M17 14h-6M37 14v18M37 32h-6V27M31 14h6', 'M20 25l4-4M24 25l4-4M5 26l3-4M40 25l3-4'],
  necktie: ['M19 5h10l2 6-4 5h-6l-4-5zM21 16c-2 8-5 14-5 20l8 8 8-8c0-6-3-12-5-20M17 30l13-7M16 36l16-8', 'M21 20l5-2M26 39l4-3'],
  chair: ['M13 4c0 13 0 26-1 40M14 5c6-2 13-2 19 0M34 5c1 7 0 14 0 21M13 26h22l3 3H12M37 29c0 5 1 10 1 15M30 29v9M17 29v9M19 6v19M24 5v20M29 5v20', 'M15 27.500h18M32 31l4 3'],
  hat: ['M3 33c8 7 34 7 42 0 0-4-7-5-10-5L32 14c-4-3-6 2-8 2s-4-5-8-2l-3 14c-3 0-10 1-10 5zM13 28c6 3 16 3 22 0M14 24c6 3 15 3 20 0', 'M27 23l4-7M24 24l5-8M30 22l2-3'],
  stub: ['M8 40c0 4 32 4 32 0s-32-4-32 0zM16 39V25c2-3 14-3 16 0v14M17 25c-1 4 2 4 2 9 0 2 2 2 2 0v-6M24 24v-4M24 20c-5-4 0-8 0-15 4 6 5 11 0 15M37 37c5-4 9 1 4 3', 'M26 36l5-6M27.500 32l3.500-4'],
  carkey: ['M17 8C8 8 5 14 6 20s9 8 14 4 5-15-3-16zM13 13c3-2 5 1 3 3s-5 0-3-3M21 21l20 20M24 19l20 20-3 2M30 30l-4 3 3 3 4-3M36 36l-3 3', 'M10 21l6-3M12 23l6-4'],
  pencil: ['M5 43 9 31 34 6l8 8-25 25zM9 31l8 8M30 10l8 8M33 7l8 8M5 43l2-5 3 3zM13 35 37 11', 'M19 32l4 1M22 29l4 1M25 26l4 1'],
  letters: ['M5 14h33v23H5zM5 14l16 13 17-13M9 14V9h33v24h-4M12 9V5h33v23h-3M22 14v23M5 26h33M21 26c-5-5-6 2 0 0 6-5 7 2 0 0', 'M31 34l5-6M28 35l7-8'],
  cabbage: ['M24 42C11 43 5 34 7 24 9 13 19 9 27 11c10 2 16 10 14 19-2 8-9 12-17 12zM24 42c-2-10 0-17 6-22M24 42c-4-8-9-12-15-13M25 36c5-6 9-7 15-7M27 11c-9 2-13 7-13 14M30 20c3-3 7-3 10 0M30 20c-2-4-5-5-9-3M17 33c-1-4-4-6-7-6', 'M31 38l5-4M29 40l7-5M34 35l4-3'],
  // --- the ice, the sand, and what lies under
  print: ['M7 9 39 6l3 32-32 3zM11 13l25-2 2 22-25 2zM12.500 29 20 18l4 6 4-9 9 15M27 20l1-1', 'M28 27l3-5M30.500 28l2-4M19 27l2-4'],
  boot: ['M14 4h14l1 21c4 4 13 4 14 9v6H14c-1-12 1-24 0-36zM14 40v4h10v-3M28 41v3h14v-4M28 12l-6 1M28.500 17l-6 1M29 22l-6 1M29 25l-5 4', 'M17 37l5-7M20 37l5-6M24 37l4-4M16 32l3-4'],
  reed: ['M22 44C20 31 20 20 23 9M28 44c0-10 2-18 7-25M17 44C16 35 13 28 8 23M23 9c-4 2-4 11 0 13 4-3 4-10 0-13M35 19c-4 1-6 8-3 11 5-1 6-7 3-11M8 23c-1 4 2 9 5 9 1-4-2-8-5-9M15 38c5 2 10 2 15 0M15 41c5 2 10 2 15 0', 'M22 18l3-3M31 27l3-3'],
  cylinder: ['M9 35 31 7c4-2 10 3 9 7L18 42c-5 2-11-3-9-7zM31 7c-1 4 5 9 9 7M26 13c0 4 5 8 9 7M13 30c0 4 5 8 9 7M18 24l9 7M20 21l9 7', 'M30 18l3-4M32.500 19l3-4M15 38l3-4'],
  // --- the dream, the sea, and farther out
  horseshoe: ['M12 42C4 30 4 7 24 6s20 24 12 36h-6c7-11 7-28-6-28s-13 17-6 28zM10 22l3-1M12 14l2 2M20 8.500l1 2.500M30 9l-1 2.500M36 15l-2 1.500M38 23l-3-1', 'M34 34l3-6M33 30l4-6'],
  head: ['M31 35c0 4 1 5 3 8H14c3-4 4-6 3-10C9 30 8 20 11 13 14 6 27 4 33 11c2 3 2 6 2 8l4 6-4 2c1 4 0 8-4 8M28 19c2-1 4-1 5 0M29 21.500h3M30 30h5M12 15c5 1 8-1 11-5', 'M15 27l5-7M17 30l7-9M14 23l4-5'],
  figs: ['M4 28h40c-2 11-9 15-20 15S6 39 4 28zM15 28c-6-4-4-12 1-16 5 4 7 11 2 16M26 28c-6-4-3-13 1-17 5 5 6 12 2 17M36 28c-2-3-2-8 1-11 4 3 4 8 2 11M16 12l-1-4M27 11l1-4', 'M30 39l6-7M26 40l7-8M19 25l1-5M30 24l1-5'],
  cat: ['M17 44C9 42 9 30 15 24c-4-4-3-9-3-15l5 4c3-1 5-1 8 0l5-4c0 6 1 11-3 15 7 5 9 13 7 20zM34 44c9 1 12-6 8-11M17 18l2 1M25 18l-2 1M20 21.500h2L21 23zM21 23c-1 2-3 2-4 1M21 23c1 2 3 2 4 1M20 44v-9M26 44v-8', 'M29 40l3-6M27 33l3-4'],
  anchor: ['M24 14v28M24 6c-5 0-5 8 0 8s5-8 0-8M15 19h18M6 29c1 8 9 13 18 13s17-5 18-13M6 29l-2 6M6 29l6 3M42 29l2 6M42 29l-6 3M24 19c8 4-7 9 1 14 5 3 9 1 10 5', 'M29 40l5-4'],
  pane: ['M7 6h34v37H7zM11 10h26v29H11zM24 10v29M11 24h26M27 10l4 6-3 3 6 5M31 16l6-2', 'M13 21l7-8M14 36l8-9M27 36l6-8'],
  lenses: ['M6 30h36v12H6zM15 30V19M33 30V19M15 19c-8 0-8-13 0-13s8 13 0 13zM33 19c-8 0-8-13 0-13s8 13 0 13zM15 16c-4 0-4-7 0-7M33 16c-4 0-4-7 0-7M11 36h6M21 36h6M31 36h6', 'M36 40l4-7M17 15l2-3M35 15l2-3'],
  key: ['M14 15c-9 0-9-12 0-12 3-3 7 0 6 3 4 2 1 8-3 7 0 2-2 2-3 2zM14 7c3-1 4 3 1 4s-4-3-1-4M17 14l20 26M20 12l20 26-3 2M31 33l-5 3 2 3M35 38l-4 3 2 2M24 21l-3 2', 'M26 23l3 1M29 27l3 1'],
  pipe: ['M5 20h15v11c0 7-15 7-15 0zM5 20c2-3 13-3 15 0-2 2-13 2-15 0zM20 29c9-1 12-12 24-13M20 25c8-2 11-11 24-12v3M5 25h15M12 15c-3-4 4-4 1-9', 'M13 33l6-5M10 34l6-6'],
  box: ['M5 20h32v20H5zM5 20l7-9h32l-7 9M44 11v18l-7 11M5 26h32M17 24h8v8h-8zM19 24c0-5 4-5 4 0M21 27v3', 'M29 37l6-8M32 37l4-6M39 30l3-7'],
  bottle: ['M19 5h9v5h-9zM20 10v7c-7 3-8 6-8 12v12c0 3 23 3 23 0V29c0-6-1-9-8-12v-7M23.500 25v9M19 29.500h9M20 26l7 7M27 26l-7 7', 'M30 39l4-6M28 40l6-9'],
  viol: ['M17 21c-6 1-8 7-4 10-6 3-6 13 5 13s11-10 5-13c4-3 2-9-6-10zM17 20V6M20 20V6M15 6c0-3 7-3 7 0M14 9l-3-1M22 9l3-1M15 38h7M14 29c-1 2-1 3 0 5M22 29c1 2 1 3 0 5M33 6 41 43M36 5 44 41M33 6l3-1M41 43l3-2', 'M12 40l3-4M14 42l3-3'],
};

/** How the lines are roughened: a slow waver, and the paper's tooth that the lead does not reach into. Written once on a page, for all that is on it. */
export const pencilFilter = (id: string): string => `<filter id="${id}" x="-8%" y="-8%" width="116%" height="116%"><feTurbulence type="fractalNoise" baseFrequency=".055" numOctaves="2" seed="7" result="w"/><feDisplacementMap in="SourceGraphic" in2="w" scale="2.600" xChannelSelector="R" yChannelSelector="G" result="d"/><feTurbulence type="fractalNoise" baseFrequency=".62" numOctaves="2" seed="3"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -3.400 2.620"/><feComposite in="d" operator="in"/></filter>`;

/** One of them, drawn. It says nothing that the name beside it does not, and is not read out. */
export function markOf(mark: StoodMark, turn = 0): string {
  const [lines, h] = MARKS[mark];
  return `<svg viewBox="-3 -3 54 54" aria-hidden="true"><g filter="url(#pencil)" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" transform="rotate(${turn} 24 24)"><path stroke-width="1.900" d="${lines}"/><path stroke-width="1" opacity=".62" transform="translate(.7 -.5) rotate(.8 24 24)" d="${lines}"/>${h ? `<path stroke-width="1.100" opacity=".72" d="${h}"/>` : ''}</g></svg>`;
}
