/**
 * The night turning, seen (round 26; systems/clock.ts): the moon moves across the sky through the night,
 * climbing to its height and lowering again, and the light it casts on the world swings with it; and in
 * the last hour the sky greys, the haze and the mist lift, the nearest thing to a dawn the dream has, and
 * at the turn it is night again. The moon's light and the mist are reset each frame (lantern.ts,
 * volumetricFog.ts), so this only adds to them after. Render only.
 */

import * as THREE from 'three';
import { MOON_KEY } from '../data/moonlight';
import { CLOCK, DUNGEON_LIGHT, MATERIAL } from '../data/tuning';
import { moonShare, type OpenPlace } from '../world/gloom';
import { darkOf, dawnOf, moonHigh, phaseOf } from '../systems/clock';
import type { Game } from '../systems/components';
import type { PostPass } from './postPass';
import { CLAIM_NOW } from './claimLook';
import { claimWay } from './claimSky';
import { night as realm } from './realmLook';
import { worldUniforms } from './worldMaterial';

const toward = (az: number, el: number, out: THREE.Vector3): THREE.Vector3 => out.set(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az));

/** The direction of the moon's light at `phase` of the night: swung across nearly two radians, low at each end and never high (2026-12-31: MOON_KEY.height; it stood twice as high). `low` 0: from over one's head, where no moon is seen (MOON_KEY.aloft). */
export function moonDir(phase: number, out = new THREE.Vector3(), low = 1): THREE.Vector3 {
  const height = THREE.MathUtils.lerp(THREE.MathUtils.lerp(...MOON_KEY.aloft, moonHigh(phase)), THREE.MathUtils.lerp(...MOON_KEY.height, moonHigh(phase)), low);
  return toward(THREE.MathUtils.lerp(...MOON_KEY.course, phase), THREE.MathUtils.degToRad(height), out);
}

export interface NightFx {
  /** `enclosed`: under a dungeon's roof, where the moon's course and the last hour's grey do not reach (DUNGEON_LIGHT); `gloom`: how dark that room is kept, 0..1 (world/gloom.ts), which dims the moon that reaches it; `place`: what a place open to the sky is (world/gloom.ts `openPlace`): a ruin's stone throws back less than the snow about it, and under the sea the light comes from above. */
  update(time: number, enclosed?: boolean, gloom?: number, place?: OpenPlace): void;
}

export function createNightFx(g: Game, sky: THREE.Mesh, post: PostPass): NightFx {
  const mat = sky.material as THREE.ShaderMaterial;
  const dir = new THREE.Vector3();
  const still = toward(MOON_KEY.room.azimuth, MOON_KEY.room.height, new THREE.Vector3()); // the slant a roofed room keeps all night
  const night = darkOf(CLOCK.start); // and the darkness it keeps (it is the deep of the night: 1)
  let inside = 0; // how far the room's light has taken over from the sky's (0..1)
  let shade = 0; // and the gloom of the room, eased as the light is
  let low = -1; // how far the land's low moon is what lights it: none of it where the sky has no moon
  let bare = -1; // and how much of its light what lies on the ground throws back, the land's snow or a ruin's stone
  let last = -1;
  return {
    update(time, enclosed = false, gloom = 0, place = 'land') {
      if (!g.overworld) return; // the arena's night stays as it is
      const dt = last < 0 ? 1 : Math.min(0.1, Math.max(0, time - last));
      last = time;
      inside += ((enclosed ? 1 : 0) - inside) * Math.min(1, dt * DUNGEON_LIGHT.ease);
      shade += ((enclosed ? gloom : 0) - shade) * Math.min(1, dt * DUNGEON_LIGHT.ease);
      const moon = place === 'sea' ? 0 : Math.min(1, ((mat.uniforms.uMoon?.value as number | undefined) ?? 1) * 50); // (its disc in the sky, radians: 0 for none, 0.034 as a rule)
      low = low < 0 ? moon : low + (moon - low) * Math.min(1, dt * DUNGEON_LIGHT.ease);
      const thrown = place === 'ruin' ? Math.min(realm.fill, MOON_KEY.ruin) : realm.fill;
      bare = bare < 0 ? thrown : bare + (thrown - bare) * Math.min(1, dt * DUNGEON_LIGHT.ease);
      realm.thrown = bare; // (the mist asks it too: render/moonShafts.ts)
      const gain = THREE.MathUtils.lerp(1, MOON_KEY.gain * (1 - MOON_KEY.traded * (realm.fill - 1)), low);
      const phase = phaseOf(time);
      moonDir(phase, dir, low).lerp(still, inside).normalize();
      (mat.uniforms.uMoonDir.value as THREE.Vector3).copy(dir);
      const claim = CLAIM_NOW.state; // (2027-01-02) while the thing in the night sky is there the land's light comes round to it, low over the ground, and every shadow turns with that; the moon stands where it stood
      if (claim && claim.turns > 0) {
        const [azimuth, height] = [Math.atan2(dir.x, dir.z), Math.asin(dir.y)];
        claimWay(THREE.MathUtils.lerp(azimuth, claim.bearing, claim.turns), THREE.MathUtils.lerp(height, claim.elevation, claim.turns), dir);
      }
      post.uniforms.uMoonDir?.value.copy(dir); // round 80: the mist's own bright quarter follows the moon across the sky (it stood where the night began; optional: the test's post pass has only a colour)
      worldUniforms.uLightDir.value.copy(dir);
      worldUniforms.uLightColor.value.multiplyScalar(THREE.MathUtils.lerp(gain, moonShare(shade, night), inside)); // (reset each frame: realityFx.ts)
      if (claim) worldUniforms.uLightColor.value.multiplyScalar(THREE.MathUtils.lerp(claim.lights, 1, inside));
      worldUniforms.uMoonRound.value = 1 / THREE.MathUtils.lerp(gain, 1, inside);
      worldUniforms.uSheen.value.z = worldUniforms.uMoonRound.value; // (where the world's fragment shader has it)
      worldUniforms.uFill.value.x = THREE.MathUtils.lerp(MATERIAL.fill[0], MOON_KEY.fill * bare, low) * (1 - inside); // 2026-12-12: the moon's fill is the open sky's: a roofed room keeps its dark (shaders/material.ts)
      const dawn = dawnOf(phase) * (1 - inside); // the grey of the last hour is the sky's: it is not seen under a roof
      if (dawn <= 0.001) return;
      worldUniforms.uAmbient.value.addScalar(0.05 * dawn);
      worldUniforms.uLightColor.value.multiplyScalar(1 + 0.4 * dawn);
      (mat.uniforms.uHorizon.value as THREE.Vector3).addScalar(0.07 * dawn); // the sky's haze lifts (sky.ts sets these anew each frame; it was once uHazeColor, which the realms' skies no longer have, and the last hour crashed the game)
      (mat.uniforms.uZenith.value as THREE.Vector3).addScalar(0.035 * dawn);
      post.uniforms.uFogColor.value.addScalar(0.035 * dawn);
    },
  };
}
