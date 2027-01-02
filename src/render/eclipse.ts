/**
 * The dark that comes over the moon for a blow (2026-12-22, Phase 16d; data/blowAir.ts `BLOW_ECLIPSES`): as a Great One hauls its stars down
 * the moon goes out, her light leaves the ground and the sky's own colours sink; the stars stay, and the lantern. It holds until the last of
 * what was called down has fallen, and passes. Drawn after the weather (render/atm/sky.ts); every light and colour it takes from is set anew
 * each frame, so nothing is kept. Render only.
 */

import type * as THREE from 'three';
import { BLOW_ECLIPSES, type BlowEclipse } from '../data/blowAir';
import { isAbsent, type Game } from '../systems/components';
import { dimmed, slew } from './overcast';
import type { PostPass } from './postPass';
import { worldUniforms } from './worldMaterial';

export interface Eclipse {
  /** Each drawn frame, once the sky and its lights are set. */
  update(time: number): void;
}

/** The eclipse a caster is calling down now, who, and how far it has come: by its move's own frames, so that a slowed or a stepped fight keeps it where it belongs. */
function called(g: Game): { by: number; dark: BlowEclipse; come: number } | undefined {
  for (const [id, a] of g.ecs.c.actor) {
    const dark = a.move ? BLOW_ECLIPSES[a.move] : undefined;
    if (dark && a.frame >= dark.from && !isAbsent(g, id) && !g.ecs.c.dead.has(id)) return { by: id, dark, come: Math.min(1, (a.frame - dark.from) / (dark.in * 60)) };
  }
  return undefined;
}

export function createEclipse(g: Game, sky: THREE.Mesh, post: PostPass): Eclipse {
  const u = (sky.material as THREE.ShaderMaterial).uniforms;
  let [deep, last, by] = [0, -1, -1];
  let dark: BlowEclipse | undefined;
  /** Whether anything the caster called down is still to fall. */
  const waits = (): boolean => {
    for (const mk of g.ecs.c.mark.values()) if (mk.owner === by && mk.look) return true;
    return false;
  };
  return {
    update(time) {
      const dt = last < 0 ? 0 : Math.min(0.1, Math.max(0, time - last));
      last = time;
      const now = called(g);
      if (now) ({ by, dark } = now);
      if (!dark) return;
      deep = now ? Math.max(deep, now.come) : slew(deep, waits() ? 1 : 0, dt, dark.in, dark.out);
      if (deep === 0) {
        if (!now) dark = undefined;
        return;
      }
      const k = deep * deep * (3 - 2 * deep);
      const over = 1 - dark.sky * k;
      (u.uMoonColor.value as THREE.Vector3).multiplyScalar(1 - dark.moon * k);
      worldUniforms.uLightColor.value.multiplyScalar(1 - dark.light * k);
      worldUniforms.uAmbient.value.multiplyScalar(1 - dark.ambient * k);
      post.uniforms.uFogAir.value.z *= 1 - dark.moon * k; // (the mist's pale lobe on her side)
      for (const c of [u.uHorizon, u.uZenith, u.uFogColor, worldUniforms.uFogColor, post.uniforms.uFogColor]) (c.value as THREE.Vector3).multiplyScalar(over); // (the land fades into as dark a sky)
      for (const c of [u.uSkyMid, u.uSide]) dimmed(c?.value as THREE.Vector4 | undefined, over); // and what lies between them, and low along one side
    },
  };
}
