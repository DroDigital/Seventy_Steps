/**
 * What someone gives for a favour (data/quests.ts `gift`, `reward`), put into the investigator's hands: Echoes, insight, a Silver Vial,
 * star-stones, a weapon, silver rounds. Silver past what a pocket holds is paid for in Echoes, so nothing given is lost (2026-12-27).
 * What is given is said in words that no find has: a favour's star-stone comes in the same moment as the one its horror drops. And it is always
 * said, however much else is (`must`): what was given and not read of was not given. Only Echoes and insight may go unread, for each has its
 * own count on the screen, which is seen to rise.
 * Pure: no Three.js.
 */

import { t } from '../core/i18n';
import type { QuestGift } from '../data/quests';
import { GUN, REAGENT } from '../data/tuning';
import { takeUp } from './arms';
import type { Game } from './components';
import { giveRounds, silverHeld } from './gun';
import { changeInsight } from './insight';
import { addVial } from './reagent';

function pay(g: Game, amount: number): void {
  if (amount <= 0) return;
  g.player.echoes += amount;
  g.events.emit('Echoes', { change: 'earned', amount, total: g.player.echoes });
}

function stones(g: Game, n: number): void {
  if (n <= 0) return;
  g.player.stones += n;
  g.events.emit('Notice', { text: t(n === 1 ? 'n.stoneFavour' : 'n.stonesFavour', { n }), must: true, mark: 'stone' });
}

/** A Silver Vial: a dose more to the kit, or its worth in Echoes where the kit holds no more. */
function vial(g: Game): void {
  const held = addVial(g);
  g.events.emit('Notice', { text: held ? t('n.vial', { n: g.player.reagentMax }) : t('n.vialSold', { n: REAGENT.surplus }), must: true, mark: 'reagent' });
}

/** Silver rounds, as many as there is room for; the rest are paid for. */
function silver(g: Game, n: number): void {
  const fit = Math.min(n, Math.max(0, GUN.silver.carry - silverHeld(g.player)));
  if (fit > 0) giveRounds(g, fit, true);
  pay(g, (n - fit) * GUN.silver.worth);
}

/** Gives all of `gift`; `from` is the quest's title. */
export function give(g: Game, gift: QuestGift, from: string): void {
  pay(g, gift.echoes ?? 0);
  if (gift.insight) changeInsight(g, gift.insight, 'quest', from);
  if (gift.vial) vial(g);
  stones(g, gift.stones ?? 0);
  if (gift.silver) silver(g, gift.silver);
  if (gift.weapon) takeUp(g, gift.weapon, from);
}
