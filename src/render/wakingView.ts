/**
 * He has walked in his sleep, and comes to himself (2027-01-02; docs/OUTSIDENESS.md 6.3; where and when: systems/sleepwalk.ts). Dark for two
 * seconds; then the picture opens on his boots, which are muddy, and comes up from them to where it always stands behind him. He can walk as soon as there is
 * anything to be seen. What he finds and what he thinks stands low on the screen (ui/hisLine.ts); how he stands is wakingBody.ts.
 * It is no scene: nothing is held back from whoever plays, and no key ends it. Render only.
 */

import * as THREE from 'three';
import { WALKS } from '../data/influenceTuning';
import type { Game } from '../systems/components';
import { hostId } from '../systems/seats';
import { createMidstDark } from '../ui/midstDark';
import { raycast } from '../world/colliders';
import { ragAway, setWaking, type Waking } from './wakingBody';

/** The lens at his boots: from his side and a little behind, metres; where it looks; and how it comes up. */
const LENS = { side: 0.72, back: 0.95, high: 0.34, ahead: 0.16, look: 0.1, stays: 1.0, clear: 0.16 } as const;
const LIFTS = 0.55; // seconds the dark takes to lift
const LEAVES = 0.55; // ...and he to let go of how he stood, once he does anything
const KEPT = 12; // ...and after so long he has come to himself whether he does or not (with a rag in his hand: never, until he goes)
const clamp = (x: number): number => Math.max(0, Math.min(1, x));
const smooth = (x: number): number => clamp(x) ** 3 * (clamp(x) * (clamp(x) * 6 - 15) + 10);

export interface WakingView {
  /** Once the follow camera stands where it is to, and before anything is drawn for it. */
  update(camera: THREE.Camera, time: number): void;
  /** Seconds since the picture opened, or null (the tools). */
  readonly at: () => number | null;
}

export function createWakingView(g: Game): WakingView {
  const dark = createMidstDark();
  let t = 0;
  let last = -1;
  let it: Waking | null = null;
  let side = 1;
  let from = { x: 0, z: 0 };
  const [low, look, aim, was] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const [own, to] = [new THREE.Quaternion(), new THREE.Quaternion()];
  const m = new THREE.Matrix4();
  const UP = new THREE.Vector3(0, 1, 0);

  const begin = (stage: number): void => {
    const tr = g.ecs.c.transform.get(hostId(g))!;
    ragAway();
    t = -WALKS.dark;
    it = { t, rag: stage === 4, lamp: stage === 2, still: 1 };
    from = { x: tr.pos.x, z: tr.pos.z };
    const room = (s: number): number => raycast(g.world, { x: tr.pos.x, y: tr.pos.y + LENS.high, z: tr.pos.z }, spot(tr.pos, tr.yaw, s, was)); // (the side on which the lens has the more room)
    side = room(1) >= room(-1) ? 1 : -1;
    dark.show(1, []);
    setWaking(it);
  };
  function spot(p: { x: number; y: number; z: number }, yaw: number, s: number, out: THREE.Vector3): THREE.Vector3 {
    const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
    out.set(p.x - sin * LENS.back - cos * LENS.side * s, 0, p.z - cos * LENS.back + sin * LENS.side * s);
    out.y = Math.max(p.y, g.world.ground(out.x, out.z)) + LENS.high;
    return out;
  }
  g.events.on('Woke', ({ stage }) => begin(stage));
  const stop = (): void => {
    it = null;
    dark.hide();
  };
  g.events.on('Died', ({ entity }) => {
    if (entity !== hostId(g) || !it) return;
    stop();
    setWaking(null);
  });

  return {
    at: () => (it ? t : null),
    update(camera, time) {
      const dt = last < 0 ? 0 : Math.min(0.1, Math.max(0, time - last));
      last = time;
      if (!it) return;
      t += dt;
      it.t = t;
      const tr = g.ecs.c.transform.get(hostId(g))!;
      const a = g.ecs.c.actor.get(hostId(g));
      const does = Math.hypot(tr.pos.x - from.x, tr.pos.z - from.z) > 0.12 || !!a?.move || !!a?.guard || !!g.player.kneeling || (!it.rag && t > KEPT);
      if (does) it.still = Math.max(0, it.still - dt / LEAVES);
      const black = 1 - clamp(t / LIFTS);
      if (black > 0) dark.show(black, []);
      else dark.hide();
      const u = smooth((t - LENS.stays) / (WALKS.wakes - LENS.stays));
      if (u < 1) {
        was.copy(camera.position);
        own.copy(camera.quaternion);
        spot(tr.pos, tr.yaw, side, low);
        const head = { x: tr.pos.x, y: tr.pos.y + LENS.high, z: tr.pos.z };
        const free = raycast(g.world, head, low);
        low.sub(aim.set(head.x, head.y, head.z)).multiplyScalar(Math.max(0.2, free - LENS.clear)).add(aim);
        look.set(tr.pos.x + Math.sin(tr.yaw) * LENS.ahead, tr.pos.y + LENS.look, tr.pos.z + Math.cos(tr.yaw) * LENS.ahead);
        to.setFromRotationMatrix(m.lookAt(low, look, UP));
        camera.position.copy(low).lerp(was, u);
        camera.quaternion.copy(to).slerp(own, smooth((t - LENS.stays * 0.8) / (WALKS.wakes - LENS.stays * 0.8)));
        camera.updateMatrixWorld(true);
      } else if (it.still <= 0) {
        stop();
        setWaking(null);
      }
    },
  };
}
