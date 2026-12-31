/** Which of today's surfaces stands for each of the kit's slots in the studio, until the photographed ones have come: a stand-in for `data/skins.ts`, whose place this does not take. */
import type * as THREE from 'three';
import type { Slot } from '../../src/render/chambers/kit/mesh';
import { PATTERN_SHIFT, type TextureKind } from '../../src/render/textures';
import { CLEAR_GLASS, createWorldMaterial, type WorldMaterialOptions } from '../../src/render/worldMaterial';

const COMMON: Record<Slot, TextureKind> = {
  wall: 'stone', trim: 'hewn', floor: 'slab', web: 'rubble', core: 'rubble', timber: 'wood', board: 'boards', plaster: 'plaster', iron: 'cloth', lead: 'cloth', glass: 'cloth', roof: 'shingle', brick: 'brick', rope: 'cloth', rock: 'rock',
};
const SKINS: Record<string, Partial<Record<Slot, TextureKind>>> = {
  abbey: {},
  clay: Object.fromEntries((['wall', 'trim', 'floor', 'web', 'core', 'timber', 'board', 'plaster', 'roof', 'brick', 'rope', 'rock'] as const).map((s) => [s, 'cloth'])), // form alone
  house: { wall: 'plaster', web: 'plaster', floor: 'boards', trim: 'hewn' },
  cellar: { wall: 'rubble', web: 'brick' },
  brick: { wall: 'brick', trim: 'hewn' },
  strange: { wall: 'basalt', trim: 'basalt', floor: 'octa', web: 'basalt' },
  onyx: { wall: 'onyx', trim: 'onyx', floor: 'onyx', web: 'onyx' },
};
const BOMBED: ReadonlySet<string> = new Set(['rock', 'mud']);
const made = new Map<string, THREE.ShaderMaterial>();

export function skinOf(skin: string, slot: Slot): THREE.ShaderMaterial {
  const key = `${skin}/${slot}`;
  let m = made.get(key);
  if (!m) {
    const texture = SKINS[skin]?.[slot] ?? COMMON[slot];
    const metal: Partial<WorldMaterialOptions> = slot === 'iron' || slot === 'lead' ? { finish: 'metal', neutralCloth: true } : skin === 'clay' ? { neutralCloth: true, gloss: [0, 1, 0] } : {};
    const o: WorldMaterialOptions = slot === 'glass'
      ? { ...CLEAR_GLASS, vertexColors: true }
      : { texture, seed: 8, vertexColors: true, vary: 0.7, bomb: BOMBED.has(texture), patternOffset: PATTERN_SHIFT[texture], vertexSnap: false, grime: [0.5, 0], ...metal };
    made.set(key, (m = createWorldMaterial(o)));
  }
  return m;
}
