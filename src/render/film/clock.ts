/** The longcase clock of the reading room (2026-12-26: a real one, scanned; propModel.ts): 2.19 m high, facing +z, its dial 1.73 m over the floor, and its hands where the hour has them. Render only. */

import { partOf, prop } from './propModel';
import { casts, type Kit } from './setKit';
import type * as THREE from 'three';

/** Where the hands of the scanned one stood, radians on from twelve. */
const [HOUR, MINUTE] = [-47.3, -137.3].map((d) => (d * Math.PI) / 180);

export interface Clock {
  root: THREE.Group;
  /** Its hands at an hour (11.07 is four minutes past eleven). */
  at(hour: number): void;
}

export function longcase(kit: Kit): Clock {
  const root = casts(prop('clock'));
  kit.root.add(root);
  const [hours, minutes] = [partOf(root, 'hour'), partOf(root, 'minute')];
  return {
    root,
    at(hour) {
      hours.rotation.z = HOUR - (hour / 12) * Math.PI * 2;
      minutes.rotation.z = MINUTE - hour * Math.PI * 2;
    },
  };
}
