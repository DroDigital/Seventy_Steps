/**
 * The afflictions' gauges on the page (docs/AFFLICTION_LOOKS.md §4, "The gauges"; 2027-01-02): one canvas behind the rows of the middle column (ui/ailSigns.ts), on which each row's well and glass are drawn with what
 * is in them (render/instrument/phials.ts), where the row stands just now. Nothing is drawn while there is no row; with *Reduced motion* only when something has changed. Where the canvas is not to be had the style sheet's
 * own runs are seen (`data-drawn`, ui/hudCss.ts AILS).
 */

import { PHIAL, PHIAL_MOVES, type PhialMatter } from '../data/gaugeTuning';
import { phialStage, type PhialFrame } from '../render/instrument/phials';
import { reducedMotion } from './menuFx';
import { createPhialMotion, type PhialMotion } from './phialMotion';
import { hudScale, hudSharpness } from './uiScale';

export interface Phials {
  /** A row that is filled with `matter`: what it is told goes to what moves in it. */
  add(root: HTMLElement, matter: PhialMatter): Phial;
  /** `heart`: the beats of his heart while he bleeds, which his blood in the gauge goes by. */
  draw(now: number, heart?: number): void;
}

export interface Phial extends Pick<PhialMotion, 'set' | 'takes' | 'leaves'> {
  /** How long it is, in the HUD's pixels, its well with it. */
  long(px: number): void;
}

interface Row {
  readonly root: HTMLElement;
  readonly matter: PhialMatter;
  readonly motion: PhialMotion;
  long: number;
}

export function createPhials(column: HTMLElement): Phials {
  const stage = phialStage();
  const rows: Row[] = [];
  let [drawn, key] = [-Infinity, ''];
  if (stage) {
    Object.assign(stage.canvas.style, { position: 'absolute', left: `${-PHIAL.margin}px`, top: `${-PHIAL.margin}px`, display: 'none', pointerEvents: 'none' });
    stage.canvas.setAttribute('aria-hidden', 'true');
    column.prepend(stage.canvas);
  }
  /** Whether it is the canvas that the rows are drawn on, and whether there is any. */
  const show = (able: boolean, any: boolean): void => {
    const [want, seen] = [able ? '1' : '0', able && any ? 'block' : 'none'];
    if (column.dataset['drawn'] !== want) column.dataset['drawn'] = want;
    if (stage && stage.canvas.style.display !== seen) stage.canvas.style.display = seen;
  };

  /** In a small window the line of what he has to do gives way to a tall stack of them (ui/hudCss.ts NARROW). */
  const flagMany = (many: boolean): void => {
    const want = many ? '1' : '0';
    if (column.dataset['many'] !== want) column.dataset['many'] = want;
  };

  return {
    add(root, matter) {
      const row: Row = { root, matter, motion: createPhialMotion(), long: PHIAL.long };
      rows.push(row);
      const { set, takes, leaves } = row.motion;
      return { set, takes, leaves, long: (px) => void (row.long = px) };
    },
    draw(now, heart) {
      const standing = rows.filter((r) => {
        if (r.root.style.display !== 'none') return true;
        r.motion.gone();
        return false;
      });
      flagMany(standing.length > PHIAL.many);
      if (!standing.length || !stage?.ready) {
        drawn = -Infinity; // (the next to come begins at its beginning, however long ago the last went)
        show(!!stage?.ready, false);
        return;
      }
      const wait = 1000 / (standing.some((r) => r.motion.lively) ? PHIAL.fps.lively : PHIAL.fps.calm) - 2;
      if (now - drawn < wait && now >= drawn) return;
      const still = reducedMotion();
      const dt = Number.isFinite(drawn) ? (now - drawn) / 1000 : 0;
      drawn = now;
      show(true, true);
      const [over, scale] = [column.getBoundingClientRect(), hudScale()];
      const frames = standing.map((r): PhialFrame => {
        const at = r.root.getBoundingClientRect();
        return { matter: r.matter, x: (at.left - over.left) / scale + PHIAL.rim, y: (at.top + at.bottom) / 2 / scale - over.top / scale, long: r.long - PHIAL.ends, ...r.motion.step(dt, still, r.matter === 'bleed' ? heart : undefined) };
      });
      const sharp = hudSharpness();
      if (still) { // it is painted when what it says has changed
        const says = JSON.stringify([sharp, frames], (_, v: unknown) => (typeof v === 'number' ? Math.round(v * 300) / 300 : v));
        if (says === key) return;
        key = says;
      } else key = '';
      stage.draw(frames, still ? PHIAL_MOVES.still : now / 1000, sharp);
    },
  };
}
