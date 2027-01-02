/** The silver key turned before the Guide (render/turningHand.ts, render/dreamedKey.ts): the arm goes by the hold, each turning falls with its note, and nothing of it is left when the hand lets go. */

import { afterEach, describe, expect, it } from 'vitest';
import { HELD_COUNT, strokeAt } from '../src/data/held';
import { PLAYER_CLIPS } from '../src/data/player/playerClips';
import { ROADS } from '../src/data/roads';
import * as THREE from 'three';
import { createEventBus } from '../src/core/events';
import { archCome, createDreamedKey, HELD } from '../src/render/dreamedKey';
import type { Game } from '../src/systems/components';
import { dropTurning, holdTurning, keyThere, sayTurning, stepTurning, triedKey, tryTurning, turnedBy, TURNING, turningOf } from '../src/render/turningHand';
import { KEY_TRIAL } from '../src/data/finale';

const DT = 1 / 60;
const holdFor = (seconds: number): void => {
  for (let i = 0; i <= seconds * 60; i++) {
    holdTurning(Math.min(1, (i * DT) / ROADS.held));
    stepTurning(DT);
  }
};
const run = (seconds: number): void => {
  for (let i = 0; i < seconds * 60; i++) stepTurning(DT);
};

afterEach(dropTurning);

describe('the turnings, shown', () => {
  it('the clip is as long as the hold, and then lets the arm down', () => {
    expect(TURNING.hold).toBe(ROADS.held * 60);
    expect(TURNING.frames).toBe(PLAYER_CLIPS.turnings!.frames);
  });

  it('each turning is under way as its note falls, and done before the next', () => {
    for (let k = 0; k < HELD_COUNT.turnings; k++) {
      const note = strokeAt(k, HELD_COUNT.turnings) * TURNING.hold;
      expect(turnedBy(note)).toBeGreaterThan(k + 0.05);
      expect(turnedBy(note)).toBeLessThan(k + 0.5);
      expect(turnedBy(note + 10)).toBeCloseTo(k + 1, 6);
    }
    expect(turnedBy(TURNING.hold)).toBeCloseTo(9, 6);
  });

  it('heard to the end, the ninth is held and the arm comes down out of it by itself', () => {
    holdFor(ROADS.held);
    expect(keyThere(turningOf()!).there).toBe(1);
    holdTurning(null);
    run(0.1);
    expect(turningOf()!.at).toBeGreaterThan(TURNING.hold);
    expect(turningOf()!.sure).toBe(1);
    run(1.5);
    expect(turningOf()).toBeNull();
  });

  it('while the Guide says that it will be found in one\'s hand it is there, and the arm is never quite still; then it comes down', () => {
    holdFor(ROADS.held);
    holdTurning(null);
    let was = turningOf()!.at;
    let moved = 0;
    for (let i = 0; i < 600; i++) {
      stepTurning(DT, true);
      const t = turningOf()!;
      expect(keyThere(t).there).toBe(1);
      expect(turnedBy(t.at)).toBeCloseTo(9, 6);
      expect(Math.abs(t.at - was), 'and no jump, to begin with either').toBeLessThan(1);
      moved += Math.abs(t.at - was);
      was = t.at;
    }
    expect(moved).toBeGreaterThan(20);
    run(1.5);
    expect(turningOf()).toBeNull();
  });

  it('let go too early, the key is gone and the arm let down, without a jump', () => {
    holdFor(1.4);
    const at = turningOf()!.at;
    holdTurning(null);
    let was = turningOf()!.sure;
    for (let i = 0; i < 40 && turningOf(); i++) {
      stepTurning(DT);
      const t = turningOf();
      if (!t) break;
      expect(t.at).toBe(at);
      expect(was - t.sure).toBeLessThan(0.06);
      was = t.sure;
    }
    expect(turningOf()).toBeNull();
  });

  it('taken up again, it begins at the first', () => {
    holdFor(1.4);
    holdTurning(null);
    run(0.1);
    holdTurning(0.01);
    expect(turnedBy(turningOf()!.at)).toBeLessThan(1);
  });

  it('the key is between his thumb and his finger by its bow, and runs on from his forearm, however the arm is turned', () => {
    const g = { events: createEventBus(), cutscene: false } as unknown as Game;
    const [elbow, hand, key] = [new THREE.Group(), new THREE.Group(), new THREE.Group()];
    elbow.add(hand);
    hand.position.set(0, -0.26, 0);
    const dreamed = createDreamedKey(key);
    dreamed.update(0, DT, g, hand);
    for (const [x, y, z] of [[2.2, 0.4, 0.1], [1.6, -0.7, 0.3], [2.6, 1.1, -0.5]]) {
      elbow.rotation.set(x, y, z);
      hand.rotation.set(0.2, 0.3, -0.1);
      for (let i = 0; i < 40; i++) {
        g.events.emit('Holding', { what: 'turnings', share: 0.1 + i / 100 });
        dreamed.update(i * DT, DT, g, hand);
      }
      key.updateMatrixWorld(true);
      expect(key.visible).toBe(true);
      const bow = key.localToWorld(new THREE.Vector3(0, HELD.bow, 0));
      expect(bow.distanceTo(hand.localToWorld(HELD.at.clone()))).toBeLessThan(1e-6);
      const forearm = hand.getWorldPosition(new THREE.Vector3()).sub(elbow.getWorldPosition(new THREE.Vector3())).normalize();
      const shaft = key.localToWorld(new THREE.Vector3(0, 0, 0)).sub(bow).normalize();
      expect(shaft.dot(forearm)).toBeGreaterThan(0.9999); // (2026-12-29: worked out in a mirror's frame, it stood on end a foot from his hand)
    }
  });

  it('the Gate comes up without a jolt at either end', () => {
    expect(archCome(0)).toBe(0);
    expect(archCome(0.05)).toBeLessThan(0.001);
    expect(archCome(2.55)).toBeGreaterThan(0.999);
    expect(archCome(9)).toBe(1);
    expect(archCome(Infinity)).toBe(1); // (one that stood before this was looked at)
  });
});

describe('the key of the Court', () => {
  const degrees = (): number => ((triedKey()?.turn ?? 0) * 180) / Math.PI;
  const say = (from: number, to: number): number => { // the words said from one share of them to another; how far it turned at most
    let most = 0;
    for (let i = Math.round(from * ROADS.held * 60); i <= to * ROADS.held * 60; i++) {
      sayTurning(i / (ROADS.held * 60));
      stepTurning(DT);
      most = Math.max(most, degrees());
    }
    return most;
  };

  it('tried without the words it is stopped, and his hand is his own again', () => {
    tryTurning();
    let most = 0;
    for (let i = 0; i < 400; i++) {
      stepTurning(DT);
      most = Math.max(most, degrees());
    }
    expect(most).toBeGreaterThan(KEY_TRIAL.degrees * 0.95);
    expect(most).toBeLessThan(KEY_TRIAL.degrees * 1.1);
    expect(turningOf()).toBeNull();
  });

  it('with the words it turns past where it was stopped, and not before the last of them', () => {
    expect(say(0, 0.7)).toBeLessThanOrEqual(KEY_TRIAL.degrees);
    expect(triedKey()!.held).toBe(1);
    expect(say(0.7, 1)).toBeGreaterThan(KEY_TRIAL.degrees * 2);
  });

  it('let go of too early it turns back, and hangs as it hung', () => {
    say(0, 0.9);
    sayTurning(null);
    let was = degrees();
    for (let i = 0; i < 90 && turningOf(); i++) {
      stepTurning(DT);
      expect(degrees()).toBeLessThanOrEqual(was + 1e-9);
      was = degrees();
    }
    expect(turningOf()).toBeNull();
  });
});
