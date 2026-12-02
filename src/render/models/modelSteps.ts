/**
 * The foot contacts a model's clips mark (docs/CREATURE_MODELS.md §8: "foot contacts (footfalls, prints, dust)"), handed from the
 * models' views to what lays a creature's prints (render/creatureTracks.ts): a body drawn as its model leaves a print where each
 * hand, hoof or foot truly comes down, on the frame its clip says, and none by the distance it has covered.
 */

import type { Entity } from '../../core/ecs';

export interface ModelStep { id: Entity; x: number; z: number; yaw: number; radius: number }

export const MODEL_STEPS = {
  own: new Set<Entity>(), // the bodies whose prints are their clips' to lay
  queue: [] as ModelStep[], // the contacts since the prints were last laid
};
