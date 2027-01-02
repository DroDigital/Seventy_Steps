/**
 * The HUD's instrument on the page (docs/HUD.md; 2026-12-29): it takes what a frame says (render/instrument/frames.ts) and has it drawn, by the graphics card on a canvas of its own
 * (render/instrument/stage.ts) or, where that is not to be had, plainly (ui/plainInstrument.ts). Sixty times a second while something happens in it, thirty while nothing does, and with *Reduced
 * motion* only when something has changed. A blow knocks the whole of it a little away from where it came.
 */

import { LINES } from '../data/hudTuning';
import { INSTRUMENT } from '../data/instrumentTuning';
import type { InstrumentFrame } from '../render/instrument/frames';
import { instrumentStage, type InstrumentStage } from '../render/instrument/stage';
import { reducedMotion } from './menuFx';
import { createPlainInstrument, type PlainInstrument } from './plainInstrument';
import { hudSharpness } from './uiScale';

export interface Instrument {
  readonly root: HTMLElement;
  draw(f: InstrumentFrame, now: number, lively: boolean): void;
  /** A blow landed: it is knocked that way (-1..1 each) and settles. */
  knocked(x: number, y: number): void;
}

/** `eyed`: the dial holds the eye; the companion's holds its number. `size`: how large it stands on the page, 1 as it is measured. */
export function createInstrument(parent: HTMLElement, eyed: boolean, size = 1): Instrument {
  const root = document.createElement('div');
  root.className = 'instrument';
  root.setAttribute('aria-hidden', 'true');
  parent.append(root);
  const { margin, fps } = INSTRUMENT;
  root.style.cssText = `position:absolute;left:0;top:0;transform-origin:0 0${size === 1 ? '' : `;transform:scale(${size})`}`;
  let stage: InstrumentStage | null | undefined; // made as it is first drawn: the companion's asks for a context only once there is a companion
  let plain: PlainInstrument | null = null;
  let shown: HTMLCanvasElement | null = null;
  let drawn = -Infinity;
  let key = '';
  const show = (canvas: HTMLCanvasElement): void => {
    if (canvas === shown) return;
    shown?.remove();
    shown = canvas;
    Object.assign(canvas.style, { position: 'absolute', left: `${-margin}px`, top: `${-margin}px`, display: 'block', pointerEvents: 'none' });
    root.append(canvas);
  };

  return {
    root,
    draw(f, now, lively) {
      if (now - drawn < 1000 / (lively ? fps.lively : fps.calm) - 2 && now >= drawn) return;
      const sharp = hudSharpness() * size;
      if (reducedMotion()) { // nothing moves of itself: it is painted when what it says has changed
        const says = JSON.stringify([sharp, f], (_, v: unknown) => (typeof v === 'number' ? Math.round(v * 300) / 300 : v));
        if (says === key && now - drawn < 1500) return; // (and now and then all the same: the eyes may have been read since)
        key = says;
      }
      drawn = now;
      if (stage === undefined) stage = instrumentStage(eyed);
      if (stage && !stage.lost) {
        show(stage.canvas);
        stage.draw(f, sharp);
      } else {
        plain ??= createPlainInstrument(eyed);
        show(plain.canvas);
        plain.draw(f, sharp);
      }
    },
    knocked(x, y) {
      if (reducedMotion() || typeof shown?.animate !== 'function') return;
      const at = (k: number): Keyframe => ({ transform: `translate(${(x * LINES.knock * k).toFixed(1)}px,${(y * LINES.knock * 0.7 * k).toFixed(1)}px)` });
      shown.animate([at(0), { ...at(1), offset: 0.16 }, { ...at(-0.42), offset: 0.42 }, { ...at(0.16), offset: 0.7 }, at(0)], { duration: 360, easing: 'ease-out' });
    },
  };
}
