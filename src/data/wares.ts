/**
 * What can be bought (playtest round 12: Echoes bought only levels, and nothing was for sale). Dr.
 * Morgan, on the university grounds, trades lamp oil, cartridges, a few star-stones and one Silver Vial
 * for Echoes; a ware with `stock` is sold only so many times in a whole dream. Round 22: cartridges for
 * the revolver, whose rounds are few, are sold by two people far afield as well. 2026-12-23: the salts that colour lamp oil, named here
 * by their look, which is all the seller will say (once burnt, `salt.<id>` in data/lang has the word: systems/salts.ts). 2026-12-27: silver
 * rounds, wherever cartridges are sold by one who would have them (systems/revolver.ts: what they are for). 2026-12-28: the lantern's oils,
 * named by their look as the salts are (once burnt, `lantern.<id>`: systems/lanternOil.ts). Data only.
 */

import type { BladeOilId } from './bladeOils';
import type { LanternOilId } from './lanternOils';
import type { SaltId } from './salts';

export type WareId = 'oil' | 'rounds' | 'silver' | 'star_stone' | 'vial' | SaltId | LanternOilId | BladeOilId;

export interface Ware {
  name: string;
  note: string; // what it is for, in a line ({action} tokens name buttons)
  price: number; // Echoes
  stock?: number; // the most ever sold
}

export const WARES: Readonly<Record<WareId, Ware>> = {
  oil: { name: 'Flask of lamp oil', note: 'In a medicine bottle, stoppered with rag. Thrown ({throw}), it bursts and burns where it lands, and it burns whoever stands in it, you as well.', price: 150 },
  rounds: { name: 'Box of cartridges', note: 'Six rounds for the revolver ({shoot}), which holds six; {reload} loads it. Only as many as can be carried are sold, and paid for.', price: 180 },
  silver: { name: 'Silver rounds', note: 'Six rounds cast in silver. They strike as lead does, and far harder what has been a man and is one no longer: ghouls, the risen dead, the witches and wizards who would not die. {reload} with a full cylinder changes lead for silver, and silver for lead.', price: 300 },
  copper: { name: 'Blue crystals', note: 'A paper of them, from a drawer without a label. Lamp oil burns blue with them. "Don\'t ask me what else it does," says Morgan. {salt} chooses what goes in the next flask.', price: 90 },
  verdigris: { name: 'Green crystals', note: 'A paper of them, scraped from an old copper roof. Lamp oil burns green with them, and spreads in a way Morgan did not care for. {salt} chooses what goes in the next flask.', price: 100 },
  potash: { name: 'Violet crystals', note: 'A paper of them, all but black until the light is behind them. The flame is violet, and Morgan keeps this one well away from his pipe. {salt} chooses what goes in the next flask.', price: 130 },
  olibanum: { name: 'Rose-coloured oil', note: 'Thick, and it smells like the vault of a buried king. The label is in a physician\'s hand: one measure in the lamp, every night. {oil} chooses what goes in the lantern, {pour} pours it in.', price: 260 },
  petrol: { name: 'Thin clear oil', note: 'The last of a tin from the expedition\'s stores. It smells of aeroplanes, and it was never meant for a lantern. {oil} chooses what goes in the lantern, {pour} pours it in.', price: 180 },
  sanctuary: { name: 'Golden oil', note: 'In a cruet stopped with wax, from the sanctuary lamp of Spirito Santo on Federal Hill, where they have good reason to keep one lit. {oil} chooses what goes in the lantern, {pour} pours it in.', price: 320 },
  river: { name: 'Black-green oil', note: 'Dipped from the river that runs under the churchyard hill at Kingsport. The bottle is cold, and does not warm in the hand. {oil} chooses what goes in the lantern, {pour} pours it in.', price: 240 },
  ghazi: { name: 'Ash-grey oil', note: 'Lamp oil with a grey powder ground into it. "Shake it first," says Morgan, "and count the people in the room before you light it." {oil} chooses what goes in the lantern, {pour} pours it in.', price: 300 },
  dothur: { name: 'Dark red oil', note: 'In a jar of a glass no one blows any more, sealed with the head of a king whose name has worn away. {oil} chooses what goes in the lantern, {pour} pours it in.', price: 360 },
  leech: { name: 'Leech Oil', note: 'An oil that leeches were steeped in. Rubbed along a blade ({coat}), it keeps what the blade opens from closing, and in the end it pours. {nextCoat} chooses among the oils.', price: 140 },
  aconite: { name: 'Oil of Aconite', note: 'Wolfsbane root in oil; a drop of it numbs the tongue. On a blade ({coat}) it is slow and sure, in whatever has blood for it to work in. {nextCoat} chooses among the oils.', price: 160 },
  phosphorus: { name: 'Phosphorus Oil', note: 'It shines in the dark, and takes fire where it is rubbed. A blade wet with it ({coat}) sets what it strikes alight. {nextCoat} chooses among the oils.', price: 180 },
  rime: { name: 'Rime Oil', note: "The brine of a cooling engine, thickened, out of a house in New York whose lodger has no more need of it. A blade wet with it ({coat}) chills to the bone: what freezes is slow, and takes every blow the worse. {nextCoat} chooses among the oils.", price: 200 },
  moontree: { name: 'Moon-Tree Oil', note: 'Pressed from the haunted tree whose sap the zoogs ferment. A blade wet with it ({coat}) turns the mind of what it strikes, which stands reeling, open to you. {nextCoat} chooses among the oils.', price: 220 },
  star_stone: { name: 'Star-stone', note: 'A five-pointed greenish soapstone from a drawer of the Exhibition Hall. Set into a weapon at an Elder Sign.', price: 3500, stock: 3 },
  vial: { name: 'Silver Vial', note: "One more dose of West's Reagent carried, from Morgan's own bag.", price: 12000, stock: 1 }, // (2026-12-29, asked: "way more expensive"; it was 2,500, a third of what Arkham's ordinary creatures pay)
};

/** Each merchant's wares, in the order they are shown. */
export const SHOPS: Readonly<Record<string, readonly WareId[]>> = {
  morgan: ['oil', 'copper', 'verdigris', 'potash', 'petrol', 'olibanum', 'ghazi', 'leech', 'aconite', 'phosphorus', 'rounds', 'silver', 'star_stone', 'vial'], // (2026-12-29: the oils of any apothecary's cabinet)
  curtis: ['rounds', 'silver', 'leech'], // (what a farm keeps for its beasts)
  dyer: ['rounds', 'oil', 'petrol', 'rime'], // (what freezes no more is known to one who came back from the ice)
  wayside: ['oil', 'copper', 'verdigris', 'potash', 'petrol', 'olibanum', 'river', 'sanctuary', 'leech', 'aconite', 'phosphorus', 'rime', 'moontree', 'rounds', 'silver'], // the trader at the lamps (data/traders.ts): what is sold without limit, none of the rare things Morgan keeps
};
