import { describe, expect, it } from 'vitest';
import { ARENA, ARENA_PORTAL } from '../src/data/arena';
import { createGame } from '../src/systems/game';
import { createArenaWorld } from '../src/world/arena';

/** The arena a person looks at (`?arena`, `?spawn`, `?bestiary`, the picture tools) stands nothing before a creature (the author, 2026-12-20). */
describe('the bare arena', () => {
  const columns = (bare: boolean) => createArenaWorld(bare).colliders.filter((c) => c.kind === 'cylinder').length;
  const pieces = (bare: boolean) => [...createGame({ creature: 'father_dagon', bare }).ecs.c.piece.values()].map((p) => p.def.name);

  it('has no pillar and no column of the ring, and keeps its low walls and the Elder Sign', () => {
    expect(columns(true)).toBe(0);
    expect(columns(false)).toBe(ARENA.pillars.length + ARENA.colonnade.count);
    expect(createArenaWorld(true).colliders).toHaveLength(ARENA.walls.length + 1);
  });

  it('has no doorway to nowhere, and keeps what only a fractured mind sees', () => {
    expect(pieces(false)).toContain(ARENA_PORTAL);
    expect(pieces(true)).not.toContain(ARENA_PORTAL);
    expect(pieces(true)).toHaveLength(ARENA.hidden.length - 1);
  });
});
