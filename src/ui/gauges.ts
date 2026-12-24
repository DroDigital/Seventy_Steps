/**
 * The small instruments of the HUD (Obsidian Veil):
 * a sculpted antique-brass gauge with smoked-glass specular depth and beveled diamond end-caps,
 * and tactile consumable rows (faceted alchemical Reagent crystals and machined brass Revolver
 * cartridge heads, recessed into dark sockets when spent).
 */

import { BONE, el, GOLD, setStyle, setText } from './hudKit';

/** A sculpted brass gauge `height` pixels thick; set the returned fill's width in percent. `caps`: beveled diamonds at either end. */
export function gauge(parent: HTMLElement, colour: string, height: number, caps = false, width = '100%'): HTMLDivElement {
  const frame = el(
    `position:relative;width:${width};height:${height}px;margin:4px 0;border:1px solid ${GOLD}c2;background:linear-gradient(180deg,#06050b,#0b0913 55%,#040308);box-shadow:0 0 0 1px #000e,0 2px 6px rgba(0,0,0,.8),inset 0 1px 3px #000`,
    '',
    parent,
  );
  if (caps) {
    for (const side of ['left', 'right']) {
      el(
        `position:absolute;${side}:-4.5px;top:50%;width:6.5px;height:6.5px;margin-top:-3.25px;transform:rotate(45deg);background:linear-gradient(135deg,#ead8a4,${GOLD} 55%,#5b4a28);border:1px solid #261d0f;box-sizing:border-box;box-shadow:0 0 0 1px #000d,0 0 7px ${GOLD}58;z-index:3`,
        '',
        frame,
      );
    }
  }
  const fill = el(
    `position:relative;height:100%;width:100%;transition:width 95ms cubic-bezier(.2,.8,.2,1);background:${colour};box-shadow:inset 0 1px 0 rgba(255,248,232,.34),inset 0 -1px 0 rgba(0,0,0,.55);z-index:1`,
    '',
    frame,
  );
  el(
    'position:absolute;inset:0;pointer-events:none;z-index:2;background:linear-gradient(180deg,rgba(255,248,232,.26) 0,rgba(255,248,232,.04) 38%,rgba(0,0,0,.4) 100%)',
    '',
    frame,
  );
  return fill;
}

export interface Pips {
  /** Shows `on` of `max` filled; the row is made again only when `max` changes. */
  set(on: number, max: number): void;
  /** The key to press, boxed after the row, while what the row holds is called for ('' takes it away; ui/hudCalls.ts). */
  call(key: string): void;
  /** A colour the filled ones take in place of their own ('' gives it back): the salt in the next flask (2026-12-23). */
  tint(colour: string): void;
  readonly row: HTMLDivElement;
}

/** A row of sculpted `shape` pips after a small `label` (a `drop`: a flask of oil); `after` is text that follows them. */
export function pipRow(parent: HTMLElement, label: string, shape: 'diamond' | 'round' | 'drop', fill: string): Pips & { label: HTMLDivElement; after: HTMLSpanElement } {
  const row = el('display:flex;align-items:center;gap:7px;height:16px;margin-top:3.5px;font-size:10.5px;letter-spacing:1.45px', '', parent);
  const name = el('opacity:.88;width:78px;flex:none;color:#d6cdb6', label, row);
  const holder = el('display:flex;gap:5.5px;align-items:center', '', row);
  const after = document.createElement('span');
  after.style.cssText = 'opacity:.92;white-space:nowrap;font-size:11.5px;letter-spacing:.4px;margin-left:3px;-webkit-text-stroke:.18px currentColor;transition:color .25s ease';
  const key = document.createElement('span');
  key.className = 'v-call'; // (ui/vitalsCss.ts)
  key.style.display = 'none';
  row.append(after, key);
  let made = -1;
  let lastOn = -1;
  let tinted = '';
  let marks: HTMLElement[] = [];
  const isDiamond = shape !== 'round'; // (a drop is the same crystal, turned the same, three of its corners rounded: its point is up)
  const size = isDiamond ? '7px' : '7.5px';

  return {
    row,
    label: name,
    after,
    call(text) {
      setText(key, text);
      setStyle(key, 'display', text ? 'inline-flex' : 'none');
    },
    tint(colour) {
      if (colour === tinted) return;
      tinted = colour;
      const on = lastOn;
      lastOn = -1;
      if (on >= 0) this.set(on, made);
    },
    set(on, max) {
      if (max !== made) {
        made = max;
        lastOn = -1;
        holder.replaceChildren();
        marks = Array.from({ length: max }, () =>
          el(
            `width:${size};height:${size};box-sizing:border-box;transition:background .22s ease,border-color .22s ease,box-shadow .22s ease,transform .2s cubic-bezier(.2,.85,.3,1);${shape === 'drop' ? 'border-radius:0 55% 50% 55%;' : ''}${isDiamond ? 'transform:rotate(45deg);' : 'border-radius:50%;'}`,
            '',
            holder,
          ),
        );
      }
      if (on === lastOn) return;
      lastOn = on;
      const dry = !isDiamond && on === 0;
      marks.forEach((m, i) => {
        const full = i < on;
        if (isDiamond) {
          m.style.background = full
            ? tinted
              ? `linear-gradient(135deg,#fff6da 0%,${tinted} 44%,${tinted}a0 78%,${tinted}60 100%)`
              : `linear-gradient(135deg,#fff6da 0%,${fill} 44%,#80622d 78%,#423116 100%)`
            : 'linear-gradient(135deg,rgba(14,12,20,.78),rgba(5,4,8,.92))';
          m.style.border = `1px solid ${full ? '#ebdaa8' : 'rgba(168,147,95,.36)'}`;
          m.style.boxShadow = full
            ? `inset 1px 1px 0 rgba(255,252,238,.58),0 0 0 1px rgba(0,0,0,.88),0 0 6px ${GOLD}4a`
            : 'inset 0 1px 2px rgba(0,0,0,.9),0 0 0 1px rgba(0,0,0,.78)';
          m.style.transform = full ? 'rotate(45deg) scale(1)' : 'rotate(45deg) scale(.9)';
        } else {
          // Machined brass cartridge head with central primer when loaded; recessed dark chamber bore when empty
          m.style.background = full
            ? `radial-gradient(circle at 46% 44%,#faf0d8 0%,#ebd8ab 22%,#69532e 30%,${fill} 46%,#8e7a52 74%,#433720 100%)`
            : 'radial-gradient(circle at 50% 50%,#050408 0%,#0f0d16 66%,#1e1a26 100%)';
          m.style.border = `1px solid ${full ? '#e2d4ae' : dry ? 'rgba(216,110,92,.44)' : `${BONE}4a`}`;
          m.style.boxShadow = full
            ? '0 0 0 1px rgba(0,0,0,.9),0 1px 3px rgba(0,0,0,.78),0 0 5px rgba(210,192,146,.28)'
            : dry
              ? 'inset 0 1px 2px #000,0 0 0 1px rgba(0,0,0,.84),0 0 4px rgba(216,110,92,.22)'
              : 'inset 0 1px 2px #000,0 0 0 1px rgba(0,0,0,.82)';
          m.style.transform = full ? 'scale(1)' : 'scale(.92)';
        }
      });
    },
  };
}
