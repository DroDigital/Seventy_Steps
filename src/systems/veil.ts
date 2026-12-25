/**
 * What insight holds open (spec §3A): the dungeons' hidden doorways and bridges that show only to a mind with enough of it
 * (hiddenLayer.ts). Insight is also what the Elder Sign's upgrades cost, and spending it shuts again what it held open, so
 * the menus say which passages a purchase would close before it is paid. Pure: the dungeons' data is read, nothing is changed.
 *
 * 2026-11-29 (asked: "check if the insight system makes sense (some should only be accessible with high insight count and hold more
 * valuable loot)"): what a passage wants climbs with the journey (`VEIL.rings`: the most a realm of each ring may ask), and what lies
 * beyond it is worth more the more it wants (`worthOf`: a room's tome, and its reliquary of Echoes, star-stones and, at the deepest, a
 * shard of the Shining Trapezohedron). A passage the mind cannot yet see is felt from close by (seals.ts `sealedHere`).
 */

import { story, t } from '../core/i18n';
import { DUNGEONS, reliquaryName, type DungeonDef, type Hoard, type RoomDef } from '../data/dungeons';
import { VEIL } from '../data/tuning';

export interface Passage {
  dungeon: string; // its dungeon's name
  room: string; // the room it opens into, in words
  need: number; // the insight it shows to
  tome?: string; // what is read in the room beyond (a bridge has none)
  region: string;
  id: string; // 'dungeon/room'
  prizes: readonly string[]; // what is taken beyond it, by the names the save keeps: every tome and reliquary of the rooms it alone leads to
  worth: number; // what those are worth together (`worthOf`)
}

/** The rooms a doorway alone leads to: its own and all that open off it. */
function beyond(d: DungeonDef, r: RoomDef): RoomDef[] {
  return [r, ...d.rooms.filter((x) => x.from === r.id).flatMap((x) => beyond(d, x))];
}

/** What a reliquary and a tome are worth, in Echoes: a point of insight as it sells, a star-stone and a shard by `VEIL`. */
export const worthOf = (hoard?: Hoard, insight = 0): number => (hoard?.echoes ?? 0) + (hoard?.stones ?? 0) * VEIL.stone + (hoard?.shard ? VEIL.shard : 0) + insight * VEIL.insight;

/** Every doorway and bridge that waits on insight, in the order of the dungeons' data. */
export const PASSAGES: readonly Passage[] = DUNGEONS.flatMap((d) =>
  d.rooms.flatMap((r) => {
    if (r.hidden?.minInsight === undefined) return [];
    const rooms = beyond(d, r);
    const prizes = rooms.flatMap((x) => [...(x.tome ? [x.tome.name] : []), ...(x.hoard ? [reliquaryName(d.id, x.id)] : [])]);
    const worth = rooms.reduce((n, x) => n + worthOf(x.hoard, x.tome?.insight), 0);
    return [{ dungeon: d.name, room: r.id.replaceAll('_', ' '), need: r.hidden.minInsight, tome: r.tome?.name, region: d.region, id: `${d.id}/${r.id}`, prizes, worth }];
  }),
);

/** The most insight any passage wants; also reserved when surplus insight is offered, so later secrets remain affordable. */
export const PASSAGE_NEED = Math.max(0, ...PASSAGES.map((p) => p.need));

/** What is still to be found beyond a passage: until every tome beyond it is read and every reliquary taken (`read`: given, only those count); one with nothing beyond it, always. */
const unpassed = (p: Passage, read?: ReadonlySet<string>): boolean => !read || !p.prizes.length || p.prizes.some((n) => !read.has(n));

/** The least insight that would show a passage `insight` does not yet, among those with something still beyond them; undefined when it shows them all. */
export const nextNeed = (insight: number, read?: ReadonlySet<string>): number | undefined => {
  const more = PASSAGES.filter((p) => p.need > insight && unpassed(p, read)).map((p) => p.need);
  return more.length ? Math.min(...more) : undefined;
};

/** The passages `insight` holds open (with `read`: those whose tome is still unread, which a mind would lose by spending it). */
export const heldOpen = (insight: number, read?: ReadonlySet<string>): Passage[] => PASSAGES.filter((p) => p.need <= insight && unpassed(p, read));

/** The passages that would shut if `cost` insight were spent with `insight` in hand (none when it cannot be paid: nothing is spent). */
export const closedBy = (insight: number, cost: number, read?: ReadonlySet<string>): Passage[] =>
  cost > insight ? [] : PASSAGES.filter((p) => p.need <= insight && p.need > insight - cost && unpassed(p, read));

const named = (p: Passage): string => t('sign.passage', { place: story(p.dungeon), room: story(p.room) });

/** A list of passages in words ("The Witch House: closet; University Library: restricted"); empty for none. */
export function listed(ps: readonly Passage[], most = 2): string {
  const shown = ps.slice(0, most).map(named);
  const list = shown.join(t('sign.passageNext'));
  return ps.length > most ? list + t('sign.more', { n: ps.length - most }) : list;
}
