/**
 * The ways back that are done with one's own hands and feet, and said to nobody (docs/OUTSIDENESS.md 3.3; 2026-12-29). Each is ready to be
 * called by whatever stands in the world for it: the leaf on Meadow Hill, the row on an Elder Sign's page, the thing on the window-sill. And the
 * one that is done with the legs, which is asked every step: walking north, against what turns him.
 *
 * "with great resolution he headed against it and dragged himself deliberately north" ("The Dreams in the Witch House"). Pure: no Three.js.
 */

import { t } from '../core/i18n';
import { wrapAngle } from '../core/geom';
import { courtesyDeed, DEEDS, stoneDeed } from '../data/deeds';
import { BY_HAND } from '../data/outside';
import { NAME_HURTS, NORTH } from '../data/outsideKeys';
import { SIM } from '../data/tuning';
import type { Game } from './components';
import { ended } from './endings';
import { applyLevels } from './levels';
import { inDungeon } from '../world/terrain';
import { canTurn, claimed, lastStep, pageLines, remeasure, turn, undoStep } from './outsideness';

/** One's own leaf is burnt, on Meadow Hill: the Oath is undone. False unless it is the last step that stands. */
export const burnLeaf = (g: Game): boolean => lastStep(g) === 1 && undoStep(g) === 1;

/** Whether one's name can be said at a sign, to be had back: once one has another. */
export const canSayName = (g: Game): boolean => lastStep(g) === 2 && !ended(g);

/** One's own name is said at an Elder Sign, for the third time: the other is gone, and it hurts until the next horror falls. */
export function sayName(g: Game): boolean {
  if (!canSayName(g) || undoStep(g) !== 2) return false;
  g.overworld!.told.add(NAME_HURTS);
  remeasure(g);
  applyLevels(g);
  return true;
}

/** The instrument is taken down from the sill in Pickman Street. */
export const takeDown = (g: Game): boolean => turn(g, 'instrument');

/** The line that lets go when he walks north: of those that were nobody's hurt, and are struck in no other way, the smallest, and of those the last written. */
export function northLine(g: Game): string | null {
  if (!claimed(g)) return null;
  const nobodys = (id: string): boolean => id.startsWith(stoneDeed('')) || id === courtesyDeed(DEEDS[id]?.realm ?? '');
  const [line] = pageLines(g).filter((l) => l.deed && !l.struck && l.left > 0 && nobodys(l.deed) && canTurn(g, l.deed)).reverse().sort((a, b) => a.weight - b.weight);
  return line?.deed ?? null;
}

interface Walk {
  still: number; // steps he has stood still
  turned: number; // steps since he had stood still for long enough to have been turned (Infinity: he has not)
  north: number; // steps he has walked north since
  halt: number; // steps he has stopped on the way
}
const walks = new WeakMap<Game, Walk>();
const NORTHWARD = 0; // (yaw 0 faces +z, which is north)
const WALKS = 1; // metres a second

/** Every step: he has stood until he was turned to where the thing is, and walks against it. Half a minute of it, and the smallest line lets go; once between two rests. */
export function northSystem(g: Game): void {
  const ow = g.overworld;
  if (!ow || !claimed(g) || ow.told.has(NORTH) || g.player.mount.active || ended(g)) return void walks.delete(g); // (it is done with the legs)
  const { pos, prev } = g.ecs.c.transform.get(g.player.id)!;
  if (inDungeon(pos.x, pos.z)) return void walks.delete(g);
  const v = { x: (pos.x - prev.x) * SIM.hz, z: (pos.z - prev.z) * SIM.hz };
  const w = walks.get(g) ?? { still: 0, turned: Infinity, north: 0, halt: 0 };
  walks.set(g, w);
  const speed = Math.hypot(v.x, v.z);
  const goes = speed >= WALKS && Math.abs(wrapAngle(Math.atan2(v.x, v.z) - NORTHWARD)) <= BY_HAND.off;
  w.still = speed < 0.1 ? w.still + 1 : 0;
  if (w.still >= BY_HAND.stood * SIM.hz) [w.turned, w.north] = [0, 0];
  else if (Number.isFinite(w.turned) && !w.north) w.turned++;
  if (goes && w.turned <= BY_HAND.within * SIM.hz) [w.north, w.halt] = [w.north + 1, 0];
  else if (w.north && ++w.halt > BY_HAND.pause * SIM.hz) [w.north, w.halt, w.turned] = [0, 0, Infinity];
  if (w.north < BY_HAND.north * SIM.hz) return;
  walks.delete(g);
  const id = northLine(g);
  if (!id || !turn(g, id)) return;
  ow.told.add(NORTH);
  remeasure(g);
  g.events.emit('Notice', { text: t('book.north'), must: true });
}
