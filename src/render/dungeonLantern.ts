/** The pool cast by the lantern under a roof, and in a horror's court, which has great lights of its own. The flame itself still follows sanity alone. */
import { MathUtils, Vector3 } from 'three';
import type { V3 } from '../core/geom';
import { LANTERN, SKY } from '../data/tuning';
import { roofedAt } from '../world/terrain';
import { beamShare, courtLit } from './keyLights';
import { LIGHT_VIEW } from './worldLights';
import { worldUniforms as u } from './worldMaterial';

const LUMA = new Vector3(0.2126, 0.7152, 0.0722);
const ONE = new Vector3(1, 1, 1);

/** Estimate the light reaching the investigator from this frame's visible lamps, before surface shading.
 * Use the shader's falloff and window planes. A flash or a torch through a wall mustn't dim the lantern. */
function roomLight(at: V3): number {
  const lamps = u.uLamps.value;
  let sum = 0;
  for (let i = 0; i < lamps.length - LIGHT_VIEW.flashes && i < LIGHT_VIEW.seen.length; i++) {
    const { d } = LIGHT_VIEW.seen[i];
    const range = lamps[i].w;
    if (d >= range) continue;
    const plane = u.uLampPlane.value[i];
    if (plane.x * at.x + plane.z * at.z + plane.w < 0) continue;
    const c = u.uLampColors.value[i];
    const win = 1 - (d / range) ** 4;
    const beam = u.uLampWindows.value[i];
    sum += c.dot(LUMA) * win * win / (1 + LANTERN.decay * (1 - plane.y) * d * d) * (beam.w === 0 && beam.z > 0 ? beamShare(at, lamps[i], beam) : 1);
  }
  return sum;
}

/** Apply once after throwLight and lightReality reset colour and range. Follow the player across
 * thresholds so orbiting the camera outside a doorway can't brighten the room.
 * `special`: a special oil burns in the lantern (2026-12-28), whose light reaches as far in a room as what it does there. */
export function createDungeonLantern() {
  const kit = LANTERN.indoors;
  const neutral = new Vector3();
  let last = -1, x = 0, z = 0, inside = 0, gain = 1, oiled = 0;
  return (time: number, at: V3, special = false): void => {
    const roof = roofedAt(at.x, at.z, at.y);
    const court = roof ? 0 : courtLit(at);
    const jump = last < 0 || Math.hypot(at.x - x, at.z - z) > SKY.jump;
    const ease = jump ? 1 : 1 - Math.exp(-Math.max(0, time - last) * kit.ease);
    last = time;
    x = at.x;
    z = at.z;
    inside += ((roof ? 1 : 0) - inside) * ease;
    oiled += ((special ? 1 : 0) - oiled) * ease;
    const { lift } = LIGHT_VIEW; // (under an ordinary room's roof its lamps burn a little higher and so does this: it does not give way to them for it)
    const pool = roof || court ? MathUtils.smoothstep(roomLight(at) / lift, 0, kit.fullLight) : 0;
    const target = roof ? MathUtils.lerp(MathUtils.lerp(kit.gain, kit.oil.gain, oiled), kit.litGain, pool) * lift : MathUtils.lerp(1, LANTERN.court, pool * court);
    gain += (target - gain) * ease;
    if (inside < 0.001 && !roof && !court && gain > 0.999) { // out on the land it is what it was given
      inside = 0;
      gain = 1;
      return;
    }
    const color = u.uLanternColor.value;
    color.lerp(neutral.setScalar(color.dot(LUMA)), inside * kit.neutral).multiplyScalar(gain);
    u.uLanternFar.value.lerp(ONE, inside * kit.neutral);
    u.uLanternRange.value *= MathUtils.lerp(1, MathUtils.lerp(kit.reach, kit.oil.reach, oiled), inside);
  };
}
