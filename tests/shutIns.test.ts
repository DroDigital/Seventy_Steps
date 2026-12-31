/**
 * The people shut in behind the lit doors (2026-12-27, asked for: "unseen characters through windows or doors"; docs/SIDE_QUESTS.md): each has a
 * house of their own with a window to be seen at, whose step can be walked up to and stood on, with no foe's post beside it; and a knock is
 * offered there, first of a lit door and then of whoever is behind it.
 */
import { describe, expect, it } from 'vitest';
import { linesOf } from '../src/data/npcs';
import { REGIONS } from '../src/data/regions';
import { RAPS } from '../src/data/doorSounds';
import { houseLookOf } from '../src/data/houseLooks';
import { PLAYER_MOVES } from '../src/data/moves';
import { SHUT_INS } from '../src/data/shutIns';
import { SHUT_IN, WORLD } from '../src/data/tuning';
import { interactable } from '../src/systems/checkpoints';
import { createWorldGame } from '../src/systems/game';
import { npcEntity, speakerPlace, talk } from '../src/systems/npcs';
import { DOOR_DEEPER, recessOf } from '../src/render/houseDetail';
import { housePieces } from '../src/render/houseMesh';
import { houseShape } from '../src/render/houseShape';
import { regionStone } from '../src/render/propMeshes';
import { colliderGap, resolveCapsule } from '../src/world/colliders';
import { houseFrame, houseHalf, PORTICO, porticoColumns } from '../src/world/houseAddons';
import { propColliders, type Prop } from '../src/world/props';
import { regionPlan } from '../src/world/regionPlan';
import { shutInSpot } from '../src/world/shutInAt';
import { LEAF_IN, shutFront } from '../src/world/shutInHouse';
import { clearSight, hiddenBy, looksAt, SHUT_SIGHT } from '../src/world/shutInSight';
import { createWorldCollision } from '../src/world/worldCollision';
import { regionAt, toWorld } from '../src/world/worldMap';
import { goTo, record } from './worldHelpers';

const regionOf = (id: string) => REGIONS.find((r) => r.id === id)!;

describe('those shut in behind the lit doors', () => {
  it('each has the house near where the tale puts them, a different one, with a window beside its door', () => {
    const houses = new Set<unknown>();
    for (const s of SHUT_INS) {
      const spot = shutInSpot(s.id);
      expect(spot, s.id).toBeDefined();
      const at = toWorld(regionOf(s.region), s.at);
      expect(Math.hypot(spot!.house.x - at.x, spot!.house.z - at.z), `${s.id}: from where they are written`).toBeLessThan(12);
      expect(regionAt(spot!.step.x, spot!.step.z)?.id, s.id).toBe(s.region);
      expect(spot!.house.shutIn).toBe(s.id);
      expect(Math.abs(spot!.window.y - spot!.house.y - 1.95), `${s.id}: a window at the height of a face`).toBeLessThan(0.3);
      houses.add(spot!.house);
    }
    expect(houses.size).toBe(SHUT_INS.length);
  });

  it('is stood before on open ground, walked up to from the street, and close enough to knock at', () => {
    const world = createWorldCollision();
    for (const s of SHUT_INS) {
      const { step, place, house } = shutInSpot(s.id)!;
      const out = { x: Math.sin(house.yaw), z: Math.cos(house.yaw) };
      for (let d = 0; d <= 4; d += 0.25) { // the step itself, and four metres of the way to it (as far as one goes about a porch's post: systems/knock.ts)
        const p = { x: step.x + out.x * d, y: 0, z: step.z + out.z * d };
        p.y = world.ground(p.x, p.z);
        const at = { ...p };
        resolveCapsule(world, p, 0.35, 1.8);
        expect(Math.hypot(p.x - at.x, p.z - at.z), `${s.id}: ${d} m before their step`).toBeLessThan(0.02);
      }
      expect(Math.hypot(place.x - step.x, place.z - step.z), s.id).toBeLessThan(WORLD.reach - 0.6);
    }
  });

  it('shows its lantern and its lit window to whoever comes to it: no tree stands before them', () => { // (2026-12-29: Munroe's hid both from a third of the land before his house)
    for (const s of SHUT_INS) {
      const { house } = shutInSpot(s.id)!;
      const { looks, hides } = looksAt(house, shutFront(house)!, [...regionPlan(regionOf(s.region)).props.values()].flat());
      for (const at of ['lantern', 'window']) expect(looks.filter((l) => l.at === at).length, `${s.id}: the places the ${at} is looked for from`).toBeGreaterThan(20);
      expect(hiddenBy(hides) / looks.length, `${s.id}: the share of the looks at its lights that something hides`).toBeLessThanOrEqual(SHUT_SIGHT.hidden);
    }
  });

  it('has no column of its portico before the door or the lit window', () => { // (2026-12-29: one stood squarely before the lit window at Ilarnek)
    let halls = 0;
    for (const s of SHUT_INS) {
      const { house } = shutInSpot(s.id)!;
      const { window: glass } = shutFront(house)!;
      const columns = porticoColumns(house);
      if (columns.length) halls++;
      for (const [x] of columns) for (const seen of [0, glass.x]) expect(Math.abs(x - seen), `${s.id}: a column ${x.toFixed(1)} m along, and what is seen at ${seen.toFixed(1)} m`).toBeGreaterThan(PORTICO.r + 0.6);
      const others = [...regionPlan(regionOf(s.region)).props.values()].flat().filter((p) => p !== house && Math.hypot(p.x - house.x, p.z - house.z) < 20).flatMap((p) => propColliders(p));
      for (const [x, z] of columns) {
        const at = houseFrame(house)(x, z);
        for (const c of others) expect(colliderGap(c, at.x, at.z), `${s.id}: something stands where a column does`).toBeGreaterThan(PORTICO.r);
      }
    }
    expect(halls).toBeGreaterThan(0);
  });

  it('loses no tree but the one that hides it', () => {
    const { house } = shutInSpot('munroe')!;
    const [in_, d] = [houseFrame(house), houseHalf(house)[1]];
    const tree = (x: number, z: number): Prop => ({ kind: 'tree', ...in_(x, z), y: house.y, w: 0.3, d: 0.3, h: 5.6, yaw: 0, seed: 1 });
    const [before, beside, behind, far] = [tree(3.1, d + 3.8), tree(9, d - 1), tree(2, -d - 4), tree(2, d + 23)];
    const props = [house, beside, before, behind, far];
    clearSight(house, shutFront(house)!, props);
    expect(props).toEqual([house, beside, behind, far]);
  });

  it('has its door where the knuckles find it: as deep in the wall as it is drawn', () => {
    for (const style of ['brick', 'stone', 'clapboard', 'hovel'] as const) {
      const planks = style === 'hovel' ? 0.025 : 0; // (nailed over its leaf)
      expect(LEAF_IN[style], style).toBeCloseTo(recessOf(style) + DOOR_DEEPER - 0.1 - planks, 3);
    }
  });

  it('is shown in the journal by the front its house has in the town', () => { // (render/doorShown.ts draws it by `front`, and need not plan the realm for it)
    for (const s of SHUT_INS) {
      const { house } = shutInSpot(s.id)!;
      const stone = regionStone(regionOf(s.region));
      const shape = houseShape(house, stone, s.region);
      const front = shutFront(house)!;
      expect({ of: shape.style, side: front.side }, s.id).toEqual({ of: s.front.of, side: s.front.side });
      expect(Math.abs(front.window.x), `${s.id}: how far their window is from the door`).toBeCloseTo(s.front.window, 1);
      s.front.wall.forEach((v, k) => expect(shape.wallTint[k], `${s.id}: the colour of the wall`).toBeCloseTo(v, 1));
      const leaf = houseLookOf(s.region).doors[s.front.door]!; // (the foot of the door's own leaf, no part of which is quite as light as the next: render/houseDoor.ts)
      const corner = housePieces(house, stone, s.region).filter((q) => q.mat === 'door').some(({ geo }) => {
        const [pos, colour] = [geo.getAttribute('position'), geo.getAttribute('color')];
        for (let i = 0; i < pos.count; i++) {
          if (Math.abs(pos.getX(i)) > 0.549 || Math.abs(pos.getY(i) - 0.4) > 1e-3 || pos.getZ(i) < shape.wd - 0.3) continue;
          const light = (colour.getX(i) + colour.getY(i) + colour.getZ(i)) / (leaf[0] + leaf[1] + leaf[2]);
          if (Math.abs(light - 1) < 0.18 && Math.hypot(colour.getX(i) - leaf[0] * light, colour.getY(i) - leaf[1] * light, colour.getZ(i) - leaf[2] * light) < 0.005) return true;
        }
        return false;
      });
      expect(corner, `${s.id}: the colour of the door`).toBe(true);
    }
  });

  it('is knocked at as many times as he raps', () => {
    expect(RAPS).toHaveLength(PLAYER_MOVES.knock.raps!.length);
  });

  it('no foe keeps its post by a lit door', () => {
    for (const s of SHUT_INS) {
      const { step } = shutInSpot(s.id)!;
      for (const p of [...regionPlan(regionOf(s.region)).spawns.values()].flat()) expect(Math.hypot(p.at.x - step.x, p.at.z - step.z), `${s.id}: ${p.entity}`).toBeGreaterThanOrEqual(SHUT_IN.peace);
    }
  });

  it('is a lit door until they have been spoken with, and then theirs by name', () => {
    const g = createWorldGame();
    for (const s of SHUT_INS) {
      const { step, house } = shutInSpot(s.id)!;
      goTo(g, step.x, step.z, house.yaw + Math.PI);
      const it = interactable(g);
      expect(it, s.id).toMatchObject({ kind: 'npc', id: s.id, door: 'strange' });
      expect(it!.name).not.toContain(s.name);
      const said = record(g, 'Talked');
      talk(g, s.id);
      expect(said[0].name).toBe(s.name);
      expect(said[0].rumor, `${s.id} never goes out to hear any`).toBeUndefined();
      expect(interactable(g)).toMatchObject({ id: s.id, name: s.name, door: 'known' });
      expect(speakerPlace(s.id)).toEqual(step);
      expect(g.ecs.c.model.has(npcEntity(g, s.id)!), `${s.id} is never seen`).toBe(false);
    }
  });

  it('names no point of the compass, for a recorded line cannot be turned with the map', () => {
    for (const s of SHUT_INS) for (const line of linesOf(s)) expect(line, s.id).not.toMatch(/\b(north|south|east|west)(ern|ward|wards)?\b/); // (Herbert West and the Northern Crown are names)
  });
});
