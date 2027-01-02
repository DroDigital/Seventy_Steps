/**
 * The secrets' scenes (docs/POI_SCENES.md; src/world/scenes): each is built whole, of pieces that exist and can be drawn, holds every
 * place its row asks for, and leaves clear what is stood on: the posts of its guards, its chest, its flask and its keepsake.
 */

import { describe, expect, it } from 'vitest';
import { MODEL_INFO } from '../src/data/models/index';
import { MONUMENTS } from '../src/data/monuments';
import { POIS } from '../src/data/pois';
import { getRegion } from '../src/data/regions';
import { propPieces } from '../src/render/propShapes';
import type { XZ } from '../src/core/geom';
import type { Prop } from '../src/world/props';
import { makeSceneKit, type SceneKit } from '../src/world/sceneKit';
import { SCENES } from '../src/world/scenes/index';

const MAZE = { half: 3, cell: 5 }; // (a maze's scene is set by its passages: world/scenePlan.ts)

/** Each scene set on level ground, out of the world. */
const set = (id: string): SceneKit => {
  const def = POIS.find((d) => d.id === id)!;
  const kit = makeSceneKit({ x: 1000, z: 500, y: 0, front: { x: 0.6, z: 0.8 } }, { tint: getRegion(def.region)!.biome.tint }, id);
  if (def.maze) kit.cell = (i, j) => [(i - MAZE.half) * MAZE.cell, (j - MAZE.half) * MAZE.cell];
  SCENES[id]!(kit);
  return kit;
};
const ids = Object.keys(SCENES);
const defOf = (id: string) => POIS.find((d) => d.id === id)!;

/** Metres from a point to the side of what a piece stands on; under nought within it. */
const clearOf = (p: Prop, q: XZ): number => {
  const [dx, dz] = [q.x - p.x, q.z - p.z];
  if (p.set?.round) return Math.hypot(dx, dz) - Math.max(p.w, p.d);
  const [cs, sn] = [Math.cos(p.yaw), Math.sin(p.yaw)];
  return Math.hypot(Math.max(0, Math.abs(dx * cs - dz * sn) - p.w), Math.max(0, Math.abs(dx * sn + dz * cs) - p.d));
};

describe('the secrets\' scenes', () => {
  it('every secret that is no monument and no lore place has one, and each is of a secret there is', () => {
    const monuments = new Set(MONUMENTS.map((m) => m.id));
    expect(ids.filter((id) => !defOf(id))).toEqual([]);
    expect(ids.filter((id) => monuments.has(id))).toEqual([]);
    expect(ids.length).toBeGreaterThanOrEqual(80);
  });

  it('each is built of pieces that can be drawn, with a light among them', () => {
    const wrong: string[] = [];
    for (const id of ids) {
      let lights = 0;
      for (const p of set(id).props) {
        if (p.set && MODEL_INFO[p.set.id]) {
          if (p.set.lit) lights++;
          continue;
        }
        for (const piece of propPieces(p, [0.5, 0.5, 0.5])) {
          if (piece.light && piece.power !== 0) lights++;
          const at = piece.geo?.getAttribute('position').array;
          if (at?.some((v) => !Number.isFinite(v))) wrong.push(`${id}: ${p.set?.id ?? p.kind} has a point that is nowhere`);
        }
      }
      if (!lights) wrong.push(`${id}: no light`);
    }
    expect(wrong).toEqual([]);
  }, 60_000);

  it('each has a place for all that its row says is there', () => {
    const wrong: string[] = [];
    for (const id of ids) {
      const [def, kit] = [defOf(id), set(id)];
      if (def.fx && !kit.fxAt) wrong.push(`${id}: a phenomenon and no spot`);
      if (def.maze) continue; // (its passages hold its chest and its guards)
      if (def.hoard && !kit.chestAt) wrong.push(`${id}: a hoard and no chest`);
      if (def.flasks && !kit.flaskAt) wrong.push(`${id}: flasks and no place`);
      if (def.keep && !kit.keepAt) wrong.push(`${id}: a keepsake and no place`);
      if (def.vessel && !kit.vesselAt) wrong.push(`${id}: a lantern oil and no place`);
      if (def.foes && kit.posts.length < def.foes.n) wrong.push(`${id}: ${kit.posts.length} posts for ${def.foes.n}`);
    }
    expect(wrong).toEqual([]);
  });

  it('nothing solid stands where a guard is posted or a hand reaches, and no two guards stand in one place', () => {
    const wrong: string[] = [];
    for (const id of ids) {
      const kit = set(id);
      const spots: [string, XZ | null][] = [...kit.posts.map((q, i): [string, XZ] => [`post ${i}`, q]), ['chest', kit.chestAt], ['flask', kit.flaskAt], ['keepsake', kit.keepAt], ['vessel', kit.vesselAt]];
      for (const [name, q] of spots) for (const p of kit.props) {
        if (!q || p.set?.walk) continue;
        const d = clearOf(p, q);
        if (d < 0.55) wrong.push(`${id}: ${name} (${kit.frame(q.x, q.z).map((v) => v.toFixed(1))}) in ${p.set?.id ?? p.kind} by ${d.toFixed(2)}`);
      }
      kit.posts.forEach((q, i) => {
        const near = kit.posts.findIndex((r, j) => j > i && Math.hypot(q.x - r.x, q.z - r.z) < 1.65);
        if (near >= 0) wrong.push(`${id}: posts ${i} and ${near} together`);
        if (kit.chestAt && Math.hypot(q.x - kit.chestAt.x, q.z - kit.chestAt.z) < 1.6) wrong.push(`${id}: post ${i} on the chest`);
      });
    }
    expect(wrong).toEqual([]);
  });
});
