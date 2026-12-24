/**
 * Ground pickups (2026-12-10: each rebuilt in its own file over `lootKit`, and given a life of its own by `lootPose`; docs/DECISIONS.md):
 * the Echo casket and a secret's shard casket (`lootCasket`), the box of cartridges and the lamp oil (`lootSupplies`), a keepsake's
 * reliquary (`lootKeepsake`), a Silver Vial on its pedestal (`lootVial`) and a weapon on its sawhorse (`lootArms`). What happens as one
 * is taken up is `lootTake`'s.
 */
export { cacheFigure, shardCacheFigure } from './lootCasket';
export { ammoFigure, oilFigure } from './lootSupplies';
export { keepsakeFigure } from './lootKeepsake';
export { vialFigure } from './lootVial';
export { armRackFigure } from './lootArms';
export { poseGroundPickup } from './lootPose';
