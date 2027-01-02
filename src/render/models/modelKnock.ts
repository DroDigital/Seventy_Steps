/**
 * What hangs loose from a body where a blow lands on it (docs/BOSS_MOTION.md, 2026-12-28): its hair, its cords, the end of a tail and the
 * skirts of its coat are knocked the way the blow drove. They swing back by themselves: a chain on its spring (modelPose.ts), a garment
 * as cloth (modelDrape.ts); all this gives them is a push. Pure numbers, no Three.js.
 */

import { FORCE, LOOSENED } from '../../data/motion/woundTuning';
import { forceOf, type Wound } from './life/hurt';
import { flung } from './life/throw';
import type { CreatureModel } from './modelFormat';
import { CHAIN_LENGTH, chainsOf, DOWN_LOOSE, type ChainState, type Placement } from './modelPose';

const MAN = 1.8;
const DEG = Math.PI / 180;

type Point = readonly [x: number, y: number, z: number];

/** The blow `w`, as the body has it, on what hangs from that body as it was last drawn, at `place`. */
export function knockLoose(model: CreatureModel, chains: ChainState, place: Placement, w: Wound): void {
  if (!chains.live || (!model.chains.length && !model.drapes.length)) return;
  const [sin, cos] = [Math.sin(place.yaw), Math.cos(place.yaw)];
  const worlds = ([x, y, z]: Point): Point => [x * cos + z * sin, y, z * cos - x * sin];
  const [ax, ay, az] = worlds(w.at);
  const at: Point = [place.x + ax * place.scale, place.y + ay * place.scale, place.z + az * place.scale];
  const way = worlds(w.way);
  const size = model.height * place.scale;
  const force = forceOf(w) * FORCE.throws[w.kind] * Math.min(1, MAN / size) ** LOOSENED.size;
  const felt = (p: Float32Array, o: number, reach: number): number => {
    const far = Math.hypot(p[o] - at[0], p[o + 1] - at[1], p[o + 2] - at[2]) / Math.max(LOOSENED.reach.least, reach * size);
    return far < 1 ? (1 - far * far) ** 2 : 0;
  };
  const push = (v: Float32Array, o: number, speed: number): void => {
    for (let c = 0; c < 3; c++) v[o + c] += way[c] * speed;
  };

  const set = chainsOf(model);
  const long = CHAIN_LENGTH * place.scale * set.longer;
  let k = 0;
  model.bones.forEach((_, bone) => {
    if (!set.bone[bone]) return;
    const o = 3 * k++; // (a chain's state goes by the order of the bones)
    const share = felt(chains.tip, o, LOOSENED.reach.chain);
    if (!share) return;
    const spec = model.chains[set.spec[bone]];
    const turns = Math.sqrt(spec.stiff * DOWN_LOOSE ** set.depth[bone]);
    push(chains.vel, o, Math.min(LOOSENED.most[0] * Math.sqrt(set.longer), force * share * LOOSENED.turns * DEG * long * flung(turns, spec.damp / (2 * Math.sqrt(spec.stiff)))));
  });

  let from = 0;
  for (const { columns, stiff, damp } of model.drapes) {
    const speed = force * LOOSENED.cloth * (size / MAN) * flung(Math.sqrt(stiff), damp / (2 * Math.sqrt(stiff)));
    for (let i = 0; i < columns.length * 2; i++) {
      const o = (from + i) * 3;
      const share = felt(chains.drape.p, o, LOOSENED.reach.cloth);
      if (share) push(chains.drape.v, o, Math.min(LOOSENED.most[1], speed * share));
    }
    from += columns.length * 2;
  }
}
