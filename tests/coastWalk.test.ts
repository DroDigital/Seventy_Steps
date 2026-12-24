import { describe, expect, it } from 'vitest';
import type { XZ } from '../src/core/geom';
import { emptyInput } from '../src/core/input';
import { COAST } from '../src/data/coasts';
import { REGIONS } from '../src/data/regions';
import { DROP, FALL, PLAYER, WATER, WORLD } from '../src/data/tuning';
import { teleport } from '../src/systems/checkpoints';
import { createWorldGame, stepGame } from '../src/systems/game';
import { applySave, snapshot } from '../src/systems/save';
import { standable, strandAt, surface } from '../src/world/terrain';
import { createWorldCollision } from '../src/world/worldCollision';
import { regionAt, regionRect } from '../src/world/worldMap';

interface Way { id: string; from: XZ; out: XZ }

/** Straight ways out over a realm's border, from two metres within it: one every eleven metres of its sides that face the sea. */
function waysOut(id: string): Way[] {
  const q = regionRect(REGIONS.find((r) => r.id === id)!);
  const out: Way[] = [];
  for (let t = 40; t < q.x1 - q.x0 - 40; t += 11) out.push({ id, from: { x: q.x0 + t, z: q.z0 + 2 }, out: { x: 0, z: -1 } }, { id, from: { x: q.x0 + t, z: q.z1 - 2 }, out: { x: 0, z: 1 } });
  for (let t = 40; t < q.z1 - q.z0 - 40; t += 11) out.push({ id, from: { x: q.x0 + 2, z: q.z0 + t }, out: { x: -1, z: 0 } }, { id, from: { x: q.x1 - 2, z: q.z0 + t }, out: { x: 1, z: 0 } });
  return out.filter((w) => !regionAt(w.from.x + w.out.x * 3, w.from.z + w.out.z * 3));
}

/** Where a way out ends: at a cliff's brink so many metres above the sea, or on a beach. */
function endOf(w: Way): { kind: 'cliff'; at: number; high: number } | { kind: 'beach'; at: number } {
  for (let d = 0; d < 80; d += 0.25) {
    const [x, z] = [w.from.x + w.out.x * d, w.from.z + w.out.z * d];
    if (standable(x, z)) continue;
    const y = surface(x - w.out.x * 0.5, z - w.out.z * 0.5) - WORLD.seaLevel;
    return strandAt(x, z)?.face ? { kind: 'cliff', at: d, high: y } : { kind: 'beach', at: d };
  }
  return { kind: 'beach', at: 80 };
}
const WAYS = ['hub', 'vermont', 'innsmouth', 'mountains', 'rlyeh', 'dreamlands'].flatMap(waysOut).map((w) => ({ w, end: endOf(w) }));
const cliffs = WAYS.filter((q) => q.end.kind === 'cliff' && q.end.high > 5);
const beaches = WAYS.filter((q) => q.end.kind === 'beach' && q.end.at > 6);

/** A game with the investigator alone at the start of a way out, walking it. */
function walker(w: Way) {
  const g = createWorldGame();
  teleport(g, { ...w.from, yaw: Math.atan2(w.out.x, w.out.z) });
  const pos = g.ecs.c.transform.get(g.player.id)!.pos;
  g.camera.yaw = Math.atan2(w.out.x, w.out.z);
  const step = (): void => {
    g.camera.yaw = Math.atan2(w.out.x, w.out.z);
    for (const id of g.ecs.query('brain')) g.ecs.despawn(id);
    stepGame(g, { ...emptyInput(), moveY: 1 });
  };
  return { g, step, at: () => g.ecs.c.transform.get(g.player.id)!.pos, pos };
}

describe('a body on the coast (systems/falls.ts, drops.ts, rockWall.ts, world/worldCollision.ts)', () => {
  it('has both cliffs and beaches to try', () => {
    expect(cliffs.length).toBeGreaterThan(20);
    expect(beaches.length).toBeGreaterThan(20);
  });

  it('walks out over the border on the turf, stands balanced at a cliff\'s brink, goes over it and falls to the sea: never down through the ground, and never saved by a ledge', () => {
    for (const { w, end } of cliffs.filter((_, k) => k % Math.ceil(cliffs.length / 10) === 0)) {
      const label = `${w.id} ${w.from.x},${w.from.z} high ${(end as { high: number }).high.toFixed(1)}`;
      const { g, step, at } = walker(w);
      let [fell, wet, dead] = [-1, -1, -1];
      let last = { ...at() };
      for (let f = 0; f < 1500 && dead < 0; f++) {
        step();
        const p = at();
        const under = surface(p.x, p.z) - p.y;
        if (fell < 0) expect(under, `${label} f${f}: in the ground`).toBeLessThan(0.05);
        const fall = g.player.falling;
        if (fall && fell < 0) {
          fell = f;
          expect(fall.water, label).not.toBeNull(); // the sea's fall, not a pit's
          expect(last.y - WORLD.seaLevel, `${label}: it left the brink from the brink's height`).toBeGreaterThan((end as { high: number }).high - 1.2);
        }
        if (fall?.water && fall.water.entered >= 0 && wet < 0) wet = f;
        if (fell >= 0 && wet < 0) expect(under, `${label} f${f}: fell through the rock`).toBeLessThan(0.35);
        if (g.ecs.c.actor.get(g.player.id)!.move === 'death') dead = f;
        last = { ...p };
      }
      expect(fell, label).toBeGreaterThan(0);
      expect(wet, `${label}: reached the sea`).toBeGreaterThan(fell);
      expect(wet - fell, `${label}: in four seconds`).toBeLessThan(240);
      expect(dead, label).toBeGreaterThan(wet);
      expect(dead - wet, `${label}: the sea has it as it has everyone`).toBeLessThan(WATER.max + 2);
    }
  });

  it('walks down a beach to the water, on the ground all the way, and only there is taken', () => {
    for (const { w } of beaches.filter((_, k) => k % Math.ceil(beaches.length / 8) === 0)) {
      const label = `${w.id} ${w.from.x},${w.from.z}`;
      const { g, step, at } = walker(w);
      let start = at().y;
      let aloft = 0; // frames together off the ground: a step down from one block of rock to the next is a short drop
      for (let f = 0; f < 1500 && !g.player.falling; f++) {
        step();
        const p = at();
        if (g.player.falling) break;
        expect(surface(p.x, p.z) - p.y, `${label} f${f}: in the ground`).toBeLessThan(0.05);
        aloft = p.y - surface(p.x, p.z) > DROP.snap ? aloft + 1 : 0;
        expect(aloft, `${label} f${f}: hanging in the air`).toBeLessThan(45);
        start = p.y;
      }
      expect(g.player.falling?.water, label).toBeTruthy();
      expect(start, label).toBeLessThan(WORLD.seaLevel + 1.2);
    }
  });

  it('cannot walk up a cliff from below, nor through it', () => {
    let tried = 0;
    for (const { w, end } of WAYS) {
      if (tried >= 12 || end.kind !== 'cliff') continue;
      // Along the brink to where a body could stand under it: a beach beside the headland.
      const side = { x: -w.out.z, z: w.out.x };
      for (let s = -14; s <= 14; s += 0.5) {
        const from = { x: w.from.x + w.out.x * (end.at + 1.5) + side.x * s, z: w.from.z + w.out.z * (end.at + 1.5) + side.z * s };
        if (!standable(from.x, from.z)) continue;
        const toward = Math.sign(-s) || 1;
        const y0 = surface(from.x, from.z);
        const wall = Array.from({ length: 60 }, (_, k) => k / 10).find((d) => surface(from.x + side.x * toward * (d + 0.35), from.z + side.z * toward * (d + 0.35)) - surface(from.x + side.x * toward * d, from.z + side.z * toward * d) > 1.2);
        if (wall === undefined) continue;
        tried++;
        const { g, at } = walker({ id: w.id, from, out: { x: side.x * toward, z: side.z * toward } });
        for (let f = 0; f < 300 && !g.player.falling; f++) {
          const was = at().y;
          for (const id of g.ecs.query('brain')) g.ecs.despawn(id);
          g.camera.yaw = Math.atan2(side.x * toward, side.z * toward);
          stepGame(g, { ...emptyInput(), moveY: 1 });
          expect(at().y - was, `${w.id} ${from.x.toFixed(1)},${from.z.toFixed(1)} f${f} from ${y0.toFixed(1)}`).toBeLessThan(0.62);
        }
        break;
      }
    }
    expect(tried).toBeGreaterThan(3);
  });

  it('keeps every other creature to what holds it: brought back from a brink and from the sea, and left alone on the turf', () => {
    const world = createWorldCollision();
    for (const { w, end } of WAYS.filter((_, k) => k % 3 === 0)) {
      for (const r of [0.4, 2.2]) {
        const label = `${w.id} ${w.from.x},${w.from.z} r${r}`;
        for (const past of [0.2, 3, 12]) {
          const p = { x: w.from.x + w.out.x * (end.at + past), y: 0, z: w.from.z + w.out.z * (end.at + past) };
          world.contain?.(p, r);
          expect(standable(p.x, p.z), `${label} +${past}`).toBe(true);
        }
        if (end.at > 8) {
          const q = { x: w.from.x + w.out.x * (end.at - 5), y: 0, z: w.from.z + w.out.z * (end.at - 5) };
          const free = [0.7, 1.4].every((d) => standable(q.x + w.out.x * d, q.z + w.out.z * d));
          const was = { ...q };
          if (free && standable(q.x, q.z)) (world.contain?.(q, r), expect({ x: q.x, z: q.z }, label).toEqual({ x: was.x, z: was.z }));
        }
      }
    }
  });

  it('keeps a game saved out on a headland, and wakes at the sign one saved where there is nothing to stand on', () => {
    const { w, end } = cliffs.find((q) => q.end.at > 12)!;
    const out = { x: w.from.x + w.out.x * (end.at - 4), z: w.from.z + w.out.z * (end.at - 4) };
    const g = createWorldGame();
    const save = { ...snapshot(g), at: { ...out, yaw: 0 } };
    const kept = createWorldGame();
    applySave(kept, save);
    const at = kept.ecs.c.transform.get(kept.player.id)!.pos;
    expect(Math.hypot(at.x - out.x, at.z - out.z)).toBeLessThan(1.5);
    expect(at.y).toBeCloseTo(surface(at.x, at.z), 1);
    const lost = createWorldGame();
    applySave(lost, { ...save, at: { x: w.from.x + w.out.x * (end.at + 1), z: w.from.z + w.out.z * (end.at + 1), yaw: 0 } });
    const back = lost.ecs.c.transform.get(lost.player.id)!.pos;
    expect(Math.hypot(back.x - lost.player.checkpoint.x, back.z - lost.player.checkpoint.z)).toBeLessThan(3);
  });

  it('has the numbers it is held to', () => {
    expect(FALL.foot).toBeLessThan(PLAYER.radius);
    expect(COAST.dry).toBeGreaterThan(0.4); // above where the sea takes a body (systems/falls.ts SEA)
  });
});
