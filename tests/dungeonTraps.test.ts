/**
 * The dungeons' traps (2026-11-27; data/dungeonTraps.ts, world/trapPlan.ts, systems/dungeonTraps.ts): each dungeon's its own, laid only where
 * it is fair (open floor, clear of doorways, never in a sign's room or a horror's), each pit room cut in its dungeon's own form and still
 * crossed on foot, and every mechanism warning before it strikes, striking, sparing the sheltered and never taking a body twice in a breath.
 */
import { describe, expect, it } from 'vitest';
import { GAS } from '../src/data/placeAfflictions';
import { DUNGEON_TRAPS, type TrapKind } from '../src/data/dungeonTraps';
import { DEEP_ONE } from '../src/data/placeholders';
import { TRAP } from '../src/data/tuning';
import type { Game } from '../src/systems/components';
import { joinCompanion } from '../src/systems/coop';
import { createWorldGame } from '../src/systems/game';
import { bladeAt, boulderAt, trapRun } from '../src/systems/dungeonTraps';
import { spawnCombatant } from '../src/systems/spawn';
import { pushBodiesOut, SPIKE_SOLID, trapStrike } from '../src/systems/trapHits';
import { startMove } from '../src/systems/actions';
import { createTally } from '../src/ui/damageTally';
import { hasLineOfSight, resolveCapsule } from '../src/world/colliders';
import { roomPoint } from '../src/world/dungeonKit';
import { partCollider } from '../src/world/dungeonParts';
import { worldLayout } from '../src/world/placements';
import { trapPlan, type TrapPiece } from '../src/world/trapPlan';
import { ground } from '../src/world/terrain';
import { goTo, record, run, sendAway } from './worldHelpers';

const dungeons = () => worldLayout().dungeons;
const pieces = (): { d: string; p: TrapPiece }[] => dungeons().flatMap((d) => (trapPlan(d)?.pieces ?? []).map((p) => ({ d: d.layout.def.id, p })));

describe('each dungeon’s own traps (2026-11-27)', () => {
  it('are of the dungeon’s own kind and matter: none shared, some dungeons with two, some with none', () => {
    const pairs = Object.values(DUNGEON_TRAPS).flatMap((s) => s.traps.map((t) => `${t.kind}:${t.look}`));
    expect(new Set(pairs).size).toBe(pairs.length);
    const counts = dungeons().map((d) => DUNGEON_TRAPS[d.layout.def.id]?.traps.length ?? 0);
    expect(counts.filter((n) => n === 0).length).toBeGreaterThan(0);
    expect(counts.filter((n) => n >= 2).length).toBeGreaterThan(5);
    const kinds = new Set(Object.values(DUNGEON_TRAPS).flatMap((s) => s.traps.map((t) => t.kind)));
    expect(kinds.size).toBe(9);
  });

  it('are laid in rooms of their dungeon, never a sign’s, a horror’s or the way in, and every room named holds some', () => {
    for (const d of dungeons()) {
      const own = DUNGEON_TRAPS[d.layout.def.id];
      if (!own) continue;
      const plan = trapPlan(d)!;
      own.traps.forEach((t, i) => {
        for (const id of t.rooms) {
          const r = d.layout.rooms.find((x) => x.def.id === id);
          expect(r, `${d.layout.def.id}/${id}`).toBeDefined();
          expect(!r!.def.sign && !r!.def.boss && r!.index !== 0, `${d.layout.def.id}/${id}: a sign, a horror or the way in`).toBe(true);
          expect(plan.pieces.filter((p) => p.trap === i && p.room === r!.index).length, `${d.layout.def.id}/${id}: ${t.kind} laid`).toBeGreaterThan(0);
        }
      });
    }
  });

  it('stand on open floor, clear of every doorway', () => {
    for (const { d, p } of pieces()) {
      const L = dungeons().find((x) => x.layout.def.id === d)!.layout;
      if (p.kind !== 'watcher') expect(Math.abs(ground(p.at.x, p.at.z) - p.at.y), `${d}: ${p.kind} on its floor`).toBeLessThan(0.05);
      for (const o of L.doors) if (o.a.index === p.room || o.b?.index === p.room) expect(Math.hypot(o.x - p.at.x, o.z - p.at.z), `${d}: ${p.kind} by a door`).toBeGreaterThan(TRAP.clear.door);
    }
  });

  it('cut each dungeon’s pits in a form of its own, and every pit room is still crossed on foot from door to door', () => {
    const forms = dungeons().filter((d) => d.layout.rooms.some((r) => r.def.kind === 'pit')).map((d) => DUNGEON_TRAPS[d.layout.def.id]?.pit);
    expect(forms.every(Boolean)).toBe(true);
    expect(new Set(forms).size).toBe(forms.length);
    expect(forms).not.toContain('square');
    for (const d of dungeons()) {
      for (const r of d.layout.rooms.filter((x) => x.def.kind === 'pit')) {
        const blocks = d.parts.filter((p) => p.room === r.index && p.solid).map(partCollider);
        const free = (u: number, v: number): boolean => {
          const q = roomPoint(r, u, v);
          return blocks.every((c) => (c.kind === 'box' ? q.x < c.min.x - 0.3 || q.x > c.max.x + 0.3 || q.z < c.min.z - 0.3 || q.z > c.max.z + 0.3 || c.max.y < r.level + 0.1 || c.min.y > r.level + 2 : true));
        };
        const step = 0.5;
        const h = r.half - 0.8;
        const key = (u: number, v: number): string => `${u},${v}`;
        const seen = new Set<string>();
        const queue: [number, number][] = [[0, -6.5]]; // (on the half-metre grid the probes are on)
        while (queue.length) {
          const [u, v] = queue.pop()!;
          if (seen.has(key(u, v)) || Math.abs(u) > h || Math.abs(v) > h || !free(u, v)) continue;
          seen.add(key(u, v));
          queue.push([u + step, v], [u - step, v], [u, v + step], [u, v - step]);
        }
        for (const [u, v] of [[0, 6.5], [6.5, 0], [-6.5, 0]] as const) expect(seen.has(key(u, v)), `${d.layout.def.id}/${r.def.id}: (${u}, ${v}) reached`).toBe(true);
      }
    }
  });
});

/** A game with the investigator stood at `at`, free of the peace of arriving and of foes. */
function standAt(at: { x: number; z: number }): Game {
  const g = createWorldGame();
  goTo(g, at.x, at.z);
  sendAway(g);
  run(g, 1);
  for (const [id] of [...g.ecs.c.combatant]) if (id !== g.player.id) g.ecs.despawn(id); // (the room's own foes are no part of it)
  g.player.peace = null;
  return g;
}

const first = (kind: TrapKind) => pieces().find(({ p }) => p.kind === kind)!;
const hp = (g: Game): number => g.ecs.c.health.get(g.player.id)!.hp;

describe('the traps at work', () => {
  it('a spiked tile rattles first, then strikes the one who stays on it, and not again within the grace', () => {
    const { p } = first('spikes');
    const g = standAt(p.at);
    const blows: { frame: number; damage: number }[] = [];
    g.events.on('Hit', (h) => void (h.target === g.player.id && !g.ecs.c.combatant.has(h.attacker) && blows.push({ frame: g.frame, damage: h.damage }))); // a trap's blow comes from no one (the room's foes stream back, and are none of it)
    run(g, 2);
    expect(trapRun(g)!.live.find((l) => l.p === p)!.state).toBe('warn');
    expect(blows).toEqual([]); // warned, not struck yet
    run(g, TRAP.spikes.warn + 4);
    expect(blows.length).toBe(1);
    expect(blows[0]!.damage).toBeLessThanOrEqual(TRAP.spikes.damage * 1.6);
    run(g, TRAP.grace - 10);
    expect(blows.length).toBe(1); // still on the tile: the grace holds
  });

  it('a pressure plate looses darts from the wall along its line', () => {
    const { p } = first('darts');
    const g = standAt(p.at);
    const sprung = record(g, 'TrapSprung');
    const before = hp(g);
    run(g, TRAP.darts.warn + 60);
    expect(sprung.filter((s) => s.kind === 'darts').length).toBe(TRAP.darts.volley);
    expect(hp(g)).toBeLessThan(before);
  });

  it('leaves on him what it throws: poison from a dart, blood from a harpoon, the cold of the undertow, and the music in his head', () => {
    for (const [d, kind, what] of [['curwen_catacombs', 'darts', 'poison'], ['red_hook_vaults', 'darts', 'bleed'], ['yhanthlei', 'tide', 'frost'], ['rue_dauseil', 'tide', 'delirium']] as const) {
      const { p } = pieces().find((x) => x.d === d && x.p.kind === kind)!;
      const g = standAt(kind === 'tide' ? p.rows![0]![0]! : p.at);
      let loaded: string[] = [];
      for (let i = 0; i < 900 && !loaded.length; i++) {
        run(g, 1);
        const a = g.ecs.c.ail.get(g.player.id);
        loaded = [...Object.entries(a?.load ?? {}).filter(([, n]) => n! > 20).map(([k]) => k), ...Object.keys(a?.held ?? {})];
      }
      expect([...new Set(loaded)], d).toEqual([what]);
    }
  });

  it('a boulder rolls the room’s length once its plate is pressed, striking the one who stays in its lane', () => {
    const { p } = first('boulder');
    const g = standAt(p.at);
    run(g, 3);
    expect(trapRun(g)!.live.find((l) => l.p === p)!.state).toBe('warn');
    const before = hp(g);
    run(g, TRAP.boulder.warn + 120);
    expect(hp(g)).toBeLessThan(before);
  });

  it('a roll through a trap is no blow: it earns no grace, so the next blow lands (Codex review of PR 319)', () => {
    const g = standAt(first('gas').p.at); // (a vent takes the breath, never the body: nothing else strikes here meanwhile)
    const me = () => ({ ...g.ecs.c.transform.get(g.player.id)!.pos });
    const on = (at: { x: number; z: number }) => (q: { x: number; z: number }) => Math.hypot(q.x - at.x, q.z - at.z) < 0.05; // the investigator alone
    const a = g.ecs.c.actor.get(g.player.id)!;
    startMove(a, 'roll');
    a.dir = { x: 0, z: 0 }; // rolled on the spot: in its i-frames
    run(g, 4);
    const here = me();
    expect(trapStrike(g, here, on(here), 10)).toEqual([]); // dodged
    run(g, 60); // the roll done, well within the grace a landed blow would earn
    const there = me();
    expect(trapStrike(g, there, on(there), 10)).toEqual([g.player.id]);
  });

  it('a tide’s row is seen at every point and heard once', () => {
    const { p } = first('tide');
    const g = standAt(p.rows![0]![0]!);
    const landed = record(g, 'WardLanded');
    const l = trapRun(g)!.live.find((x) => x.p === p)!;
    Object.assign(l, { state: 'warn', left: 1, t: 0 });
    run(g, 2 + TRAP.tide.step);
    const row = landed.filter((e) => p.rows![0]!.some((q) => q.x === e.at.x && q.z === e.at.z));
    expect(row.length).toBe(p.rows![0]!.length);
    expect(row.some((e) => e.mute)).toBe(false); // none hidden from the eye
    expect(row.filter((e) => !e.hush).length).toBe(1); // one sound for the row
  });

  it('nothing wakes while the investigator is at peace', () => {
    const { p } = first('spikes');
    const g = standAt(p.at);
    g.player.peace = { since: g.frame, risen: false, left: 1e6 };
    const before = hp(g);
    run(g, 200);
    expect(hp(g)).toBe(before);
  });
});

/** A dungeon game with the investigator watching from `watch` (clear of the trap) and a foe placed at `foeAt`. */
function withFoeAt(watch: { x: number; z: number }, foeAt: { x: number; z: number }, hpOverride?: number) {
  const g = standAt(watch);
  const foe = spawnCombatant(g, { ...DEEP_ONE, ...(hpOverride !== undefined && { hp: hpOverride }), brain: undefined }, { x: foeAt.x, z: foeAt.z, yaw: 0 }, 'enemy');
  return { g, foe };
}

/** A clear spot in the same room as `p`, far enough from `p.at` (and `p.from..p.to`) that the investigator does not press it. */
function watchSpot(d: string, p: TrapPiece): { x: number; z: number } {
  const r = dungeons().find((x) => x.layout.def.id === d)!.layout.rooms[p.room]!;
  for (const [u, v] of [[0, -r.half + 2], [0, r.half - 2], [-r.half + 2, 0], [r.half - 2, 0]]) {
    const q = roomPoint(r, u, v);
    if (Math.hypot(q.x - p.at.x, q.z - p.at.z) > 3.5) return q;
  }
  return { x: p.at.x + 3.5, z: p.at.z };
}

describe('trap collision and foes', () => {
  it('a foe walking onto spikes triggers them, takes damage, and is pushed clear of the extended spikes', () => {
    const { d, p } = first('spikes');
    const { g, foe } = withFoeAt(watchSpot(d, p), p.at);
    const tally = createTally(g);
    const before = g.ecs.c.health.get(foe)!.hp;
    run(g, 2);
    const l = trapRun(g)!.live.find((x) => x.p === p)!;
    expect(l.state).toBe('warn');
    run(g, TRAP.spikes.warn + 3);
    expect(l.state).toBe('on');
    expect(g.ecs.c.health.get(foe)!.hp).toBeLessThan(before);
    expect(Number(tally.total(foe, performance.now())[0])).toBeGreaterThan(0); // trap damage shows on the foe's bar
    const pos = g.ecs.c.transform.get(foe)!.pos;
    const radius = g.ecs.c.body.get(foe)!.radius;
    // Extended spikes have solid collision: neither the pushed foe nor a test capsule can sit inside them
    expect(Math.max(Math.abs(pos.x - p.at.x), Math.abs(pos.z - p.at.z))).toBeGreaterThanOrEqual(SPIKE_SOLID + radius - 0.05);
    const probe = { x: p.at.x, y: p.at.y, z: p.at.z };
    resolveCapsule(g.world, probe, 0.4, 1.8, false);
    expect(Math.max(Math.abs(probe.x - p.at.x), Math.abs(probe.z - p.at.z))).toBeGreaterThanOrEqual(SPIKE_SOLID + 0.4 - 1e-3);
    // Once retracted, the grate is walkable again
    run(g, TRAP.spikes.up + 2);
    const clear = { x: p.at.x, y: p.at.y, z: p.at.z };
    resolveCapsule(g.world, clear, 0.4, 1.8, false);
    expect(Math.hypot(clear.x - p.at.x, clear.z - p.at.z)).toBeLessThan(0.05);
  });

  it('a foe pressing a dart plate triggers the volley, takes damage, and pays Echoes on a trap kill', () => {
    const { d, p } = first('darts');
    const { g, foe } = withFoeAt(watchSpot(d, p), p.at, 15);
    const echoesBefore = g.player.echoes;
    run(g, 2);
    expect(trapRun(g)!.live.find((x) => x.p === p)!.state).toBe('warn');
    run(g, TRAP.darts.warn + 60);
    expect(g.ecs.c.health.get(foe)!.hp).toBe(0);
    expect(g.player.echoes).toBeGreaterThan(echoesBefore);
  });

  it('a foe pressing a boulder plate triggers the boulder, takes damage, and the rolling boulder has solid collision', () => {
    const { d, p } = first('boulder');
    const { g, foe } = withFoeAt(watchSpot(d, p), p.at);
    const before = g.ecs.c.health.get(foe)!.hp;
    run(g, 2);
    const l = trapRun(g)!.live.find((x) => x.p === p)!;
    expect(l.state).toBe('warn');
    run(g, TRAP.boulder.warn + 12); // boulder is rolling now
    expect(l.state).toBe('on');
    const b = boulderAt(l);
    const probe = { x: b.x, y: p.at.y, z: b.z };
    resolveCapsule(g.world, probe, 0.4, 1.8, false);
    expect(Math.hypot(probe.x - b.x, probe.z - b.z)).toBeGreaterThanOrEqual(TRAP.boulder.radius + 0.4 - 1e-3);
    run(g, 110);
    expect(g.ecs.c.health.get(foe)!.hp).toBeLessThan(before);
    expect(g.world.off.has(l.collider!)).toBe(true); // deactivated once shattered
  });

  it('a lowered crusher slab blocks movement solidly, crushes foes under it, and lets bodies pass once raised', () => {
    const { d, p } = first('crusher');
    const { g, foe } = withFoeAt(watchSpot(d, p), p.at);
    const l = trapRun(g)!.live.find((x) => x.p === p)!;
    const before = g.ecs.c.health.get(foe)!.hp;
    Object.assign(l, { state: 'warn', left: 1, t: 0 });
    run(g, 1 + TRAP.crusher.fall); // slams onto the floor
    expect(g.ecs.c.health.get(foe)!.hp).toBeLessThan(before);
    const foePos = g.ecs.c.transform.get(foe)!.pos;
    expect(Math.max(Math.abs(foePos.x - p.at.x), Math.abs(foePos.z - p.at.z))).toBeGreaterThanOrEqual(TRAP.crusher.half + g.ecs.c.body.get(foe)!.radius - 0.05);
    const probe = { x: p.at.x, y: p.at.y, z: p.at.z };
    resolveCapsule(g.world, probe, 0.4, 1.8, false);
    expect(Math.max(Math.abs(probe.x - p.at.x), Math.abs(probe.z - p.at.z))).toBeGreaterThanOrEqual(TRAP.crusher.half + 0.4 - 1e-3);
    run(g, TRAP.crusher.down + TRAP.crusher.rise + 2); // back overhead
    const under = { x: p.at.x, y: p.at.y, z: p.at.z };
    resolveCapsule(g.world, under, 0.4, 1.8, false);
    expect(Math.hypot(under.x - p.at.x, under.z - p.at.z)).toBeLessThan(0.05);
  });

  it('a swinging pendulum blade has solid collision bounded to the blade head and lets overhead sight rays pass', () => {
    const { d, p } = first('blades');
    const { g, foe } = withFoeAt(watchSpot(d, p), p.at);
    const l = trapRun(g)!.live.find((x) => x.p === p)!;
    const before = g.ecs.c.health.get(foe)!.hp;
    run(g, Math.ceil(TRAP.blades.period * 60));
    expect(g.ecs.c.health.get(foe)!.hp).toBeLessThan(before);
    const now = bladeAt(g, p).pos;
    const probe = { x: now.x, y: p.at.y, z: now.z };
    resolveCapsule(g.world, probe, 0.4, 1.8, false);
    expect(Math.hypot(probe.x - now.x, probe.z - now.z)).toBeGreaterThan(0.4);
    expect(l.collider?.lightPass).toBe(true);
    if (l.collider?.kind === 'obox') expect(l.collider.y1 - l.collider.y0).toBeCloseTo(0.9, 5);
    expect(hasLineOfSight(g.world, { x: now.x - 1, y: p.at.y + 3, z: now.z }, { x: now.x + 1, y: p.at.y + 3, z: now.z })).toBe(true);
  });

  it('a flame jet hurts foes in its path and is stopped by an intervening solid obstacle', () => {
    const { d, p } = first('flames');
    const mid = { x: (p.from!.x + p.to!.x) / 2, z: (p.from!.z + p.to!.z) / 2 };
    const far = { x: p.from!.x + (p.to!.x - p.from!.x) * 0.85, z: p.from!.z + (p.to!.z - p.from!.z) * 0.85 };
    const { g, foe } = withFoeAt(watchSpot(d, p), far);
    const l = trapRun(g)!.live.find((x) => x.p === p)!;
    g.world.colliders.push({ kind: 'box', min: { x: mid.x - 0.6, y: p.at.y, z: mid.z - 0.6 }, max: { x: mid.x + 0.6, y: p.at.y + 2, z: mid.z + 0.6 } });
    Object.assign(l, { state: 'warn', left: 1, t: 0 });
    const blockedBefore = g.ecs.c.health.get(foe)!.hp;
    run(g, 5);
    expect(g.ecs.c.health.get(foe)!.hp).toBe(blockedBefore);
    g.ecs.c.transform.get(foe)!.pos = { x: (p.from!.x + mid.x) / 2, y: p.at.y, z: (p.from!.z + mid.z) / 2 };
    run(g, TRAP.grace + 2);
    Object.assign(l, { state: 'warn', left: 1, t: 0 });
    run(g, 5);
    expect(g.ecs.c.health.get(foe)!.hp).toBeLessThan(blockedBefore);
  });

  it('darts stop at solid obstacles while still hitting a body right in front of the wall', () => {
    const { d, p } = first('darts');
    const dir = { x: p.to!.x - p.from!.x, z: p.to!.z - p.from!.z };
    const len = Math.hypot(dir.x, dir.z);
    const [ux, uz] = [dir.x / len, dir.z / len];
    const wallAt = { x: p.from!.x + ux * 1.5, z: p.from!.z + uz * 1.5 };
    const behind = { x: p.from!.x + ux * 2.7, z: p.from!.z + uz * 2.7 };
    const { g, foe } = withFoeAt(watchSpot(d, p), behind);
    g.world.colliders.push({ kind: 'box', min: { x: wallAt.x - 0.3, y: p.at.y, z: wallAt.z - 0.3 }, max: { x: wallAt.x + 0.3, y: p.at.y + 2, z: wallAt.z + 0.3 } });
    const l = trapRun(g)!.live.find((x) => x.p === p)!;
    Object.assign(l, { state: 'warn', left: 1, t: 0 });
    const behindBefore = g.ecs.c.health.get(foe)!.hp;
    run(g, 40);
    expect(g.ecs.c.health.get(foe)!.hp).toBe(behindBefore);
    // A foe standing directly in front of the blocking wall is still hit on the dart's partial step
    const inFront = { x: p.from!.x + ux * 1.0, z: p.from!.z + uz * 1.0 };
    g.ecs.c.transform.get(foe)!.pos = { x: inFront.x, y: p.at.y, z: inFront.z };
    Object.assign(l, { state: 'warn', left: 1, t: 0 });
    run(g, 20);
    expect(g.ecs.c.health.get(foe)!.hp).toBeLessThan(behindBefore);
  });

  it('dead-center boulder push-out picks the open side instead of pushing into an adjacent wall', () => {
    const { d, p } = first('boulder');
    const { g, foe } = withFoeAt(watchSpot(d, p), p.from!);
    const dir = { x: p.to!.x - p.from!.x, z: p.to!.z - p.from!.z };
    const len = Math.hypot(dir.x, dir.z);
    const lat = { x: dir.z / len, z: -dir.x / len };
    // Place a solid wall extending outward on the +lateral side of the boulder's center (starting 0.8 m from center)
    const wallAt = { x: p.from!.x + lat.x * 2.0, z: p.from!.z + lat.z * 2.0 };
    g.world.colliders.push({ kind: 'box', min: { x: wallAt.x - 1.2, y: p.at.y, z: wallAt.z - 1.2 }, max: { x: wallAt.x + 1.2, y: p.at.y + 2, z: wallAt.z + 1.2 } });
    const col = { kind: 'cylinder' as const, x: p.from!.x, z: p.from!.z, radius: TRAP.boulder.radius, y0: p.at.y, y1: p.at.y + TRAP.boulder.radius * 2 };
    g.ecs.c.transform.get(foe)!.pos = { x: p.from!.x, y: p.at.y, z: p.from!.z };
    pushBodiesOut(g, col, lat);
    const pushed = g.ecs.c.transform.get(foe)!.pos;
    expect(Math.hypot(pushed.x - col.x, pushed.z - col.z)).toBeGreaterThanOrEqual(TRAP.boulder.radius + g.ecs.c.body.get(foe)!.radius - 1e-3);
    expect((pushed.x - col.x) * lat.x + (pushed.z - col.z) * lat.z).toBeLessThan(0); // chose -lateral away from the wall
  });

  it('a gas cloud hurts foes standing in it while leaving the investigator’s body untouched', () => {
    const { d, p } = first('gas');
    const { g, foe } = withFoeAt(watchSpot(d, p), p.at);
    const l = trapRun(g)!.live.find((x) => x.p === p)!;
    Object.assign(l, { state: 'warn', left: 1, t: 0 });
    const before = g.ecs.c.health.get(foe)!.hp;
    run(g, 5);
    expect(g.ecs.c.health.get(foe)!.hp).toBeLessThan(before);
  });

  it('a companion who stands in the gas breathes it as the investigator does', () => {
    const { d, p } = first('gas');
    const g = standAt(watchSpot(d, p));
    joinCompanion(g);
    const mate = g.coop!.seat.id;
    const l = trapRun(g)!.live.find((x) => x.p === p)!;
    Object.assign(l, { state: 'warn', left: 1, t: 0 });
    for (let i = 0; i < 20; i++) {
      const tr = g.ecs.c.transform.get(mate)!;
      tr.pos = { ...p.at };
      tr.prev = { ...p.at };
      run(g, 1);
    }
    const kind = GAS[p.of === 'sanity' ? 'sanity' : 'stamina']!.kind;
    expect(g.ecs.c.ail.get(mate)?.load[kind] ?? 0).toBeGreaterThan(5);
    expect(g.ecs.c.ail.get(g.player.id)?.load[kind] ?? 0).toBe(0);
  });

  it('a concealed lurking foe does not press plates before it springs, and leaving a dungeon cleans up trap colliders', () => {
    const { d, p } = first('spikes');
    const { g, foe } = withFoeAt(watchSpot(d, p), p.at);
    g.ecs.c.brain.set(foe, { def: DEEP_ONE.brain!, state: 'hidden', target: null, lost: 0, strafe: 1, cooldown: 0, speed: 3 });
    run(g, 5);
    expect(trapRun(g)!.live.find((x) => x.p === p)!.state).toBe('idle');
    const cols = trapRun(g)!.live.map((x) => x.collider).filter(Boolean);
    expect(cols.length).toBeGreaterThan(0);
    goTo(g, 0, 0); // far outside the dungeon
    run(g, 2);
    expect(trapRun(g)).toBeNull();
    for (const c of cols) expect(g.world.colliders.includes(c!)).toBe(false);
  });
});
