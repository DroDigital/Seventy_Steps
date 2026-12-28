/**
 * What kind of a blow it is that strikes at nothing of itself, and when it goes off (docs/BOSS_MOTION.md): read off the simulation's own
 * definition of it (data/moves.ts), so that the body goes with what the blow does, and no clip has to say it. A blow that lands of
 * itself is none of these: its clip marks where it strikes.
 */

import type { MoveDef } from '../moves';
import type { CastKind } from './motionTypes';

export interface Cast {
  kind: CastKind;
  from: number; // the frame of the move it goes off at...
  to: number; // ...and the one it is done by
  way: 1 | -1 | 0; // of a ray swept round: to its left (1), or to its right
  leads?: string; // and the blow it runs straight into as it ends
}

const cast = (kind: CastKind, [from, to]: readonly [number, number], way: Cast['way'] = 0): Cast => ({ kind, from, to, way });

function read(def: MoveDef): Cast | null {
  if (def.hit) return null;
  const { effect } = def;
  if (effect?.kind === 'gaze') return cast('stare', effect.window);
  if (def.sanity) return cast('cry', def.sanity.window);
  if (def.pull) return cast('draw', def.pull.window);
  if (def.barrage) return cast('storm', def.barrage.window);
  if (def.sweep) return cast('ray', def.sweep.window, def.sweep.arc[1] > def.sweep.arc[0] ? -1 : 1); // (an arc's degrees go to its right)
  if (effect?.kind === 'teleport') return cast('pass', effect.window);
  const thrown = def.volley ?? def.shot;
  if (thrown) return cast('throw', [thrown.frame, thrown.frame]);
  if (def.wave) return cast('stamp', [def.wave.frame, def.wave.frame]);
  const called = def.marks ?? def.cloud ?? def.pool;
  if (called) return cast('call', [called.frame, called.frame]);
  return effect ? cast('call', effect.window) : null;
}

const known = new WeakMap<MoveDef, Cast | null>();

/** What `def` is as a cast; null: it is none. */
export function castOf(def: MoveDef): Cast | null {
  let is = known.get(def);
  if (is === undefined) {
    is = read(def);
    if (is && def.then) is.leads = def.then;
    known.set(def, is);
  }
  return is;
}
