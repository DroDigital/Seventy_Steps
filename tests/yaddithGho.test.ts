/**
 * The crypt on Yaddith-Gho (2026-12-22, asked: "make the whole boss room look better as well"; data/yaddithGho.ts, render/yaddithGho/): it is
 * drawn in place of the kit's walls, floor and pillars, and what one walks into there is the dungeon's own. So what is drawn has to stand
 * where the dungeon's colliders do, all of it and nothing more; its floor has to be level enough for the fight's decals; its doorway
 * open, with a floor; and its look unlike any realm's.
 */
import * as THREE from 'three';
import { acceleratedRaycast, MeshBVH } from 'three-mesh-bvh';
import { beforeAll, describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng';
import { drain } from '../src/core/slicer';
import { HALL_LOOKS } from '../src/data/hallLooks';
import { LOOKS, type Look } from '../src/data/looks';
import { getEntity } from '../src/data/registry';
import { DUNGEON } from '../src/data/tuning';
import { CRYPT } from '../src/data/yaddithGho';
import type { Particles } from '../src/render/particles';
import { createFightViews } from '../src/render/fightViews';
import { fogOf } from '../src/render/volumetricFog';
import { ANOMALY_HUES, luma, rgbToHsv } from '../src/render/palette';
import { gradeTint, gradeTints } from '../src/render/realmPalette';
import { lookAt } from '../src/render/realmLook';
import { BURNING } from '../src/render/shaders/stoneGaze';
import { worldUniforms } from '../src/render/worldMaterial';
import { aboutCrypt, cryptOf, isCrypts, within } from '../src/render/yaddithGho/crypt';
import { emberMaterial } from '../src/render/yaddithGho/embers';
import { layFlags, fireUnder } from '../src/render/yaddithGho/floor';
import { hallPieces, type HallPieces } from '../src/render/yaddithGho/hall';
import { lavaPool } from '../src/render/yaddithGho/lava';
import { stonework } from '../src/render/yaddithGho/mason';
import { standingStone } from '../src/render/yaddithGho/standingStone';
import { layWall, WALL, WALL_SIDES } from '../src/render/yaddithGho/walls';
import { spawnPool } from '../src/systems/hazards';
import { colliderGap, raycast } from '../src/world/colliders';
import { bossStages } from '../src/world/bossStages';
import { worldLayout } from '../src/world/placements';
import { hallAt } from '../src/world/terrain';
import { drawn } from '../src/world/wallJoins';
import { createWorldCollision } from '../src/world/worldCollision';
import { bossGame } from './bossHelpers';

const dungeon = worldLayout().dungeons.find((d) => cryptOf(d.layout))!;
const room = cryptOf(dungeon.layout)!;
const mid = { x: room.x, y: room.level, z: room.z };
const inner = room.half - DUNGEON.wall / 2; // to the faces of its walls
const points = (g: THREE.BufferGeometry): THREE.Vector3[] => {
  const p = g.getAttribute('position');
  return Array.from({ length: p.count }, (_, i) => new THREE.Vector3(p.getX(i) - mid.x, p.getY(i) - mid.y, p.getZ(i) - mid.z));
};

describe('the crypt on Yaddith-Gho', () => {
  let hall: HallPieces;
  let solid: THREE.Mesh[];
  const steps: number[] = [];
  beforeAll(() => {
    const job = hallPieces(room, dungeon.parts, dungeon.decor);
    let step = job.next();
    for (; !step.done; step = job.next()) steps.push(steps.length);
    hall = step.value;
    const seen = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
    solid = [hall.stone, hall.carved].map((g) => {
      const mesh = new THREE.Mesh(g, seen);
      g.boundsTree = new MeshBVH(g, { indirect: true }); // (every face tried for every ray took this file near its limit; `indirect` leaves the faces in their order)
      mesh.raycast = acceleratedRaycast;
      return mesh;
    });
  });

  /** All that is drawn, cut through at a height: where each face it meets runs, in the hall's own frame. */
  const cuts = new Map<number, Float32Array>();
  function cut(y: number): Float32Array {
    const had = cuts.get(y);
    if (had) return had;
    const lines: number[] = [];
    for (const g of [hall.stone, hall.carved]) {
      const [p, index] = [g.getAttribute('position').array, g.index!.array];
      for (let i = 0; i < index.length; i += 3) {
        const at: number[] = [];
        for (let e = 0; e < 3; e++) {
          const [a, b] = [index[i + e] * 3, index[i + ((e + 1) % 3)] * 3];
          const [ya, yb] = [p[a + 1] - mid.y - y, p[b + 1] - mid.y - y];
          if (ya < 0 === yb < 0) continue;
          const t = ya / (ya - yb);
          at.push(p[a] + (p[b] - p[a]) * t - mid.x, p[a + 2] + (p[b + 2] - p[a + 2]) * t - mid.z);
        }
        if (at.length === 4) lines.push(...at);
      }
    }
    const out = new Float32Array(lines);
    cuts.set(y, out);
    return out;
  }

  /** How far off the first thing is that stands at a height `y`, from `(x, z)` the way `(sx, sz)`. */
  function meets(x: number, y: number, z: number, sx: number, sz: number): number {
    const l = cut(y);
    let first = Infinity;
    for (let i = 0; i < l.length; i += 4) {
      const [ax, az, ex, ez] = [l[i] - x, l[i + 1] - z, l[i + 2] - l[i], l[i + 3] - l[i + 1]];
      const d = sx * ez - sz * ex;
      if (Math.abs(d) < 1e-9) continue;
      const [far, on] = [(ax * ez - az * ex) / d, (ax * sz - az * sx) / d];
      if (far > 0 && far < first && on >= 0 && on <= 1) first = far;
    }
    return first;
  }

  /** How far from `at` (in the hall's own frame), going `way`, the first thing drawn is. */
  function sees(at: readonly [number, number, number], way: readonly [number, number, number], far = 60): number {
    const ray = new THREE.Raycaster(new THREE.Vector3(mid.x + at[0], mid.y + at[1], mid.z + at[2]), new THREE.Vector3(...way).normalize(), 0, far);
    return ray.intersectObjects(solid)[0]?.distance ?? Infinity;
  }

  it('is the hall of the god it is told of', () => {
    expect(getEntity(CRYPT.boss)).toBeDefined();
    expect(hallAt(room.x, room.z)).toBe(CRYPT.boss);
    expect(hallAt(room.x, room.z - 200)).toBeNull();
  });

  it('is laid a piece at a time, and stays inside its own walls', () => {
    expect(steps.length).toBeGreaterThan(20);
    const out = room.half + WALL.thick / 2 + 0.35; // (a prism's end may stand a little out of a wall's outer face, where nobody comes)
    for (const g of [hall.stone, hall.carved, hall.fire]) {
      for (const p of points(g)) {
        expect(Number.isFinite(p.x + p.y + p.z)).toBe(true);
        if (Math.max(Math.abs(p.x), Math.abs(p.z)) > out) expect.fail(`${p.x.toFixed(2)}, ${p.y.toFixed(2)}, ${p.z.toFixed(2)} is outside the walls`);
      }
    }
  });

  it('costs no more than its share of a picture', () => {
    const triangles = [hall.stone, hall.carved, hall.fire].reduce((n, g) => n + (g.index ? g.index.count : g.getAttribute('position').count) / 3, 0);
    expect(triangles).toBeLessThan(110_000);
  });

  it('has a floor flat enough for what a fight lays on it, and whole but for its joints', () => {
    const w = stonework({ x: 0, z: 0 });
    drain(layFlags(w, fireUnder(room).plan, inner, mid, createRng(1)));
    for (const p of points(w.done())) expect(p.y).toBeLessThanOrEqual(CRYPT.floor.top + 0.001);
    let open = 0;
    const [across, all] = [40, 41 * 41];
    for (let i = 0; i <= across; i++) for (let k = 0; k <= across; k++) {
      const [x, z] = [((i / across) * 2 - 1) * (inner - 0.6), ((k / across) * 2 - 1) * (inner - 0.6)];
      if (sees([x, 0.06, z], [0, -1, 0], 0.4) > 0.1) open++;
    }
    expect(open / all).toBeLessThan(0.12); // (the joints, and the burst door's cracks)
  });

  it('stands where one walks into it: something is seen wherever one is stopped, and one is stopped by whatever is seen', () => {
    const w = createWorldCollision();
    const about = w.near!(mid.x - 26, mid.z - 26, mid.x + 26, mid.z + 26).filter((c) => (c.kind === 'box' ? c.min.y : c.y0) < mid.y + 1 && (c.kind === 'box' ? c.max.y : c.y1) > mid.y + 1);
    const heights = [0.45, 0.7, 1, 1.3]; // (what lies lower is walked over)
    /** How far the nearest thing drawn is from a place. */
    const drawnBy = (x: number, z: number): number => {
      let least = Infinity;
      for (const y of heights) {
        const l = cut(y);
        for (let i = 0; i < l.length; i += 4) {
          const [ax, az, ex, ez] = [x - l[i], z - l[i + 1], l[i + 2] - l[i], l[i + 3] - l[i + 1]];
          const t = Math.min(1, Math.max(0, (ax * ex + az * ez) / (ex * ex + ez * ez || 1)));
          least = Math.min(least, (ax - ex * t) ** 2 + (az - ez * t) ** 2);
        }
      }
      return Math.sqrt(least);
    };
    const [unseen, unmet]: [Map<string, string>, Map<string, string>] = [new Map(), new Map()];
    const spot = (x: number, z: number): string => `${x.toFixed(1)}, ${z.toFixed(1)}`;
    for (const [x0, z0] of [[0, 0], [12, -3], [-12, -3], [3, 17], [-13, 14.5], [0, -15]]) {
      const from = { x: mid.x + x0, y: mid.y + 1, z: mid.z + z0 };
      for (let k = 0; k < 360; k++) {
        const [sx, sz] = [Math.sin((k / 180) * Math.PI), Math.cos((k / 180) * Math.PI)];
        const a = 60 * raycast(w, from, { x: from.x + sx * 60, y: from.y, z: from.z + sz * 60 });
        const [px, pz] = [x0 + sx * a, z0 + sz * a];
        if (Math.max(Math.abs(px), Math.abs(pz)) < inner + 0.05) { // (not out by the doorway)
          const gap = drawnBy(px, pz);
          if (gap > 0.5) unseen.set(`${Math.round(px)},${Math.round(pz)}`, `stopped at ${spot(px, pz)}, ${gap.toFixed(2)} m from anything`);
        }
        const b = Math.min(...heights.map((y) => meets(x0, y, z0, sx, sz)));
        const [qx, qz] = [x0 + sx * b, z0 + sz * b];
        if (Math.max(Math.abs(qx), Math.abs(qz)) < inner) {
          const gap = Math.min(...about.map((c) => colliderGap(c, mid.x + qx, mid.z + qz)));
          if (gap > 0.35) unmet.set(`${Math.round(qx)},${Math.round(qz)}`, `a thing at ${spot(qx, qz)}, ${gap.toFixed(2)} m from what stops one`);
        }
      }
    }
    expect([...unseen.values()]).toEqual([]);
    expect([...unmet.values()]).toEqual([]);
  });

  it('keeps its walls\' prisms out of the hall', () => {
    for (const side of WALL_SIDES) {
      const w = stonework({ x: 0, z: 0 });
      drain(layWall(w, side, room.half, mid, [], createRng(7)));
      const deep = Math.max(...points(w.done()).map((p) => inner - Math.max(Math.abs(p.x), Math.abs(p.z))));
      expect(deep, side).toBeLessThan(WALL.proud + 0.12);
    }
  });

  it('is entered by an open doorway, with a floor in it', () => {
    const w = DUNGEON.door / 2 - 0.05;
    for (const u of [-1, -0.5, 0, 0.5, 1]) {
      for (const y of [0.1, 1, 2, 3, DUNGEON.lintel - 0.1]) expect(sees([u * w, y, 1 - inner], [0, 0, -1], 2.1), `at ${u}, ${y} up`).toBe(Infinity);
      for (let d = inner - 0.4; d < room.half; d += 0.1) expect(sees([u * w * 0.95, 0.5, -d], [0, -1, 0]), `at ${u}, ${d.toFixed(1)} out`).toBeLessThan(0.75);
    }
    expect(sees([0, DUNGEON.lintel + 0.5, 1 - inner], [0, 0, -1])).toBeLessThan(2); // and something over it
  });

  it('takes the place of its own room\'s parts, and of no other\'s', () => {
    const whole = drawn(dungeon.parts);
    const left = aboutCrypt(room, whole);
    expect(left.some((p) => p.part.room === room.index)).toBe(false);
    const others = whole.filter((p) => p.part.room !== room.index);
    expect(others.length - left.length).toBeGreaterThan(0); // (the wall one enters by is its neighbour's)
    expect(others.length - left.length).toBeLessThan(6);
    for (const { part } of left) {
      if (part.shape !== 'box' || part.look !== 'wall') continue;
      const [x, z] = [(part.min.x + part.max.x) / 2, (part.min.z + part.max.z) / 2];
      expect(within(room, x, z), `a wall at ${(x - mid.x).toFixed(1)}, ${(z - mid.z).toFixed(1)}`).toBe(false);
    }
  });

  it('holds the trap-door, T\'yog and the people of K\'naa, each a thing one walks into', () => {
    const own = dungeon.decor.filter((p) => isCrypts(room, p));
    const count = (id: string): number => own.filter((p) => p.set?.id === id).length;
    expect([count('trapdoor'), count('tyog')]).toEqual([1, 1]);
    expect(count('petrified')).toBeGreaterThanOrEqual(12);
    expect(dungeon.decor.filter((p) => within(room, p.x, p.z)).length).toBe(own.length); // nothing else of the kit's stands in it
  });

  it('is lit from below, in every stone that is near a fire', () => {
    const glow = hall.stone.getAttribute('aGlow').array;
    let lit = 0;
    for (let i = 0; i < glow.length; i += 3) {
      expect(glow[i + 1]).toBeLessThanOrEqual(1e-6); // it comes from under them
      if (Math.hypot(glow[i], glow[i + 1], glow[i + 2]) > 0.01) lit++;
    }
    expect(lit / (glow.length / 3)).toBeGreaterThan(0.6);
  });

  it('raises the stones one hides behind where the fight does, bleached toward him', () => {
    const at = { x: mid.x + 10.9, y: mid.y, z: mid.z + 3.6 };
    const stone = standingStone(at, mid);
    const box = new THREE.Box3().setFromObject(stone);
    expect(box.max.y).toBeGreaterThan(6.4);
    expect(box.max.y).toBeLessThan(7.6);
    expect(Math.max(-box.min.x, box.max.x, -box.min.z, box.max.z)).toBeLessThan(1.35); // (its collider is 1.8 m square)
  });
});

describe('the lava that runs out of it', () => {
  it('is drawn as lava where his fires burn, over all the ground that hurts, and goes black as it is spent; no other fire is', () => {
    for (const [id, lava] of [['ghatanothoa', true], ['yeb', false]] as const) {
      const b = bossGame(id);
      const scene = new THREE.Scene();
      const views = createFightViews(scene, b.g, {} as Particles);
      const pool = spawnPool(b.g, b.boss, 'enemy', b.g.ecs.c.transform.get(b.boss)!.pos, { radius: 1.35, life: 180, tick: 24, damage: 1, fire: true });
      views.update(0, 0);
      const drawn = scene.children.find((o) => o.name === 'lava');
      expect(!!drawn, `${id} leaves lava`).toBe(lava);
      if (!drawn) continue;
      expect(drawn.scale.x).toBeGreaterThanOrEqual(1.35);
      const hot = drawn.scale.y;
      b.g.ecs.c.hazard.get(pool)!.life = 20;
      views.update(0, 1);
      expect(drawn.scale.y).toBeLessThan(hot * 0.5);
    }
  });

  it('is marked, as the fire in the joints is, so that his sight turns neither to ash; and the mark is read as nothing else', () => {
    const kept = Math.round(BURNING * 255) / 255; // as the picture holds it
    expect(Math.abs(kept - BURNING)).toBeLessThan(0.006); // (within what the post pass takes for it)
    expect(kept).toBeGreaterThan(0.9); // below it, a body
    expect(kept).toBeLessThan(0.92 - 0.006); // from there up, wet ground
    for (const m of [lavaPool(1).material as THREE.ShaderMaterial, emberMaterial()]) {
      expect(m.fragmentShader).toContain(`uMarkCharacters > 0.5 ? ${BURNING}`);
      expect(m.uniforms.uMarkCharacters).toBe(worldUniforms.uMarkCharacters);
    }
  });
});

describe('the looks of the halls that have one of their own', () => {
  const hueGap = (a: number, b: number): number => Math.min(Math.abs(a - b), 1 - Math.abs(a - b));
  const reads = (c: readonly [number, number, number]): boolean => {
    const [h, s, v] = rgbToHsv(c);
    return s > 0.3 && v > 0.08 && ANOMALY_HUES.some((a) => hueGap(h, a) < 0.1);
  };
  const signature = (l: Look): number[] => {
    const t = gradeTints(l);
    return [0.12, 0.3, 0.6].flatMap((b) => gradeTint(t, b).map((c) => c * b));
  };

  const apart = (one: Look, other: Look): number => {
    const [a, b] = [signature(one), signature(other)];
    return Math.sqrt(a.reduce((s, x, k) => s + (x - b[k]) ** 2, 0));
  };

  // (2026-12-25: there was one, held a tenth from every realm; now every boss's hall has its own, and a hall is seen as one steps in out of its own realm:
  // it stands the tenth from that one, as two realms do from each other, and is no other realm's or hall's picture over again)
  it('are unlike their realm\'s, no two of them alike, and light nothing in a colour the isolation takes for an anomaly (tests/palette.test.ts asks the same of the realms)', () => {
    const own = new Map(bossStages().filter((s) => s.kind === 'hall').map((s) => [s.boss, s.region]));
    for (const [id, { look }] of Object.entries(HALL_LOOKS)) {
      expect(own.has(id), `${id}: a boss with a hall`).toBe(true);
      for (const [realm, l] of Object.entries(LOOKS)) expect(apart(look, l), `${id} and ${realm}`).toBeGreaterThan(realm === own.get(id) ? 0.1 : 0.03);
      for (const [other, l] of Object.entries(HALL_LOOKS)) if (other !== id) expect(apart(look, l.look), `${id} and ${other}`).toBeGreaterThan(0.03);
      for (const [what, c] of [['ambient', look.ambient], ['moon', look.moon], ['horizon', look.horizon], ['zenith', look.zenith], ['far', look.far]] as const) expect(reads(c), `${id}: ${what}`).toBe(false);
      expect(look.native, id).toBeLessThan(0.8);
      expect(luma(look.grade[3]), id).toBeGreaterThan(0.7);
    }
  });

  it('are laid while the camera is in that hall, and its mist with them', () => {
    const own = HALL_LOOKS.ghatanothoa;
    expect(lookAt('rlyeh', false, 'ghatanothoa')).toBe(own.look);
    expect(lookAt('rlyeh', false, null)).toBe(LOOKS.rlyeh);
    expect(lookAt('rlyeh', false, 'dagon')).toBe(LOOKS.rlyeh);
    expect(fogOf('rlyeh', false, null, 'ghatanothoa')).toMatchObject({ ...own.mist, color: own.look.mist });
    expect(fogOf('rlyeh', false, null, null)).toEqual(fogOf('rlyeh', false));
  });
});
