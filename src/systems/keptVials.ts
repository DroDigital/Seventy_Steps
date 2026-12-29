/**
 * The Silver Vials the horrors keep (2026-12-28, asked: "The silver vials in boss rooms should only spawn after a boss is killed"): one laid in a
 * horror's hall (world/placements.ts `after`) is not in the world while the horror lives. Once it has fallen, and the scene made of its fall is
 * over, the vial rises where the horror first stood, and can be taken when it has risen. A game loaded with the horror slain and its vial left
 * finds it hanging there; one taken is never seen again (`read`), nor is one that an older save took in the midst of the fight. Read from the
 * world's own state every few frames, so it does not matter in what order a save is put back. Pure: no Three.js.
 */

import type { Entity } from '../core/ecs';
import type { V3 } from '../core/geom';
import { KEPT_VIAL } from '../data/vialTuning';
import { worldLayout, type TomePlace } from '../world/placements';
import type { Game } from './components';
import { spawnTome } from './insight';

let places: readonly TomePlace[] | null = null;
/** Every find that waits for a horror's fall. */
export const keptPlaces = (): readonly TomePlace[] => (places ??= worldLayout().tomes.filter((t) => t.after?.length));

interface Kept {
  out: Map<string, Entity>; // the vials in the world, by name
  fell: Map<string, { frame: number; at: V3 }>; // the horrors seen to fall in this sitting, by spawn id
}
const held = new WeakMap<Game, Kept>();
const keptOf = (g: Game): Kept => {
  let k = held.get(g);
  if (!k) held.set(g, (k = { out: new Map(), fell: new Map() }));
  return k;
};

/** Subscribes the falls: a horror's vial rises from where it went down. */
export function registerKeptVials(g: Game): void {
  g.events.on('Vanquished', ({ entity }) => {
    const [id, at] = [g.ecs.c.origin.get(entity), g.ecs.c.transform.get(entity)?.pos];
    if (id && at) keptOf(g).fell.set(id, { frame: g.frame, at: { ...at } });
  });
}

export function keptVialSystem(g: Game): void {
  const ow = g.overworld;
  if (!ow) return;
  const k = keptOf(g);
  if (g.cutscene) for (const f of k.fell.values()) f.frame = g.frame; // (the scene of its fall has the screen: the wait begins as it ends)
  if (g.frame % KEPT_VIAL.every !== 0) return;
  for (const t of keptPlaces()) {
    const e = k.out.get(t.name);
    const stands = e !== undefined && g.ecs.c.tome.has(e);
    const due = !ow.read.has(t.name) && t.after!.every((id) => ow.slain.has(id));
    if (!due) {
      if (stands) g.ecs.despawn(e);
      k.out.delete(t.name);
      continue;
    }
    if (stands) continue;
    const last = t.after!.map((id) => k.fell.get(id)).filter((f) => !!f).sort((a, b) => b.frame - a.frame)[0];
    if (last && g.frame - last.frame < KEPT_VIAL.wait) continue;
    const id = spawnTome(g, { ...t.at, name: t.name, insight: t.insight, vial: t.vial });
    if (last) Object.assign(g.ecs.c.tome.get(id)!, { rose: g.frame, from: last.at });
    k.out.set(t.name, id);
  }
}
