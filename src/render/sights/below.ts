/** What shines under the water (2026-12-31; docs/HORIZON.md; shaders/seaBelow.ts draws it in the sea itself): the drowned city's lights, and one great thing going by. Render only. */

import { SEA_LIGHT, SEA_LIGHTS } from '../../data/seaSights';
import { SEA_BELOW } from '../shaders/seaBelow';
import { ease } from './courses';
import { dice, placed, turned, type Sight, type SightPlace } from './kit';

export const CITY = { whole: 62, radius: 92, ahead: 92 } as const;

export function createCityBelow(): Sight {
  const { uCity, uCityLight } = SEA_BELOW;
  return {
    ready: true,
    begin(p) {
      const [x, z] = placed(p, 0, CITY.ahead);
      uCity.value.set(x, z, CITY.radius, 0);
      uCityLight.value.set(...(SEA_LIGHTS[p.region] ?? SEA_LIGHT));
    },
    update(age) {
      uCity.value.w = 1.3 * ease(age / 11) * ease((CITY.whole - age) / 9) * (0.88 + 0.12 * Math.sin(age * 0.8));
      return age < CITY.whole;
    },
    end: () => void (uCity.value.w = 0),
  };
}

export const PASSER = { whole: 38, near: [15, 27], pace: 3.1, length: [26, 44], deep: 3.2 } as const;

/** Where its brow is `age` seconds after it began, how long it is and the way it goes. Pure. */
export function passerAt(p: SightPlace, age: number): { x: number; z: number; yaw: number; long: number } {
  const r = dice(p.seed + 0.53);
  for (let i = 0; i < 3; i++) r();
  const away = PASSER.near[0] + (PASSER.near[1] - PASSER.near[0]) * r();
  const long = PASSER.length[0] + (PASSER.length[1] - PASSER.length[0]) * r();
  const along = (age - PASSER.whole / 2) * PASSER.pace + long * 0.6;
  const bend = 5 * Math.sin(age * 0.11);
  const [x, z] = placed(p, p.side * along, away + bend + along * along * 0.0012);
  const heading = (p.side * Math.PI) / 2 - p.side * Math.atan2(5 * 0.11 * Math.cos(age * 0.11) + 0.0024 * along * PASSER.pace, PASSER.pace);
  return { x, z, yaw: turned(p, heading), long };
}

export function createPasser(): Sight {
  const { uGoing, uGoingBody, uGoingLight } = SEA_BELOW;
  let at: SightPlace | null = null;
  return {
    ready: true,
    course: (p) => [0.15, 0.35, 0.5, 0.65, 0.85].map((k) => passerAt(p, k * PASSER.whole)).map((s) => [s.x, s.z] as const),
    begin(p) {
      at = p;
      uGoingLight.value.set(...(SEA_LIGHTS[p.region] ?? SEA_LIGHT));
    },
    update(age) {
      if (!at) return false;
      const s = passerAt(at, age);
      uGoing.value.set(s.x, s.z, s.yaw, 1.7 * ease(age / 6) * ease((PASSER.whole - age) / 6));
      uGoingBody.value.set(s.long, s.long * 0.13, age, PASSER.deep);
      return age < PASSER.whole;
    },
    end: () => void (uGoing.value.w = 0),
  };
}
