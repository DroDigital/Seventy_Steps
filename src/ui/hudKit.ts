/** DOM helpers and colours shared by the HUD's halves. */

export const BONE = '#d9d0b8';
export const RUST = '#74493a';
export const SEA = '#5d6c70';
// The vitals' own colours (round 32: the three bars were rust, slate and bone, six pixels thin and alike) and the trim of frames:
export const BLOOD = '#a83c36'; // health (clear crimson, separated in hue from stamina and sanity)
export const LEAF = '#8fa35e'; // stamina (warm olive-brass, distinct from crimson HP and slate-blue sanity)
export const GOLD = '#a8935f'; // the rule and the brackets of a frame, the hot edge of a choice
export const PAPER = '#e8dec6'; // a title
/**
 * A period book face for the title, menus, the HUD (round 14) and what is read. Round 74: IM Fell English (`ui/fonts`), with the
 * system serifs behind it for what it has no glyph for (→ ≥ − ▲ ◇) and while it loads. It has one weight and oldstyle figures only,
 * so its digits and % are EB Garamond's lining ones (`Fell Figures`, ui/fonts.ts): a count, a price or a distance reads at a glance.
 */
export const DEFAULT_SERIF = "'Fell Figures','IM Fell English','Iowan Old Style','Palatino Linotype',Palatino,'Book Antiqua',Georgia,serif";
export const GARAMOND_SERIF = "'EB Garamond','Iowan Old Style','Palatino Linotype',Palatino,'Book Antiqua',Georgia,serif";
/** CSS variable updates existing DOM controls immediately; canvas draws use canvasSerif(). */
export const SERIF = `var(--ui-serif, ${DEFAULT_SERIF})`;
let canvasFace = DEFAULT_SERIF;
export const canvasSerif = (): string => canvasFace;
export function applySerif(garamond: boolean): void {
  canvasFace = garamond ? GARAMOND_SERIF : DEFAULT_SERIF;
  if (typeof document !== 'undefined') document.documentElement.style.setProperty('--ui-serif', canvasFace);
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

export function setStyle(e: HTMLElement, key: 'width' | 'background' | 'opacity' | 'display' | 'left' | 'top' | 'visibility' | 'color' | 'boxShadow', value: string): void {
  if (e.style[key] !== value) e.style[key] = value;
}

/** A bar fill's width for `value` of `max`, to a tenth of a percent. */
export const percent = (value: number, max: number): string => `${Math.max(0, Math.min(100, (100 * value) / max)).toFixed(1)}%`;

export interface CounterRow {
  label: HTMLSpanElement;
  value: HTMLSpanElement;
  extra: HTMLSpanElement;
}

/** Bottom-right Insight & Echoes currency counters over a soft radial shadow. */
export function createHudCounters(parent: HTMLElement): { insight: CounterRow; echoes: CounterRow } {
  const box = el('position:absolute;right:14px;bottom:10px;padding:10px 8px 6px 34px;text-align:right;background:radial-gradient(ellipse 90% 90% at 84% 72%,rgba(5,4,9,.56) 0%,rgba(5,4,9,.2) 58%,rgba(5,4,9,0) 100%)', '', parent);
  const row = (glyph: string, glyphCol: string, valCol: string): CounterRow => {
    const r = el('display:flex;justify-content:flex-end;align-items:baseline;gap:7px;margin-top:2px', '', box);
    el(`font-size:9px;color:${glyphCol};opacity:.85`, glyph, r);
    const label = document.createElement('span');
    label.style.cssText = 'font-size:10.5px;letter-spacing:1.8px;color:#cfc6b0cc';
    const value = document.createElement('span');
    value.style.cssText = `font-size:15px;letter-spacing:.4px;color:${valCol};-webkit-text-stroke:.24px currentColor`;
    const extra = document.createElement('span');
    extra.style.cssText = 'font-size:10px;color:#9cd8a9;margin-left:-2px;display:none';
    r.append(label, value, extra);
    return { label, value, extra };
  };
  return { insight: row('◈', '#a98fd6', '#d8cbf0'), echoes: row('✦', GOLD, '#f2ead9') };
}

/** Centered world notice ribbon and subtle broad interact prompt ribbon. */
export function createHudRibbons(parent: HTMLElement, keycapCss: string) {
  const notice = el('position:absolute;left:50%;top:65%;padding:8px 72px;max-width:min(680px,86vw);text-align:center;font-size:14.5px;letter-spacing:1.6px;color:#eae2cf;background:linear-gradient(90deg,rgba(6,5,10,0),rgba(6,5,10,.64) 22%,rgba(6,5,10,.64) 78%,rgba(6,5,10,0));text-shadow:0 1px 4px #000,0 0 12px rgba(0,0,0,.85);opacity:0;transform:translate(-50%,0)', '', parent);
  el(`position:absolute;left:14%;right:14%;top:0;height:1px;background:linear-gradient(90deg,transparent,${GOLD}4d 50%,transparent)`, '', notice);
  el(`position:absolute;left:18%;right:18%;bottom:0;height:1px;background:linear-gradient(90deg,transparent,${GOLD}36 50%,transparent)`, '', notice);
  const noticeText = el('', '', notice);
  const prompt = el('position:absolute;left:50%;bottom:48px;display:flex;align-items:center;justify-content:center;gap:10px;min-width:340px;padding:9px 92px;white-space:nowrap;text-align:center;font-size:13.5px;letter-spacing:1.1px;color:#e5ddc9;opacity:0;transform:translate(-50%,4px);transition:opacity .26s ease,transform .28s cubic-bezier(.16,.84,.3,1);background:linear-gradient(90deg,rgba(6,5,10,0),rgba(6,5,10,.66) 24%,rgba(6,5,10,.66) 76%,rgba(6,5,10,0))', '', parent);
  el(`position:absolute;left:18%;right:18%;top:0;height:1px;background:linear-gradient(90deg,transparent,${GOLD}3a 50%,transparent)`, '', prompt);
  el(`position:absolute;left:22%;right:22%;bottom:0;height:1px;background:linear-gradient(90deg,transparent,${GOLD}26 50%,transparent)`, '', prompt);
  const promptKey = el(`${keycapCss};display:none`, '', prompt);
  const promptMain = el('opacity:.94', '', prompt);
  const promptCall = el('color:#c2ade6;font-size:10px;text-shadow:0 0 8px rgba(176,144,232,.75);opacity:.88', '', prompt);
  return { notice, noticeText, prompt, promptKey, promptMain, promptCall };
}
