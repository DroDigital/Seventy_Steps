/**
 * The sky takes part in the weather (round 80: the stars were the same in a clear spell and a thunderstorm): rain and storm close a cloud
 * ceiling from the horizon, the stars go out, the moon is veiled and the moonlit ground dims, the mist loses its pale lobe on the moon's side,
 * and each flash of lightning lights the cloud's belly in its structure (shaders/sky.ts); after the spell the stars come back over some forty
 * seconds. On a clear night, now and then, a bank of cloud crosses the moon (`veilAt`), the night breathes with it, and thin cloud draws a ring
 * about it. The moon is never dimmed below four tenths of itself, and a roofed room has none of it. Render only; the lights it dims are set
 * anew each frame (realityFx.ts, lantern.ts, volumetricFog.ts), so nothing is kept.
 */

import type * as THREE from 'three';
import { OVERCAST, VEIL } from '../data/skyAir';
import type { V3 } from '../core/geom';
import { LIGHTNING } from '../data/tuning';
import type { Game } from '../systems/components';
import type { PostPass } from './postPass';
import { MOON_IN, moonIn, STRIKE } from './moonIn';
import { ceilingAt, cloudThrough, directOf, keepsOf, MOON_OUT } from './moonOut';
import { hash2, smooth, type SkyAtm } from './skyForce';
import { CLOUDS_NOW } from './skyMap';
import { worldUniforms } from './worldMaterial';

/** How shut the sky is by a spell of `kind` at `amount` (0..1): the ceiling a kind closes, whole once the spell has gathered. */
export const overcastOf = (kind: string | undefined, amount: number): number => (kind ? (OVERCAST.kinds[kind] ?? 0) : 0) * smooth(0, OVERCAST.gather, amount);

/** The bank of cloud across the moon at `time` (0..1): in each slot of the night, by chance, one bank that comes on, holds and thins away over a minute or so. */
export function veilAt(time: number): number {
  const slot = Math.floor(time / VEIL.slot);
  if (hash2(slot, 1) >= VEIL.chance) return 0;
  const last = VEIL.last[0] + (VEIL.last[1] - VEIL.last[0]) * hash2(slot, 2);
  const t = (time - slot * VEIL.slot - (VEIL.slot - VEIL.last[1]) * hash2(slot, 3)) / last;
  return t <= 0 || t >= 1 ? 0 : smooth(0, 0.45, t) * smooth(1, 0.55, t);
}

/** `now` moved toward `to` by `dt` seconds: closing in `up` seconds, opening in `down`. */
export const slew = (now: number, to: number, dt: number, up: number, down: number): number => (to > now ? Math.min(to, now + dt / up) : Math.max(to, now - dt / down));

/** The share of a realm's cloud cover that gives it a bank across the moon: none where the air is clear (the Mountains, Pnakotus, Yuggoth) or there is no moon. */
export const bankShare = (clouds: number, moon: number): number => smooth(VEIL.clouds[0], VEIL.clouds[1], clouds) * smooth(0, 0.02, moon);

/** Lightning's share of a frame's light, read back off the sky's flash (lightning.ts sets it to 0.085 × LIGHTNING.sky × the strike's light), so the dimming leaves the flash whole. */
export const flashOf = (flash: number): number => flash / (0.085 * LIGHTNING.sky);

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const take = (v: THREE.Vector3, k: number, added: number): void => void v.addScalar(-added).multiplyScalar(k).addScalar(added);

/** A colour that carries a fourth number (its height, its bearing), dimmed. */
export const dimmed = (c: THREE.Vector4 | undefined, k: number): void => void c?.set(c.x * k, c.y * k, c.z * k, c.w);

export interface Overcast {
  /** Each drawn frame, after the lightning has added its flash: `enclosed`, under a roof; `eye`, where the lens is, for the clouds before the moon are those seen from there. */
  update(time: number, enclosed: boolean, eye?: V3): void;
}

export function createOvercast(g: Game, sky: THREE.Mesh, post: PostPass, atm: SkyAtm): Overcast {
  const u = (sky.material as THREE.ShaderMaterial).uniforms;
  let last = -1;
  return {
    update(time, _enclosed, eye) {
      const dt = last < 0 ? 1 : Math.min(0.1, Math.max(0, time - last));
      last = time;
      const w = g.overworld?.weather;
      const want = atm.force.over ?? (g.overworld ? overcastOf(w?.kind, w?.amount ?? 0) : 0);
      atm.over = !g.overworld && atm.force.over === undefined ? 0 : atm.force.snap ? want : slew(atm.over, want, dt, OVERCAST.rise, OVERCAST.fall); // (the arena has no weather)
      const open = u.uOpen.value as number;
      const above = u.uAbove.value as number; // under a roof the room's light is nightFx's: the sky's weather does not reach it, and is there again at the door (the land seen out of it is as dark as ever: 2026-12-30)
      const bank = atm.force.veil ?? veilAt(time) * bankShare(u.uClouds.value as number, u.uMoon.value as number);
      atm.veil = bank * (1 - atm.over);
      // How much of the moon is out, by what the sky shows before her (2026-12-31: render/moonOut.ts): the land's shadows, the shafts in the mist and the panes on a floor all go by it.
      const to = worldUniforms.uLightDir.value as THREE.Vector3;
      const shut = ceilingAt(atm.over, to.y);
      CLOUDS_NOW.cover = Math.max(shut, atm.veil); // (shaders/clouds.ts `cloudsAlong`: on a clear night only the bank goes before her; a realm's own high cloud is worn thin where she stands, shaders/skyParts.ts)
      CLOUDS_NOW.moon = (u.uMoon.value as number) > 0;
      CLOUDS_NOW.over = shut;
      CLOUDS_NOW.time = (u.uTime?.value as number | undefined) ?? time;
      MOON_OUT.through = atm.force.moon ?? (!g.overworld ? 1 : CLOUDS_NOW.moon ? cloudThrough(eye?.x ?? 0, eye?.z ?? 0, to, CLOUDS_NOW.cover, shut, CLOUDS_NOW.time) : 1 - shut); // (where the sky has no moon the light is its own, and only a ceiling hides it; the arena has no weather)
      const direct = (MOON_OUT.direct = directOf(MOON_OUT.through));
      const [land, air, mists] = keepsOf(direct);
      MOON_IN.now = moonIn(direct, atm.over, STRIKE.light);
      u.uOver.value = atm.over;
      u.uVeil.value = atm.veil;
      const k = atm.over * open;
      const f = Math.max(0, flashOf(u.uFlash.value as number));
      const moon = lerp(1, land * (1 - OVERCAST.moon * atm.over), above);
      const mist = 1 - OVERCAST.sky * k;
      const light = worldUniforms.uLightColor.value as THREE.Vector3;
      if (moon < 1) take(light, moon, LIGHTNING.light * f);
      const struck = Math.min(1, (LIGHTNING.light * f) / Math.max(light.y, 1e-4)); // (a stroke of lightning throws its own shadows, from under any cloud)
      MOON_OUT.casts = lerp(direct / land, 1, struck);
      const sky = lerp(1, air * (1 - OVERCAST.ambient * atm.over), above);
      if (sky < 1) take(worldUniforms.uAmbient.value, sky, LIGHTNING.light * 0.5 * f);
      if (mists < 1) take(post.uniforms.uFogColor.value, lerp(1, mists, open), LIGHTNING.mist * f);
      if (k > 0) {
        for (const c of [u.uHorizon, u.uZenith, u.uFogColor]) (c.value as THREE.Vector3).multiplyScalar(mist); // the sky is darker, and so is what the land fades into
        for (const c of [u.uSkyMid, u.uSide]) dimmed(c?.value as THREE.Vector4 | undefined, mist);
        worldUniforms.uFogColor.value.multiplyScalar(mist);
        take(post.uniforms.uFogColor.value, mist, LIGHTNING.mist * f);
      }
      post.uniforms.uFogAir.value.z *= 1 - Math.min(1, OVERCAST.lobe * k + VEIL.mist * (1 - direct) * open); // the mist's pale lobe on the moon's side: a cloud before her dims it, and a roof of cloud puts it out
    },
  };
}
