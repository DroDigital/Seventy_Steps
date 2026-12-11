/**
 * The small instruments of the HUD (Obsidian Veil):
 * a sculpted antique-brass gauge with smoked-glass specular depth and beveled diamond end-caps,
 * and tactile consumable rows (faceted alchemical Reagent crystals and machined brass Revolver
 * cartridge heads, recessed into dark sockets when spent).
 */

import { BONE, el, GOLD } from './hudKit';

/** A sculpted brass gauge `height` pixels thick; set the returned fill's width in percent. `caps`: beveled diamonds at either end. */
export function gauge(parent: HTMLElement, colour: string, height: number, caps = false, width = '100%'): HTMLDivElement {
  const frame = el(
    `position:relative;width:${width};height:${height}px;margin:4px 0;border:1px solid ${GOLD}b5;background:linear-gradient(180deg,#06050b,#0b0913 55%,#040308);box-shadow:0 0 0 1px rgba(0,0,0,.85),0 2px 4px rgba(0,0,0,.7),inset 0 1px 2px #000`,
    '',
    parent,
  );
  if (caps) {
    for (const side of ['left', 'right']) {
      el(
        `position:absolute;${side}:-4px;top:50%;width:6px;height:6px;margin-top:-3px;transform:rotate(45deg);background:linear-gradient(135deg,#ead8a4,${GOLD} 55%,#5b4a28);border:1px solid #261d0f;box-sizing:border-box;box-shadow:0 0 0 1px rgba(0,0,0,.85);z-index:3`,
        '',
        frame,
      );
    }
  }
  const fill = el(
    `position:relative;height:100%;width:100%;transition:width 120ms cubic-bezier(0.22,1,0.36,1);background:${colour};box-shadow:inset 0 1px 0 rgba(255,248,232,.3),inset 0 -1px 0 rgba(0,0,0,.5);z-index:1`,
    '',
    frame,
  );
  el(
    'position:absolute;inset:0;pointer-events:none;z-index:2;background:linear-gradient(180deg,rgba(255,248,232,.22) 0,rgba(255,248,232,.04) 38%,rgba(0,0,0,.36) 100%)',
    '',
    frame,
  );
  return fill;
}

export interface Pips {
  /** Shows `on` of `max` filled; the row is made again only when `max` changes. */
  set(on: number, max: number): void;
}

/** A row of sculpted `shape` pips after a small `label`; `after` is text that follows them. */
export function pipRow(parent: HTMLElement, label: string, shape: 'diamond' | 'round', fill: string): Pips & { label: HTMLDivElement; after: HTMLSpanElement } {
  const row = el('display:flex;align-items:center;gap:8px;height:16px;margin-top:4px;font-size:12px;letter-spacing:.02em', '', parent);
  const name = el('width:76px;flex:none;color:#b8b1a2', label, row);
  const holder = el('display:flex;gap:6px;align-items:center', '', row);
  const after = document.createElement('span');
  after.style.cssText = 'font-size:12px;letter-spacing:0;margin-left:4px;color:#d9d0b8;font-variant-numeric:lining-nums tabular-nums;transition:color 160ms cubic-bezier(0.22,1,0.36,1)';
  row.append(after);
  let made = -1;
  let lastOn = -1;
  let marks: HTMLElement[] = [];
  const isDiamond = shape === 'diamond';
  const size = isDiamond ? '7px' : '8px';

  return {
    label: name,
    after,
    set(on, max) {
      if (max !== made) {
        made = max;
        lastOn = -1;
        holder.replaceChildren();
        marks = Array.from({ length: max }, () =>
          el(
            `width:${size};height:${size};box-sizing:border-box;transition:background-color 160ms cubic-bezier(0.22,1,0.36,1),border-color 160ms cubic-bezier(0.22,1,0.36,1),transform 160ms cubic-bezier(0.22,1,0.36,1);${isDiamond ? 'transform:rotate(45deg);' : 'border-radius:50%;'}`,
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
            ? `linear-gradient(135deg,#fff6da 0%,${fill} 44%,#80622d 78%,#423116 100%)`
            : 'linear-gradient(135deg,rgba(14,12,20,.78),rgba(5,4,8,.92))';
          m.style.border = `1px solid ${full ? '#ebdaa8' : 'rgba(168,147,95,.36)'}`;
          m.style.boxShadow = full
            ? 'inset 1px 1px 0 rgba(255,252,238,.5),0 0 0 1px rgba(0,0,0,.85)'
            : 'inset 0 1px 2px rgba(0,0,0,.9),0 0 0 1px rgba(0,0,0,.78)';
          m.style.transform = full ? 'rotate(45deg) scale(1)' : 'rotate(45deg) scale(.9)';
        } else {
          // Machined brass cartridge head with central primer when loaded; recessed dark chamber bore when empty
          m.style.background = full
            ? `radial-gradient(circle at 46% 44%,#faf0d8 0%,#ebd8ab 22%,#69532e 30%,${fill} 46%,#8e7a52 74%,#433720 100%)`
            : 'radial-gradient(circle at 50% 50%,#050408 0%,#0f0d16 66%,#1e1a26 100%)';
          m.style.border = `1px solid ${full ? '#e2d4ae' : dry ? 'rgba(216,110,92,.55)' : `${BONE}4a`}`;
          m.style.boxShadow = full
            ? '0 0 0 1px rgba(0,0,0,.85),0 1px 2px rgba(0,0,0,.75)'
            : 'inset 0 1px 2px #000,0 0 0 1px rgba(0,0,0,.82)';
          m.style.transform = full ? 'scale(1)' : 'scale(.92)';
        }
      });
    },
  };
}
