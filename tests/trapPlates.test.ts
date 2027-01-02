/**
 * What is stepped on (2026-12-31, asked: the plates "nearly invisible, thereby requiring players to exercise greater caution"; world/plateBeds.ts,
 * render/traps/plates.ts): a piece of the floor itself, laid true to the floor that is drawn, with no hole left about it and nothing that shines on it; and a trap
 * is each dungeon's own.
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { DUNGEON_TRAPS, TRAP_FORMS } from '../src/data/dungeonTraps';
import { PLATE_LOOK } from '../src/data/trapLooks';
import { TRAP } from '../src/data/tuning';
import { floorJoints, nearestJoint } from '../src/render/floorInlay';
import { siteOrigin } from '../src/render/siteMaterials';
import { dungeonPieces } from '../src/render/siteMeshes';
import { giveOf, type PlateGeo } from '../src/render/traps/plates';
import { roomSpots } from '../src/world/dungeonParts';
import { roomPoint } from '../src/world/dungeonKit';
import { worldLayout } from '../src/world/placements';
import { bedOf, isTrodden, onBed, seatsNear } from '../src/world/plateBeds';
import { trapPlan } from '../src/world/trapPlan';

const trodden = worldLayout().dungeons.flatMap((d) => (trapPlan(d)?.pieces ?? []).flatMap((p, piece) => (isTrodden(p.kind) ? [{ d, p, piece }] : [])));
const named = (x: (typeof trodden)[number]): string => `${x.d.layout.def.id}/${x.d.layout.rooms[x.p.room]!.def.id} ${x.p.kind}`;

describe('the traps’ forms', () => {
  it('are each dungeon’s own, and every one made is somewhere', () => {
    const all = Object.values(DUNGEON_TRAPS).flatMap((s) => s.traps);
    expect(new Set(all.map((t) => t.form)).size).toBe(all.length);
    for (const t of all) expect(TRAP_FORMS[t.kind] as readonly string[], t.form).toContain(t.form);
    expect(all.length).toBe(Object.values(TRAP_FORMS).flat().length);
  });
});

describe('what is stepped on', () => {
  it('lies in its floor: every spike bed, dart plate and boulder’s plate, and nothing else', () => {
    expect(trodden.length).toBeGreaterThan(20);
    for (const x of trodden) expect(x.p.bed, named(x)).toBeDefined();
    for (const d of worldLayout().dungeons) for (const p of trapPlan(d)?.pieces ?? []) if (!isTrodden(p.kind)) expect(p.bed).toBeUndefined();
  });

  it('where it is a flag, is one of the floor’s own, its edges on the joints that are drawn', () => {
    const flags = trodden.filter((x) => x.p.bed!.how === 'cut' && x.p.bed!.floor === 'slab');
    expect(flags.length).toBeGreaterThan(0);
    for (const x of flags) {
      const joints = floorJoints('slab', siteOrigin(x.d.layout.origin));
      for (const [c, lines] of [[x.p.at.x, joints.x], [x.p.at.z, joints.z]] as const) for (const side of [-1, 1]) {
        const edge = c + side * x.p.bed!.half;
        expect(Math.abs(nearestJoint(edge, lines)! - edge), named(x)).toBeLessThan(0.03);
      }
    }
  });

  it('is never at the foot of a chest', () => {
    for (const x of trodden) {
      const r = x.d.layout.rooms[x.p.room]!;
      const { tome } = roomSpots(r);
      for (const v of [tome[1], -tome[1]]) {
        const q = roomPoint(r, tome[0], v);
        expect(Math.hypot(q.x - x.p.at.x, q.z - x.p.at.z), named(x)).toBeGreaterThan(1.25);
      }
    }
  });

  it('is pressed from its middle to a toe over its edge, and no farther', () => {
    const flag = bedOf('darts', 'slab', false);
    expect(flag).toMatchObject({ how: 'cut', turn: 0 });
    expect(onBed(flag, 0, 0, 0.4)).toBe(true);
    expect(onBed(flag, flag.half + TRAP.toe - 0.01, 0, 0.4)).toBe(true);
    expect(onBed(flag, flag.half + TRAP.toe + 0.01, 0, 0.4)).toBe(false);
    const wood = bedOf('darts', 'parquet', false);
    expect(onBed(wood, wood.half * Math.SQRT2, 0, 0.4)).toBe(true); // (a square on its corner)
    expect(onBed(wood, wood.half, wood.half, 0.4)).toBe(false);
    expect(bedOf('spikes', 'mud', false).how).toBe('soft');
    expect(bedOf('spikes', 'keyed', false).how).toBe('still');
    expect(seatsNear(flag, 3.2, 7.9, { x: 0, z: 0 })[0]).toEqual({ x: 3.5, z: 7.5 });
  });

  it('is cut out of the floor and laid back in it: the floor is whole about it, it shines with nothing, and it is a hair off its neighbours at rest', () => {
    const ids = new Set(trodden.map((x) => x.d.layout.def.id));
    const [a, b, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    for (const id of ids) {
      const d = worldLayout().dungeons.find((x) => x.layout.def.id === id)!;
      const job = dungeonPieces(d, []);
      let next = job.next();
      while (!next.done) next = job.next();
      const groups = next.value as Map<string, THREE.BufferGeometry[]>;
      const mine = trodden.filter((x) => x.d === d && x.p.bed!.how !== 'still');
      const beds = [...groups].flatMap(([group, list]) => list.filter((g) => g.userData.plate).map((geo) => ({ group, geo, plate: geo.userData.plate as PlateGeo })));
      expect(beds.some((q) => /[~^!]$|lamp|glow/.test(q.group)), `${id}: a bed of its floor's own matter`).toBe(false);
      for (const x of mine) {
        const { at, bed } = x.p;
        const own = beds.filter((q) => q.plate.piece === x.piece);
        expect(own.length, `${named(x)}: cut`).toBeGreaterThan(0);
        /** Whether a face that looks up lies over (px, pz), at the floor's height. */
        const over = (geo: THREE.BufferGeometry, px: number, pz: number): boolean => {
          const [pos, nor, index] = [geo.getAttribute('position'), geo.getAttribute('normal'), geo.index];
          const n = index ? index.count : pos.count;
          for (let t = 0; t < n; t += 3) {
            const [i, j, k] = [0, 1, 2].map((q) => (index ? index.getX(t + q) : t + q)) as [number, number, number];
            if (nor.getY(i) < 0.8) continue;
            a.fromBufferAttribute(pos, i);
            if (Math.abs(a.y - at.y) > 0.1) continue;
            b.fromBufferAttribute(pos, j);
            c.fromBufferAttribute(pos, k);
            const s = (u: THREE.Vector3, v: THREE.Vector3): number => (v.x - u.x) * (pz - u.z) - (v.z - u.z) * (px - u.x);
            const [e, f, g] = [s(a, b), s(b, c), s(c, a)];
            if ((e >= -1e-6 && f >= -1e-6 && g >= -1e-6) || (e <= 1e-6 && f <= 1e-6 && g <= 1e-6)) return true;
          }
          return false;
        };
        const near = [...groups.values()].flat().filter((g) => {
          g.computeBoundingBox();
          const q = g.boundingBox!;
          return q.min.x < at.x + 2 && q.max.x > at.x - 2 && q.min.z < at.z + 2 && q.max.z > at.z - 2 && q.min.y < at.y + 0.1 && q.max.y > at.y - 0.1;
        });
        for (let i = 0; i < 15; i++) for (let k = 0; k < 15; k++) {
          const [px, pz] = [at.x + (i - 7) * 0.183 + 0.004, at.z + (k - 7) * 0.183 + 0.003];
          const [dx, dz] = [px - at.x, pz - at.z];
          const [co, si] = [Math.cos(bed!.turn), Math.sin(bed!.turn)];
          const out = Math.max(Math.abs(dx * co - dz * si), Math.abs(dx * si + dz * co)) - bed!.half;
          if (bed!.how === 'cut' && Math.abs(out) < 0.02) continue; // (its open joint)
          expect(near.some((g) => over(g, px, pz)), `${named(x)}: floor at (${dx.toFixed(2)}, ${dz.toFixed(2)})`).toBe(true);
        }
      }
    }
    for (const [k, tone] of Object.entries(PLATE_LOOK.tone)) expect(tone, `${k}: hardly darker`).toBeGreaterThanOrEqual(0.88);
    for (const [k, worn] of Object.entries(PLATE_LOOK.soft.worn)) expect(worn, `${k}: and always something to find`).toBeGreaterThanOrEqual(0.2);
    expect(PLATE_LOOK.cut.low + PLATE_LOOK.cut.joint).toBeLessThan(0.02);
    expect(giveOf(bedOf('spikes', 'mud', false), 0, 0)).toBe(1);
    expect(giveOf(bedOf('spikes', 'mud', false), TRAP.spikes.half + PLATE_LOOK.soft.rim, 0)).toBe(0);
  }, 240_000);
});
