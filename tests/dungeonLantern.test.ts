import { Scene, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { STAGE_LIGHTS } from '../src/data/keyLights';
import { KITS } from '../src/data/kits';
import { LAMP_SHADOWS, LANTERN } from '../src/data/tuning';
import { createDungeonLantern } from '../src/render/dungeonLantern';
import { keysAbout } from '../src/render/keyLights';
import { libraryLamps } from '../src/render/libraryLamps';
import { createParticles } from '../src/render/particles';
import { createSignViews } from '../src/render/signViews';
import { createWorldLights, LIGHT_VIEW, type LightSpot } from '../src/render/worldLights';
import { worldUniforms as u } from '../src/render/worldMaterial';
import { createWorldGame } from '../src/systems/game';
import { bossStages } from '../src/world/bossStages';
import type { CollisionWorld } from '../src/world/colliders';
import { worldLayout } from '../src/world/placements';

const foyer = worldLayout().dungeons.find(d => d.layout.def.id === 'library')!.layout.rooms[0];
const at = new Vector3(foyer.x, foyer.level, foyer.z);
const outside = at.clone().setZ(foyer.z - foyer.half - 1);
const base = new Vector3(...LANTERN.color).multiplyScalar(LANTERN.intensity);

function rig(spots: LightSpot[] = [], world: CollisionWorld | null = null) {
  const lights = createWorldLights(() => world);
  lights.add(1, spots);
  const apply = createDungeonLantern();
  return (time: number, feet = at, gain = 1, reach = 1, room = false) => {
    u.uLanternColor.value.copy(base).multiplyScalar(gain);
    u.uLanternRange.value = LANTERN.range * reach;
    lights.update(outside, time, null, { x: feet.x, y: feet.y + 1.25, z: feet.z }, 0, room);
    apply(time, feet);
    return { color: u.uLanternColor.value.clone(), range: u.uLanternRange.value };
  };
}

describe('lantern spill in the University Library', () => {
  it('keeps a smaller, less amber pool in the unlit foyer, even with the camera outside', () => {
    const frame = rig();
    const { color, range } = frame(0);
    expect(range).toBeGreaterThan(5);
    expect(range).toBeLessThan(7);
    expect(color.x / color.z).toBeLessThan(base.x / base.z);
    expect(color.x).toBeGreaterThan(color.z);
    expect(color.length()).toBeLessThan(base.length() * 0.65);
    expect(color.length()).toBeGreaterThan(base.length() * 0.4);
    expect(frame(1, at, 0.5, 1.1).range).toBeCloseTo(range * 1.1);
    expect(frame(1, at, 0.5).color.length()).toBeCloseTo(color.length() * 0.5);
    expect(frame(1, at, 0).color.length()).toBe(0);
  });

  it.each(['torch', 'fire', 'lamp', 'window'] as const)('yields to a nearby %s, including decorative lights, only within its reach', kind => {
    const spot = { x: at.x + 1, y: at.y + 2, z: at.z, kind, mendsSanity: false };
    const dark = rig()(0);
    const near = rig([spot])(0);
    expect(near.color.length()).toBeLessThan(dark.color.length() * 0.75);
    expect(near.color.length()).toBeGreaterThan(0);
    expect(rig([{ ...spot, x: at.x + 15 }])(0)).toEqual(dark);
    expect(rig([spot])(0, outside)).toEqual({ color: base, range: LANTERN.range });
  });

  it("rises with an ordinary room's lamps and does not give way to them for it (2026-12-28)", () => {
    const spot = { x: at.x + 1, y: at.y + 2, z: at.z, kind: 'lamp', mendsSanity: false } as const;
    for (const spots of [[], [spot]]) {
      const was = rig(spots)(0);
      const now = rig(spots)(0, at, 1, 1, true);
      expect(now.color.length() / was.color.length()).toBeCloseTo(LAMP_SHADOWS.rooms, 5);
      expect(now.range).toBeCloseTo(was.range, 5);
    }
    expect(rig()(0, outside, 1, 1, true)).toEqual({ color: base, range: LANTERN.range }); // (the open land's is its own)
  });

  it('keeps the foyer pendant and the Elder Signs lit independently when either is refreshed', () => {
    const scene = new Scene();
    const game = createWorldGame();
    const lights = createWorldLights(() => game.world);
    const signs = createSignViews(scene, game, createParticles(scene), lights);
    const pendant = libraryLamps(foyer, KITS.library).find(p => p.light)!.light!;
    lights.add(-1, [pendant]); // worldScene assigns -1 to the first dungeon
    signs.update(0.1, at);
    const chest = at.clone().setY(at.y + 1.25);
    lights.update(chest, 0.1, null);
    expect(LIGHT_VIEW.seen.some(n => n.s === pendant)).toBe(true);
    lights.remove(-1);
    lights.update(chest, 0.2, null);
    expect(LIGHT_VIEW.seen.some(n => n.s.kind === 'sigil')).toBe(true);
  });

  it('ignores a torch beyond a wall and light cast away from the player by a window', () => {
    const wall: CollisionWorld = {
      colliders: [{ kind: 'box', min: { x: at.x + 1, y: at.y, z: at.z - 1 }, max: { x: at.x + 2, y: at.y + 4, z: at.z + 1 } }],
      off: new Set(), ground: () => at.y, contain: () => undefined,
    };
    const source = { x: at.x + 3, y: at.y + 2, z: at.z };
    const dark = rig()(0);
    expect(rig([{ ...source, kind: 'torch' }], wall)(0)).toEqual(dark);
    expect(rig([{ ...source, kind: 'window', glass: { ...source, x: at.x + 2.5 } }])(0)).toEqual(dark);
  });

  it('eases through the door in both directions and holds when paused', () => {
    const frame = rig();
    const open = frame(0, outside);
    const step = frame(1 / 60);
    const inside = frame(3);
    expect(step.range).toBeLessThan(open.range);
    expect(step.range).toBeGreaterThan(open.range * 0.95);
    expect(inside.range).toBeLessThan(step.range);
    expect(frame(3, outside)).toEqual(inside);
    expect(frame(3.1, outside).range).toBeGreaterThan(inside.range);
    expect(frame(6, outside)).toEqual(open);
  });
});

// 2026-12-27: it burnt whole in the open on top of the great lights, and the ground at his feet was the brightest thing in a horror's court.
describe('lantern in a horror\'s court', () => {
  const courts = bossStages().filter(s => s.kind === 'court' && STAGE_LIGHTS[s.boss]);

  it('yields to the great lights where they fall, and burns whole in the dark of the court and out of it', () => {
    expect(courts.length).toBeGreaterThan(15);
    for (const court of courts) {
      const point = (v: number): Vector3 => { const p = court.at(0, v, 0); return new Vector3(p.x, p.y, p.z); };
      const lit = (at: Vector3): number => {
        const lights = createWorldLights(() => null, keysAbout);
        const apply = createDungeonLantern();
        u.uLanternColor.value.copy(base);
        u.uLanternRange.value = LANTERN.range;
        lights.update(at, 0, null, { x: at.x, y: at.y + 1.25, z: at.z });
        apply(0, at);
        expect(u.uLanternRange.value, court.boss).toBeCloseTo(LANTERN.range);
        return u.uLanternColor.value.length() / base.length();
      };
      const pool = lit(point(0));
      expect(pool, `${court.boss} in the pool`).toBeLessThan(0.8);
      expect(pool, `${court.boss} in the pool`).toBeGreaterThan(LANTERN.court - 0.01);
      expect(lit(point(-court.reach - 40)), `${court.boss} out of it`).toBeCloseTo(1);
    }
  });
});
