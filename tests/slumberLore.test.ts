/**
 * The Stairs of Slumber as The Dream-Quest of Unknown Kadath has them (round 122): seventy steps of light slumber down to a cavern of
 * flame, where the bearded priests Nasht and Kaman-Thah shake their pshent-bearing heads; seven hundred steps of deeper slumber down to
 * the Gate of Deeper Slumber, which opens on the enchanted wood of groping oaks and phosphorescent fungi.
 */

import { GULF } from '../src/data/gulf';
import { describe, expect, it } from 'vitest';
import { lookOf } from '../src/data/dungeonLooks';
import { KITS } from '../src/data/kits';
import { DUNGEON } from '../src/data/tuning';
import { galleryPlans } from '../src/render/gulf/galleryPlan';
import { gulfPlan } from '../src/render/gulf/places';
import { statuesPlan } from '../src/render/gulf/statuesPlan';
import { setPieces } from '../src/render/setShapes';
import { shapeOf, vaultOf } from '../src/render/vaults/vaultPieces';
import { roomPoint } from '../src/world/dungeonKit';
import { roomSetProps } from '../src/world/hallSet';
import { worldLayout } from '../src/world/placements';
import { DIRS } from '../src/world/worldMap';

describe('the Stairs of Slumber as the tale has them (round 122)', () => {
  const d = worldLayout().dungeons.find((x) => x.layout.def.id === 'slumber')!;
  const room = (id: string) => d.layout.rooms.find((r) => r.def.id === id)!;

  it('the cavern of flame is a wide cavern of raw rock, lit by the flame at its heart', () => {
    const cavern = room('cavern');
    expect(cavern.size).toBe(3);
    expect(KITS.dreamflame.trim).toBe('none'); // no cornice or pilaster
    expect(KITS.dreamflame.flames).toBe(0); // no iron sconce on its walls
    expect(lookOf('slumber', 'dreamflame', 'dream')).toMatchObject({ pillar: 'stalagmite', roof: 'stalactites' });
    const set = roomSetProps('slumber/cavern', cavern, d.parts);
    const flame = set.filter((p) => p.set?.id === 'cleft');
    expect(flame).toHaveLength(1);
    expect(Math.hypot(flame[0].x - cavern.x, flame[0].z - cavern.z)).toBeLessThan(0.5);
    const fires = setPieces(flame[0], [0.6, 0.6, 0.6]).filter((p) => p.light === 'fire');
    expect(Math.max(...fires.map((f) => f.flame ?? 1))).toBeGreaterThanOrEqual(2.5); // a flame taller than a man
    expect(set.filter((p) => p.set?.id === 'priest')).toHaveLength(2); // Nasht and Kaman-Thah
    const vents = set.filter((p) => p.set?.id === 'vent'); // (round 123: a cavern of flame, fire breaking out of fissures about the flame)
    expect(vents).toHaveLength(4);
    for (const v of vents) expect(setPieces(v, [0.6, 0.6, 0.6]).filter((p) => p.light === 'fire')).toHaveLength(1);
    const post = roomPoint(cavern, ...cavern.def.allyAt!); // and the priests' own place kept clear
    for (const p of set) expect(Math.hypot(p.x - post.x, p.z - post.z), p.set?.id).toBeGreaterThan(2.5);
  });

  it('the way from each of its doorways to the flame is clear of its ring of stalagmites', () => {
    const cavern = room('cavern');
    const pillars = d.parts.filter((p) => p.shape === 'cyl' && p.look === 'pillar' && p.room === cavern.index);
    expect(pillars.length).toBeGreaterThan(4);
    for (const side of cavern.doors) {
      const door = { x: cavern.x + DIRS[side].x * cavern.half, z: cavern.z + DIRS[side].z * cavern.half };
      for (const p of pillars) {
        if (p.shape !== 'cyl') continue;
        const [dx, dz] = [door.x - cavern.x, door.z - cavern.z];
        const t = Math.max(0, Math.min(1, ((p.x - cavern.x) * dx + (p.z - cavern.z) * dz) / (dx * dx + dz * dz)));
        expect(Math.hypot(p.x - cavern.x - t * dx, p.z - cavern.z - t * dz)).toBeGreaterThan(p.radius + 2);
      }
    }
  });

  it("the priests' effigies are colossi either side of the way on, under the cavern's roof, and the way between them is wide", () => { // (2027-01-02: sculptures, twelve metres tall; they were built of boxes, four and a half)
    const cavern = room('cavern');
    const shape = shapeOf(cavern, vaultOf(d.layout, cavern)!);
    const priests = roomSetProps('slumber/cavern', cavern, d.parts).filter((p) => p.set?.id === 'priest');
    const made = statuesPlan(d.layout, gulfPlan(d.layout), galleryPlans(d.layout)).filter((s) => s.id.startsWith('slumber_priest'));
    expect(made.map((s) => s.id).sort()).toEqual(['slumber_priest_kaman', 'slumber_priest_nasht']);
    for (const p of priests) {
      const [u, v] = [p.x - cavern.x, p.z - cavern.z];
      expect(p.h).toBeGreaterThan(10);
      expect(shape.heightAt(u, v)).toBeGreaterThan(p.h + 1.5);
      expect(Math.abs(u) - Math.hypot(p.w, p.d)).toBeGreaterThan(DUNGEON.stairLane / 2); // none of it in the way
      const s = made.find((q) => Math.hypot(q.x - p.x, q.z - p.z) < 0.01)!;
      expect(s.y - cavern.level + 14 * s.size[1]).toBeCloseTo(p.h, 1); // as tall as what holds a body off
    }
  });

  it('the light slumber is the priests\' Egyptian temple, the deeper slumber bare, and its last reach overgrown by the enchanted wood', () => {
    expect(lookOf('slumber', 'dream', 'dream')).toMatchObject({ pillar: 'lotus', frieze: 'none', roof: 'coffers' });
    expect(roomSetProps('slumber/threshold', room('threshold'), d.parts).filter((p) => p.set?.id === 'dream_sphinx')).toHaveLength(2);
    expect(lookOf('slumber', 'dreamdeep', 'dream')).toMatchObject({ frieze: 'none' });
    const wood = lookOf('slumber', 'dreamabyss', 'dream');
    expect(wood.items).toContain('growth');
    expect(wood.items, 'roots come down a wall, and there is none out there: the wood\'s own stand about the last flights (render/gulf/roots.ts)').not.toContain('roots');
    expect(GULF.roots.of).toBeGreaterThan(10);
  });
});
