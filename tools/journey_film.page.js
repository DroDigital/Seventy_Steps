// Dev only (tools/journey_film.mjs, tools/journey_hear.mjs), run inside the page: where a journey sets out from, and what sets it going.
import { story, t } from '/src/core/i18n.ts';
import { HARBOUR } from '/src/data/coasts.ts';
import { HINT_IDS, HINT_KEPT } from '/src/data/fieldGuide.ts';
import { MOUNT_QUEST } from '/src/data/mounts.ts';
import { PLAYER } from '/src/data/tuning.ts';
import * as cp from '/src/systems/checkpoints.ts';
import { footingSafe } from '/src/systems/falls.ts';
import { mountBar, toggleMount } from '/src/systems/mounts.ts';
import { resolveCapsule } from '/src/world/colliders.ts';
import { HARBOURS, harbourPoint } from '/src/world/harbours.ts';
import { worldLayout } from '/src/world/placements.ts';
import { realmAt, yawOfDir } from '/src/world/worldMap.ts';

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

/** A place a short run before a deadly edge, the way to it clear, looking over it. */
function edge(g, id, sea) {
  const lip = sea ? pierEnd(id) : pitLip(g, id);
  if (!lip) throw new Error(`no edge that can be walked over: ${id || 'anywhere'}`);
  return lip;
}

/** Stands the investigator where a journey of this kind sets out, with nothing left to be told on the way, and has the land about them made. */
export function stand(g, { from, to, kind, walk, ride, back, epigraph, sea }) {
  for (const id of HINT_IDS) g.overworld.told.add(HINT_KEPT + id);
  for (const gate of worldLayout().gates) {
    const realm = realmAt(gate.x, gate.z)?.id;
    g.overworld.told.add(`deep:${realm}`);
    if (!epigraph) g.overworld.told.add(`seen:${realm}`);
  }
  if (kind === 'gate') {
    const gate = cp.gatePlace(from);
    const y = yawOfDir(gate.face) + (back ? Math.PI : 0);
    cp.teleport(g, { x: gate.x + Math.sin(y) * walk, z: gate.z + Math.cos(y) * walk, yaw: y + Math.PI });
  } else if (kind === 'fall') cp.teleport(g, edge(g, from, sea));
  else {
    const at = from || worldLayout().signs.find((s) => s.dream).id;
    const s = cp.signPlace(at);
    for (const id of [at, to]) g.overworld.discovered.add(id);
    cp.teleport(g, s.rest);
    g.overworld.sign = at;
    g.player.checkpoint = { ...s.rest };
    if (kind !== 'death') g.player.kneeling = { x: s.x, z: s.z };
  }
  if (ride) {
    Object.assign(g.player.mount, { selected: ride, automobileOwned: true, chariotOwned: true });
    g.overworld.quests.set(MOUNT_QUEST, 99);
    if (!toggleMount(g)) console.error(`no room for ${ride}: ${mountBar(g)}`);
  }
  const p = g.ecs.c.transform.get(g.player.id).pos;
  window.world.update(p.x, p.z, 300000);
}

/** Sets a journey going that is no walk (a gate and a fall are walked into: whoever calls holds the key). */
export function setOut(g, { kind, to }) {
  if (kind === 'travel') {
    const s = cp.signPlace(to);
    window.journeys.go(story(s.name).toUpperCase(), () => cp.travel(g, to), undefined, s.region);
  } else if (kind === 'dream') {
    g.overworld.slain.add('boss:keziah_mason');
    window.journeys.go(t('sign.descendCard'), () => cp.dream(g), story('Seventy steps go down.'));
  } else {
    g.ecs.c.health.get(g.player.id).hp = 0;
    const at = { ...g.ecs.c.transform.get(g.player.id).pos };
    Object.assign(g.ecs.c.actor.get(g.player.id), { move: 'death', frame: 0 });
    g.events.emit('Died', { entity: g.player.id, by: null, killer: null, at });
  }
}
