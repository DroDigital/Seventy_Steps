/**
 * Where the mount's wheels and hooves meet the ground this frame (mountViews.ts sets it from the model as it is posed), for what they leave
 * and throw up (wheelTracks.ts, wheelDust.ts, hoofFx.ts) and for what is heard of them (audio/mountAudio.ts: `gone`, the metres the model's wheels have rolled): the marks lie under the very wheels that are seen.
 */
import type * as THREE from 'three';

/** A wheel of a mount: its hub, how large it is, half its tyre's breadth, and whether the tyre has a pattern (rubber) or is an iron hoop. */
export interface Wheel { hub: THREE.Object3D; radius: number; half: number; rubber: boolean; hind: boolean }
export interface Contact { x: number; y: number; z: number; half: number; rubber: boolean; hind: boolean }

export const ROLLING: { wheels: Contact[]; hooves: { x: number; y: number; z: number }[]; yaw: number; speed: number; brake: number; gone: number; serial: number } = { wheels: [], hooves: [], yaw: 0, speed: 0, brake: 0, gone: 0, serial: 0 };

/** Sets what is on the ground from the parts of a posed mount (its world matrices brought up to date); with none, nothing is. */
export function rollOn(wheels: readonly Wheel[], hooves: readonly THREE.Object3D[], yaw: number, speed: number, brake: number, gone = 0): void {
  ROLLING.wheels.length = wheels.length;
  wheels.forEach((w, i) => {
    const e = w.hub.matrixWorld.elements;
    ROLLING.wheels[i] = { x: e[12], y: e[13] - w.radius, z: e[14], half: w.half, rubber: w.rubber, hind: w.hind };
  });
  ROLLING.hooves.length = hooves.length;
  hooves.forEach((h, i) => { const e = h.matrixWorld.elements; ROLLING.hooves[i] = { x: e[12], y: e[13], z: e[14] }; });
  Object.assign(ROLLING, { yaw, speed, brake, gone, serial: ROLLING.serial + 1 });
}
