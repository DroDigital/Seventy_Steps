/**
 * What is to be seen of somebody in the investigator's care beside their bodies (2026-12-29; docs/IN_YOUR_CARE.md 3.2, 4.3; the bodies: careActs/): the harbour lamp that goes out in
 * the middle of Zadok Allen's night, and burns again when nobody has been there for a while; the bottle that stands on the planks for the rest of the journey, full to the
 * stopper, once he is lost; and the second shadow (careShadow.ts). Render only.
 */

import * as THREE from 'three';
import { careOf } from '../data/careFolk';
import { CARE_NIGHT, WHARF } from '../data/careNight';
import type { Game } from '../systems/components';
import { isLost } from '../systems/careKept';
import { spotAt } from '../systems/careWalk';
import { createCareHats } from './careActs/hats';
import { createCareShadow } from './careShadow';
import { errandForm } from './errandCurios';
import type { Figure } from './figures';
import { lootSkeleton, put } from './lootKit';
import { createSurveyorStand } from './surveyorStand';
import { LAMPS_OUT } from './worldLights';

const BOTTLE = { built: 45, size: 1.12, gleam: 0.16 } as const; // metres from him within which it is there; how much larger than life it stands, to be found; and what light of its own its liquor has
const LAMP = { reach: 2.4, relit: 60 } as const; // metres about the lamp at the pier's head that go dark; and how far off he is when somebody has seen to it

export interface CareViews {
  /** Before the world's lights are laid (render/worldLights.ts), and after whatever else puts lamps out (pharaohLights.ts). */
  update(alpha: number, time: number): void;
}

/** His bottle: a quart of the town's own, the cork not drawn. */
function bottle(): Figure {
  const f = lootSkeleton();
  for (const p of errandForm('zadok_bottle').parts) put(f, f.root, p.geo, p.matter === 'glass' ? 'glass' : p.matter === 'liquid' ? 'liquid' : 'cloth', p.matter === 'liquid' ? BOTTLE.gleam : 0.1);
  f.root.scale.setScalar(BOTTLE.size);
  return f;
}

export function createCareViews(scene: THREE.Scene, g: Game): CareViews {
  const shadow = createCareShadow(scene, g);
  const stand = createSurveyorStand(scene, g); // the surveyor's instrument, whether he is at it or not
  const hats = createCareHats(scene, g); // the cap one of the six has lost, until he has it on again
  let left: Figure | undefined;
  let out = false; // whether the lamp is out
  let outAt = 0;
  let was = 0;

  const far = (x: number, z: number): number => {
    const at = g.ecs.c.transform.get(g.player.id)?.pos;
    return at ? Math.hypot(at.x - x, at.z - z) : Infinity;
  };

  function lampStep(time: number): void {
    const { x, z } = WHARF.lamp;
    if (g.care?.dark && !out) [out, outAt] = [true, time];
    if (!out) return;
    if (!g.care?.dark && far(x, z) > LAMP.relit) {
      out = false;
      return;
    }
    const k = Math.min(1, Math.max(0, (time - outAt) / CARE_NIGHT.lampOut));
    const catches = 0.65 + 0.35 * Math.sin(time * 41) * Math.sin(time * 17.3); // it sinks, catches once more, and is out
    const flame = k >= 1 ? 0 : Math.max(0, 1 - k * 1.35 + 0.55 * Math.exp(-(((k - 0.62) / 0.09) ** 2))) * catches;
    Object.assign(LAMPS_OUT, { x, z, reach: LAMP.reach, left: Math.min(0.999, flame) });
  }

  function bottleStep(): void {
    const spot = careOf('zadok')?.lost.at;
    const at = spot && isLost(g, 'zadok') ? spotAt(spot) : undefined;
    const near = !!at && far(at.x, at.z) < BOTTLE.built;
    if (near && !left) {
      left = bottle();
      left.root.position.set(at.x, g.world.ground(at.x, at.z), at.z);
      left.root.rotation.y = -Math.PI / 2 + 0.35; // its label to the land
      scene.add(left.root);
    } else if (!near && left) {
      scene.remove(left.root);
      left = undefined;
    }
  }

  return {
    update(alpha, time) {
      stand.update();
      if (__DEMO__) { // (the demo has no wharf)
        shadow.update(alpha, time);
        return;
      }
      if (time < was) out = false;
      was = time;
      lampStep(time);
      bottleStep();
      hats.update(alpha);
      shadow.update(alpha, time);
    },
  };
}
