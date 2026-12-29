import { describe, expect, it } from 'vitest';
import { HALL, HALL_VOICES, SOAKS } from '../src/data/hallVoices';
import { STAGE_SOUND } from '../src/data/places';
import { atOnce, drawEar, fallOf, lengthOf, reflections, type HallSpec } from '../src/render/audio/hallImpulse';
import { ringVoice, roomVoice } from '../src/render/audio/hallPlan';
import { arenaSites } from '../src/render/audio/placeSites';
import { worldLayout } from '../src/world/placements';

const RATE = 24000;
const box = (o: Partial<HallSpec> = {}): HallSpec => ({ size: [12, 18, 6], walls: SOAKS.stone, floor: SOAKS.stone, roof: SOAKS.stone, fill: 0.1, quirks: {}, ...o });
const draw = (s: HallSpec, ear: 0 | 1 = 0): Float32Array => atOnce(drawEar(s, RATE, ear));
const energy = (d: Float32Array, from = 0, to = Infinity): number => { let e = 0; for (let i = Math.max(0, Math.round(from * RATE)); i < Math.min(d.length, to * RATE); i++) e += d[i]! ** 2; return e; };
/** The seconds in which its energy still to come falls by 30 dB, doubled: how its tail is measured in a real room. */
function t60(d: Float32Array): number {
  let left = 0;
  const curve = new Float64Array(d.length);
  for (let i = d.length - 1; i >= 0; i--) curve[i] = left += d[i]! ** 2;
  const at = (db: number): number => curve.findIndex((v) => 10 * Math.log10(v / left) < db) / RATE;
  return (at(-25) - at(-5)) * 3;
}

describe('how each place gives a sound back (data/hallVoices.ts, render/audio/hallImpulse.ts)', () => {
  it('a bigger room rings longer, a furnished or a padded one shorter, a roofless one hardly at all', () => {
    const mid = (s: HallSpec): number => fallOf(s)[1];
    expect(mid(box({ size: [40, 47, 20] }))).toBeGreaterThan(mid(box()) * 1.3);
    expect(mid(box({ walls: SOAKS.books, fill: 0.3 }))).toBeLessThan(mid(box()) * 0.5);
    expect(mid(box({ roof: SOAKS.sky }))).toBeLessThan(mid(box()) * 0.6);
    for (const s of [box(), box({ size: [60, 60, 40] })]) expect(Math.max(...fallOf(s))).toBeLessThanOrEqual(HALL.most);
  });

  it('what is drawn falls as the rule says, carries one unit of energy, and is another thing at the other ear', () => {
    for (const s of [box(), box({ size: [30, 40, 16] }), box({ walls: SOAKS.boards, roof: SOAKS.boards })]) {
      const [left, right] = [draw(s, 0), draw(s, 1)];
      expect(energy(left)).toBeCloseTo(1, 3);
      expect(energy(right)).toBeCloseTo(1, 3);
      const fall = fallOf(s);
      expect(t60(left)).toBeGreaterThan(Math.min(...fall) * 0.6);
      expect(t60(left)).toBeLessThan(Math.max(...fall) * 1.35);
      let same = 0;
      for (let i = 0; i < left.length; i++) same += left[i]! * right[i]!;
      expect(Math.abs(same)).toBeLessThan(0.6);
      expect(left.every(Number.isFinite)).toBe(true);
    }
  });

  it('the nearer the walls, the sooner the first of it', () => {
    expect(reflections(box({ size: [4, 6, 3] }), RATE, 0)[0]!.at).toBeLessThan(reflections(box({ size: [40, 40, 20] }), RATE, 0)[1]!.at);
  });

  it('a place that hands the sound back whole does it when its table says: a cliff, the hills, the unseen wall', () => {
    const plain = box({ roof: SOAKS.sky });
    const s = { ...plain, quirks: { taps: [{ ms: 420, gain: 0.5, hz: 1300, wide: 50 }] } };
    const d = draw(s);
    expect(energy(d, 0.41, 0.56)).toBeGreaterThan(energy(d, 0.24, 0.39) * 3);
    expect(lengthOf(s)).toBeGreaterThan(0.6);
  });

  it('one that swells is loudest late', () => {
    const d = draw(box({ quirks: { bloom: 300 } }));
    const wash = (a: number, b: number): number => energy(d, a, b) / (b - a);
    expect(wash(0.2, 0.3)).toBeGreaterThan(wash(0.06, 0.12));
  });

  it('every room of every dungeon, every hall and every arena has a voice, and no two horrors the same', () => {
    const [halls, rooms] = [new Map<string, HallSpec>(), new Map<string, HallSpec>()];
    for (const { layout } of worldLayout().dungeons) {
      for (const r of layout.rooms) {
        const boss = (r.def.boss ?? []).find((b) => STAGE_SOUND[b]) ?? null;
        const v = roomVoice(layout, r, boss);
        (boss ? halls : rooms).set(v.key, v.spec);
      }
    }
    for (const s of arenaSites()) {
      const v = ringVoice(s, s.radius + 4, 8);
      halls.set(v.key, v.spec);
    }
    expect(halls.size).toBe(Object.keys(HALL_VOICES).length);
    expect(new Set([...halls.values()].map((s) => JSON.stringify(s))).size).toBe(halls.size);
    for (const [key, s] of [...halls, ...rooms]) {
      expect(lengthOf(s), key).toBeLessThanOrEqual(6);
      expect(fallOf(s).every((t) => t >= HALL.least && t <= HALL.most), key).toBe(true);
    }
    expect(rooms.size).toBeGreaterThan(60); // (until 2026-12-28 every one of them had one of two)
  });
});
