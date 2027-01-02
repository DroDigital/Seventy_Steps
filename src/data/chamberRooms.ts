/**
 * A dungeon of chambers told as rooms (2026-12-31, docs/CHAMBERS.md §2). Much of the game reads a dungeon's `rooms` and `links` as data: which boss is where, which foes, signs, gates,
 * tomes and words, how one room leads to another. `gathered` makes those of a plan's chambers and ways once, where the dungeons are gathered (data/dungeons.ts), so that such readers go
 * on as they were; what needs a chamber's true form finds it in `chamber`.
 *
 * The tree of `from` is the shortest way in from the entrance by ways that are walked from this side; every way that is not in the tree is a link. A room's `dir` is the side of the
 * room it opens off on which their way lies. Data only.
 */

import { CHAMBER, type ChamberDef, type ChamberKind, type WayDef } from './chambers';
import type { Dir, DungeonDef, LinkDef, LinkKind, RoomDef, RoomKind } from './dungeons';
import { SKINS } from './skins';

/** A dungeon as its plan's file writes it. */
export type DungeonPlan = Omit<DungeonDef, 'rooms' | 'links' | 'chambers' | 'ways'> & { chambers: readonly ChamberDef[]; ways: readonly WayDef[] };

const ROOM_OF: Readonly<Record<ChamberKind, RoomKind>> = { hall: 'hall', cave: 'hall', court: 'hall', passage: 'corridor', stair: 'corridor', shaft: 'corridor' };

const LINK_OF: Readonly<Record<NonNullable<WayDef['kind']>, LinkKind>> = { open: 'open', shortcut: 'shortcut', drop: 'drop', hatch: 'drop', window: 'window', balcony: 'window' };

/** The side of the compass a direction goes to, as the code has it (n is +z). */
export const dirOf = (dx: number, dz: number): Dir => (Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 'e' : 'w') : dz > 0 ? 'n' : 's');

/** Whether a chamber is as large as the old kit's great halls: what "wide" was asked for. */
function isWide(c: ChamberDef): boolean {
  const s = c.shape;
  if (s.kind === 'round' || s.kind === 'ngon') return s.r >= 11;
  if (s.kind === 'poly' || s.kind === 'cave') {
    const span = (k: 0 | 1): number => Math.max(...s.points.map((p) => p[k])) - Math.min(...s.points.map((p) => p[k]));
    return Math.min(span(0), span(1)) >= 22;
  }
  return Math.min(s.wide, s.long) >= 22;
}

function roomOf(c: ChamberDef, from: { id: string; way: WayDef; dir: Dir } | null, out: Dir): RoomDef {
  const foes = c.foes ?? [];
  const spawns = foes.filter((f) => !f.lurk).map((f) => f.id);
  const lurk = foes.filter((f) => f.lurk).map((f) => f.id);
  return {
    id: c.id,
    kind: ROOM_OF[c.kind],
    dir: from ? from.dir : out,
    kit: SKINS[c.skin]?.kit,
    chamber: c,
    ...(from && { from: from.id }),
    ...(isWide(c) && ROOM_OF[c.kind] === 'hall' && { wide: true }),
    ...(from?.way.hidden && { hidden: from.way.hidden }),
    ...(c.boss && { boss: c.boss }),
    ...(c.bossAt && { bossAt: c.bossAt }),
    ...(c.variant && { variant: c.variant }),
    ...(spawns.length && { spawns }),
    ...(lurk.length && { lurk }),
    ...(c.ally && { ally: c.ally.id, allyAt: c.ally.at }),
    ...(c.sign && { sign: { id: c.sign.id, name: c.sign.name, rest: c.sign.rest } }),
    ...(c.gate && { gate: { id: c.gate.id, name: c.gate.name, to: c.gate.to } }),
    ...(c.tome && { tome: { name: c.tome.name, insight: c.tome.insight } }),
    ...(c.hoard && { hoard: { echoes: c.hoard.echoes, ...(c.hoard.stones !== undefined && { stones: c.hoard.stones }), ...(c.hoard.shard && { shard: true as const }) } }),
    ...(c.vial && { vial: c.vial.name }),
    ...(c.weapon && { weapon: c.weapon.id }),
    ...(c.words && { words: c.words }),
  };
}

/** Whether a way can be walked from its `a` (`back` false) or from its `b`, the first time one comes to it. */
export function walkedFrom(w: WayDef, back: boolean, ladder: boolean): boolean {
  if (w.kind === 'window' || w.kind === 'balcony') return false;
  if (!back) return true;
  return w.kind === undefined || w.kind === 'open' || (w.kind === 'hatch' && ladder);
}

/** Whether a ladder of `b`'s comes up through a hatch. */
export const hatchLadder = (w: WayDef, b: ChamberDef | undefined, a: ChamberDef | undefined): boolean =>
  !!a && !!b?.decks?.some((d) => d.kind === 'ladder' && Math.abs(Math.max(d.y0, d.y1) - (w.y ?? a.at[1])) < CHAMBER.step);

/** The rooms and links of a plan's chambers and ways. */
export function roomsOf(p: Pick<DungeonPlan, 'chambers' | 'ways'>): { rooms: RoomDef[]; links: LinkDef[] } {
  const byId = new Map(p.chambers.map((c) => [c.id, c]));
  const first = p.chambers[0];
  const reached = new Map<string, { id: string; way: WayDef; dir: Dir } | null>(first ? [[first.id, null]] : []);
  const queue = first ? [first.id] : [];
  const side = (c: ChamberDef, w: WayDef, to: ChamberDef | undefined): Dir => {
    const [x, z] = w.at ?? (to ? [to.at[0], to.at[2]] : [0, 0]);
    return dirOf(x - c.at[0], z - c.at[2]);
  };
  const tree = new Set<WayDef>();
  for (let id = queue.shift(); id !== undefined; id = queue.shift()) {
    const here = byId.get(id)!;
    for (const w of p.ways) {
      if (w.b === null || (w.a !== id && w.b !== id)) continue;
      const back = w.b === id;
      const other = byId.get(back ? w.a : w.b);
      if (!other || reached.has(other.id) || w.kind === 'shortcut') continue;
      if (!walkedFrom(w, back, hatchLadder(w, byId.get(w.b), byId.get(w.a)))) continue;
      reached.set(other.id, { id, way: w, dir: side(here, w, other) });
      tree.add(w);
      queue.push(other.id);
    }
  }
  const door = p.ways.find((w) => w.b === null && w.a === first?.id && walkedFrom(w, false, false));
  const out: Dir = first && door ? side(first, door, undefined) : 'n';
  return {
    rooms: p.chambers.map((c) => roomOf(c, reached.get(c.id) ?? null, out)),
    links: p.ways.filter((w) => w.b !== null && !tree.has(w)).map((w) => ({ from: w.a, to: w.b!, kind: LINK_OF[w.kind ?? 'open'], ...(w.hidden && { hidden: w.hidden }) })),
  };
}

/** A hatch the way the rules know it, from the chamber whose floor it is in; whoever climbs up through one writes it from beneath. */
function downward(w: WayDef, byId: ReadonlyMap<string, ChamberDef>, dungeon: string): WayDef {
  const [a, b] = [byId.get(w.a), w.b === null ? undefined : byId.get(w.b)];
  if (w.kind !== 'hatch' || !a || !b || a.at[1] >= b.at[1]) return w;
  return { ...w, a: b.id, b: a.id, id: w.id ?? `${dungeon}:${a.id}>${b.id}` };
}

/** A plan as the game reads a dungeon. */
export function gathered(p: DungeonPlan): DungeonDef {
  const byId = new Map(p.chambers.map((c) => [c.id, c]));
  const plan = { ...p, ways: p.ways.map((w) => downward(w, byId, p.id)) };
  return { ...plan, ...roomsOf(plan) };
}
