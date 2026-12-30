// Dev only (tools/journey_film.mjs): where a fall can be filmed. A place a short run before a deadly edge, the way to it clear, looking over it.
import { HARBOUR } from '/src/data/coasts.ts';
import { PLAYER } from '/src/data/tuning.ts';
import { footingSafe } from '/src/systems/falls.ts';
import { resolveCapsule } from '/src/world/colliders.ts';
import { HARBOURS, harbourPoint } from '/src/world/harbours.ts';
import { worldLayout } from '/src/world/placements.ts';

/** Metres before the edge. */
const RUN = 2.4;
const SIDES = [[0, 1], [0, -1], [1, 0], [-1, 0]];

/** The end of a harbour's pier (`id`: whose; none said: the first). */
function pierEnd(id) {
  const h = HARBOURS.find((one) => !id || one.id === id);
  return h && { ...harbourPoint(h, HARBOUR.reach + HARBOUR.pier - RUN, 0), yaw: Math.atan2(h.out.x, h.out.z) };
}

/** The lip of a dungeon's pit (`id`: which dungeon; none said: the first that has one). */
function pitLip(g, id) {
  const clear = (x, z, y) => { // (on that floor, and nothing in the way)
    const at = { x, y: g.world.ground(x, z), z };
    if (Math.abs(at.y - y) > 0.05 || !footingSafe(g, at, PLAYER.radius, PLAYER.height)) return false;
    resolveCapsule(g.world, at, PLAYER.radius, PLAYER.height, true);
    return Math.hypot(at.x - x, at.z - z) < 0.01;
  };
  for (const { layout, parts } of worldLayout().dungeons) {
    if (id && layout.def.id !== id) continue;
    for (const part of parts) {
      if (!part.fall || part.shape !== 'box') continue;
      const { min, max } = part;
      for (const [dx, dz] of SIDES) {
        const edge = { x: dx > 0 ? min.x : dx < 0 ? max.x : (min.x + max.x) / 2, z: dz > 0 ? min.z : dz < 0 ? max.z : (min.z + max.z) / 2 };
        const [x, z] = [edge.x - dx * RUN, edge.z - dz * RUN];
        const y = g.world.ground(x, z);
        if ([0.8, 1.2, 1.6, 2, RUN].every((m) => clear(edge.x - dx * m, edge.z - dz * m, y))) return { x, z, yaw: Math.atan2(dx, dz) };
      }
    }
  }
  return null;
}

export function edge(g, id, sea) {
  const lip = sea ? pierEnd(id) : pitLip(g, id);
  if (!lip) throw new Error(`no edge that can be walked over: ${id || 'anywhere'}`);
  return lip;
}
