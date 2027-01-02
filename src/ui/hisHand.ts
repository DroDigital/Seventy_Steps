/**
 * How what comes from him looks (2027-01-02; docs/OUTSIDENESS.md 6.1): it is written in the investigator's own hand, for it is heard as a thought. At the
 * first stage the ink is his own; from the second on it is a shade browner, as ink is that dried long ago. Never violet, no name, no quotation
 * marks. The same brown stands in the tracker under a favour's line (ui/questTracker.ts), and, with the setting "Marked", wherever a thing is not
 * what it was. What is pure here is the choosing; the rest are the sheet's rules.
 */

import { WHISPERS } from '../data/whispers';
import { handOf, OWN } from './hands';

/** The ink over the world and on a dark leaf, and on paper. */
export const HIS_INK = { own: '#e9e2d2', brown: '#d9a97c', marked: '#e0935a', paper: '#6b3d1e' } as const;

const SUDDEN = 4; // from this stage on the first word is there at once
const BROWN = 2; // and from this one the ink is browner

export interface HisLook {
  ink: string;
  sudden: boolean; // the first word comes with no fade
}

/** How a line of his is written: by the stage it belongs to, not by the stage one is at, for it says who is speaking. */
export function lookOf(id: string): HisLook {
  const stage = WHISPERS.find((w) => w.id === id)?.stage ?? 1;
  return { ink: stage >= BROWN ? HIS_INK.brown : HIS_INK.own, sudden: stage >= SUDDEN };
}

const hand = handOf(OWN);

/** On the screen, over the world (hudCss.ts). */
export const hisLineCss = (): string => `
[data-hud] .his{padding:0 4% 8px;text-align:center;font-family:${hand.face};font-size:calc(var(--caption,1)*${(16 * hand.size).toFixed(1)}px);line-height:1.34;letter-spacing:.01em;text-wrap:balance;-webkit-text-stroke:.35px currentColor}
[data-hud] .his span{transition:none}
[data-hud] .track .keep{margin-top:4px;font-family:${hand.face};font-size:${(13 * hand.size).toFixed(1)}px;line-height:20px;color:${HIS_INK.brown}}
[data-narrow] [data-hud][data-words] .his{opacity:0!important}
[data-narrow] [data-hud]:has(.slot[data-on='1'] .his) .track{opacity:0!important;transition:opacity .2s}`;

/** In the notebook and in what is read (menuCss.ts). */
export const hisPageCss = (): string => `
[data-menu] .in-margin{position:relative;margin:16px 0 4px;padding:2px 0 2px 16px;font-family:${hand.face};font-size:${(14.5 * hand.size).toFixed(1)}px;line-height:1.3;text-wrap:pretty}
[data-menu] .in-margin::before{content:'';position:absolute;left:3px;top:4px;bottom:4px;width:1.5px;border-radius:1px;background:currentColor;opacity:.55;transform:rotate(.8deg)}
[data-menu] .in-margin.nearly{transform:skewX(5deg);letter-spacing:.035em}
[data-menu] .not-so{color:${HIS_INK.marked}}
[data-menu] .by-nobody{border-top:1px solid #d2b67e33}`;
