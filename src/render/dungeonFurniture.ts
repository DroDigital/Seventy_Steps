/**
 * What stands along a hall's walls (round 30: the dungeons were bare stone boxes with a pillar or
 * two): by its kit, shelves of books, stone coffins, statues, stelae, pews, casks and crates, growths
 * of the deep and of the fungus; each built on a wall's own frame (`s` along it, `d` out from it), a
 * few small things strewn on the floor between them, and braziers in a hall's far corners. Render
 * only, and nothing it makes is solid: the walls it leans on are, and it stands no more than 60 cm
 * off them. Pure but for the geometry it makes.
 */

import type { KitId } from '../data/kits';
import type { WallItem } from '../data/dungeonLooks';
import type { Frame } from './furnitureKit';
import { KIT_ITEMS, type KitItem } from './kitItems';
import { LORE_ITEMS, type LoreItem } from './loreItems';

export { blob, BONE, DARK, IRON, round, wb, type Frame, type Out, type Wall } from './furnitureKit';
export { brazier } from './fireBodies';

export type Item = WallItem;

/** What each kit sets along its walls, in turn (a few repeat to weigh them). */
export const ITEMS: Readonly<Record<KitId, readonly KitItem[]>> = {
  masonry: ['coffin', 'stele', 'barrel', 'bones'],
  library: ['shelves', 'shelves', 'shelves', 'statue'],
  timber: ['shelves', 'crate', 'barrel', 'crate'],
  townhouse: ['shelves', 'crate', 'barrel'],
  cellar: ['barrel', 'crate', 'barrel', 'rubble'],
  mine: ['crate', 'rubble', 'barrel', 'rubble'],
  brick: ['barrel', 'crate', 'stele'],
  crypt: ['coffin', 'coffin', 'stele', 'bones'],
  church: ['pew', 'statue', 'coffin', 'pew'],
  marble: ['statue', 'statue', 'stele'],
  hill: ['stele', 'rubble'],
  drowned: ['growth', 'stele', 'growth', 'rubble'],
  sunken: ['growth', 'stele', 'rubble'],
  elder: ['stele', 'rubble'],
  basalt: ['coffin', 'stele', 'statue'],
  tsath: ['statue', 'stele'],
  dream: ['statue', 'stele', 'coffin'],
  dreamflame: ['statue', 'stele'],
  dreamdeep: ['statue', 'stele'],
  dreamabyss: ['stele', 'statue', 'rubble'],
  onyx: ['stele', 'statue'],
  cyclopean: ['stele', 'growth', 'rubble'],
  fungoid: ['growth', 'growth', 'rubble'],
  void: [],
};

/** Builds one item on a wall at `f.s`. */
export const place = (item: Item, f: Frame): void => (item in LORE_ITEMS ? LORE_ITEMS[item as LoreItem](f) : KIT_ITEMS[item as KitItem](f));

/** How far an item stands off its wall at most (the walls' inner faces are solid; nothing is set deeper into a room than this). */
export const DEPTH = 1.1;
