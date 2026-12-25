/**
 * How a horror answers greed (docs/REBALANCE.md, rule 1 and 2). After each blow of its own it gives away a few counter-blows; the next one
 * ends its wait, and its quickest blow that fits comes at once, shown as long as any it opens with. And it reads a dose being drunk in its
 * reach, as Elden Ring's enemies read the flask: decided once a dose, by a chance its band gives, its wait is over then too. Pure data.
 */

import type { PunishBand } from './bossPunish';

export interface Answers {
  patience: number; // the blow, counted from its own last, that ends its wait: those before it are free
  dose: number; // the chance that a dose drunk in its reach ends it
}

export const ANSWERS: Readonly<Record<PunishBand, Answers>> = {
  first: { patience: 4, dose: 0.35 },
  middle: { patience: 3, dose: 0.45 },
  deep: { patience: 3, dose: 0.55 },
  last: { patience: 3, dose: 0.65 },
};

export const ANSWER = {
  reach: 9, // metres past its body within which a dose is read
  quick: 4, // how strongly it leans to its quick blows as it answers: one slower than `CHOICE.quick` weighs (quick / wind-up) to this power
};
