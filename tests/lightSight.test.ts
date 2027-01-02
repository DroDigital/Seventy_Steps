/**
 * What of the world's lights the eye can see (round 37, "the torches still glow through the walls and are seen on the
 * outside"): a light behind a wall is dark, a light in the open is whole, a few are looked at a frame, and the share
 * eases rather than pops. The real dungeons are walked from the street: nothing inside one lights the world.
 */
import * as THREE from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import { LIGHTS } from '../src/data/tuning';
import { stopsSound } from '../src/render/audio/occlusion';
import { colliderMesh } from '../src/render/colliderMesh';
import { clearOf, createLightSight, type Sighted } from '../src/render/lightSight';
import { loadModels } from '../src/render/modelKit';
import { propJob } from '../src/render/propMeshes';
import { dungeonJob, dungeonPieces } from '../src/render/siteMeshes';
import { createWorldLights, type LightSpot } from '../src/render/worldLights';
import { worldUniforms } from '../src/render/worldMaterial';
import { raycast, sameCollider, type Collider, type CollisionWorld } from '../src/world/colliders';
import { floorRange } from '../src/world/dungeonKit';
import { doorwayClear, dungeonParts, partCollider } from '../src/world/dungeonParts';
import { worldLayout } from '../src/world/placements';
import { ground } from '../src/world/terrain';
import { createWorldCollision } from '../src/world/worldCollision';
import { regionAt } from '../src/world/worldMap';

const world = (...colliders: Collider[]): CollisionWorld => ({ colliders, off: new Set(), ground: () => -100, contain: () => undefined });
/** A wall a metre thick across the way, from x = -10 to 10 and z = 4 to 5. */
const WALL: Collider = { kind: 'box', min: { x: -10, y: -5, z: 4 }, max: { x: 10, y: 8, z: 5 } };
const lightAt = (x: number, y: number, z: number, kind = 'torch'): Sighted => ({ s: { x, y, z, kind }, v: 1 });
const eye = { x: 0, y: 1.7, z: 0 };
const { perFrame, rise, fall } = LIGHTS.sight;

/** Runs `frames` frames of `seconds`, from `time`: returns the time reached. */
function run(sight: ReturnType<typeof createLightSight>, near: readonly Sighted[], at: { x: number; y: number; z: number }, from: number, seconds: number): number {
  const frames = Math.round(seconds * 60);
  for (let i = 1; i <= frames; i++) sight.update(near, at, from + i / 60);
  return from + frames / 60;
}

describe('what the eye can see of a light', () => {
  it.each(['torch', 'fire', 'window'])('a %s behind a wall is dark, one before it whole', (kind) => {
    const near = [lightAt(0, 2, 8, kind), lightAt(2, 2, 2, kind)];
    const sight = createLightSight(() => world(WALL));
    run(sight, near, eye, 0, 1);
    expect(near[0].v).toBe(0);
    expect(near[1].v).toBe(1);
  });

  it('a torch a hand in front of the wall it is on shows from that side and not from the other; one buried in the wall (the dungeons had them) shows from neither', () => {
    const w = world(WALL);
    const flame = { x: 0, y: 2.2, z: 3.67 }; // the room's side: a third of a metre off the wall's face
    expect(clearOf(w, { x: 0, y: 1.7, z: -3 }, flame, LIGHTS.sight.pull, LIGHTS.sight.lift)).toBe(true);
    expect(clearOf(w, { x: 0, y: 1.7, z: 12 }, { x: 0, y: 2.2, z: 5.33 }, LIGHTS.sight.pull, LIGHTS.sight.lift)).toBe(true); // the other side's own
    expect(clearOf(w, { x: 0, y: 1.7, z: 12 }, flame, LIGHTS.sight.pull, LIGHTS.sight.lift)).toBe(false); // through the wall
    const buried = { x: 0, y: 2.2, z: 4.17 }; // the case the dungeons had: the flame inside the face it hangs on
    expect(clearOf(w, { x: 0, y: 1.7, z: -3 }, buried, LIGHTS.sight.pull, LIGHTS.sight.lift)).toBe(false);
    expect(clearOf(w, { x: 0, y: 1.7, z: 12 }, buried, LIGHTS.sight.pull, LIGHTS.sight.lift)).toBe(false);
  });

  it('a fire above its ring of stones shows over them', () => {
    const ring = world({ kind: 'cylinder', x: 5, z: 0, radius: 0.5, y0: 0, y1: 0.6 });
    expect(clearOf(ring, { x: 0, y: 1.7, z: 0 }, { x: 5, y: 0.45, z: 0 }, LIGHTS.sight.pull, LIGHTS.sight.lift)).toBe(true);
    expect(clearOf(ring, { x: 0, y: 0.2, z: 0 }, { x: 5, y: 0.45, z: 0 }, LIGHTS.sight.pull, LIGHTS.sight.lift)).toBe(true); // and from the ground: a flame stands higher than its ring
    expect(clearOf(world({ kind: 'cylinder', x: 5, z: 0, radius: 0.5, y0: 0, y1: 3 }), { x: 0, y: 1.7, z: 0 }, { x: 5, y: 0.45, z: 0 }, LIGHTS.sight.pull, LIGHTS.sight.lift)).toBe(false); // not behind a post
  });

  it('a fire is not hidden by the thing that holds it (2026-12-22: the pyres stood sealed in their own timber, and lit nothing), but is by what stands between', () => {
    const pyre = { kind: 'cylinder', x: 5, z: 0, radius: 1.5, y0: -0.5, y1: 7 } as const;
    const fire = { x: 5.4, y: 1.4, z: -0.3 };
    const [from, sight] = [{ x: 0, y: 1.7, z: 0 }, LIGHTS.sight];
    expect(clearOf(world(pyre), from, fire, sight.pull, sight.lift)).toBe(false);
    expect(clearOf(world({ ...pyre }), from, { ...fire, held: [pyre] }, sight.pull, sight.lift)).toBe(true); // (the world's own copy of its solid)
    expect(clearOf(world(pyre, { ...pyre, x: 2, radius: 0.4 }), from, { ...fire, held: [pyre] }, sight.pull, sight.lift)).toBe(false); // a post before it
  });

  it('the ground hides a fire too', () => {
    const hill: CollisionWorld = { colliders: [], off: new Set(), ground: (x) => (x > 3 && x < 7 ? 6 : 0), contain: () => undefined };
    const near = [lightAt(10, 1.2, 0, 'fire')];
    run(createLightSight(() => hill), near, { x: 0, y: 1.7, z: 0 }, 0, 1);
    expect(near[0].v).toBe(0);
  });

  it('shows a street lamp and an Elder Sign from anywhere, without a ray: the land hides them, and the depth test knows the land', () => {
    const nothing = {} as CollisionWorld; // a ray on it would throw
    const near = [lightAt(3, 2, 3, 'lamp'), lightAt(3, 2, 9, 'sigil')];
    const sight = createLightSight(() => nothing);
    run(sight, near, { x: 40, y: 1.6, z: 40 }, 0, 0.2);
    run(sight, near, { x: -40, y: 1.6, z: 9 }, 0.2, 0.2);
    expect(near.map((n) => n.v)).toEqual([1, 1]);
  });

  it('and looks at a lamp that hangs within walls as at a torch (2026-12-23: a room\'s lamps shone on the street through its brick)', () => {
    const near = [lightAt(0, 2, 8, 'lamp'), lightAt(2, 2, 2, 'lamp')];
    for (const n of near) n.s.walled = true;
    const sight = createLightSight(() => world(WALL));
    run(sight, near, eye, 0, 1);
    expect(near.map((n) => n.v)).toEqual([0, 1]);
  });

  it('with no world to look through, every light shows', () => {
    const near = [lightAt(0, 2, 8)];
    run(createLightSight(() => null), near, eye, 0, 0.5);
    expect(near[0].v).toBe(1);
  });

  it('a few lights are looked at a frame, the longest unlooked first, the others dark until their turn', () => {
    const near = Array.from({ length: perFrame * 3 }, (_, i) => lightAt(i * 0.2 - 3, 2, 8)); // all behind the wall, a hundred lights is no different
    const open = Array.from({ length: perFrame * 3 }, (_, i) => lightAt(i * 0.2 - 3, 2, 2)); // all in the open
    const sight = createLightSight(() => world(WALL));
    const all = [...open, ...near];
    sight.update(all, eye, 0.1);
    expect(all.filter((n) => n.v > 0).length).toBeLessThanOrEqual(perFrame); // only those looked at (and found clear) have begun to show
    const t = run(sight, all, eye, 0.1, 0.5);
    expect(t).toBeGreaterThan(0.5);
    expect(open.every((n) => n.v > 0.95)).toBe(true);
    expect(near.every((n) => n.v === 0)).toBe(true);
  });

  it('eases in and out rather than pops: gone within a fifth of a second, whole within a third', () => {
    const near = [lightAt(0, 2, 2)];
    const sight = createLightSight(() => world(WALL));
    let t = run(sight, near, eye, 0, 1);
    expect(near[0].v).toBe(1);
    t = run(sight, near, { x: 0, y: 1.7, z: 12 }, t, 1 / 60); // the eye goes through the wall
    expect(near[0].v).toBeGreaterThan(0.5); // not gone in a frame
    t = run(sight, near, { x: 0, y: 1.7, z: 12 }, t, 0.2);
    expect(near[0].v).toBeLessThan(0.05);
    expect(1 - Math.exp(-fall * 0.2)).toBeGreaterThan(0.95);
    t = run(sight, near, eye, t, 1 / 3);
    expect(near[0].v).toBeGreaterThan(0.95);
    expect(1 - Math.exp(-rise / 3)).toBeGreaterThan(0.95);
  });

  it('an eye pressed into a wall leaves what was seen as it was', () => {
    const near = [lightAt(0, 2, 2)];
    const sight = createLightSight(() => world(WALL));
    const t = run(sight, near, eye, 0, 1);
    expect(near[0].v).toBe(1);
    run(sight, near, { x: 0, y: 1.7, z: 4.5 }, t, 1); // inside the wall: every ray starts in it
    expect(near[0].v).toBe(1);
  });

  it('a light out of reach for a while begins again dark', () => {
    const near = [lightAt(0, 2, 2)];
    const sight = createLightSight(() => world(WALL));
    let t = run(sight, near, eye, 0, 1);
    expect(near[0].v).toBe(1);
    t += LIGHTS.sight.forget + 1; // out of reach: not listed
    sight.update([], eye, t);
    sight.update(near, { x: 0, y: 1.7, z: 12 }, t + 0.001); // back in reach, from behind the wall: not shown before it is looked at
    expect(near[0].v).toBeLessThan(0.05);
  });
});

describe('what a street sees of a dungeon (the torches that glowed through the library and the townhouse walls)', () => {
  /** A dungeon's lights as the scene is given them, its rect, and the world as it stands with its doors shut (their openings stopped: a door is no collider). */
  function dungeon(id: string, dressed = false): { lights: LightSpot[]; rect: { x0: number; z0: number; x1: number; z1: number }; shut: CollisionWorld } {
    const d = worldLayout().dungeons.find((x) => x.layout.def.id === id)!;
    const lights: LightSpot[] = [];
    if (dressed) for (const _ of dungeonJob(d, (_, l) => void lights.push(...l))) void _;
    else for (const _ of dungeonPieces(d, lights)) void _;
    return { lights, rect: d.layout.rect, shut: { ...createWorldCollision(), colliders: d.layout.doors.map(doorwayClear) } };
  }
  const lampsLit = (inside: { x0: number; z0: number; x1: number; z1: number }): number => worldUniforms.uLamps.value.filter((l) => l.w > 0 && l.x > inside.x0 && l.x < inside.x1 && l.z > inside.z0 && l.z < inside.z1).length;
  /** Stands at `at` for a second and a half, among `lights`, in `w`. */
  function stand(w: CollisionWorld, lights: readonly LightSpot[], x: number, y: number, z: number): void {
    const sky = createWorldLights(() => w);
    sky.add(1, lights);
    const at = new THREE.Vector3(x, y, z);
    for (let i = 1; i <= 90; i++) sky.update(at, i / 60, null);
  }

  it.each(['library', 'munoz_rooms', 'shunned_cellar'])('lights nothing of %s from the street, whichever side it is looked at from', (id) => {
    const { lights, rect, shut } = dungeon(id);
    expect(lights.filter((l) => l.kind === 'torch').length).toBeGreaterThan(10);
    const mid = { x: (rect.x0 + rect.x1) / 2, z: (rect.z0 + rect.z1) / 2 };
    const spots: [number, number][] = [[mid.x, rect.z0 - 4], [mid.x, rect.z1 + 4], [rect.x0 - 4, mid.z], [rect.x1 + 4, mid.z], [rect.x0 + 20, rect.z0 - 4], [rect.x1 - 20, rect.z1 + 4]];
    for (const [x, z] of spots) {
      stand(shut, lights, x, ground(x, z) + 1.7, z);
      expect(lampsLit(rect), `${id} from ${x.toFixed(0)},${z.toFixed(0)}`).toBe(0);
    }
  }, 30000);

  // 2026-12-23: the lamps of the rooms, and those of a hall's set
  let lamps = 0;
  it.each(worldLayout().dungeons.map((d) => d.layout.def.id))('nor of any lamp in %s', (id) => { // (2026-12-23: a case for each, since together they are most of a minute)
    const { lights, rect, shut } = dungeon(id, true);
    const hung = lights.filter((l) => l.kind === 'lamp' && l.walled);
    expect(hung.length).toBe(lights.filter((l) => l.kind === 'lamp').length);
    lamps += hung.length;
    if (!hung.length) return;
    const mid = { x: (rect.x0 + rect.x1) / 2, z: (rect.z0 + rect.z1) / 2 };
    for (const [x, z] of [[mid.x, rect.z0 - 4], [mid.x, rect.z1 + 4], [rect.x0 - 4, mid.z], [rect.x1 + 4, mid.z]] as const) {
      stand(shut, hung, x, ground(x, z) + 1.7, z);
      expect(lampsLit(rect), `from ${x.toFixed(0)},${z.toFixed(0)}`).toBe(0);
    }
  });
  it('and there are such lamps', () => expect(lamps).toBeGreaterThan(50));

  it('and lights a room to whoever stands in it', () => {
    const { lights, rect, shut } = dungeon('library');
    const room = worldLayout().dungeons.find((x) => x.layout.def.id === 'library')!.layout.rooms[0];
    stand(shut, lights, room.x, ground(room.x, room.z) + 1.7, room.z);
    expect(lampsLit(rect)).toBeGreaterThan(0); // a sparser room still has a visible light
  }, 30000);
});

/**
 * 2026-12-23: a light was out whenever anything solid crossed the line to it. In a hall three in ten of its own torches were dark at any moment, their glow on the wall and all, and one went out
 * every few metres walked, as a pillar, a statue or a tomb came between; in the horrors' courts one fire in four or five.
 */
describe('what stands in a place does not put out the lights of it', () => {
  beforeAll(async () => void (await loadModels()));
  const { pull, lift } = LIGHTS.sight;
  const CHEST = 1.25;

  it('a column between the eye and a torch leaves it lit, where a wall does not', () => {
    const column: Collider = { kind: 'cylinder', x: 0, z: 4, radius: 0.9, y0: 0, y1: 6, stands: true };
    const near = [lightAt(0, 2, 8)];
    run(createLightSight(() => world(column)), near, eye, 0, 1);
    expect(near[0].v).toBe(1);
    run(createLightSight(() => world(column, WALL)), near, eye, 0, 1);
    expect(near[0].v).toBe(0);
  });

  /** From every few paces of a floor: how many of the lights in reach were asked for, how many were dark, and those dark with no wall, house or hill to hide them. */
  function walk(w: CollisionWorld, spots: readonly { x: number; y: number; z: number }[], lights: readonly LightSpot[], wall: (c: Collider) => boolean): { asked: number; dark: number; amiss: string[] } {
    const out = { asked: 0, dark: 0, amiss: [] as string[] };
    for (const at of spots) {
      if (raycast(w, at, { ...at, y: at.y + 0.05 }) < 1) continue; // (in a pillar)
      for (const l of lights) {
        const far = Math.hypot(l.x - at.x, l.y - at.y, l.z - at.z);
        if (far > LIGHTS.reach) continue;
        const seen = clearOf(w, at, l, pull, lift);
        if (seen === null) continue;
        out.asked++;
        if (seen) continue;
        out.dark++;
        const k = Math.min(pull, far / 2) / far;
        const to = { x: l.x + (at.x - l.x) * k, y: l.y + (at.y - l.y) * k + lift, z: l.z + (at.z - l.z) * k };
        if (raycast(w, at, to, wall) >= 1) out.amiss.push(`${l.kind} ${l.x.toFixed(1)}, ${l.z.toFixed(1)} from ${at.x.toFixed(1)}, ${at.z.toFixed(1)}`);
      }
    }
    return out;
  }
  const floorOf = (x: number, z: number, half: number, y: (x: number, z: number) => number, within: (dx: number, dz: number) => boolean = () => true): { x: number; y: number; z: number }[] => {
    const spots: { x: number; y: number; z: number }[] = [];
    for (let dx = -half + 1; dx <= half - 1; dx += 2.5) for (let dz = -half + 1; dz <= half - 1; dz += 2.5) if (within(dx, dz)) spots.push({ x: x + dx, y: y(x + dx, z + dz) + CHEST, z: z + dz });
    return spots;
  };

  it('in every hall of every dungeon, no torch or fire of it is out but behind a wall', () => {
    const w = createWorldCollision();
    const all = { asked: 0, dark: 0 };
    for (const d of worldLayout().dungeons) {
      const lights: LightSpot[] = [];
      for (const _ of dungeonPieces(d, lights)) void _;
      for (const r of d.layout.rooms.filter((q) => q.def.kind === 'hall')) {
        const own = lights.filter((l) => (l.kind === 'torch' || l.kind === 'fire') && Math.abs(l.x - r.x) < r.half && Math.abs(l.z - r.z) < r.half);
        // a wall about it or the corner of a cross-shaped one; no buttress, nor anything else that is less than two metres across and stands within its walls
        const buttress = (c: Extract<Collider, { kind: 'box' }>): boolean => Math.max(c.max.x - c.min.x, c.max.z - c.min.z) < 2 && Math.max(Math.abs((c.min.x + c.max.x) / 2 - r.x), Math.abs((c.min.z + c.max.z) / 2 - r.z)) < r.half - 0.6;
        const { asked, dark, amiss } = walk(w, floorOf(r.x, r.z, r.half, () => floorRange(r)[1]), own, (c) => c.kind === 'box' && !buttress(c));
        expect(amiss, `${d.layout.def.id}/${r.def.id}`).toEqual([]);
        all.asked += asked;
        all.dark += dark;
      }
    }
    expect(all.asked).toBeGreaterThan(20000);
    expect(all.dark / all.asked).toBeLessThan(0.01); // (it was 0.29)
  }, 60_000);

  it('a barred window shows the fires of the room beyond it, and lets the light of the lantern through', () => {
    const w = createWorldCollision();
    let through = 0;
    for (const d of worldLayout().dungeons) {
      const bars = d.parts.filter((p): p is Extract<typeof p, { shape: 'box' }> => p.look === 'grate' && p.shape === 'box');
      if (!bars.length) continue;
      const lights: LightSpot[] = [];
      for (const _ of dungeonPieces(d, lights)) void _;
      for (const b of bars) {
        const own = partCollider(b);
        expect(own.lightPass, d.layout.def.id).toBe(true); // (it shut the lantern in like a wall)
        expect(colliderMesh([own]), d.layout.def.id).toBeNull();
        const open = { ...w, near: (...q: Parameters<NonNullable<typeof w.near>>) => w.near!(...q).filter((c) => !sameCollider(c, own)) };
        const alongX = b.max.x - b.min.x > b.max.z - b.min.z;
        const mid = { x: (b.min.x + b.max.x) / 2, y: (b.min.y + b.max.y) / 2, z: (b.min.z + b.max.z) / 2 };
        for (const back of [-4, -2, -0.8, 0.8, 2, 4]) for (const off of [-1.2, 0, 1.2]) {
          const at = alongX ? { x: mid.x + off, y: mid.y, z: mid.z + back } : { x: mid.x + back, y: mid.y, z: mid.z + off };
          for (const l of lights) {
            const beyond = alongX ? (l.z - mid.z) * back < 0 : (l.x - mid.x) * back < 0;
            if (!beyond || Math.hypot(l.x - at.x, l.z - at.z) > LIGHTS.reach || !clearOf(open, at, l, pull, lift)) continue;
            through++;
            expect(clearOf(w, at, l, pull, lift), `${d.layout.def.id}: ${l.kind} ${l.x.toFixed(1)}, ${l.z.toFixed(1)} from ${at.x.toFixed(1)}, ${at.z.toFixed(1)}`).toBe(true);
          }
        }
      }
    }
    expect(through).toBeGreaterThan(10);
  }, 60_000);

  it('nor over the gulf of the stairs by a wall that is not drawn', () => {
    const d = worldLayout().dungeons.find((x) => x.layout.def.id === 'slumber')!;
    const unseen = dungeonParts(d.layout).parts.filter((q) => q.solid && q.shape === 'box' && q.gulf).map(partCollider);
    expect(unseen.length).toBeGreaterThan(20);
    for (const c of unseen) expect([c.lightPass, stopsSound(c)]).toEqual([true, false]);
    const lights: LightSpot[] = [];
    for (const _ of dungeonJob(d, (_m, l) => void lights.push(...l))) void _;
    const open: CollisionWorld = { ...world(...unseen), ground: () => -1000 };
    const gulf = d.layout.rooms.filter((q) => q.def.gulf);
    let over = 0;
    for (const q of gulf) for (const l of lights) {
      const at = { x: q.x, y: q.level + CHEST, z: q.z };
      const far = Math.hypot(l.x - at.x, l.z - at.z);
      if (far < q.half || far > LIGHTS.reach) continue;
      over++;
      expect(clearOf(open, at, l, pull, lift), `${q.def.id}: ${l.kind} ${l.x.toFixed(1)}, ${l.z.toFixed(1)}`).toBe(true);
    }
    expect(over).toBeGreaterThan(20);
  }, 60_000);

  it('nor in a horror\'s court but behind a wall or what is as broad as a house', () => {
    const w = createWorldCollision();
    const all = { asked: 0, dark: 0 };
    for (const a of worldLayout().arenas) {
      const lights: LightSpot[] = [];
      for (const _ of propJob(a.decor, regionAt(a.x, a.z)!, (_m, l) => void lights.push(...l))) void _;
      const { asked, dark } = walk(w, floorOf(a.x, a.z, a.radius, ground, (dx, dz) => Math.hypot(dx, dz) < a.radius - 1), lights.filter((l) => l.kind === 'torch' || l.kind === 'fire'), () => true);
      all.asked += asked;
      all.dark += dark;
    }
    expect(all.asked).toBeGreaterThan(10000);
    expect(all.dark / all.asked).toBeLessThan(0.04); // (it was 0.23)
  }, 60_000);

  it('nor a fire on the head of a tower by the tower it burns on', () => {
    const w = createWorldCollision();
    const near = (l: LightSpot, c: Collider): boolean => c.kind !== 'box' && Math.hypot(c.x - l.x, c.z - l.z) < 1;
    let towers = 0;
    for (const a of worldLayout().arenas) {
      const lights: LightSpot[] = [];
      for (const _ of propJob(a.decor, regionAt(a.x, a.z)!, (_m, l) => void lights.push(...l))) void _;
      for (const l of lights.filter((q) => q.kind === 'torch' || q.kind === 'fire')) {
        const under = w.near!(l.x - 1, l.z - 1, l.x + 1, l.z + 1).filter((c) => near(l, c) && c.kind !== 'box' && l.y - c.y1 > -0.5 && l.y - c.y1 < 1.5 && l.y - ground(l.x, l.z) > 6);
        if (!under.length) continue;
        towers++;
        const alone = { ...w, colliders: [], near: () => under };
        for (let k = 0; k < 16; k++) for (const out of [12, 20, 30]) {
          const [x, z] = [l.x + Math.cos((k * Math.PI) / 8) * out, l.z + Math.sin((k * Math.PI) / 8) * out];
          const at = { x, y: ground(x, z) + CHEST, z };
          if (raycast({ ...alone, near: () => [] }, at, l) < 1) continue; // (the land's own rise)
          expect(clearOf(alone, at, l, pull, lift), `${a.bosses[0]}: ${l.x.toFixed(0)}, ${l.z.toFixed(0)} from ${out} m`).toBe(true);
        }
      }
    }
    expect(towers).toBeGreaterThan(3);
  }, 60_000);
});
