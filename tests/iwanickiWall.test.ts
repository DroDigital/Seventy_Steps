/**
 * Father Iwanicki's wall, watched for longer than anybody will (2026-12-29; render/personActs/iwanicki.ts, brickwork.ts): he is always there, so the wall must not outgrow him.
 * Twelve bricks and no more; each lies where one belongs, and no two in one place; then his hands still have something true to do; and when whoever watched has gone far off the
 * twelve lie in the pile again. The flame goes with the lantern, whoever carries it.
 */

import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { STRUCK } from '../src/data/foleySounds';
import { IWANICKI } from '../src/data/placePeople/iwanicki';
import { SIM } from '../src/data/tuning';
import { buildFigure } from '../src/render/figures';
import { personAct } from '../src/render/personActs';
import { BRICK, LAMP, SLOTS } from '../src/render/personActs/brickwork';

const DT = 1 / SIM.hz;
const AT_THE_WALL = IWANICKI.at.length - 1;
const [OUT, LEFT] = IWANICKI.at[AT_THE_WALL]!.spot;

/** He alone at his wall, whoever watches `far` metres off. */
function atHisWall() {
  const f = buildFigure('npc:iwanicki');
  const act = personAct('iwanicki', f)!;
  const bricks: THREE.Object3D[] = [];
  f.root.traverse((o) => void (o.name === 'brick' && bricks.push(o)));
  const heard = new Map<string, number>();
  let time = 0;
  const live = (seconds: number, far = 5, each?: () => void): void => {
    for (let i = 0; i < seconds * SIM.hz; i++) {
      const me = new THREE.Vector3(0.4, 0, far);
      act.pose({ time: (time += DT), dt: DT, k: 1, n: AT_THE_WALL, spoken: false, lines: 0, since: 99, me, foe: null, home: 0, at: (out, left, up = 0) => new THREE.Vector3(out - OUT, up, left - LEFT), ground: undefined });
      for (const s of act.struck ?? []) heard.set(s.what, (heard.get(s.what) ?? 0) + 1);
      each?.();
    }
  };
  /** The place in the wall each brick lies in, by its number; -1: elsewhere. */
  const lies = (): number[] => bricks.map((b) => SLOTS.findIndex((s) => s.distanceTo(b.position) < 0.02)).filter((slot) => slot >= 0);
  return { act, bricks, live, lies, heard };
}

describe("Father Iwanicki's wall", () => {
  it('grows by twelve bricks and no more, however long one watches; and then he has other work', () => {
    const { bricks, live, lies, heard } = atHisWall();
    expect(bricks.length).toBeGreaterThan(SLOTS.length);
    const none = lies().length;
    live(120);
    const some = lies().length;
    expect(none).toBe(0);
    expect(some).toBeGreaterThan(2);
    live(300);
    const knocked = heard.get('brick')!;
    let most = 0;
    live(240, 5, () => {
      const now = lies();
      expect(new Set(now).size, 'no two bricks in one place').toBe(now.length);
      most = Math.max(most, now.length);
    });
    expect(most).toBe(SLOTS.length);
    expect(heard.get('brick')! - knocked, 'he still knocks bricks level').toBeGreaterThan(9);
    for (const b of bricks) expect(b.position.y, 'none floats over the wall').toBeLessThan(Math.max(...SLOTS.map((s) => s.y)) + 6 * BRICK.high);
    for (const what of heard.keys()) expect(Object.keys(STRUCK)).toContain(what);
  }, 120_000);

  it('is begun again only when nobody can see it', () => {
    const { live, lies } = atHisWall();
    live(420);
    expect(lies().length).toBeGreaterThanOrEqual(SLOTS.length - 1); // (one may be in his hand)
    live(60, 60);
    expect(lies().length).toBeLessThan(4);
  }, 120_000);

  it('is lit by the lantern where the lantern is: on the wall, and along the string in his hand', () => {
    const { act, live } = atHisWall();
    let [least, most] = [Infinity, -Infinity];
    let [weak, strong] = [Infinity, 0];
    live(90, 5, () => {
      const { at, power } = act.lamp!;
      [least, most] = [Math.min(least, at.x), Math.max(most, at.x)];
      [weak, strong] = [Math.min(weak, power), Math.max(strong, power)];
    });
    expect(most).toBeCloseTo(LAMP.x, 1);
    expect(least, 'it goes along the string with him').toBeLessThan(0.35);
    expect(weak, 'weaker so near his cuffs').toBeLessThan(strong);
  }, 60_000);
});
