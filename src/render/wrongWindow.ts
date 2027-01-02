/**
 * One window lit that is dark (2027-01-02; docs/OUTSIDENESS.md 6.2; which house, and when: systems/wrongThings.ts `houseAhead`). On an upper floor of
 * a house before the investigator, some forty metres off, somebody has a lamp behind the glass. Nobody lives there. As he comes nearer it is
 * less and less to be seen, and from across the street the pane is as dark as the others: nothing goes out while he looks. No shape is ever behind it. Render only.
 */

import * as THREE from 'three';
import { hash2 } from '../core/rng';
import { WRONG } from '../data/influenceTuning';
import { housesNear } from '../systems/companySigns';
import type { Game } from '../systems/components';
import { hostId } from '../systems/seats';
import { noWindow, windowSeen, wrongWindow } from '../systems/wrongThings';
import { Sight } from './company/footing';
import { createWindowLights, glassesOf, type Glass } from './company/windowLights';

const LOOK = {
  comes: 1.4, // seconds in which the lamp is carried to the window
  goes: 0.5,
  near: [14, 26], // metres from him over which it is no longer to be seen
  seen: 0.5, // how much of it is there before it counts as seen
} as const;
const smooth = (x: number): number => Math.max(0, Math.min(1, x)) ** 2 * (3 - 2 * Math.max(0, Math.min(1, x)));

export interface WrongWindow {
  update(camera: THREE.Camera, time: number, seen: boolean): void;
  /** The pane, and how much light is in it (the tools). */
  readonly at: () => (Glass & { power: number }) | null;
}

export function createWrongWindow(scene: THREE.Scene, g: Game): WrongWindow {
  const sight = new Sight(g);
  const eye = new THREE.Vector3();
  let lights: ReturnType<typeof createWindowLights> | null = null; // (most journeys have one such night, and many have none)
  let pane: Glass | null = null;
  let of = { x: NaN, z: NaN };
  let power = 0;
  let shown = 0;
  let last = -1;

  /** A window of the upper floor, on the side he comes from. */
  const choose = (x: number, z: number): Glass | null => {
    const house = housesNear({ x, y: 0, z }, 1).find((h) => h.x === x && h.z === z);
    const region = g.overworld?.region;
    if (!house || !region) return null;
    const high = glassesOf(house, region).filter((w) => w.y > house.y + WRONG.window.high);
    return high[Math.floor(hash2(Math.round(x), Math.round(z), 0x3177) * high.length)] ?? null;
  };

  return {
    at: () => (pane && shown > 0.01 ? { ...pane, power: shown } : null),
    update(camera, time, seen) {
      const dt = last < 0 ? 0 : Math.min(0.1, Math.max(0, time - last));
      last = time;
      const w = wrongWindow(g);
      if (!w && !pane) return;
      if (w && (w.x !== of.x || w.z !== of.z)) {
        of = { x: w.x!, z: w.z! };
        [pane, power] = [choose(of.x, of.z), 0];
        if (!pane) return noWindow(g);
      }
      if (!pane) return;
      power = Math.max(0, Math.min(1, power + (w ? dt / LOOK.comes : -dt / LOOK.goes)));
      const me = g.ecs.c.transform.get(hostId(g))!.pos;
      shown = smooth(power) * smooth((Math.hypot(pane.x - me.x, pane.z - me.z) - LOOK.near[0]) / (LOOK.near[1] - LOOK.near[0]));
      lights ??= createWindowLights(scene);
      eye.setFromMatrixPosition(camera.matrixWorld);
      lights.begin(eye);
      if (seen && shown > 0.01) {
        lights.candle('wrong', pane, shown, 0.1, time, true);
        sight.look(camera);
        if (w && w.shown < 0 && shown > LOOK.seen && sight.sees(pane.x, pane.y - 0.4, pane.z, 0.8)) windowSeen(g);
      }
      lights.finish();
      if (!w && power <= 0) [pane, of] = [null, { x: NaN, z: NaN }];
    },
  };
}
