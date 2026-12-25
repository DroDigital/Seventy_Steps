/** The floors of the open horrors' courts (2026-12-25): laid a stone at a time (data/courtFloors.ts, render/floors/, world/courtPaving.ts). */

import { describe, expect, it } from 'vitest';
import { COURT_FLOORS } from '../src/data/courtFloors';
import { paving } from '../src/render/floors/lay';
import { floorStones } from '../src/render/floors/plans';
import { PAVED } from '../src/world/courtPaving';
import { worldLayout } from '../src/world/placements';
import { surface } from '../src/world/terrain';

const courts = worldLayout().arenas.filter((a) => a.house);
const court = (boss: string) => courts.find((a) => a.bosses[0] === boss)!;
const area = (p: readonly (readonly [number, number])[]): number => p.reduce((sum, [x, z], i) => sum + x * p[(i + 1) % p.length]![1] - p[(i + 1) % p.length]![0] * z, 0) / 2;

describe('the floor of a court', () => {
  it('is laid in a court there is, no two of them alike in their plan and their stone', () => {
    for (const boss of Object.keys(COURT_FLOORS)) expect(court(boss), boss).toBeDefined();
    const said = Object.values(COURT_FLOORS).map((f) => JSON.stringify([f.form, f.size, f.tones]));
    expect(new Set(said).size).toBe(said.length);
  });

  it('is whole stones inside its reach, that cover the most of the fight', () => {
    for (const [boss, f] of Object.entries(COURT_FLOORS)) {
      const ring = court(boss).radius;
      const stones = floorStones(f, ring, 71);
      expect(stones.length, boss).toBeGreaterThan(40);
      let laid = 0;
      for (const { poly, mid } of stones) {
        for (const [x, z] of poly) expect(Number.isFinite(x) && Number.isFinite(z), boss).toBe(true);
        expect(Math.hypot(mid[0], mid[1]), boss).toBeLessThan(ring + f.reach + f.size);
        const a = Math.abs(area(poly));
        expect(a, `${boss}: a sliver`).toBeGreaterThan(0.01);
        laid += a;
      }
      const whole = Math.PI * (ring + f.reach) ** 2;
      expect(laid / whole, `${boss}: how much of it is laid`).toBeGreaterThan(f.form === 'ledgers' ? 0.12 : 0.35); // (graves lie apart in the grass)
      expect(laid / whole, `${boss}: how much of it is laid`).toBeLessThan(1.02);
    }
  }, 30_000);

  it('stands no more than a finger\'s breadth out of the land, with nothing to walk into', () => {
    for (const boss of Object.keys(COURT_FLOORS)) {
      const at = court(boss);
      const squares = at.house!.props.filter((p) => p.set?.id === PAVED.id);
      expect(squares.length, boss).toBeGreaterThan(20);
      expect(squares.every((p) => p.set!.walk && p.laid), boss).toBe(true);
      const middle = squares.find((p) => p.set!.paves!.square.every((k) => k === 0))!;
      for (const { geo } of paving(middle)) {
        geo!.computeBoundingBox();
        expect(geo!.boundingBox!.max.y, boss).toBeLessThan(0.06);
        expect(geo!.boundingBox!.min.y, boss).toBeGreaterThan(-0.4);
      }
    }
  }, 30_000);

  // (each stone is laid on the land under itself, or left out over a pool's bed or a platform's bank: its square's own level says nothing of it, tests/walkOver.test.ts)
  it('shows every stone of every square over the ground it lies on', () => {
    for (const boss of Object.keys(COURT_FLOORS)) {
      let [faces, sunk] = [0, 0];
      for (const p of court(boss).house!.props.filter((q) => q.set?.id === PAVED.id)) {
        const [c, s] = [Math.cos(p.yaw), Math.sin(p.yaw)];
        for (const { geo } of paving(p)) {
          const [pos, nor] = [geo!.getAttribute('position'), geo!.getAttribute('normal')];
          for (let i = 0; i < pos.count; i++) {
            if (nor.getY(i) < 0.9) continue; // (its edges go under)
            const over = pos.getY(i) + p.y - surface(p.x + pos.getX(i) * c + pos.getZ(i) * s, p.z - pos.getX(i) * s + pos.getZ(i) * c);
            faces++;
            if (over < 0) sunk++;
          }
        }
      }
      expect(faces, boss).toBeGreaterThan(400);
      expect(sunk / faces, `${boss}: how much of it is under the ground`).toBe(0);
    }
  }, 60_000);
});
