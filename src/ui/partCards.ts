/**
 * The journey's part cards (2026-11-28; systems/journey.ts `PartBegun`): as the main line comes into a part, its name is inked in
 * across the screen in old gold, its number beneath and a sentence of what it asks a beat after, as a realm's first card is
 * (ui/banner.ts tone `part`). Like a realm's, the card waits for the veil to lift and a cutscene to end; the banner keeps it behind
 * a realm's name or a horror's fall, so a new game reads MISKATONIC UNIVERSITY, then THE SLEEPERS · PART I.
 */

import { t } from '../core/i18n';
import type { Game } from '../systems/components';
import type { Banner } from './banner';
import { partLine, partName, roman } from './journeyPage';

export interface PartCards {
  /** Each frame: shows the card that was waiting, once the screen is the world's. */
  update(): void;
}

/** `held`: the screen is not the world's yet (the veil falls, a cutscene plays, a journey is made). */
export function createPartCards(g: Game, banner: Pick<Banner, 'show'>, held: () => boolean): PartCards {
  let waiting: { id: string; n: number } | null = null;
  g.events.on('PartBegun', (e) => void (waiting = e));
  return {
    update() {
      if (!waiting || held()) return;
      const w = waiting;
      waiting = null;
      banner.show(partName(w.id).toUpperCase(), 'part', t('journey.part', { n: roman(w.n) }), partLine(w.id));
    },
  };
}
