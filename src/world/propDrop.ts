/**
 * How far under its plan a prop is drawn (render/propMeshes.ts). On the land a hand's breadth, so its foot is in the ground however the
 * ground rolls under it. On a built floor, not at all (2026-12-22, reported: the floor flickered under the library's bookcases): a floor is
 * level, and every case, cask and coffin of every dungeon was sunk fifteen centimetres into it, which laid the lowest shelf of a bookcase in
 * the very plane of the boards it stood on, one drawn through the other in streaks. Nor is paving (`laid`), which is planned four centimetres
 * proud of the ground: every flag and deck of the horrors' courts lay eleven centimetres under it, and none was ever seen. And a thin thing
 * set down on the land (a rail, a bone, a coffin's lid) goes in by a share of its own height: a railway's rails, ten centimetres high, lay
 * wholly under the turf of the station and of the mine.
 */
import type { Prop } from './props';

/** Metres a prop on the land is drawn under its plan. */
export const PROP_DROP = 0.15;

/** ...and the most of its own height a set piece is. */
export const DROP_SHARE = 0.12;

/** Metres prop `p` is drawn under its plan. */
export const propDrop = (p: Pick<Prop, 'built' | 'laid' | 'set' | 'h'>): number => (p.built || p.laid ? 0 : p.set ? Math.min(PROP_DROP, DROP_SHARE * Math.abs(p.h)) : PROP_DROP);
