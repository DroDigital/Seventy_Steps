/** What every creature's hands do to the one they hold, over the whole of each hold (docs/AFFLICTIONS.md §5; the author's rule of 2026-12-20, that hands face what they do). */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { emptyInput } from '../src/core/input';
import { closesOn, GRIPS } from '../src/data/grips';
import { parseModel } from '../src/render/models/modelFormat';
import { HAND, palmOf } from '../src/render/models/gripHand';
import { easeWrist, type Eased } from '../src/render/models/wristEase';
import type { Quat } from '../src/render/models/boneTurn';
import { stepGame } from '../src/systems/game';
import { caught, drawn, handsOn, modelBytes, type Laid } from './holdHelpers';

const SETTLES = 14; // steps after it has caught him, or gone on to another grip, until its hands are where they stay
const mean = (x: readonly number[]): number => x.reduce((sum, v) => sum + v, 0) / x.length;
const degrees = (a: number): number => (a * 180) / Math.PI;

/** What each hand did from the moment it had settled: of the move, and by its name. */
function watch(grab: string): { tall: number; hands: Map<string, { laid: Laid[]; hops: number[]; turns: number[] }> } {
  const s = caught(grab);
  const d = drawn(s);
  const hands = new Map<string, { laid: Laid[]; hops: number[]; turns: number[] }>();
  const tall = Math.max(1.8, s.g.ecs.c.body.get(s.by)!.height);
  let [move, since] = ['', 0];
  const last = new Map<string, Laid>();
  while (s.g.player.held) {
    d.draw();
    const held = s.g.player.held;
    if (held.move !== move) {
      [move, since] = [held.move, held.pose.t];
      last.clear();
    }
    for (const hand of handsOn(s, d)) {
      const key = `${move} ${hand.name}`;
      if (!hands.has(key)) hands.set(key, { laid: [], hops: [], turns: [] });
      const { laid, hops, turns } = hands.get(key)!;
      if (held.pose.t - since >= SETTLES) {
        laid.push(hand);
        const was = last.get(hand.name);
        if (was) {
          hops.push(was.elbow.distanceTo(hand.elbow));
          turns.push(degrees(was.hand.angleTo(hand.hand)));
        }
      }
      last.set(hand.name, hand);
    }
    stepGame(s.g, emptyInput());
  }
  return { tall, hands };
}

describe('its hands over the whole of a hold', () => {
  const grabs = Object.keys(GRIPS).filter((grab) => !GRIPS[grab].chained && GRIPS[grab].hands.some((_, i) => closesOn(GRIPS[grab], i)));
  it.each(grabs)('%s: they lie on him, palm to him, within what a wrist does, and none of them jumps', (grab) => {
    const { tall, hands } = watch(grab);
    expect(hands.size).toBeGreaterThan(0);
    for (const [name, { laid, hops, turns }] of hands) {
      expect(mean(laid.map((h) => h.gap)), `${name}: metres off him`).toBeLessThan(0.025 * tall);
      expect(Math.max(...laid.map((h) => h.gap)), `${name}: metres off him at the worst`).toBeLessThan(0.11 * tall);
      const faces = laid.flatMap((h) => (h.off === null ? [] : [h.off]));
      if (faces.length) expect(mean(faces), `${name}: degrees its palm looks past him`).toBeLessThan(22);
      expect(Math.max(...laid.map((h) => h.bend)), `${name}: degrees its wrist is bent`).toBeLessThan(degrees(HAND.bends) + 0.5);
      expect(Math.max(...hops), `${name}: metres its elbow goes in a picture`).toBeLessThan(0.14 * tall);
      expect(Math.max(...turns), `${name}: degrees it turns in a picture`).toBeLessThan(48);
    }
  }, 60_000);

  const strands = grabs.filter((grab) => GRIPS[grab].arcs);
  it.each(strands.flatMap((grab) => [1, 2, 3, 4, 5, 6].map((start) => [grab, start] as const)))('%s: no end of a strand twitches, whichever way the blow shakes him (%i)', (grab, start) => { // (2027-01-02: its last joint did nearly all of the reaching, and its end swung by 49 degrees on one run and by 10 on the next)
    let seed = 1157 + 77 * start;
    vi.spyOn(Math, 'random').mockImplementation(() => (seed = (seed * 16807) % 2147483647) / 2147483647);
    for (const [name, { turns }] of watch(grab).hands) expect(Math.max(...turns), `${name}: degrees it turns in a picture`).toBeLessThan(32);
  }, 60_000);
  afterEach(() => void vi.restoreAllMocks());
});

describe('a wrist eased', () => {
  const model = parseModel(modelBytes('reanimated_corpse')!);
  const palm = palmOf(model, model.bones.findIndex((b) => b.name === 'handL'), 'palmL')!;
  const still: Quat = [0, 0, 0, 1];
  const axis = { x: 0, y: -1, z: 0 };

  it('leaves a hand as it is that lies well already', () => {
    const [x, y, z] = palm.faces;
    const e = easeWrist(null, palm, still, still, { x: -x, y: -y, z: -z }, axis, true, 1 / 60);
    expect(Math.abs(e.lies[3])).toBeGreaterThan(0.999);
    expect(Math.abs(e.elbow)).toBeLessThan(0.02);
  });

  it('turns the hand in its place, or swings the elbow, where the wrist could not do it, and goes on from there without a jump', () => {
    const [x, y, z] = palm.faces;
    const long = Math.hypot(x + 0.3, y, z);
    const out = { x: (x + 0.3) / long, y: y / long, z: z / long }; // (it is to look all but the other way)
    let e: Eased = easeWrist(null, palm, still, still, out, axis, true, 1 / 60);
    expect(Math.abs(e.elbow) + 2 * Math.acos(Math.min(1, Math.abs(e.lies[3])))).toBeGreaterThan(1);
    for (let n = 0; n < 60; n++) {
      const next = easeWrist(e, palm, still, still, out, axis, true, 1 / 60);
      const dot = Math.abs(next.lies.reduce((sum, v, i) => sum + v * e.lies[i], 0));
      expect(2 * Math.acos(Math.min(1, dot))).toBeLessThan(0.07);
      expect(Math.abs(next.elbow - e.elbow)).toBeLessThan(0.07);
      e = next;
    }
  });

  it('never swings an elbow that has no shoulder to swing from', () => {
    expect(easeWrist(null, palm, still, still, { x: 1, y: 0, z: 0 }, axis, false, 1 / 60).elbow).toBe(0);
  });
});
