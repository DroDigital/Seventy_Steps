/**
 * No two surfaces of a dungeon in one plane (2026-12-22, reported: the frame of a secret door flickered, and the floor under the library's
 * bookcases). Every face of every dungeon as it is drawn, its furniture, doors and hidden doorways with it (planeAudit.ts), against every
 * other that shares its plane, where an eye in the dungeon sees it.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { loadModels } from '../src/render/modelKit';
import { worldLayout } from '../src/world/placements';
import { dungeonFights } from './planeAudit';

const only = process.env.DUNGEON?.split(',');
/** Square metres of one pair of looks, seen in one room, that are let be: a strip two fingers wide and a foot long. */
const SEEN = 0.02;

describe('no two surfaces fight for one plane in a dungeon', () => {
  beforeAll(async () => void (await loadModels()));
  it.each(worldLayout().dungeons.filter((d) => !only || only.includes(d.layout.def.id)).map((d) => [d.layout.def.id, d] as const))('%s', (_, d) => {
    expect(dungeonFights(d).filter((f) => f.area >= SEEN).map((f) => `${f.key} ${f.area.toFixed(2)} m² (${f.seen}) at ${f.at}`)).toEqual([]);
  }, 60_000);
});
