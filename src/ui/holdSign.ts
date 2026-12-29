/**
 * The sign of a hold (2026-12-29, docs/AFFLICTIONS.md §5): while something has the investigator, the buttons that wrench at it and what they do, over a line that is worked loose
 * from its middle outward as they press, and jolts with each press. It comes the moment they are caught, in the lower middle of the picture, where their eyes are. Read-only on
 * the simulation.
 */

import { t } from '../core/i18n';
import type { Game } from '../systems/components';
import { loosened } from '../systems/grapple';
import { glyph } from './glyphs';
import { BONE, el, GOLD, setStyle, setText } from './hudKit';
import { reducedMotion } from './menuFx';
import { HUD_KEYCAP_CSS } from './tipCard';

const KEYS = ['light', 'dodge', 'block'] as const;
const BEAT = 230; // milliseconds from one key's push to the next one's

export interface HoldSign {
  update(hidden: boolean): void;
}

export function createHoldSign(g: Game, parent: HTMLElement): HoldSign {
  const root = el('position:absolute;left:50%;bottom:92px;display:none;transform:translateX(-50%);text-align:center;white-space:nowrap;padding:9px 40px 11px;background:linear-gradient(90deg,transparent,rgba(6,5,10,.66) 22%,rgba(6,5,10,.66) 78%,transparent)', '', parent);
  const row = el('display:flex;align-items:center;justify-content:center;gap:9px;font-size:15px;letter-spacing:1px;color:#f1ead8;text-shadow:0 1px 3px #000', '', root);
  const caps = KEYS.map((act) => ({ act, cap: el(`${HUD_KEYCAP_CSS}`, '', row) }));
  const words = el('margin-left:5px', '', row);
  const track = el('position:relative;height:5px;margin:9px auto 0;width:250px;background:#0b090fcc;box-shadow:0 0 0 1px #000c,0 0 0 2px rgba(201,168,106,.4)', '', root);
  const grip = [0, 1].map((side) => el(`position:absolute;top:0;bottom:0;${side ? 'right' : 'left'}:0;width:50%;background:linear-gradient(${side ? 270 : 90}deg,#7c2a22,#b8483a)`, '', track));
  const seam = el(`position:absolute;top:-3px;bottom:-3px;left:50%;width:0;transform:translateX(-50%);box-shadow:-1px 0 0 ${BONE},1px 0 0 ${BONE},0 0 9px ${GOLD}`, '', track);
  let shown = 0;
  g.events.on('Wrenched', ({ entity }) => {
    if (entity !== g.player.id || reducedMotion()) return;
    const by = Math.random() < 0.5 ? -1 : 1;
    root.animate([{ transform: 'translateX(-50%)' }, { transform: `translateX(calc(-50% + ${4 * by}px)) rotate(${0.6 * by}deg)`, offset: 0.3 }, { transform: 'translateX(-50%)' }], { duration: 130, easing: 'ease-out' });
  });
  return {
    update(hidden) {
      const hold = g.player.held;
      setStyle(root, 'display', hold && !hidden ? 'block' : 'none');
      if (!hold || hidden) return void (shown = 0);
      shown += (loosened(hold) - shown) * 0.4;
      setText(words, t('hold.break'));
      const beat = Math.floor(performance.now() / BEAT) % KEYS.length;
      caps.forEach(({ act, cap }, i) => {
        setText(cap, glyph(act).toUpperCase());
        setStyle(cap, 'transform', i === beat && !reducedMotion() ? 'translateY(2px)' : 'none');
        setStyle(cap, 'color', i === beat ? '#ffe9b8' : BONE);
      });
      for (const half of grip) setStyle(half, 'width', `${(50 * (1 - shown)).toFixed(1)}%`);
      setStyle(seam, 'width', `${(100 * shown).toFixed(1)}%`);
    },
  };
}
