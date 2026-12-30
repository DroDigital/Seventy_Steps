/** DOM helpers and colours shared by the HUD's halves. */

export const BONE = '#d9d0b8';
export const RUST = '#74493a';
export const SEA = '#5d6c70';
// The vitals' own colours (round 32: the three bars were rust, slate and bone, six pixels thin and alike) and the trim of frames:
export const BLOOD = '#a83c36'; // health (clear crimson, separated in hue from stamina and sanity)
export const LEAF = '#8fa35e'; // stamina (warm olive-brass, distinct from crimson HP and slate-blue sanity)
export const GOLD = '#a8935f'; // the rule and the brackets of a frame, the hot edge of a choice
export const PAPER = '#e8dec6'; // a title
const BOOK = "'Iowan Old Style','Palatino Linotype',Palatino,'Book Antiqua',Georgia,serif"; // the system's, behind each: while a face loads, and for what it has no glyph for
/**
 * The faces the interface may be read in (Settings › Accessibility › Text font), each with the game's own marks (`ui/signs`) before it.
 * 2026-12-23, asked for: Vollkorn is the first, a sturdy book face with a true semi-bold, open at the sizes a menu is set in. Round 74's
 * IM Fell English and EB Garamond stay to be chosen. IM Fell has one weight and oldstyle figures only, so its digits and % are EB
 * Garamond's lining ones (`Fell Figures`, ui/fonts.ts): a count, a price or a distance reads at a glance.
 */
export const DEFAULT_SERIF = `'Seventy Signs',Vollkorn,${BOOK}`;
export const FELL_SERIF = `'Seventy Signs','Fell Figures','IM Fell English',${BOOK}`;
export const GARAMOND_SERIF = `'Seventy Signs','EB Garamond',${BOOK}`;
export const FACES = [DEFAULT_SERIF, FELL_SERIF, GARAMOND_SERIF] as const;
/** What is print in the world, beside each of them: a note, a tome, the map's names, the great words stay in the Fell types unless another period face is chosen. */
const PERIODS = [FELL_SERIF, FELL_SERIF, GARAMOND_SERIF] as const;
/** The stroke that thickens a face with no bold of its own (menuParts' STRONG). */
const STROKES = ['0px', '.3px', '.34px'] as const;
/** CSS variable updates existing DOM controls immediately; canvas draws use canvasSerif() and canvasPeriod(). */
export const SERIF = `var(--ui-serif, ${DEFAULT_SERIF})`;
export const PERIOD = `var(--ui-period, ${FELL_SERIF})`;
/** Titles: the game's own engraved capitals (tools/fonts), and for what they have not, the text's face. Set it large: from 26 px. */
export const DISPLAY = `'Seventy Titling',${SERIF}`;
/** A semi-bold that every face has: Vollkorn's own, or the others' thickened by a hair. */
export const STRONG = 'font-weight:600;-webkit-text-stroke:var(--ui-stroke, 0px) currentColor';
let face = 0;
export const canvasSerif = (): string => FACES[face];
export const canvasPeriod = (): string => PERIODS[face];
/** How many pixels a canvas thickens a letter by where the face in use has no semi-bold of its own (0: it has one). */
export const canvasStroke = (): number => parseFloat(STROKES[face]);
/** Sets the face the interface is read in: `choice` its place in FACES. */
export function applySerif(choice: number): void {
  face = Math.min(FACES.length - 1, Math.max(0, Math.round(choice) || 0));
  if (typeof document === 'undefined') return;
  const style = document.documentElement.style;
  style.setProperty('--ui-serif', FACES[face]);
  style.setProperty('--ui-period', PERIODS[face]);
  style.setProperty('--ui-stroke', STROKES[face]);
}
/** A typewriter's face (round 74: Special Elite, `ui/fonts`). Round 101: no card is set in it any more (the intro's telegram is IM Fell English). */
export const TYPEWRITER = "'Special Elite','Courier New',Courier,monospace";

export function el(style: string, text = '', parent?: HTMLElement): HTMLDivElement {
  const d = document.createElement('div');
  d.style.cssText = style;
  d.textContent = text;
  parent?.append(d);
  return d;
}

/** `a` turned toward `b` by share `k` (0–1), both '#rrggbb'. */
export function blend(a: string, b: string, k: number): string {
  const [x, y] = [parseInt(a.slice(1), 16), parseInt(b.slice(1), 16)];
  const part = (shift: number): string => Math.round(((x >> shift) & 255) * (1 - k) + ((y >> shift) & 255) * k).toString(16).padStart(2, '0');
  return `#${part(16)}${part(8)}${part(0)}`;
}

/** `colour` ('#rrggbb') to write in over the world: itself, or where it is too dark to be read there, turned as far toward the paper's as it must be. */
export function asInk(colour: string, light = 0.3): string {
  const lin = (v: number): number => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const shines = (c: string): number => {
    const n = parseInt(c.slice(1), 16);
    return 0.2126 * lin(((n >> 16) & 255) / 255) + 0.7152 * lin(((n >> 8) & 255) / 255) + 0.0722 * lin((n & 255) / 255);
  };
  let ink = colour;
  for (let k = 0.05; shines(ink) < light && k <= 1; k += 0.05) ink = blend(colour, PAPER, k);
  return ink;
}

/** Writes only what changed, so an unchanged HUD costs the page no style or layout work. */
export function setText(e: HTMLElement, text: string): void {
  if (e.textContent !== text) e.textContent = text;
}

export function setStyle(e: HTMLElement, key: 'width' | 'background' | 'opacity' | 'display' | 'left' | 'top' | 'bottom' | 'visibility' | 'color' | 'boxShadow' | 'transform' | 'transition', value: string): void {
  if (e.style[key] !== value) e.style[key] = value;
}

/** A bar fill's width for `value` of `max`, to a tenth of a percent. */
export const percent = (value: number, max: number): string => `${Math.max(0, Math.min(100, (100 * value) / max)).toFixed(1)}%`;
