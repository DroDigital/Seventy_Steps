/**
 * The revolver loaded (2026-12-24, asked for: he loaded it with his other weapon still in the hand that has to take the rounds). What he had in his right hand is put by for as long, stood up in the crook of
 * his left arm or, a razor, in his coat's pocket; the hand takes six rounds from his belt and thumbs them in at the gate, and has the weapon again before he can strike with it (tools/player/clips/reload.py,
 * render/weaponStow.ts). Read off the figure as the game draws it, frame by frame.
 */

import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { PLAYER_HOLD } from '../src/data/player/playerIndex';
import { STINGERS } from '../src/data/sounds';
import { SIM } from '../src/data/tuning';
import { armedMoves, WEAPON_IDS } from '../src/data/weapons';
import type { Figure } from '../src/render/figures';
import { drawn } from './playerDrawn';

const { item, release, frames } = armedMoves('cane').reload as { item: number; release: number; frames: number };
const LOADS = [item - 24, item - 4] as const; // the frames in which the rounds go in: the drum is shut on the item frame
const GATE = new THREE.Vector3(-0.0165, -0.1465, 0); // the loading gate, by the gun's own frame (tools/player/clips/reload.py `GATE`)
const SHOWN = [...WEAPON_IDS.map((weapon) => [weapon, false] as const), ['cane', true] as const]; // each weapon, and the sword-cane with its blade drawn

const inWorld = (o: THREE.Object3D, at: readonly number[]): THREE.Vector3 => o.localToWorld(new THREE.Vector3(at[0], at[1], at[2]));

/** The weapon he is seen with: the line down the middle of it, from its head to its tip, and whether it hangs in his right hand. None where none is seen. */
function weaponOf(f: Figure): { line: THREE.Line3; inHand: boolean } | null {
  f.root.updateMatrixWorld(true);
  const seen = Object.values(f.arms!).filter((m) => m.visible) as THREE.Mesh[];
  if (!seen.length) return null;
  expect(seen).toHaveLength(1);
  const [mesh] = seen;
  mesh.geometry.computeBoundingBox();
  const { min, max } = mesh.geometry.boundingBox!;
  return { line: new THREE.Line3(inWorld(mesh, [0, max.y, PLAYER_HOLD.seat[2]]), inWorld(mesh, [0, min.y, PLAYER_HOLD.seat[2]])), inHand: mesh.parent === f.hold };
}
const palm = (f: Figure): THREE.Vector3 => inWorld(f.handR, PLAYER_HOLD.centre);

/** How near a thing he has put by comes to the bone of the arm it lies in. */
function offArm(f: Figure, line: THREE.Line3): number {
  const [elbow, wrist] = [inWorld(f.elbowL, [0, 0, 0]), inWorld(f.handL, [0, 0, 0])];
  const off = Array.from({ length: 21 }, (_, k) => elbow.clone().lerp(wrist, k / 20)).map((p) => line.closestPointToPoint(p, true, new THREE.Vector3()).distanceTo(p));
  return Math.min(...off);
}
/** Whether it goes through the brim of his hat, an oval over his brow, somewhere along it. */
function throughBrim(f: Figure, line: THREE.Line3): boolean {
  return Array.from({ length: 101 }, (_, k) => f.head.worldToLocal(line.at(k / 100, new THREE.Vector3()))).some((p) => p.y > 0.19 && p.y < 0.245 && Math.hypot(p.x, p.z - 0.06) < 0.195);
}
const moved = (a: THREE.Line3, b: THREE.Line3): number => Math.max(a.start.distanceTo(b.start), a.end.distanceTo(b.end));

describe('the revolver loaded', () => {
  it.each(SHOWN)('takes both his hands: the %s (its blade drawn: %s) is put by, and in his fist again before he can strike', (weapon, blade) => {
    const { f, step } = drawn(weapon, blade);
    let last = weaponOf(f)!;
    for (let i = 0; i < frames; i++) {
      step('reload', i);
      const has = weaponOf(f);
      const name = `${weapon} @${i}`;
      if (i < 5 || i >= release) expect(has?.inHand, `${name}: in his hand`).toBe(true);
      if (i >= LOADS[0] && i < LOADS[1]) {
        expect(!!has?.inHand, `${name}: still in the hand that loads`).toBe(false);
        if (has) expect(has.line.closestPointToPoint(palm(f), true, new THREE.Vector3()).distanceTo(palm(f)), `${name}: out of its way`).toBeGreaterThan(0.2);
      }
      if (weapon !== 'razor') expect(has, `${name}: seen, wherever it is`).not.toBeNull(); // (a razor is in his pocket)
      if (has && last) {
        const far = moved(has.line, last.line);
        expect(far, `${name}: jumps`).toBeLessThan(0.45); // (a rapier's point, a metre from his hand, on its way up)
        if (has.inHand !== last.inHand) expect(far, `${name}: jumps from the one to the other`).toBeLessThan(0.1);
      }
      if (has && !has.inHand) expect(offArm(f, has.line), `${name}: through the arm it lies in`).toBeGreaterThan(0.045);
      if (has) expect(throughBrim(f, has.line), `${name}: through the brim of his hat`).toBe(false);
      last = has!;
    }
  });

  it.each(SHOWN)('broken off by a blow, he has the %s (its blade drawn: %s) in his hand at once, from where it was', (weapon, blade) => {
    for (const cut of [16, 30, 45, 54]) {
      const { f, step } = drawn(weapon, blade);
      for (let i = 0; i <= cut; i++) step('reload', i);
      const was = weaponOf(f);
      const gaps: number[] = []; // metres it has still to go to his fist
      for (let i = 0; i < 10; i++) {
        step('stagger', i);
        const has = weaponOf(f);
        expect(has?.inHand, `${weapon} cut @${cut}, ${i} frames on`).toBe(true);
        if (i === 0 && was) expect(moved(has!.line, was.line), `${weapon} cut @${cut}: jumps to his hand`).toBeLessThan(0.2);
        const mesh = Object.values(f.arms!).find((m) => m.visible)!;
        gaps.push(mesh.position.length());
        if (i) expect(gaps[i - 1] - gaps[i], `${weapon} cut @${cut}, ${i} frames on: jumps to his hand`).toBeLessThan(0.35 * gaps[0] + 1e-9);
        if (i === 9) expect(mesh.quaternion.angleTo(new THREE.Quaternion()), `${weapon} cut @${cut}: askew in his fist`).toBeLessThan(1e-6);
      }
      expect(gaps[9], `${weapon} cut @${cut}: not in his fist`).toBeLessThan(1e-6);
    }
  });

  it.each(WEAPON_IDS)('has six rounds go in at the gate with the %s put by, each seen in his fingers and heard as it is home', (weapon) => {
    const { f, step } = drawn(weapon);
    const round = f.props!.round as THREE.Mesh;
    round.geometry.computeBoundingBox();
    const middle = round.geometry.boundingBox!.getCenter(new THREE.Vector3());
    const home: number[] = [];
    let at: THREE.Vector3 | null = null;
    for (let i = 0; i < frames; i++) {
      step('reload', i);
      if (at && !round.visible) {
        home.push(i);
        expect(at.distanceTo(GATE), `${weapon} @${i}: not at the gate`).toBeLessThan(0.03);
      }
      f.root.updateMatrixWorld(true);
      at = round.visible ? f.gun!.worldToLocal(round.localToWorld(middle.clone())) : null;
    }
    const clicks = [...new Set(STINGERS.reload.map((l) => l.at ?? 0))].filter((s) => s * SIM.hz >= LOADS[0]).sort((a, b) => a - b);
    expect(home).toHaveLength(6);
    expect(clicks).toHaveLength(6);
    clicks.forEach((s, k) => expect(home[k] - s * SIM.hz, `${weapon}: round ${k + 1} heard`).toBeGreaterThanOrEqual(-1e-6));
    clicks.forEach((s, k) => expect(home[k] - s * SIM.hz, `${weapon}: round ${k + 1} heard`).toBeLessThan(1));
    expect(home[5]).toBeLessThan(item);
  });
});
