/**
 * Where a grab's hands are, frame by frame, read off the model that makes it: what tools/grip_paths.mjs writes to data/gripPaths.ts, and tests/grapple.test.ts holds that file to.
 * Pure: no Three.js.
 */

import { GRIPS } from '../../data/grips';
import { GRIP_STEP, type GripPaths } from '../../data/gripPath';
import { assetsOf } from '../../data/modelAssets';
import { ENTITIES } from '../../data/registry';
import type { EntityDef } from '../../data/schema';
import { attacksOf, resolveCreature, toCombatant } from '../../systems/creatures';
import { parseModel, type CreatureModel } from './modelFormat';
import { clipFrame } from './modelPlayer';
import { boneMatrices, createPose, createScratch, pointOn, sampleClip } from './modelPose';

const VARIANTS = [undefined, 'eldritch', 'boss'] as const;
const round = (n: number): number => Math.round(n * 100) / 100 + 0; // (+ 0: no minus nought)

/** Every grab of every creature, in each of its bodies that has the clip. `missing`: grabs whose body lacks a point named, or that no body makes. */
export function bakeGripPaths(read: (asset: string) => ArrayBuffer | undefined): { paths: GripPaths; missing: string[] } {
  const paths: Record<string, { height: number; moves: Record<string, number[]> }> = {};
  const missing: string[] = [];
  const models = new Map<string, CreatureModel | undefined>();
  const made = new Set<string>();
  for (const base of ENTITIES) {
    for (const v of VARIANTS) {
      const def: EntityDef | undefined = v ? resolveCreature(base.id, v) : base;
      if (!def?.model) continue;
      const grabs = attacksOf(def).filter((id) => GRIPS[id]);
      if (!grabs.length) continue;
      const moves = toCombatant(def).moves;
      for (const asset of new Set([def.model.asset, ...assetsOf(def)])) {
        if (!models.has(asset)) {
          const bytes = read(asset);
          models.set(asset, bytes && parseModel(bytes));
        }
        const model = models.get(asset);
        if (!model) continue;
        for (const id of grabs) {
          if (paths[asset]?.moves[id]) continue;
          const got = pathOf(model, id, moves[id].frames, moves[id].hit!.window);
          if (typeof got === 'string') missing.push(got);
          else if (got) {
            (paths[asset] ??= { height: round(model.height), moves: {} }).moves[id] = got;
            made.add(id);
          }
        }
      }
    }
  }
  for (const id of Object.keys(GRIPS)) if (!made.has(id) && !missing.some((m) => m.startsWith(`${id} `))) missing.push(`${id} (no body makes it)`);
  return { paths: Object.fromEntries(Object.entries(paths).sort(([a], [b]) => a.localeCompare(b))), missing };
}

function pathOf(model: CreatureModel, id: string, frames: number, window: readonly [number, number]): number[] | string | undefined {
  const clip = model.clips.get(id) ?? model.clips.get(model.borrows[id] ?? '');
  if (!clip) return undefined;
  const { hands, worry, chained } = GRIPS[id];
  const points = hands.map((h) => model.anchors.find((a) => a.name === h));
  const lack = hands.filter((_, i) => !points[i]);
  if (lack.length) return `${id} of ${model.id}: ${lack.join(' ')}`;
  const n = model.bones.length;
  const [pose, scratch, mats, at] = [createPose(n), createScratch(n), new Float32Array(n * 12), { x: 0, y: 0, z: 0 }];
  const out: number[] = [];
  for (let f = chained ? 0 : window[0]; f < worry[1] + GRIP_STEP; f += GRIP_STEP) {
    sampleClip(clip, clipFrame(clip, Math.min(f, frames), frames, window), pose);
    boneMatrices(model, pose, { x: 0, y: 0, z: 0, yaw: 0, scale: 1 }, scratch, mats, 0);
    let [x, y, z] = [0, 0, 0];
    for (const p of points) {
      pointOn(mats, 0, p!.bone, p!.at, at);
      [x, y, z] = [x + at.x / points.length, y + at.y / points.length, z + at.z / points.length];
    }
    out.push(round(x), round(y), round(z));
  }
  return out;
}

/** The file's text. */
export function writeGripPaths(paths: GripPaths): string {
  const rows = Object.entries(paths).map(([asset, { height, moves }]) => `  ${asset}: {\n    height: ${height},\n    moves: {\n${Object.entries(moves).map(([id, at]) => `      ${id}: [${at.join(', ')}],`).join('\n')}\n    },\n  },`);
  return `/** Where the hands of every grab are while it has him, by the grabber's model: written by tools/grip_paths.mjs, never by hand (data/gripPath.ts says how it is read). */\n\nimport type { GripPaths } from './gripPath';\n\nexport const GRIP_PATHS: GripPaths = {\n${rows.join('\n')}\n};\n`;
}
