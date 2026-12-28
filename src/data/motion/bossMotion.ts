/**
 * Every great adversary's motion, by the name of its model (docs/BOSS_MOTION.md): what the life laid over its clips (render/models/life)
 * reads. A body with no entry has none, and plays its clips as they are.
 */

import { BEAST_MOTION } from './beastMotion';
import { MEN_MOTION } from './menMotion';
import type { Motion } from './motionTypes';
import { STRANGE_MOTION } from './strangeMotion';

export const motionOf = (model: string): Motion | undefined => MEN_MOTION[model] ?? BEAST_MOTION[model] ?? STRANGE_MOTION[model];
