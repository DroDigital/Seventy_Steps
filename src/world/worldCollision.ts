/**
 * The open world's collision (spec §3D): feet on the world ground, colliders looked up by chunk
 * (props, sites, dungeon walls), and the edge of the land: no walking into the sea or the abyss.
 * 2026-12-22: the land goes on past its border to a brink or a beach (world/coast.ts), and so do the bodies on it: what
 * keeps them is where their feet may stand, not the border's line, or a foe would stop dead on open grass.
 * Pure: no Three.js.
 */

import { chunkContent } from './chunks';
import { pushOutOfRect, type Collider, type CollisionWorld } from './colliders';
import { deckAt, deckBeside } from './harbours';
import { ground, standable } from './terrain';
import { TIERS } from './tiers';
import { chunkOf, chunkRect, nearestLand, regionAt, walkableChunk } from './worldMap';

const CLEAR = 0.6; // metres a body keeps from a brink and from the water, or its own radius if that is less
const BACK = 0.2; // metres at a time it is brought back toward the land by

export function createWorldCollision(): CollisionWorld {
  return {
    colliders: [],
    off: new Set(),
    ground,
    tiers: TIERS,
    near(x0, z0, x1, z1) {
      const [cx0, cz0, cx1, cz1] = [chunkOf(x0), chunkOf(z0), chunkOf(x1), chunkOf(z1)];
      if (cx0 === cx1 && cz0 === cz1) return chunkContent(cx0, cz0).colliders;
      const out: Collider[] = [];
      for (let cx = cx0; cx <= cx1; cx++) for (let cz = cz0; cz <= cz1; cz++) out.push(...chunkContent(cx, cz).colliders);
      return out;
    },
    contain(pos, r) {
      if (regionAt(pos.x, pos.z)) return;
      const deck = deckAt(pos.x, pos.z) !== null || !standable(pos.x, pos.z) ? deckBeside(pos.x, pos.z, CLEAR, Math.min(r, CLEAR)) : null;
      if (deck) { // on a pier, or a step off one: back to its boards (2026-12-23)
        [pos.x, pos.z] = [deck.x, deck.z];
        return;
      }
      const land = nearestLand(pos.x, pos.z);
      if (land) { // on the coast: to the last of the ground between it and the land that a body can stand on
        const [ox, oz] = [(pos.x - land.x) / land.off, (pos.z - land.z) / land.off];
        const clear = Math.min(r, CLEAR);
        for (let d = land.off; d > 0; d -= BACK) {
          const [x, z] = [land.x + ox * d, land.z + oz * d];
          if (!standable(x, z) || !standable(x + ox * clear, z + oz * clear)) continue;
          if (d < land.off) [pos.x, pos.z] = [x, z];
          return;
        }
        [pos.x, pos.z] = [land.x - ox * 0.01, land.z - oz * 0.01];
        return;
      }
      const [cx, cz] = [chunkOf(pos.x), chunkOf(pos.z)];
      for (let dx = -1; dx <= 1; dx++) {
        for (let dz = -1; dz <= 1; dz++) {
          if (walkableChunk(cx + dx, cz + dz)) continue;
          const c = chunkRect(cx + dx, cz + dz);
          pushOutOfRect(pos, r, c.x0, c.z0, c.x1, c.z1);
        }
      }
    },
  };
}
