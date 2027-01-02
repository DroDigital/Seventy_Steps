/**
 * In the Mountains it is a penguin, which is going the same way, and takes no notice of him whatever (2027-01-02; docs/OUTSIDENESS.md 8.5). It waddles along a few paces to one side, at its
 * own pace, goes round what is in its way, and is gone as it came: when nobody is looking. Render only.
 */

import * as THREE from 'three';
import { wrapAngle } from '../../core/geom';
import { visitNow } from '../../systems/company';
import type { Game } from '../../systems/components';
import { hostId } from '../../systems/seats';
import { ClipPlay } from '../models/clipPlay';
import { createLentKind, type LentBody, type LentKind } from '../models/lentBodies';
import { strideRate } from '../models/lifeActs';
import { loadCreatureModels, loadedModel } from '../models/modelLoad';
import { footAt, hidden, Sight } from './footing';

const MODEL = 'albino_penguin';
const SIZE = 0.68; // of the six-foot ones under the mountains: this one is of those that live by the sea
const PACE = 0.56; // m/s: as fast as it goes at its ease
const WAYS = [0, 0.4, -0.4, 0.9, -0.9, 1.5, -1.5] as const;

export interface SameWay {
  update(camera: THREE.Camera, time: number, seen: boolean): void;
  readonly at: () => { x: number; y: number; z: number } | null;
}

export function createSameWay(scene: THREE.Scene, g: Game): SameWay {
  const sight = new Sight(g);
  let one: { kind: LentKind; body: LentBody; play: ClipPlay } | null = null;
  let asked = false;
  let now: { n: number; x: number; y: number; z: number; yaw: number; way: number; unseen: number; rest: number } | null = null;
  let [last, known] = [-1, -1];
  return {
    at: () => now,
    update(camera, time, seen) {
      const dt = last < 0 ? 0 : Math.min(0.1, Math.max(0, time - last));
      last = time;
      const v = visitNow(g);
      const comes = v?.keeps === 'penguin' && v.kind === 'walk' && !v.over;
      if (!comes && !now) return;
      const model = loadedModel(MODEL);
      if (!model) {
        if (!asked) void loadCreatureModels([MODEL]);
        asked = true;
        return;
      }
      if (!one) {
        const kind = createLentKind(scene, model, 1, { tone: { key: 'company:penguin', share: 0.5 } });
        one = { kind, body: kind.raise(0.21), play: new ClipPlay(model) };
      }
      const { kind, body, play } = one;
      const p = g.ecs.c.transform.get(hostId(g))!;
      sight.look(camera);
      const tall = model.height * SIZE;
      if (comes && v.n !== known && !now) {
        const m = g.ecs.c.mover.get(hostId(g));
        const goes = Math.hypot(m?.vx ?? 0, m?.vz ?? 0) > 0.6 ? Math.atan2(m!.vx, m!.vz) : p.yaw;
        const from = hidden(g, sight, p.pos, [6, 15], goes, Math.PI, tall, v.seed);
        if (from) {
          known = v.n;
          now = { n: v.n, ...from, yaw: goes, way: goes, unseen: 0, rest: 0 };
        }
      }
      kind.begin(sight.eye);
      if (now) {
        now.unseen = sight.sees(now.x, now.y, now.z, tall) ? 0 : now.unseen + dt;
        if (!comes && now.unseen > 0.5) now = null;
        else if (dt > 0) {
          const want = now.way + 0.16 * Math.sin(time * 0.23);
          const free = WAYS.find((w) => {
            const y = footAt(g, now!.x + Math.sin(want + w) * 0.9, now!.z + Math.cos(want + w) * 0.9, 0.3);
            return y !== null && Math.abs(y - now!.y) < 0.8;
          });
          const stops = Math.sin(time * 0.31 + 1) > 0.93 || free === undefined; // (now and then it stands, and looks straight before it)
          now.rest += ((stops ? 1 : 0) - now.rest) * Math.min(1, dt * 4);
          const pace = PACE * (1 - now.rest);
          now.yaw += Math.max(-1.3 * dt, Math.min(1.3 * dt, wrapAngle(want + (free ?? 0) - now.yaw)));
          now.x += Math.sin(now.yaw) * pace * dt;
          now.z += Math.cos(now.yaw) * pace * dt;
          now.y += (g.world.ground(now.x, now.z) - now.y) * Math.min(1, dt * 14);
          play.play(pace > 0.12 ? 'walk' : 'idle', 0.35);
          play.step(dt, pace > 0.12 ? strideRate(play, 'walk', pace, SIZE) : 1, kind.pose);
        }
        if (now && seen) kind.put(body, { x: now.x, y: now.y, z: now.z, yaw: now.yaw, scale: SIZE }, 1, dt, time);
      }
      kind.finish();
    },
  };
}
