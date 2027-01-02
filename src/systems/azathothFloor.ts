/**
 * Azathoth's court fractures during the fight. The floor belongs to the encounter, not the world save.
 * 2026-11-29 (docs/DECISIONS.md): a hole is no longer a death. Feet that find one are caught and set back on the
 * nearest sound ground for a share of health that never kills (`slipInto`), and every hole knits shut again after
 * `mendFrames`, so the court breathes rather than shrinking to a maze; fewer sections may be open at once.
 */
import type { ArenaCircle, ArenaFloor, ArenaTile, Fight } from './fightTypes';
import type { Entity } from '../core/ecs';
import type { V3, XZ } from '../core/geom';
import { t as say } from '../core/i18n';
import type { Game } from './components';
import { onLevel } from '../world/storeys';

export const FLOOR = {
  size: 6,
  visible: 0.14,
  warning: 0.72,
  warningFrames: 180,
  movementPerMetre: 0.04,
  // Caps apply to unstable tiles; protected crossing lanes and the outside route always remain.
  phaseCap: [0.08, 0.14, 0.22, 0.3] as const,
  /** Frames a hole stays open before it knits shut (the last `knitFrames` of them drawn closing). */
  mendFrames: 60 * 16,
  knitFrames: 60 * 2,
  /** What a slip into a hole costs: this share of the greatest health, never the last point of it. */
  slipCost: 0.12,
  /** Frames after a slip in which the floor will not take the investigator again. */
  slipGrace: 90,
};

function tileSeed(x: number, z: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(z, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

/** A grid with stable crossing lanes and a stable perimeter, so there is always somewhere to move. */
export function createArenaFloor(arena: ArenaCircle, boss?: { x: number; z: number; radius: number }): ArenaFloor {
  const tiles: ArenaTile[] = [];
  const n = Math.floor((arena.radius - FLOOR.size) / FLOOR.size);
  for (let iz = -n; iz <= n; iz++) for (let ix = -n; ix <= n; ix++) {
    const x = arena.x + ix * FLOOR.size;
    const z = arena.z + iz * FLOOR.size;
    const d = Math.hypot(x - arena.x, z - arena.z);
    if (d > arena.radius - FLOOR.size) continue;
    const underBoss = !!boss && Math.hypot(x - boss.x, z - boss.z) < boss.radius + FLOOR.size * Math.SQRT1_2;
    const protectedTile = ix === 0 || iz === 0 || d > arena.radius - FLOOR.size * 2 || underBoss;
    tiles.push({ x, z, ...(arena.y !== undefined && { y: arena.y }), strain: 0, seed: tileSeed(ix, iz), warning: 0, collapsed: false, mend: 0, protected: protectedTile });
  }
  return { tiles, size: FLOOR.size, lastTremor: -1e9, grace: 0 };
}

export function tileAt(floor: ArenaFloor, x: number, z: number): ArenaTile | undefined {
  const half = floor.size / 2;
  return floor.tiles.find((t) => x >= t.x - half && x < t.x + half && z >= t.z - half && z < t.z + half);
}

/** Only the investigator's footing reads this; Azathoth and all other creatures remain anchored. */
export function collapsedFloorAt(g: Game, x: number, z: number, y?: number): boolean {
  return !!floorHere(g, x, z, y);
}

/** 1 for an open hole, easing to 0 over its last `FLOOR.knitFrames` as it knits shut from its rim inward; 0 for whole floor. */
export function holeOf(t: ArenaTile): number {
  if (!t.collapsed) return 0;
  const left = FLOOR.mendFrames - t.mend;
  return left >= FLOOR.knitFrames ? 1 : Math.max(0.02, left / FLOOR.knitFrames);
}

/** Whether a point is over what is still open of a tile's hole: the footprint shrinks with the picture as it knits. */
function openAt(floor: ArenaFloor, t: ArenaTile, x: number, z: number): boolean {
  const half = floor.size / 2;
  return Math.max(Math.abs(x - t.x), Math.abs(z - t.z)) < holeOf(t) * half;
}

/** The engaged fight whose open hole is at a point, and its owner. */
function floorHere(g: Game, x: number, z: number, y?: number): { boss: Entity; floor: ArenaFloor } | null {
  for (const [boss, fight] of g.ecs.c.fight) {
    const floor = fight.engaged && onLevel(g.world, fight.arena, { x, z, y }) ? fight.arenaFloor : undefined;
    const t = floor && tileAt(floor, x, z);
    if (floor && t?.collapsed && openAt(floor, t, x, z)) return { boss, floor };
  }
  return null;
}

/** A tile that will hold for a while: whole, and not shaking toward a fall. */
const sound = (t: ArenaTile): boolean => !t.collapsed && (t.protected || t.strain < FLOOR.warning);

/**
 * Feet over an open hole: the void does not keep them. The investigator is set back on sound ground (the last feet
 * on the floor if they still hold, else the nearest sound tile's middle), loses `FLOOR.slipCost` of the greatest
 * health but never the last point, and the floor will not take them again for `FLOOR.slipGrace` frames.
 * Returns false when the hole is no fight's (the fatal fall of falls.ts is left to everything else).
 */
export function slipInto(g: Game, lip: V3 | undefined): boolean {
  const tr = g.ecs.c.transform.get(g.player.id)!;
  const here = floorHere(g, tr.pos.x, tr.pos.z, tr.pos.y);
  if (!here) return false;
  const { boss, floor } = here;
  const lipTile = lip && tileAt(floor, lip.x, lip.z);
  const near = !!lip && Math.hypot(lip.x - tr.pos.x, lip.z - tr.pos.z) <= floor.size;
  let to: XZ | undefined = lip && near && (!lipTile || sound(lipTile)) ? lip : undefined;
  if (!to) {
    let best = Infinity;
    for (const t of floor.tiles) {
      const d = Math.hypot(t.x - tr.pos.x, t.z - tr.pos.z);
      if (sound(t) && d < best) { best = d; to = t; }
    }
  }
  to ??= tr.prev;
  tr.pos = { x: to.x, y: g.world.ground(to.x, to.z, to.y), z: to.z };
  tr.prev = { ...tr.pos };
  floor.grace = FLOOR.slipGrace;
  const h = g.ecs.c.health.get(g.player.id)!;
  const cost = Math.min(Math.round(h.max * FLOOR.slipCost), Math.max(0, h.hp - 1));
  h.hp -= cost;
  g.events.emit('Hit', { attacker: boss, target: g.player.id, outcome: 'hit', damage: cost, lingering: true, move: 'fell' });
  g.events.emit('FloorTremor', { at: { ...tr.pos }, strength: 0.3 });
  if (!floor.told) {
    floor.told = true;
    g.events.emit('Notice', { text: say('sig.voidReturns'), mark: 'horror' });
  }
  return true;
}

/** Strain grows over time; movement on an already visible fissure hastens only that section. */
export function stepArenaFloor(g: Game, fight: Fight): void {
  const floor = fight.arenaFloor;
  const tr = g.ecs.c.transform.get(g.player.id);
  if (!floor || !tr || g.player.falling || (g.ecs.c.health.get(g.player.id)?.hp ?? 0) <= 0) return;
  if (floor.grace > 0) floor.grace--;
  const under = tileAt(floor, tr.pos.x, tr.pos.z);
  const moved = Math.min(0.25, Math.hypot(tr.pos.x - tr.prev.x, tr.pos.z - tr.prev.z));
  const eligible = floor.tiles.filter((t) => !t.protected);
  let fallen = eligible.filter((t) => t.collapsed).length;
  const cap = Math.floor(eligible.length * FLOOR.phaseCap[Math.min(fight.phase, FLOOR.phaseCap.length - 1)]);
  for (const t of eligible) {
    if (t.collapsed) {
      if (++t.mend < FLOOR.mendFrames) continue;
      Object.assign(t, { collapsed: false, mend: 0, strain: 0, warning: 0 }); // the hole knits shut: sound floor again
      fallen--;
      continue;
    }
    // Each tile has its own slow rhythm; the last phases worsen the whole arena a little faster.
    t.strain = Math.min(1, t.strain + (0.75 + 0.7 * t.seed) * (1 + fight.phase * 0.12) / (60 * 110));
    if (t === under && t.strain >= FLOOR.visible) t.strain = Math.min(1, t.strain + moved * FLOOR.movementPerMetre);
    if (fallen >= cap) {
      t.strain = Math.min(t.strain, FLOOR.warning - 0.01);
      t.warning = 0;
      continue;
    }
    if (t.strain < FLOOR.warning) continue;
    t.warning++;
    if ((t.warning === 1 || t.warning % 90 === 0) && g.frame - floor.lastTremor >= 75 && Math.hypot(tr.pos.x - t.x, tr.pos.z - t.z) <= 15) {
      floor.lastTremor = g.frame;
      g.events.emit('FloorTremor', { at: { x: t.x, y: g.world.ground(t.x, t.z, t.y), z: t.z }, strength: 0.12 });
    }
    if (t.strain >= 1 && t.warning >= FLOOR.warningFrames && !(t === under && floor.grace > 0)) {
      t.collapsed = true;
      t.mend = 0;
      fallen++;
      if (Math.hypot(tr.pos.x - t.x, tr.pos.z - t.z) <= 15 && g.frame - floor.lastTremor >= 30) {
        floor.lastTremor = g.frame;
        g.events.emit('FloorTremor', { at: { x: t.x, y: g.world.ground(t.x, t.z, t.y), z: t.z }, strength: 0.24 });
      }
    }
  }
}
