/**
 * What is said of the lantern as it is worked (2026-12-28; docs/LANTERN.md, docs/HUD.md): the oil chosen, that another comes next once the last flask of one is poured, and why a press did nothing. It is said once, where
 * the notices are, and goes (ui/hudNews.ts). Nothing of it stands on the HUD (the author, 2026-12-30, of a lantern on the belt with its words beside it: "I don't like that you put it there, it clutters the clean look"):
 * what burns, how much is left, that it fails and that it is hooded are all seen in the lantern at the hip and in its light. Pure.
 */
import { t } from '../core/i18n';
import { LANTERN_OILS, type LanternOilId } from '../data/lanternOils';
import type { Game } from '../systems/components';
import { lanternOf } from '../systems/lanternLight';
import { carriesLanternOil, lanternOilColour, lanternOilName } from '../systems/lanternOil';
import { asInk } from './hudKit';

export interface LanternLine {
  text: string;
  /** The mark's: the oil's own, as light as it must be to be read. */
  colour?: string;
}

const flasksOf = (g: Game, id: LanternOilId): { name: string; n: number } => ({ name: lanternOilName(g, id), n: lanternOf(g).flasks[id] });

/** The oil that the hand would pour now, and how many flasks of it there are; with none chosen it works the hood. */
export function oilChosen(g: Game): LanternLine {
  const { next } = lanternOf(g);
  if (next === null) return { text: t('lantern.hood') };
  const { name, n } = flasksOf(g, next);
  return { text: `${name} ×${n}`, colour: asInk(lanternOilColour(g, next)) };
}

/** `poured` is in the lantern: where that was the last of it, the hand has turned to another, which is said, or it would be poured unawares. */
export function oilTurns(g: Game, poured: LanternOilId | null): LanternLine | null {
  const { next } = lanternOf(g);
  if (poured === null || next === null || next === poured) return null;
  return { text: t('lantern.next', flasksOf(g, next)), colour: asInk(lanternOilColour(g, next)) };
}

/** Why a press did nothing: there is no oil, or what would be poured burns in it already. */
export function oilRefused(g: Game): LanternLine {
  const { oil } = lanternOf(g);
  if (!carriesLanternOil(g)) return { text: t('lantern.none') };
  return { text: t('lantern.burning'), ...(oil !== null && { colour: LANTERN_OILS[oil].flame }) };
}
