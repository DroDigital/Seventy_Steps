/**
 * The great lights of the place a boss is fought in, about the investigator (2026-12-25; data/keyLights.ts says what they are, and why):
 * handed to the world's lights (worldLights.ts) before every other, so that they keep the first of the shader's lamps for as long as he
 * is there, and shown as he comes to the door. They have no flame, no halo and no sound, and a mind takes no comfort of them. Render only.
 */

import type { V3, XZ } from '../core/geom';
import { KEY, STAGE_LIGHTS, type KeyLight } from '../data/keyLights';
import { LANTERN, type Vec3 } from '../data/tuning';
import { bossStages, stageAbout, type BossStage } from '../world/bossStages';
import { kitOfRoom } from '../world/dungeonKit';
import { dungeonRoomAt } from '../world/terrain';
import { hexToRgb } from './palette';
import type { LightSpot, Lit } from './worldLights';

/** What a light spot is besides, that is a stage's great light. */
export interface KeySpot {
  readonly colour: Vec3; // its own, at its whole strength
  readonly reach: number;
  readonly spared: number; // the share of the lantern's falloff it is spared (shaders/common.ts lampDecay)
  readonly way: V3; // the way its beam points, a unit vector, never up...
  readonly edge: number; // ...and the cosine at the beam's edge (0: it is a fire, and shines all round)
  readonly waver: number;
}

/** Metres over its floor and under it a stage is lit within: what stands on the land over a hall is not in it. */
const [OVER, UNDER] = [22, 8];

/** How much of a lamp's light goes by the way a face of the world is turned to it (shaders/world.ts, at its lampLightGloss). */
const TURNED = 0.92;

const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));
const smooth = (v: number): number => v * v * (3 - 2 * v);

/** How much of a stage's light shows at `gap` metres from its walls (negative within), 0..1. */
export function stageShare(kind: BossStage['kind'], gap: number): number {
  const [none, whole] = kind === 'hall' ? KEY.door : KEY.court;
  return smooth(clamp01((none - gap) / (none - whole)));
}

/** How much of a stage's light shows at a point: of a hall under a roof none but within its dungeon, for its walls keep it in (2026-12-25: it lit the street before a shut house). */
export function stageLit(stage: BossStage, p: XZ): number {
  const { dungeon, room } = stage;
  if (dungeon && room && kitOfRoom(dungeon, room).roof !== 'open' && dungeonRoomAt(p.x, p.z, p.y)?.layout !== dungeon) return 0;
  return stageShare(stage.kind, stage.gap(p));
}

/** What share of the light at `source` falls at `p`, in a beam as the shader's slot holds it (shaders/windowLight.ts `beamAt`, the same sum): `beam`'s x and y the way it points along the ground, its z the cosine at its edge. */
export function beamShare(p: V3, source: V3, beam: V3): number {
  const [x, y, z] = [p.x - source.x, p.y - source.y, p.z - source.z];
  const down = -Math.sqrt(Math.max(0, 1 - beam.x * beam.x - beam.y * beam.y));
  const c = (x * beam.x + y * down + z * beam.y) / (Math.hypot(x, y, z) || 1);
  const { spill, edge } = KEY.beam;
  return spill + (1 - spill) * smooth(clamp01((c - beam.z) / ((1 - beam.z) * edge)));
}

/** Of a light's strength at its source, what a floor `drop` metres under it and `off` to the side of it takes (shaders/common.ts lampLight, for a face turned up). */
function laid(drop: number, off: number, reach: number, soft: number): number {
  const d = Math.hypot(drop, off);
  return Math.max(0, 1 - (d / reach) ** 4) ** 2 / (1 + LANTERN.decay * soft * d * d) * (1 - TURNED + TURNED * (drop / (d || 1)));
}

function spotOf(stage: BossStage, k: KeyLight): LightSpot {
  const at = stage.at(...k.at);
  const there = stage.at(...(k.to ?? [k.at[0], k.at[1], 0]));
  const [dx, dy, dz] = [there.x - at.x, there.y - at.y, there.z - at.z];
  const run = Math.hypot(dx, dy, dz);
  const [r, g, b] = hexToRgb(k.tone);
  const soft = k.soft ?? (k.to ? KEY.beam.soft : KEY.fire.soft);
  const power = k.lays / laid(-dy, Math.hypot(dx, dz), k.reach, soft);
  return {
    ...at, kind: 'lamp', slight: true, mendsSanity: false,
    key: {
      colour: [r * power, g * power, b * power],
      reach: k.reach,
      spared: 1 - soft,
      way: { x: dx / run, y: dy / run, z: dz / run },
      edge: k.to ? run / Math.hypot(run, k.ends ?? KEY.beam.ends) : 0,
      waver: k.waver ?? 0,
    },
  };
}

const made = new Map<BossStage, readonly LightSpot[]>();

/** A stage's great lights, as the world's lights take them. */
export function stageKeys(stage: BossStage): readonly LightSpot[] {
  let spots = made.get(stage);
  if (!spots) {
    const keys = STAGE_LIGHTS[stage.boss]?.keys ?? [];
    made.set(stage, (spots = keys.map((k) => spotOf(stage, k))));
  }
  return spots;
}

/** Those that light the world about `at`, each with its share. */
export function keysAbout(at: V3): Lit[] {
  const stage = stageAbout(at, Math.max(KEY.door[0], KEY.court[0]));
  if (!stage || at.y > stage.mid.y + OVER || at.y < stage.mid.y - UNDER) return [];
  const v = stageLit(stage, at);
  return v <= 0.02 ? [] : stageKeys(stage).map((s) => ({ s, d: Math.hypot(s.x - at.x, s.y - at.y, s.z - at.z), v }));
}

/** How much of an open court's own light there is about a point: none under a roof, on the land or in a town. */
export function courtLit(at: V3): number {
  const stage = stageAbout(at, KEY.court[0]);
  return stage?.kind === 'court' && STAGE_LIGHTS[stage.boss] ? stageLit(stage, at) : 0;
}

/** Every stage that has lights of its own (the tests and the tools). */
export const litStages = (): readonly BossStage[] => bossStages().filter((s) => STAGE_LIGHTS[s.boss]);
