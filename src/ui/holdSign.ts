/**
 * The sign of a hold (2026-12-29, docs/AFFLICTIONS.md §5): while something has the investigator, the buttons that wrench at it and what they do, over a line that is worked loose from its middle outward as they press, and jolts
 * with each press. It comes the moment they are caught, in the middle column where a prompt stands otherwise (ui/prompts.ts): there is one thing to do. Read-only on the simulation.
 */

import { deviceInUse } from '../core/device';
import { t } from '../core/i18n';
import type { Game } from '../systems/components';
import { loosened } from '../systems/grapple';
import type { CentreColumn } from './centreColumn';
import { glyph } from './glyphs';
import { el, setStyle, setText } from './hudKit';
import { reducedMotion } from './menuFx';
import { shadeGround } from './softShade';

const KEYS = ['light', 'dodge', 'block'] as const;
const BEAT = 230; // milliseconds from one key's push to the next one's

export interface HoldSign {
  /** True while it is up. */
  update(seen: boolean): boolean;
}

export function createHoldSign(g: Game, column: CentreColumn): HoldSign {
  const slot = column.slot();
  const part = (cls: string, into: HTMLElement, tag = 'div'): HTMLElement => {
    const it = document.createElement(tag);
    it.className = cls;
    into.append(it);
    return it;
  };
  const root = part('hold', slot.root);
  el(`background:${shadeGround(0.56)}`, '', root).className = 'ground';
  const keys = part('keys', root);
  const caps = KEYS.map((act) => ({ act, cap: part('', keys, 'kbd') }));
  const words = part('words', root);
  const track = part('grip', root);
  const halves = [part('half', track, 'i'), part('half', track, 'i')];
  const seam = part('seam', track, 'b');
  let shown = 0;
  g.events.on('Wrenched', ({ entity }) => {
    if (entity !== g.player.id || reducedMotion()) return;
    const by = Math.random() < 0.5 ? -1 : 1;
    root.animate?.([{ transform: 'none' }, { transform: `translateX(${4 * by}px) rotate(${0.6 * by}deg)`, offset: 0.3 }, { transform: 'none' }], { duration: 130, easing: 'ease-out' });
  });
  return {
    update(seen) {
      const hold = g.player.held;
      slot.show(seen && !!hold);
      if (!seen || !hold) {
        shown = 0;
        return false;
      }
      shown += (loosened(hold) - shown) * 0.4;
      setText(words, t('hold.break'));
      const beat = reducedMotion() ? -1 : Math.floor(performance.now() / BEAT) % KEYS.length;
      const device = deviceInUse() === 'pad' ? 'pad' : '';
      caps.forEach(({ act, cap }, i) => {
        setText(cap, glyph(act));
        if (cap.className !== device) cap.className = device;
        if ((cap.dataset.down === '1') !== (i === beat)) cap.dataset.down = i === beat ? '1' : '0';
      });
      for (const half of halves) setStyle(half, 'width', `${(50 * (1 - shown)).toFixed(1)}%`);
      setStyle(seam, 'width', `${(100 * shown).toFixed(1)}%`);
      return true;
    },
  };
}
