/**
 * The Ancient Ones (2026-12-24, Phase 20c; docs/creature_models/ancient_ones.md, docs/CREATURE_REVIEWS.md §78): one cloaked Shape on its stone, whose
 * rite strikes whoever stands in it, and the eight behind it, who do as it does a little later.
 */
import { describe, expect, it } from 'vitest';
import { attackRange } from '../src/data/attacks';
import { bodyOf } from '../src/data/bodies';
import { OWN_SPECS } from '../src/data/bossMoves';
import { KEEPING_TIME } from '../src/data/keepingTime';
import { ENTITIES } from '../src/data/registry';
import { PLAYER } from '../src/data/tuning';
import { createRhythm, createSeated, seatsItself } from '../src/render/models/modelSeated';
import { PEDESTALS, pedestalGeometry, pedestalLifespan, pedestalUpAt } from '../src/render/strikePedestals';
import { reachOf, toCombatant } from '../src/systems/creatures';
import { worldLayout } from '../src/world/placements';

const DEF = ENTITIES.find((d) => d.id === 'ancient_ones')!;
const { moves: MOVES } = toCombatant(DEF);
const { radius: R } = bodyOf(DEF);

describe('the rite of the Ancient Ones', () => {
  it('strikes with the hood, the mitre, the sceptre and the stones, and with no hand', () => {
    const by = Object.fromEntries(DEF.bossScript!.phases.flatMap((p) => p.attacks).map(({ id }) => [id, OWN_SPECS[id].by]));
    expect(by).toEqual({ ancients_regard: 'hood', ancients_chant: 'mitre', ancients_arc: 'sceptre', ancients_sceptre: 'sceptre', ancients_pillar: 'sceptre', ancients_pedestals: 'stone' });
  });

  it('lets its sceptre down on one who stands at the foot of its stone, as close as a body may stand', () => {
    const { reach, radius, window } = MOVES.ancients_sceptre.hit!;
    expect(reach - radius).toBeLessThan(R + PLAYER.radius * 2); // (from the stone out)
    expect(reach + radius).toBeCloseTo(4.06, 1);
    expect(attackRange('ancients_sceptre', reachOf(DEF))[1]).toBeLessThanOrEqual(reach + radius + PLAYER.radius);
    expect(window).toEqual([33, 39]);
  });

  it('holds its next blow while it falls asleep', () => expect(DEF.bossScript!.phases[1]).toMatchObject({ settles: 144, breaksOff: true }));
});

describe('the stones that come up', () => {
  it('stand up in a blow, stay, and go back into the floor', () => {
    const [rise, stand] = PEDESTALS.times;
    expect(pedestalUpAt(0)).toBe(0);
    expect(pedestalUpAt(rise)).toBeGreaterThan(0.99);
    expect(pedestalUpAt(rise + stand * 0.5)).toBeCloseTo(1, 2);
    expect(pedestalUpAt(pedestalLifespan)).toBeCloseTo(0, 5);
  });

  it('are six-sided, their tops level', () => {
    const p = pedestalGeometry().getAttribute('position');
    const at = Array.from({ length: p.count }, (_, i) => [p.getX(i), p.getY(i), p.getZ(i)]);
    const high = Math.max(...at.map((v) => v[1]));
    const corners = new Set(at.filter((v) => v[1] > high - 1e-4 && Math.hypot(v[0], v[2]) > 0.3).map((v) => Math.round((Math.atan2(v[2], v[0]) / Math.PI) * 180 + 360) % 60));
    expect(corners.size).toBe(1);
  });
});

describe('the eight behind', () => {
  const arena = worldLayout().arenas.find((a) => a.bosses.includes('ancient_ones'))!;
  const { lag } = KEEPING_TIME.ancient_ones;

  it('sit on the curve behind it, turned to the fight, the middle stone bare, each where a still figure stands for it', () => {
    const seats = arena.house!.seats!;
    expect(seats).toHaveLength(8);
    for (const s of seats) {
      const away = Math.hypot(s.at.x - arena.x, s.at.z - arena.z);
      expect(away).toBeGreaterThan(arena.radius + 4);
      expect(Math.cos(s.yaw - Math.atan2(arena.x - s.at.x, arena.z - s.at.z))).toBeGreaterThan(0.999);
      expect(arena.house!.props.filter((p) => p.set?.standsFor === s.of && Math.hypot(p.x - s.at.x, p.z - s.at.z) < 2.5).length, 'the Shape in its mitre, its sceptre beside it: one thing (render/lore/shapesAncients.ts)').toBe(1);
    }
    const gaps = seats.slice(1).map((s, i) => Math.hypot(s.at.x - seats[i].at.x, s.at.z - seats[i].at.z));
    expect(gaps.indexOf(Math.max(...gaps))).toBe(3); // (where the ninth is, and nobody on it)
  });

  it('leave the still figures standing while there is no model of it to be drawn', () => expect(seatsItself('ancient_ones')).toBe(false));

  it('do what it did, so long ago, and not what is begun since', () => {
    const r = createRhythm(2);
    for (let f = 0; f <= 60; f++) r.beat({ at: f / 60, kind: f < 30 ? 'carried' : 'attack', move: f < 30 ? null : 'ancients_sceptre', frame: f < 30 ? 0 : f - 30, frames: 75, stage: 0 });
    expect(r.at(1 - lag)).toMatchObject({ move: 'ancients_sceptre' });
    expect(r.at(1 - lag)!.frame).toBeCloseTo(30 - lag * 60, 3);
    expect(r.at(1 - lag * 3)).toMatchObject({ move: null, kind: 'carried' });
    expect(r.at(-1)).toBeUndefined();
  });

  it('are not there to be drawn without the model, and nothing of them fails', () => {
    let drawn = 0;
    createSeated().draw(1, { x: arena.x, y: 2, z: arena.z }, () => false, () => void drawn++);
    expect(drawn).toBe(0);
  });
});
