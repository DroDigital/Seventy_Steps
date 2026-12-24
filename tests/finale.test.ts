import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { ENDING_SCENES, NARRATION_AT } from '../src/data/cutscenesEndings';
import { ENDING_NARRATION } from '../src/data/endingNarration';
import { wordAt } from '../src/data/finale';
import type { EndingId } from '../src/data/endings';
import { MODEL_INFO } from '../src/data/models/index';
import { FINALE_PACK } from '../src/data/models/finalePack';
import { MODEL_PACK } from '../src/data/models/pack';
import { advanceScene } from '../src/render/cinemaPlan';
import { buildFigure } from '../src/render/figures';
import { closeHand, crumbleOf, graspOf, openHand, raiseHand, reachOf, resetHand, stepHand } from '../src/render/finalePose';
import { pose } from '../src/render/poses';
import { STILL } from './figureSkinPoses';

const inside = (id: EndingId, line: number, word: string): number => {
  const t = wordAt(ENDING_NARRATION[id][line]!, word);
  expect(t, `${id} ${word}`).toBeGreaterThan(0);
  expect(t, `${id} ${word}`).toBeLessThan(ENDING_NARRATION[id][line]!.seconds);
  return NARRATION_AT[id][line]! + t;
};

describe('the endings wait on the word (round 98)', () => {
  it('names each gesture inside the line that says it', () => {
    expect(ENDING_SCENES.seal!.beats.find((b) => b.act === 'Close your hand')).toMatchObject({ at: inside('seal', 1, 'close'), hand: 'close' });
    expect(ENDING_SCENES.seal!.beats.find((b) => b.hand === 'open')!.at).toBeCloseTo(inside('seal', 1, 'lets'), 5);
    expect(ENDING_SCENES.seal!.beats.find((b) => b.act === 'Wake')!.at).toBeCloseTo(inside('seal', 2, 'Wake'), 5);
    expect(ENDING_SCENES.silver_key!.beats.find((b) => b.act === 'Follow')!.at).toBeCloseTo(inside('silver_key', 0, 'follow'), 5);
    expect(ENDING_SCENES.silver_key!.beats.find((b) => b.act === 'Step through')!.at).toBeCloseTo(inside('silver_key', 1, 'wider'), 5);
    const knee = ENDING_SCENES.herald!.beats.find((b) => b.kneel)!;
    expect(knee.at).toBeCloseTo(inside('herald', 1, 'knee'), 5);
    expect(knee.act).toBe('Let the knee bend');
  });

  it('stops the seal on the hand, then on waking, and plays what falls between', () => {
    const scene = ENDING_SCENES.seal!;
    const close = scene.beats.find((b) => b.act === 'Close your hand')!;
    const first = advanceScene(scene, 0, 100, new Set());
    expect(first.act).toBe(close);
    expect(first.t).toBe(close.at);
    expect(first.beats).not.toContain(close);
    const wake = scene.beats.find((b) => b.act === 'Wake')!;
    const second = advanceScene(scene, first.t, 100, new Set([close.at]));
    expect(second.act).toBe(wake);
    expect(second.beats.some((b) => b.hand === 'open')).toBe(true);
    expect(second.beats).not.toContain(wake);
  });

  it('has his free hand out before the key is to be closed on, and brings it down once nothing is left in it', () => {
    const { beats } = ENDING_SCENES.seal!;
    const raise = beats.find((b) => b.hand === 'raise')!;
    resetHand();
    raiseHand();
    const go = (seconds: number): void => { for (let t = 0; t < seconds; t += 1 / 60) stepHand(1 / 60); };
    go(beats.find((b) => b.hand === 'close')!.at - raise.at);
    expect(reachOf()).toBe(1);
    expect(graspOf()).toBe(0);
    closeHand();
    go(1);
    expect(graspOf()).toBeGreaterThan(0.99);
    openHand();
    go(1);
    expect(reachOf(), 'it is held out while the key goes').toBe(1);
    go(3);
    expect([reachOf(), crumbleOf()]).toEqual([0, 1]);
    resetHand();
  });

  it('holds that hand out before him, palm up, with his other still on his stick', () => {
    const f = buildFigure('player');
    const at = (out: number): { palm: THREE.Vector3; up: number; right: THREE.Vector3 } => {
      pose(f, { ...STILL, weapon: 'cane', time: 1, offered: { out, closed: 0 } });
      f.root.updateMatrixWorld(true);
      return { palm: f.handL.localToWorld(new THREE.Vector3(0, -0.075, 0)), up: new THREE.Vector3(-1, 0, 0).transformDirection(f.handL.matrixWorld).y, right: f.handR.getWorldPosition(new THREE.Vector3()) };
    };
    const [rest, out] = [at(0), at(1)];
    expect(out.up, 'the palm looks up').toBeGreaterThan(0.6);
    expect(out.palm.z, 'before him').toBeGreaterThan(0.3);
    expect(out.palm.y, 'at the height of his ribs').toBeGreaterThan(1);
    expect(out.palm.y).toBeLessThan(1.4);
    expect(out.palm.distanceTo(rest.palm)).toBeGreaterThan(0.3);
    expect(out.right.distanceTo(rest.right), 'his stick is where it was').toBeLessThan(0.05);
  });

  it('keeps the key, the arch and the clock out of the arenas', () => {
    for (const id of ['fn_key', 'fn_arch', 'fn_clock'] as const) {
      expect(MODEL_PACK[id]).toBe(FINALE_PACK[id]);
      expect(MODEL_INFO[id]).toBeUndefined();
    }
  });
});
