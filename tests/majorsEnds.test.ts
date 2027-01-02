/**
 * How the Major is found afterwards (docs/those_who_wait/clapham_lee.md §5; render/personActs/clapham_lee.ts): what comes to him later, his letter and the coat about him, is there when one
 * has been away, and never comes upon him while one looks on; and the fire in the furnace is green, and sinks.
 */
import * as THREE from 'three';
import { expect, it } from 'vitest';
import { buildFigure } from '../src/render/figures';
import { personAct } from '../src/render/personActs';

const [LETTER, KNEES, COATED, FURNACE] = [1, 2, 3, 4];

function found() {
  const f = buildFigure('npc:clapham_lee');
  const act = personAct('clapham_lee', f)!;
  let time = 0;
  /** So many seconds of it in one standing, the investigator so many metres before him (null: nowhere near). */
  const stand = (n: number, metres: number | null, seconds = 6): void => {
    for (let i = 0; i < seconds * 30; i++) {
      time += 1 / 30;
      act.pose({ time, dt: 1 / 30, k: 1, n, spoken: false, lines: 0, since: 99, me: metres === null ? null : new THREE.Vector3(0, 1.5, metres), foe: null, home: 0, at: (x, z, y) => new THREE.Vector3(x, y, z), ground: undefined });
    }
  };
  return { act, stand };
}

it('writes his letter by a candle, once one has been away', () => {
  const { act, stand } = found();
  stand(KNEES, 3);
  stand(LETTER, 3);
  expect(act.lamp, 'while one looks on nothing comes upon his knees').toBeUndefined();
  stand(LETTER, 40, 1);
  stand(LETTER, 3);
  expect(act.lamp).toMatchObject({ candle: true });
  expect(act.lamp!.power).toBeGreaterThan(0.2);
});

it('has his coat about him, and only embers in the furnace, when one comes again', () => {
  const { act, stand } = found();
  stand(FURNACE, 4);
  expect(act.lamp).toMatchObject({ hue: 'sickly' });
  const burns = act.lamp!.power;
  stand(COATED, 4);
  expect(act.lamp!.power).toBeGreaterThan(burns * 0.7);
  stand(COATED, null);
  expect(act.lamp!.power).toBeLessThan(burns * 0.7);
});
