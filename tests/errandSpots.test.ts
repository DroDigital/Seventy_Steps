/**
 * Where the things somebody sends one for lie (2026-12-28; world/errandSpots.ts): the diary lay under the covered bridge's boards, the canvas
 * on a mound's flank and the vitriol under a guard's feet. Each lies on even, bare ground that a body can walk to, clear of every wall, of
 * every piece as it is drawn and of every foe's post, and is seen from most sides, and past the guards from the side one comes from.
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { bodyOf } from '../src/data/bodies';
import { ERRANDS } from '../src/data/errands';
import { REGIONS } from '../src/data/regions';
import { getEntity } from '../src/data/registry';
import { housePieces } from '../src/render/houseMesh';
import { propPieces } from '../src/render/propShapes';
import { hasLineOfSight, resolveCapsule } from '../src/world/colliders';
import { comingUp, ERRAND_SPOT, isClutter, isFloor, onBoards, riseAbout, seenFrom, standingAbout, standingGuard } from '../src/world/errandSpots';
import { escapes } from '../src/world/escape';
import { poiSite } from '../src/world/poiSites';
import { propDrop } from '../src/world/propDrop';
import { makeProp, propColliders, type Prop } from '../src/world/props';
import { regionPlan } from '../src/world/regionPlan';
import { trodden } from '../src/world/shutInAt';
import { ground } from '../src/world/terrain';
import { createWorldCollision } from '../src/world/worldCollision';

const world = createWorldCollision();
const spots = Object.entries(ERRANDS).filter(([, e]) => e.poi !== '').map(([id, e]) => { // (what is given into the hand, or left by whoever was lost, lies nowhere)
  const site = poiSite(e.poi)!;
  const plan = regionPlan(REGIONS.find((r) => r.id === site.def.region)!);
  const near = [...plan.props.values()].flat().filter((p) => Math.hypot(p.x - site.x, p.z - site.z) < 60);
  return { id, site, at: site.errand!, near, foes: [...plan.spawns.values()].flat() };
});

/** The pieces a prop is drawn with, where they stand. */
function drawn(p: Prop, region: string): THREE.Mesh[] {
  const pieces = p.kind === 'house' ? housePieces(p, [1, 1, 1], region) : propPieces(p, [1, 1, 1], region);
  return pieces.flatMap((piece) => {
    if (!('geo' in piece) || !piece.geo) return [];
    const mesh = new THREE.Mesh(piece.geo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
    mesh.name = p.set?.id ?? p.kind;
    mesh.rotation.y = p.yaw;
    mesh.position.set(p.x, p.y - propDrop(p), p.z);
    mesh.updateMatrixWorld(true);
    return [mesh];
  });
}

describe('where a thing sent for lies', () => {
  it('each has its place, a few steps from the hoard, the oil and the keepsake', () => {
    expect(spots).toHaveLength(19); // the twelve of the doors, and the seven of those who wait at the places
    for (const { id, site, at } of spots) {
      expect(at, id).toBeTruthy();
      for (const q of [site.chest, site.flask, site.keep]) if (q) expect(Math.hypot(at.x - q.x, at.z - q.z), id).toBeGreaterThanOrEqual(ERRAND_SPOT.near);
    }
  });

  it('on even ground, which no built floor covers, and a step from any bones, bricks and graves', () => {
    for (const { id, at, near } of spots) {
      expect(riseAbout(at), id).toBeLessThan(0.15);
      expect(onBoards(near.filter(isFloor), at), id).toBe(false);
      expect(near.filter((p) => isClutter(p) && onBoards([p], at, ERRAND_SPOT.clutter)).map((p) => p.set!.id), id).toEqual([]);
    }
  });

  it('with nothing that is drawn over it: from as high as a body stands, straight down, the ground is met first', () => {
    const ray = new THREE.Raycaster();
    const down = new THREE.Vector3(0, -1, 0);
    for (const { id, site, at, near } of spots) {
      const meshes = near.filter((p) => Math.hypot(p.x - at.x, p.z - at.z) < 4 + Math.hypot(p.w, p.d) * 1.5).flatMap((p) => drawn(p, site.def.region));
      for (const [dx, dz] of [[0, 0], [0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]] as const) {
        const y = ground(at.x + dx, at.z + dz);
        ray.set(new THREE.Vector3(at.x + dx, y + 1.8, at.z + dz), down);
        ray.far = 1.8 - 0.02;
        const met = ray.intersectObjects(meshes)[0];
        expect(met && `${met.object.name} ${(met.point.y - y).toFixed(2)} m over the ground`, id).toBeUndefined();
      }
    }
  });

  it('on bare ground as far as its ring of chalk and a step past it: the idol was lost in the grass from three metres off', () => {
    for (const { id, site, at } of spots) {
      const region = REGIONS.find((r) => r.id === site.def.region)!;
      const about = Array.from({ length: 16 }, (_, k) => trodden(region, at.x + Math.sin(k * 0.8) * (k / 12), at.z + Math.cos(k * 0.8) * (k / 12)));
      expect(about.every(Boolean), id).toBe(true);
    }
  });

  it('out of every foe\'s way, and clear of every wall; and one can walk up to it from the open', () => {
    for (const { id, at, foes } of spots) {
      for (const f of foes) expect(Math.hypot(at.x - f.at.x, at.z - f.at.z), `${id}: ${f.id}`).toBeGreaterThan(3);
      const blocked = (x: number, z: number): boolean => {
        const p = { x, y: ground(x, z), z };
        resolveCapsule(world, p, 0.35, 1.8);
        return Math.hypot(p.x - x, p.z - z) > 0.02;
      };
      expect(blocked(at.x, at.z), `${id}: in a wall`).toBe(false);
      expect(escapes(blocked, at.x, at.z), `${id}: walled in`).toBe(true);
    }
  });

  it('and seen: the light over it in its whole breadth from four sides in ten and more, at ten and at eighteen metres', () => {
    for (const { id, site, at, near } of spots) expect(seenFrom(at, standingAbout(near, site, site.r + 20)).light, id).toBeGreaterThan(0.4);
  });

  it('and past the guards at their posts by whoever comes up from the road, the way the place looks: at fifteen metres, straight on and from most of the ways about that', () => {
    for (const { id, site, at, near, foes } of spots) {
      const guards = foes.filter((f) => Math.hypot(f.at.x - at.x, f.at.z - at.z) < 40).map((f) => standingGuard({ x: f.at.x, z: f.at.z, ...bodyOf(getEntity(f.entity)!) }));
      const between = { colliders: [...standingAbout(near, at, 24), ...guards], off: new Set<never>(), ground, contain() {} };
      const seen = [-45, -30, -15, 0, 15, 30, 45].filter((o) => {
        const a = site.yaw + (o * Math.PI) / 180;
        const [x, z] = [at.x + Math.sin(a) * 15, at.z + Math.cos(a) * 15];
        return hasLineOfSight(between, { x, y: ground(x, z) + ERRAND_SPOT.eye, z }, { x: at.x, y: ground(at.x, at.z) + ERRAND_SPOT.light, z: at.z });
      });
      expect(seen, `${id}: straight on`).toContain(0);
      expect(seen.length, `${id}: from ${seen.join(', ')} degrees off the way`).toBeGreaterThanOrEqual(4);
    }
  });

  it('a guard hides what lies behind him, and most of it on the side one comes from', () => {
    const at = spots[0]!.at;
    const guard = standingGuard({ x: at.x + 3, z: at.z, radius: 0.6, height: 2.6 });
    const open = seenFrom(at, []).flame;
    const evenly = seenFrom(at, [guard]).flame;
    expect(evenly).toBeLessThan(open);
    expect(seenFrom(at, [guard], comingUp(Math.PI / 2)).flame, 'come from behind him').toBeLessThan(evenly);
    expect(seenFrom(at, [guard], comingUp(-Math.PI / 2)).flame, 'come from over against him').toBeGreaterThan(evenly);
  });

  it('a wall that stands before a thing hides it on that side, a crown hides what hangs at its height, and open ground hides nothing', () => {
    const at = spots[0]!.at;
    const y = ground(at.x, at.z);
    const wall = { kind: 'obox', x: at.x + 5, z: at.z, hx: 0.3, hz: 30, y0: y - 5, y1: y + 9, yaw: 0 } as const;
    const open = seenFrom(at, []);
    const shut = seenFrom(at, [wall]);
    expect(open.light).toBeGreaterThan(0.95);
    expect(shut.light).toBeLessThan(0.65);
    expect(shut.light).toBeGreaterThan(0.35);
    const beam = { ...wall, x: at.x + 4, z: at.z + 0.3, hx: 0.1, hz: 0.1 } as const;
    expect(seenFrom(at, [beam], [Math.PI / 2]).light, 'half of it behind a post').toBe(0);
    expect(seenFrom(at, [{ ...beam, z: at.z + 0.6 }], [Math.PI / 2]).light, 'and beside one').toBe(1);
    const tree = makeProp('tree', at.x + 4, at.z, () => 0.5, 0, [0.3, 0, 7]);
    const [stem, crown] = [propColliders(tree), standingAbout([tree], at, 20)];
    expect(crown.length).toBeGreaterThan(stem.length);
    const [bare, leafy] = [stem, crown].map((c) => seenFrom(at, c));
    expect(leafy!.light, 'the crown').toBeLessThan(bare!.light);
    expect(leafy!.flame, 'and under it one sees through').toBe(bare!.flame);
  });
});
