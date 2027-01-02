/**
 * What is said of the weapon oils as they are worked (2026-12-29, docs/AFFLICTIONS.md §4; fitted into the new HUD 2027-01-02): the one chosen, that another comes next once the last bottle of one has gone on, and why a press did
 * nothing. It is said once, where the notices are, and goes, as the lantern's oils are (ui/lanternWords.ts): nothing of it stands on the HUD. What is on the blade, and how much of it is left, is seen on the blade. Pure.
 */
import { AIL_COLOUR } from '../data/afflictions';
import { BLADE_OILS, type BladeOilId } from '../data/bladeOils';
import { WARES } from '../data/wares';
import { story, t } from '../core/i18n';
import { readyOil } from '../systems/bladeOils';
import type { Game } from '../systems/components';
import { asInk } from './hudKit';

export interface CoatLine {
  text: string;
  /** The mark's: the colour of what the oil brings on, as light as it must be to be read. */
  colour?: string;
}

const inkOf = (id: BladeOilId): string => asInk(AIL_COLOUR[BLADE_OILS[id]]);
const bottles = (g: Game, id: BladeOilId): { name: string; n: number } => ({ name: story(WARES[id].name), n: g.player.bladeOils[id] });

/** The oil that goes on next, and how many bottles of it there are; or that there is none. */
export function coatChosen(g: Game): CoatLine {
  const next = readyOil(g);
  if (next === null) return { text: t('coat.none') };
  const { name, n } = bottles(g, next);
  return { text: `${name} ×${n}`, colour: inkOf(next) };
}

/** `laid` has gone on the weapon: where that was the last bottle of it the hand has turned to another, which is said, or it would go on unawares. */
export function coatTurns(g: Game, laid: BladeOilId): CoatLine | null {
  const next = readyOil(g);
  if (next === null || next === laid) return null;
  return { text: t('coat.next', bottles(g, next)), colour: inkOf(next) };
}
