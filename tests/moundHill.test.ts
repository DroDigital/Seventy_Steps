import { describe, expect, it } from 'vitest';
import { getRegion, REGIONS } from '../src/data/regions';
import { DUNGEON, PLAYER } from '../src/data/tuning';
import { hillHeight, hillTiles } from '../src/render/hillMesh';
import { hillWorks } from '../src/render/hillWorks';
import { colliderBounds, resolveCapsule } from '../src/world/colliders';
import { floorRange } from '../src/world/dungeonKit';
import { beforeMouth, cutAt, HILL, hillAt, hillOf, hillOver, inCut, riseAt, smoothRise, underHill, type Hill } from '../src/world/moundHill';
import { worldLayout, type Dungeon } from '../src/world/placements';
import { propColliders } from '../src/world/props';
import { regionPlan } from '../src/world/regionPlan';
import { ground, surface } from '../src/world/terrain';
import { createWorldCollision } from '../src/world/worldCollision';
import { DIRS, rectDistance } from '../src/world/worldMap';

/** Every dungeon under a hill. */
const hills = (): { d: Dungeon; h: Hill }[] => worldLayout().dungeons.flatMap((d) => { const h = hillOf(d.layout); return h ? [{ d, h }] : []; });

describe('the hill over a barrow (2026-12-23: a dome a room on a rim as level as a table)', () => {
  it('lies over every roofed mound room, its walls and the roof they bear', () => {
    let rooms = 0;
    for (const { d, h } of hills()) {
      for (const r of d.layout.rooms) {
        if (!underHill(d.layout, r)) continue;
        rooms++;
        const top = Math.max(0, floorRange(r)[1] + DUNGEON.height + 0.45 - d.layout.base); // the roof's slab (dungeonKit.ts)
        for (let x = r.rect.x0; x <= r.rect.x1; x += 0.5) for (let z = r.rect.z0; z <= r.rect.z1; z += 0.5) expect(riseAt(h, x, z), `${d.layout.def.id}/${r.def.id} at ${x}, ${z}`).toBeGreaterThan(top);
      }
    }
    expect(rooms).toBeGreaterThan(80);
  });

  it('is one landform: no step from one point to the next but where the rock breaks it, and it comes down to the land all round', () => {
    for (const { d, h } of hills()) {
      let [steps, cliffs] = [0, 0];
      for (let j = 0; j < h.nz - 1; j++) for (let i = 0; i < h.nx - 1; i++) {
        const k = j * h.nx + i;
        for (const q of [k + 1, k + h.nx]) {
          steps++;
          if (Math.abs(h.rise[k]! - h.rise[q]!) > 2.6) cliffs++;
        }
        if (i === 0 || j === 0 || i === h.nx - 2 || j === h.nz - 2) expect(h.rise[k], `${d.layout.def.id}: its field ends on the land`).toBeLessThan(0.02);
      }
      expect(cliffs / steps, d.layout.def.id).toBeLessThan(0.004);
    }
  });

  it('meets the land at its foot: where its rise is spent it is within a hand of the ground', () => {
    for (const { h } of hills()) for (let j = 0; j < h.nz - 1; j += 2) for (let i = 0; i < h.nx - 1; i += 2) {
      const [x, z] = [h.x0 + i, h.z0 + j];
      const r = riseAt(h, x, z);
      if (r > 0.2 || !hillAt(h, x + 0.01, z + 0.01)) continue;
      expect(Math.abs(hillHeight(h, x, z, surface) - surface(x, z))).toBeLessThan(0.4);
    }
  });

  it('stops feet: no body stands where it has risen past the knee', () => {
    const world = createWorldCollision();
    let tried = 0;
    for (const { d, h } of hills()) for (let j = 1; j < h.nz - 1; j += 2) for (let i = 1; i < h.nx - 1; i += 2) {
      const [x, z] = [h.x0 + i + 0.5, h.z0 + j + 0.5];
      if (!hillAt(h, x, z) || smoothRise(h, x, z) < 1.4 || ground(x, z) !== surface(x, z) || d.layout.rooms.some((r) => rectDistance(r.rect, x, z) < 0.6)) continue;
      if (h.mouths.some((m) => { const w = beforeMouth(m, x, z); return w.o > 0 && w.o < HILL.brow + 1 && Math.abs(w.a) < HILL.mouth; })) continue; // under the brow is the way in
      const pos = { x, y: ground(x, z), z };
      tried++;
      for (let k = 0; k < 6; k++) resolveCapsule(world, pos, PLAYER.radius, PLAYER.height);
      expect(Math.hypot(pos.x - x, pos.z - z), `${d.layout.def.id} at ${x}, ${z} (${smoothRise(h, x, z).toFixed(1)} m of earth)`).toBeGreaterThan(0.05);
    }
    expect(tried).toBeGreaterThan(2000);
  });

  it('its way in is open the whole way out, and a body walks it', () => {
    const world = createWorldCollision();
    let mouths = 0;
    for (const { d, h } of hills()) for (const m of h.mouths) {
      mouths++;
      for (let o = 0; o <= 10; o += 0.5) for (const a of [-1.2, 0, 1.2]) {
        const n = DIRS[m.side];
        const at = { x: m.x + n.x * o + (n.x ? 0 : a), y: 0, z: m.z + n.z * o + (n.z ? 0 : a) };
        expect(Math.abs(beforeMouth(m, at.x, at.z).o - o)).toBeLessThan(1e-6);
        if (o > HILL.brow && Math.abs(a) < cutAt(o)) expect(inCut(m, at.x, at.z) || o >= HILL.foot[1] * 1.5).toBe(true);
        at.y = ground(at.x, at.z);
        const pos = { ...at };
        resolveCapsule(world, pos, PLAYER.radius, PLAYER.height);
        expect(Math.hypot(pos.x - at.x, pos.z - at.z), `${d.layout.def.id}: ${o} m out, ${a} aside`).toBeLessThan(0.02);
      }
    }
    expect(mouths).toBeGreaterThan(6);
  });

  it('nothing of the land stands in it, and what stands on it stands at its height', () => {
    const own = new Set(hills().flatMap(({ d }) => d.outside));
    for (const r of REGIONS) for (const p of [...regionPlan(r).props.values()].flat()) if (!own.has(p)) expect(hillOver(worldLayout().dungeons, p.x, p.z), `${r.id}: a ${p.kind} at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`).toBeLessThan(1); // (a tree at its very foot stands in it to the root)
    let stood = 0;
    for (const { d, h } of hills()) for (const p of d.outside) {
      const y = d.layout.base + (hillAt(h, p.x, p.z) ? riseAt(h, p.x, p.z) : 0);
      expect(p.y, `${d.layout.def.id}: ${p.set?.id ?? p.kind}`).toBeLessThan(y + 0.05);
      expect(p.y, `${d.layout.def.id}: ${p.set?.id ?? p.kind}`).toBeGreaterThan(y - 1.6);
      for (const o of d.layout.doors) if (!o.b) for (const c of propColliders(p)) {
        const b = colliderBounds(c);
        const { a, o: out } = beforeMouth(o, (b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2);
        expect(out > 0 && out < 14 && Math.abs(a) < 2.6, `${d.layout.def.id}: ${p.set?.id ?? p.kind} before its way in`).toBe(false);
      }
      stood++;
    }
    expect(stood).toBeGreaterThan(200);
  });

  it('is drawn whole: finite, its faces upward, and every barrow with a way in has a front built before it', () => {
    for (const { d, h } of hills()) {
      const job = hillTiles(h, getRegion(d.layout.region)!, surface);
      let step = job.next();
      while (!step.done) step = job.next();
      expect(step.value.length).toBeGreaterThan(0);
      for (const g of step.value) {
        for (const name of ['position', 'normal', 'uv', 'color', 'aSplat', 'aEdge']) for (const v of g.getAttribute(name)!.array) if (!Number.isFinite(v)) throw new Error(`${d.layout.def.id}: ${name} is not a number`);
        const [pos, nor, ix] = [g.getAttribute('position'), g.getAttribute('normal'), g.index!];
        for (let i = 0; i < ix.count; i += 3) { // each face wound the way it is lit
          const [a, b, c] = [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)];
          const [ux, uy, uz] = [pos.getX(b) - pos.getX(a), pos.getY(b) - pos.getY(a), pos.getZ(b) - pos.getZ(a)];
          const [vx, vy, vz] = [pos.getX(c) - pos.getX(a), pos.getY(c) - pos.getY(a), pos.getZ(c) - pos.getZ(a)];
          const up = uz * vx - ux * vz; // (a cut's face stands upright, and looks the way its normal does; all the rest looks up)
          const bad = nor.getY(a) > 0 ? up <= 0 : (uy * vz - uz * vy) * nor.getX(a) + (ux * vy - uy * vx) * nor.getZ(a) < -1e-6;
          if (bad) throw new Error(`${d.layout.def.id}: a face turned inside out at ${pos.getX(a)}, ${pos.getZ(a)}`);
        }
      }
      const { groups } = hillWorks(d.layout, h);
      expect(groups.size > 0, d.layout.def.id).toBe(h.mouths.length > 0);
      for (const geos of groups.values()) for (const g of geos) for (const v of g.getAttribute('position')!.array) if (!Number.isFinite(v)) throw new Error(`${d.layout.def.id}: its works are not a number`);
      const heaps = new Map<string, number>(); // nor does it lie in one heap (2026-12-23: a keep's walls, turned after they were handed over, all stood at the crest's middle)
      for (const geos of groups.values()) for (const g of geos) {
        g.computeBoundingBox();
        const b = g.boundingBox!;
        const at = `${((b.min.x + b.max.x) / 2).toFixed(2)}, ${((b.min.z + b.max.z) / 2).toFixed(2)}`;
        heaps.set(at, (heaps.get(at) ?? 0) + 1);
      }
      expect(Math.max(0, ...heaps.values()), d.layout.def.id).toBeLessThan(16);
    }
  });
});
