/**
 * All that needs the physics' WebAssembly, in one place, read only by the host (host.ts) and beside the scene: whoever draws what falls takes it
 * from there and imports none of it (but for its types), so that a machine that cannot run it still has the game.
 */

export { ColliderDesc } from '@dimforge/rapier3d';
export { createDoll } from './doll';
export { createFallen, looseBody } from './fallen';
export { rehearse } from './rehearse';
