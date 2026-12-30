/** DOM helpers and colours shared by the HUD's halves. */

import { reducedMotion } from './menuFx';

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

/** A framed bar `height` pixels thick (round 32: six was too thin); set the returned fill's width in percent. Its fill has a lit top and a shaded foot, so it reads as a thing and not a line. */
export function bar(parent: HTMLElement, colour: string, height = 6): HTMLDivElement {
  const frame = el(`position:relative;height:${height}px;margin:${height > 8 ? 5 : 4}px 0;border:1px solid ${BONE}77;background:#050507;box-shadow:0 0 0 1px #000c,inset 0 0 5px #000`, '', parent);
  const edge = Math.max(1, Math.round(height / 4));
  return el(`height:100%;width:100%;background:${colour};box-shadow:inset 0 ${edge}px 0 #ffffff2a,inset 0 -${edge}px 0 #0000004d`, '', frame);
}

/** Writes only what changed, so an unchanged HUD costs the page no style or layout work. */
export function setText(e: HTMLElement, text: string): void {
  if (e.textContent !== text) e.textContent = text;
}

export function setStyle(e: HTMLElement, key: 'width' | 'background' | 'opacity' | 'display' | 'left' | 'top' | 'bottom' | 'visibility' | 'color' | 'boxShadow' | 'transform', value: string): void {
  if (e.style[key] !== value) e.style[key] = value;
}

/** A bar or a row starts and reddens for a moment: a press asked for what it has not got (2026-12-23). Pressed again, it starts again. */
export function flinch(e: HTMLElement): void {
  const still = reducedMotion();
  const at = (x: number, glow: number): Keyframe => ({ transform: still ? 'none' : `translateX(${x}px)`, filter: `brightness(${1 + 0.7 * glow}) drop-shadow(0 0 ${5 * glow}px rgba(236,88,66,${glow}))` });
  e.animate([at(0, 1), at(-3, 1), at(3, 0.8), at(-2, 0.55), at(1, 0.3), at(0, 0)], { duration: 420, easing: 'ease-out' });
}

/** A bar fill's width for `value` of `max`, to a tenth of a percent. */
export const percent = (value: number, max: number): string => `${Math.max(0, Math.min(100, (100 * value) / max)).toFixed(1)}%`;

export interface CounterRow {
  label: HTMLSpanElement;
  value: HTMLSpanElement;
  extra: HTMLSpanElement;
}

/** The Echoes' row: `gain`, what a run of kills and finds has paid, to the left of the count; `level`, how near the next level is, a thin line under it. */
export interface EchoesRow extends CounterRow {
  gain: HTMLSpanElement;
  level: { track: HTMLDivElement; fill: HTMLDivElement };
}

/** Bottom-right Insight & Echoes currency counters floating cleanly with crisp text shadow. */
export function createHudCounters(parent: HTMLElement): { insight: CounterRow; echoes: EchoesRow } {
  const box = el('position:absolute;right:18px;bottom:14px;text-align:right', '', parent);
  const row = (glyph: string, glyphCol: string, valCol: string): CounterRow => {
    const r = el('display:flex;justify-content:flex-end;align-items:baseline;gap:7px;margin-top:2px', '', box);
    el(`font-size:9px;color:${glyphCol};opacity:.88`, glyph, r);
    const label = document.createElement('span');
    label.style.cssText = 'font-size:10.5px;letter-spacing:1.8px;color:#d6cdb6dd';
    const value = document.createElement('span');
    value.style.cssText = `font-size:15px;letter-spacing:.4px;color:${valCol};-webkit-text-stroke:.24px currentColor`;
    const extra = document.createElement('span');
    extra.style.cssText = 'font-size:10px;color:#9cd8a9;margin-left:-2px;display:none';
    r.append(label, value, extra);
    return { label, value, extra };
  };
  const insight = row('◈', '#a98fd6', '#d8cbf0');
  const echoes = row('✦', GOLD, '#f2ead9');
  const gain = document.createElement('span');
  gain.style.cssText = 'font-size:13px;letter-spacing:.4px;color:#e5cf94;opacity:0;margin-right:5px;-webkit-text-stroke:.2px currentColor';
  echoes.label.parentElement!.prepend(gain); // (to the left of everything: the count does not move as it comes and goes)
  const track = el('position:relative;height:2px;width:104px;margin:2px 0 0 auto;background:linear-gradient(90deg,#3a3222,#4d4229);box-shadow:0 0 0 1px rgba(0,0,0,.72),0 1px 3px #000', '', box);
  const fill = el(`height:100%;width:0;background:${GOLD};transition:width .3s ease-out,background .4s`, '', track);
  return { insight, echoes: { ...echoes, gain, level: { track, fill } } };
}

/** Centered world notice ribbon and subtle broad interact prompt floating cleanly with zero rectangular boxes. */
export function createHudRibbons(parent: HTMLElement, keycapCss: string) {
  const notice = el('position:absolute;left:50%;top:65%;padding:6px 48px;max-width:min(680px,86vw);text-align:center;font-size:14.5px;letter-spacing:1.6px;color:#efe8d6;text-shadow:0 1px 4px #000,0 0 14px rgba(0,0,0,.92),0 0 26px rgba(0,0,0,.72);opacity:0;transform:translate(-50%,0)', '', parent);
  el(`position:absolute;left:22%;right:22%;bottom:0;height:1px;background:linear-gradient(90deg,transparent,${GOLD}55 50%,transparent)`, '', notice);
  const noticeText = el('', '', notice);
  const prompt = el('position:absolute;left:50%;bottom:50px;display:flex;align-items:center;justify-content:center;gap:10px;min-width:300px;padding:7px 48px;white-space:nowrap;text-align:center;font-size:13.5px;letter-spacing:1.1px;color:#ece4d2;text-shadow:0 1px 4px #000,0 0 14px rgba(0,0,0,.92),0 0 24px rgba(0,0,0,.7);opacity:0;transform:translate(-50%,4px);transition:opacity .26s ease,transform .28s cubic-bezier(.16,.84,.3,1)', '', parent);
  el(`position:absolute;left:24%;right:24%;bottom:0;height:1px;background:linear-gradient(90deg,transparent,${GOLD}44 50%,transparent)`, '', prompt);
  const promptKey = el(`${keycapCss};display:none`, '', prompt);
  const promptMain = el('opacity:.96', '', prompt);
  const promptCall = el('color:#c2ade6;font-size:10px;text-shadow:0 0 8px rgba(176,144,232,.8);opacity:.9', '', prompt);
  return { notice, noticeText, prompt, promptKey, promptMain, promptCall };
}
