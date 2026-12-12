/**
 * What stands in a wall's niches, by the kit of the room (2026-12-12, asked for: "new architectural elements ... that align with
 * regional specifications and established lore"; the niches themselves are truly cut now, render/wallOpenings.ts). Each kit's weights of
 * the things `render/nicheThings.ts` builds; `empty` is a niche left bare. A kit not named keeps the plain masonry's.
 *
 *  - the University Library and a sculptor's hall keep busts and a few books (in the rooms `NICHED_ROOMS` names);
 *  - a crypt keeps its dead: skulls and funerary urns, with the stubs of candles burnt for them;
 *  - the Starry Wisdom's church keeps candle stubs, an urn, a saint whose face was struck off long ago;
 *  - the brick vaults of Red Hook hold what was left there: skulls and wax;
 *  - Pnakotus' archives keep the Great Race's records in their cases of pale metal ("The Shadow Out of Time"), and now and then a thing
 *    the Race did not make;
 *  - the Stairs of Slumber and the dream's deeps keep urns and the small squat idols of the priests Nasht and Kaman-Thah.
 *
 * Data only.
 */

import type { KitId } from './kits';

export type NicheThing = 'urn' | 'bust' | 'saint' | 'skulls' | 'idol' | 'candles' | 'books' | 'case' | 'empty';

export type NicheStock = Readonly<Partial<Record<NicheThing, number>>>;

const PLAIN: NicheStock = { urn: 2, skulls: 1, empty: 3 };

export const NICHE_STOCK: Readonly<Partial<Record<KitId, NicheStock>>> = {
  masonry: PLAIN,
  library: { bust: 3, books: 3, urn: 1, empty: 2 },
  marble: { bust: 4, urn: 2, empty: 1 },
  crypt: { skulls: 3, urn: 3, candles: 1, empty: 2 },
  church: { candles: 3, saint: 1, urn: 1, empty: 2 },
  brick: { skulls: 1, candles: 2, urn: 1, empty: 3 },
  basalt: { case: 4, idol: 1, empty: 2 },
  dream: { urn: 3, idol: 2, candles: 1, empty: 2 },
  dreamdeep: { urn: 2, idol: 3, empty: 2 },
  dreamabyss: { idol: 2, urn: 1, empty: 4 },
};

export const nicheStock = (kit: KitId): NicheStock => NICHE_STOCK[kit] ?? PLAIN;

/**
 * The rooms niched by their tale, whatever motif their place in the list deals them (the rest are niched where `wallMotifOf` says):
 * the University Library's circulation hall and catalogue keep their scholars' busts; the catalogue, stacks and shelves of Pnakotus'
 * archives keep the Great Race's record cases ("The Shadow Out of Time": the cases stood in rows in the vaults); the sculptor's gallery
 * and loggia show his heads.
 */
export const NICHED_ROOMS: Readonly<Record<string, readonly string[]>> = {
  library: ['circulation', 'catalogue'],
  archives: ['catalogue', 'stacks', 'shelves'],
  sculptor_studio: ['gallery', 'loggia'],
};
export const nichedByTale = (dungeon: string, room: string): boolean => !!NICHED_ROOMS[dungeon]?.includes(room);

/** One of a stock's things, by a draw in 0..1. */
export function nicheThingOf(stock: NicheStock, draw: number): NicheThing {
  const all = Object.entries(stock) as [NicheThing, number][];
  let left = draw * all.reduce((s, [, w]) => s + w, 0);
  for (const [thing, w] of all) if ((left -= w) < 0) return thing;
  return 'empty';
}
