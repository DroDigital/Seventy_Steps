/**
 * The great lights of the place a boss is fought in, about the investigator (2026-12-25; data/keyLights.ts says what they are, and why):
 * handed to the world's lights (worldLights.ts) before every other, so that they keep the first of the shader's lamps for as long as he
 * is there, and shown as he comes to the door. They have no flame, no halo and no sound, and a mind takes no comfort of them. Render only.
 */

import type { V3, XZ } from '../core/geom';
import { KEY, STAGE_LIGHTS, type KeyLight } from '../data/keyLights';
import { LANTERN, type Vec3 } from '../data/tuning';
import { bossStages, stageAbout, type BossStage } from '../world/bossStages';
import { kitOfRoom, roomAt } from '../world/dungeonKit';
import { hexToRgb, luma } from './palette';
import type { LightSpot, Lit } from './worldLights';

/** What a light spot is besides, that is a stage's great light. */
export interface KeySpot {
  readonly colour: Vec3; // its own, at its whole strength
  readonly reach: number;
  readonly spared: number; // the share of the lantern's falloff it is spared (shaders/common.ts lampDecay)
  readonly waver: number;
  /** The shadows it throws: the way its map looks, and how far. */
  readonly casts?: { readonly aim: V3; readonly far: number };
}

/** Metres over its floor and under it a stage is lit within: what stands on the land over a hall is not in it. */
const [OVER, UNDER] = [22, 8];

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
  if (dungeon && room && kitOfRoom(dungeon, room).roof !== 'open' && !roomAt(dungeon, p.x, p.z)) return 0;
  return stageShare(stage.kind, stage.gap(p));
}

function spotOf(stage: BossStage, k: KeyLight): LightSpot {
  const at = stage.at(...k.at);
  const [r, g, b] = hexToRgb(k.tone);
  const soft = k.soft ?? KEY.soft;
  const under = Math.max(0, 1 - (k.at[2] / k.reach) ** 4) ** 2 / (1 + LANTERN.decay * soft * k.at[2] ** 2); // the share of it the floor right under it has (shaders/common.ts lampLight)
  const power = Math.min(k.power * KEY.gain * (stage.kind === 'court' ? KEY.open : 1), KEY.pool[stage.kind] / under);
  const mid = stage.at(0, 0, 0.5);
  const aim = { x: mid.x - at.x, y: mid.y - at.y, z: mid.z - at.z };
  const long = Math.hypot(aim.x, aim.y, aim.z) || 1;
  return {
    ...at, kind: 'lamp', slight: true, mendsSanity: false,
    key: {
      colour: [r * power, g * power, b * power],
      reach: k.reach,
      spared: 1 - soft,
      waver: k.waver ?? 0,
      casts: k.casts && { aim: { x: aim.x / long, y: aim.y / long, z: aim.z / long }, far: long + stage.reach * 1.2 },
    },
  };
}

/** The light within a great hall's door: what is thrown back there of the one over its fight, half as deep a colour. */
function porchOf(stage: BossStage, keys: readonly KeyLight[]): KeyLight[] {
  const main = keys.find((k) => k.casts);
  if (!main || stage.kind !== 'hall' || stage.reach < 20) return [];
  const rgb = hexToRgb(main.tone);
  const grey = luma(rgb);
  const [r, g, b] = rgb.map((c) => Math.round(255 * (c + grey) / 2).toString(16).padStart(2, '0'));
  return [{ ...KEY.porch, tone: `#${r}${g}${b}` }];
}

const made = new Map<BossStage, readonly LightSpot[]>();

/** A stage's great lights, as the world's lights take them. */
export function stageKeys(stage: BossStage): readonly LightSpot[] {
  let spots = made.get(stage);
  if (!spots) {
    const keys = STAGE_LIGHTS[stage.boss]?.keys ?? [];
    made.set(stage, (spots = [...keys, ...porchOf(stage, keys)].map((k) => spotOf(stage, k))));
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

/** Every stage that has lights of its own (the tests and the tools). */
export const litStages = (): readonly BossStage[] => bossStages().filter((s) => STAGE_LIGHTS[s.boss]);
