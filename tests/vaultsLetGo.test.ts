import { expect, it, vi } from 'vitest';
import { dungeonJob } from '../src/render/siteMeshes';
import { roofed } from '../src/render/vaults/vaultView';
import { worldLayout } from '../src/world/placements';

vi.mock('../src/render/vaults/vaultView', () => ({ roofed: vi.fn() }));

// 2026-12-25, the review: a dungeon left while it was being built had its hall's roof on vaultView's list for good, for what takes it off is its meshes' leaving a scene they had never come to.
it("a hall's roof is listed in the step its dungeon's meshes are handed over, and not by a job that may be stopped", () => {
  const d = worldLayout().dungeons.find((x) => x.layout.def.id === 'old_man_house')!;
  let handed = 0;
  const job = dungeonJob(d, (meshes) => void (handed = meshes.length));
  let steps = 0;
  while (!job.next().done) {
    steps++;
    expect(vi.mocked(roofed).mock.calls.length, `step ${steps}`).toBe(0);
  }
  expect(steps).toBeGreaterThan(20);
  expect(handed).toBeGreaterThan(0);
  expect(vi.mocked(roofed)).toHaveBeenCalledTimes(1);
}, 30_000);
