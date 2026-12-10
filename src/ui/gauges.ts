/**
 * The small instruments of the HUD (round 33: the bars of round 32 were thick, saturated slabs that
 * sat on the picture like a game's menu; these are thin, the colours muted, and each is trimmed like
 * a thing in a case): a gauge is a hairline frame of old brass with a shaded fill and, if asked,
 * a diamond at either end; a row of pips counts what is carried (doses as diamonds, cartridges as
 * rounds), full or hollow.
 */

import { BONE, el, GOLD } from './hudKit';

/** A gauge `height` pixels thick; set the returned fill's width in percent. `caps`: a diamond at each end. */
export function gauge(parent: HTMLElement, colour: string, height: number, caps = false, width = '100%'): HTMLDivElement {
  const frame = el(`position:relative;width:${width};height:${height}px;margin:4px 0;border:1px solid ${GOLD}96;background:#060609e6;box-shadow:0 0 0 1px #000d,inset 0 0 4px #000`, '', parent);
  if (caps) for (const side of ['left', 'right']) el(`position:absolute;${side}:-4.5px;top:50%;width:6px;height:6px;margin-top:-3px;transform:rotate(45deg);background:${GOLD};box-shadow:0 0 0 1px #000,0 0 6px ${GOLD}55`, '', frame);
  return el(`height:100%;width:100%;transition:width 95ms cubic-bezier(.2,.8,.2,1);background:linear-gradient(180deg,#ffffff38,#0000 46%,#00000062),${colour};filter:saturate(.86) brightness(1.02)`, '', frame);
}

export interface Pips {
  /** Shows `on` of `max` filled; the row is made again only when `max` changes. */
  set(on: number, max: number): void;
}

/** A row of `shape` pips after a small `label`; `after` is a text that follows them. */
export function pipRow(parent: HTMLElement, label: string, shape: 'diamond' | 'round', fill: string): Pips & { label: HTMLDivElement; after: HTMLSpanElement } {
  const row = el('display:flex;align-items:center;gap:6px;height:14px;margin-top:4px;font-size:10.5px;font-weight:600;letter-spacing:1.8px', '', parent);
  const name = el('opacity:.88;width:82px;flex:none', label, row); // IM Fell English's REVOLVER fits cleanly with 600 weight
  const holder = el('display:flex;gap:4px;align-items:center', '', row);
  const after = document.createElement('span');
  after.style.cssText = 'opacity:.92;font-size:10.5px;font-weight:600;letter-spacing:1px';
  row.append(after);
  let made = -1;
  let marks: HTMLElement[] = [];
  return {
    label: name,
    after,
    set(on, max) {
      if (max !== made) {
        made = max;
        holder.replaceChildren();
        marks = Array.from({ length: max }, () => el(`width:6px;height:6px;transition:background .18s,border-color .18s,box-shadow .18s;${shape === 'diamond' ? 'transform:rotate(45deg);' : 'border-radius:50%;'}box-shadow:0 0 0 1px #000`, '', holder));
      }
      marks.forEach((m, i) => {
        const full = i < on;
        m.style.background = full ? fill : 'transparent';
        m.style.border = `1px solid ${full ? '#d8cca8' : `${BONE}66`}`;
        m.style.boxShadow = full ? `0 0 0 1px #000,0 0 5px ${GOLD}44` : '0 0 0 1px #000';
        m.style.boxSizing = 'border-box';
      });
    },
  };
}
