import * as THREE from 'three';
import type { V3 } from '../core/geom';
import type { CollisionWorld } from '../world/colliders';
import { FLOW_DT, FLOW_SIZE, FLOW_SPAN, MistFlow } from './mistFlow';
import type { PostPass } from './postPass';

export function flowTexture(): THREE.DataTexture {
  const texture = new THREE.DataTexture(new Uint8Array(FLOW_SIZE * FLOW_SIZE * 4), FLOW_SIZE, FLOW_SIZE);
  texture.minFilter = texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

/** Feed the same visible bodies as the distant wake shader into a persistent
 * local current. Follow the player, never the camera or its rotation. It runs on under a roof, walled in by the rooms, where little of its tide
 * lies (data/fogs.ts THRESHOLD.tide): it was let go as the lens went in at a door, and all the mist about the feet with it (2026-12-30). */
export function createMistCurrent(post: PostPass, world: CollisionWorld) {
  const flow = new MistFlow();
  const u = post.uniforms;
  let last = -1, debt = 0, sampled = 0, dx = 0, dz = 0;
  return (time: number, at: V3, on: boolean): void => {
    const rect = u.uFlow.value;
    if (!on || u.uFog.value.x <= 0) {
      rect.w = 0;
      last = -1;
      return;
    }
    const drift = u.uFogDrift.value;
    const reset = last < 0 || time < last || time - last > 0.5 ||
      Math.hypot(at.x - flow.left - FLOW_SPAN / 2, at.z - flow.bottom - FLOW_SPAN / 2) > FLOW_SPAN / 2;
    debt = reset ? FLOW_DT : debt + Math.min(time - last, 3 * FLOW_DT);
    last = time;
    if (debt < FLOW_DT) return;
    const windX = reset ? 0 : (drift.x - dx) / (time - sampled);
    const windZ = reset ? 0 : (drift.y - dz) / (time - sampled);
    sampled = time;
    dx = drift.x;
    dz = drift.y;
    flow.centre(at.x, at.z, reset);
    flow.obstacles(world, at.y);
    while (debt >= FLOW_DT) {
      for (let i = 0; i < u.uWakeCount.value; i++) {
        const s = u.uWakeSeg.value[i], f = u.uWakeInfo.value[i];
        flow.stir(s.x, s.y, s.x - s.z, s.y - s.w, f.x, f.y);
      }
      flow.step(time - debt, windX, windZ);
      debt -= FLOW_DT;
    }
    const data = u.tFlow.value.image.data!;
    for (let k = 0; k < flow.density.length; k++) {
      data[4 * k] = 128 + flow.x[k] * 31;
      data[4 * k + 1] = 128 + flow.z[k] * 31;
      data[4 * k + 2] = Math.min(255, flow.density[k] * 100);
      data[4 * k + 3] = flow.solid[k] ? 0 : 255;
    }
    rect.set(flow.left, flow.bottom, 1 / FLOW_SPAN, 1);
    u.tFlow.value.needsUpdate = true;
  };
}
