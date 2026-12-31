/**
 * How arms, hands and eyes go from one thing to another in the films (2026-12-27; tools/film/arms/path.ts, render/film/filmPoses.ts, filmReach.ts): an elbow stays where it is while another place is a
 * little better for a moment, and goes over in good time where it must; a gaze turns, and does not fly through the head; a hand is turned over as a forearm turns it.
 */

import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { gaze, type Look } from '../src/render/film/filmPoses';
import { turnedOver } from '../src/render/film/filmReach';
import { pathOf } from '../tools/film/arms/path';

const KNOT = 0.05;
const PLACES = 30;
/** What each place round weighs, when it is best at `best` radians: more, the farther from it. */
const valley = (best: number, steep = 4): number[] => Array.from({ length: PLACES }, (_, i) => {
  const off = Math.atan2(Math.sin((i / PLACES) * 2 * Math.PI - best), Math.cos((i / PLACES) * 2 * Math.PI - best));
  return steep * off * off;
});
const quickest = (way: readonly number[]): number => Math.max(...way.slice(1).map((x, i) => Math.abs(x - way[i]) / KNOT));

describe('the way of an elbow', () => {
  it('goes where it weighs least, and stays there', () => {
    for (const best of [-1.2, 0, 0.7]) for (const turn of pathOf(Array.from({ length: 40 }, () => valley(best)), KNOT)) expect(turn).toBeCloseTo(best, 1);
  });

  it('does not follow what is a little better for a moment', () => {
    const way = pathOf(Array.from({ length: 60 }, (_, n) => (n > 28 && n < 31 ? valley(1.4, 0.5) : valley(0.2, 1))), KNOT);
    expect(Math.max(...way) - Math.min(...way)).toBeLessThan(0.5);
  });

  it('goes over in good time where it must, and at no more than a few turns a second', () => {
    const way = pathOf(Array.from({ length: 80 }, (_, n) => valley(n < 40 ? -0.6 : 0.9)), KNOT);
    expect(way[10]).toBeCloseTo(-0.6, 1);
    expect(way[70]).toBeCloseTo(0.9, 1);
    expect(quickest(way)).toBeLessThan(9);
  });

  it('is not drawn to the foot of a cliff by the curve through the places', () => {
    const cliff = valley(0, 1).map((x, i) => (i >= 17 && i <= 18 ? 90 : i > 10 && i < 17 ? 4 : x)); // (a wall of it beside a level that is worse than the best)
    for (const turn of pathOf(Array.from({ length: 40 }, () => cliff), KNOT)) expect(turn).toBeCloseTo(0, 1);
  });
});

describe('a gaze', () => {
  const at = [0, 1.6, 0] as const;
  const way = (looks: readonly Look[], t: number): THREE.Vector3 => new THREE.Vector3(...gaze(looks, t, at)).sub(new THREE.Vector3(...at));

  it('rests on what is looked at, and turns from the one to the other without coming near the eyes', () => {
    const looks: Look[] = [[0, 1, 2, 1.6, 0.1], [2, 5, -2, 1.4, 0.1]];
    expect(way(looks, 0.5).x).toBeCloseTo(2, 5);
    expect(way(looks, 3).x).toBeCloseTo(-2, 5);
    for (let t = 1; t <= 2; t += 0.05) expect(way(looks, t).length()).toBeGreaterThan(1.9);
  });
});

describe('a hand on its forearm', () => {
  const turn = (over: number, bent = 0): THREE.Quaternion => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), over).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), bent));

  it('goes from one way of lying there to the other', () => {
    const [from, to] = [turn(1.2, 0.3), turn(-0.4, -0.2)];
    expect(turnedOver(from, to, 0).angleTo(from)).toBeCloseTo(0, 5);
    expect(turnedOver(from, to, 1).angleTo(to)).toBeCloseTo(0, 5);
  });

  it('and through what lies between them, though round the other side were shorter', () => {
    const half = turnedOver(turn(1.7), turn(-1.7), 0.5); // (3.4 radians of a forearm, and 2.9 the way that none goes)
    expect(half.angleTo(turn(0))).toBeLessThan(0.01);
  });
});
