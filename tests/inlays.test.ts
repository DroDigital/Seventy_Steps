import { describe, expect, it } from 'vitest';
import { FILLET, floorInlay, floorJoints, inlayLay, NEAR, nearestJoint, SNAP, type Lay } from '../src/render/floorInlay';
import { formField } from '../src/render/reliefForm';
import { siteOrigin, SITE_SEED } from '../src/render/siteMaterials';
import { kitOfRoom } from '../src/world/dungeonKit';
import { roomStyle } from '../src/world/roomStyle';
import { worldLayout } from '../src/world/placements';
import type { BoxPart, CylPart } from '../src/world/dungeonParts';

/**
 * Round 45: a floor's inlays lie in one plane, a few centimetres over the slabs, and are drawn nearer than them by
 * the offset in the depth buffer; two of them over the same ground fight each other at their edge (the laboratory
 * of the alchemist's cellars: a gilt frame laid over the rug it bordered, and the frame's inner edge flickered as
 * the investigator walked). So none lies over another.
 */
describe('floor inlays', () => {
  it('no inlay lies over another, as laid on the flags', () => {
    const found: string[] = [];
    for (const d of worldLayout().dungeons) {
      const at = siteOrigin(d.layout.origin);
      for (const [ri, room] of d.layout.rooms.entries()) {
        const inlays = d.parts.filter((p): p is BoxPart | CylPart => p.look === 'inlay' && d.layout.rooms[p.room] === room);
        const lay = inlayLay(d.parts.filter((p) => p.room === room.index), kitOfRoom(d.layout, room).floor, at, room);
        const art = (p: BoxPart | CylPart): boolean => p.tone === 'libraryCrest' || p.tone === 'libraryRunner';
        const inside = (p: BoxPart | CylPart, x: number, z: number): boolean => {
          if (p.shape === 'box') return art(p) ? x > p.min.x && x < p.max.x && z > p.min.z && z < p.max.z : x > lay.x(p.min.x) && x < lay.x(p.max.x) && z > lay.z(p.min.z) && z < lay.z(p.max.z);
          const r = Math.hypot(x - p.x - lay.dx, z - p.z - lay.dz);
          return r < p.radius && r >= (p.inner ?? 0);
        };
        const step = 0.2;
        const hit = new Map<string, number>();
        for (let x = room.x - room.half; x < room.x + room.half; x += step) {
          for (let z = room.z - room.half; z < room.z + room.half; z += step) {
            const on = inlays.map((p, i) => (inside(p, x, z) ? i : -1)).filter((i) => i >= 0);
            for (let a = 0; a < on.length; a++) for (let b = a + 1; b < on.length; b++) hit.set(`${on[a]}/${on[b]}`, (hit.get(`${on[a]}/${on[b]}`) ?? 0) + 1);
          }
        }
        for (const [k, n] of hit) if (n * step * step > 0.02) found.push(`${d.layout.def.id}/${room.def.id} [${roomStyle(d.layout, room).floor}] #${ri}: inlays ${k} overlap ${(n * step * step).toFixed(2)} m2`);
      }
    }
    expect(found).toEqual([]);
  }, 120000);

  it('gilt is metal and gleams, a carpet is wool and does not, and paint lies on the floor\'s own boards (2026-12-28)', () => {
    const kinds = new Map<string, Set<string>>();
    for (const d of worldLayout().dungeons) for (const p of d.parts) {
      if (p.look !== 'inlay' || (p.tone !== 'rug' && p.tone !== 'gilt' && p.tone !== 'paint')) continue;
      const [room, at] = [d.layout.rooms[p.room]!, siteOrigin(d.layout.origin)];
      const kit = kitOfRoom(d.layout, room);
      const { kind, geo } = floorInlay(p, [0.5, 0.5, 0.5], kit, at, room);
      kinds.set(p.tone, (kinds.get(p.tone) ?? new Set()).add(kind));
      if (p.tone === 'paint') { // its boards are the floor's: the same grain at the same place, and not cut anew out of one board (siteMeshes.ts)
        expect(kit.floor).toBe('wood');
        expect(geo.userData.by).toBe('paint');
        const [pos, uv] = [geo.getAttribute('position'), geo.getAttribute('uv')];
        for (let i = 0; i < pos.count; i++) expect(Math.abs(uv.getX(i) - (pos.getX(i) - at.x) / 2) + Math.abs(uv.getY(i) - (pos.getZ(i) - at.z) / 2)).toBeLessThan(1e-3);
      }
      geo.dispose();
    }
    expect([...kinds.get('rug')!]).toEqual(['cloth']);
    expect([...kinds.get('gilt')!]).toEqual(['iron']);
    expect([...kinds.get('paint')!]).toEqual(['inlay']);
  });
});

/**
 * 2026-12-20 (asked: the crypt's floor lines were "ghosting/doubled"): a stone inlay is the floor's own flags, a shade off; its edges are
 * laid on the flags' joints where they fall near one (render/floorInlay.ts inlayLay), so no edge runs a hand's breadth from a joint.
 */
describe('floor inlays on the flags', () => {
  it('finds the slab\'s joints a metre apart each way, and the great flags\' two', () => {
    for (const [kind, metres] of [['slab', 1], ['octa', 2], ['rosette', 2]] as const) {
      const { x, z } = floorJoints(kind, { x: 0, z: 0 });
      const form = formField(kind, SITE_SEED)!; // (and they are where the floor is painted low: 128 texels to four metres)
      const n = Math.sqrt(form.length);
      const mean = form.reduce((a, b) => a + b, 0) / form.length;
      const line = (at: number, along: boolean): number => Array.from({ length: n }, (_, k) => (along ? form[k * n + (at % n)] : form[(at % n) * n + k])).reduce((a, b) => a + b, 0) / n;
      for (const [lines, along] of [[x.at, true], [z.at, false]] as const) {
        expect(lines.length).toBe(4 / metres);
        for (let i = 1; i < lines.length; i++) expect(lines[i] - lines[i - 1]).toBe(32 * metres);
        for (const at of lines) expect(Math.min(line(at, along), line((at + n - 1) % n, along)), `${kind} ${at}`).toBeLessThan(mean);
      }
    }
    for (const kind of ['stone', 'cobble', 'marble'] as const) expect(floorJoints(kind, { x: 0, z: 0 }).x.at).toEqual([]); // (no joint runs the tile's height, or none is a metre from the next)
  });

  /**
   * 2026-12-21 (after review): laid edge by edge, a frame's four strips of 0.6 m came out at 1.0, 0.4, 1.0 and 0.47, and a quincunx's gilt
   * spokes 0.2 m into the ring they end on. The room's composition is moved whole onto a point the flags are mirrored about, then laid.
   */
  it('lays no edge a hand\'s breadth from a joint, keeps the composition as drawn, and every edge in its order', () => {
    const found: string[] = [];
    let [rooms, laidOn, centred] = [0, 0, 0];
    for (const d of worldLayout().dungeons) {
      const at = siteOrigin(d.layout.origin);
      for (const room of d.layout.rooms) {
        const kit = kitOfRoom(d.layout, room);
        const parts = d.parts.filter((p) => p.room === room.index);
        const boxes = parts.filter((p): p is BoxPart => p.look === 'inlay' && p.shape === 'box' && p.tone !== 'libraryRunner');
        const discs = parts.filter((p): p is CylPart => p.look === 'inlay' && p.shape === 'cyl');
        if (!boxes.some((p) => p.tone !== 'rug' && p.tone !== 'gilt')) continue; // (carpets alone: no flags of the floor's own are shown)
        const lay: Lay = inlayLay(parts, kit.floor, at, room);
        const joints = floorJoints(kit.floor, at);
        const name = `${d.layout.def.id}/${room.def.id}`;
        rooms++;
        const pitch = joints.x.metres * 32; // (a flag: the slab's joints are 32 texels apart)
        if (Math.abs(lay.dx) > pitch / 2 + 1e-6 || Math.abs(lay.dz) > pitch / 2 + 1e-6) found.push(`${name}: moved ${lay.dx.toFixed(2)}, ${lay.dz.toFixed(2)}, past half a flag`);
        for (const [axis, lines, f, move] of [['x', joints.x, lay.x, lay.dx], ['z', joints.z, lay.z, lay.dz]] as const) {
          const edges = [...new Set(boxes.flatMap((p) => [p.min[axis], p.max[axis]]))].sort((a, b) => a - b);
          const laid = edges.map(f);
          for (let i = 1; i < laid.length; i++) if (!(laid[i] > laid[i - 1])) found.push(`${name} ${axis}: edges ${edges[i - 1]} and ${edges[i]} meet or cross once laid`);
          for (const [i, c] of edges.entries()) if (Math.abs(laid[i] - c - move) > SNAP) found.push(`${name} ${axis}: an edge laid ${(laid[i] - c - move).toFixed(2)} m from its place`);
          // near: an edge within NEAR of a joint and off it, unless an edge lies on that joint or a band about it (a fillet holding it, a strip centred on it) has this edge
          const spans = boxes.map((p) => [f(p.min[axis]), f(p.max[axis])] as const);
          const taken = new Set(laid.flatMap((c) => { const j = nearestJoint(c, lines); return j !== null && Math.abs(c - j) < 1e-6 ? [j.toFixed(4)] : []; }));
          for (const c of new Set(laid)) {
            const j = nearestJoint(c, lines);
            if (j === null) continue;
            const gap = Math.abs(c - j);
            if (gap < 1e-6) laidOn++;
            const band = spans.some(([a, b]) => (a === c || b === c) && j > a - 1e-6 && j < b + 1e-6 && (b - a < FILLET || Math.abs((a + b) / 2 - j) < 1e-6));
            if (gap >= 1e-6 && gap < NEAR && !taken.has(j.toFixed(4)) && !band) found.push(`${name} ${axis}: an edge ${gap.toFixed(3)} m from a joint`);
          }
          for (const [a, b] of spans) {
            const j = nearestJoint((a + b) / 2, lines);
            if (b - a < FILLET && j !== null && Math.abs((a + b) / 2 - j) < 1e-6) centred++;
          }
          // mirrored as drawn: a piece and its mirror about the room's centre (along this axis, alike along the other) stay mirrored about it as moved
          const other = axis === 'x' ? 'z' : 'x';
          for (const p of boxes) {
            const q = boxes.find((q) => Math.abs(q.min[axis] - (2 * room[axis] - p.max[axis])) < 1e-6 && Math.abs(q.max[axis] - (2 * room[axis] - p.min[axis])) < 1e-6 && Math.abs(q.min[other] - p.min[other]) < 1e-6 && Math.abs(q.max[other] - p.max[other]) < 1e-6);
            if (q && Math.abs(f(p.min[axis]) + f(q.max[axis]) - 2 * (room[axis] + move)) > 1e-6) found.push(`${name} ${axis}: a piece and its mirror laid unmirrored`);
          }
        }
        // drawn alike, laid alike: a frame's strips, two frames of one design (one tone, one width, along either axis)
        for (const [i, p] of boxes.entries()) {
          for (const q of boxes.slice(i)) {
            if (p.tone !== q.tone) continue;
            for (const a of ['x', 'z'] as const) for (const b of ['x', 'z'] as const) {
              if (p === q && a >= b) continue;
              const [fa, fb] = [a === 'x' ? lay.x : lay.z, b === 'x' ? lay.x : lay.z];
              if (Math.abs(p.max[a] - p.min[a] - (q.max[b] - q.min[b])) < 1e-6 && Math.abs(fa(p.max[a]) - fa(p.min[a]) - (fb(q.max[b]) - fb(q.min[b]))) > 1e-6) found.push(`${name}: ${p.tone} pieces drawn ${(p.max[a] - p.min[a]).toFixed(2)} m wide laid ${(fa(p.max[a]) - fa(p.min[a])).toFixed(2)} and ${(fb(q.max[b]) - fb(q.min[b])).toFixed(2)}`);
            }
          }
        }
        // nothing laid into a disc it did not touch as drawn (the discs move with the composition)
        for (const p of boxes) {
          for (const c of discs) {
            const into = (x0: number, x1: number, z0: number, z1: number, cx: number, cz: number): boolean => {
              const near = Math.hypot(Math.min(Math.max(cx, x0), x1) - cx, Math.min(Math.max(cz, z0), z1) - cz);
              const far = Math.hypot(Math.max(Math.abs(x0 - cx), Math.abs(x1 - cx)), Math.max(Math.abs(z0 - cz), Math.abs(z1 - cz)));
              return near < c.radius - 1e-6 && far > (c.inner ?? 0) + 1e-6;
            };
            if (!into(p.min.x, p.max.x, p.min.z, p.max.z, c.x, c.z) && into(lay.x(p.min.x), lay.x(p.max.x), lay.z(p.min.z), lay.z(p.max.z), c.x + lay.dx, c.z + lay.dz)) found.push(`${name}: a ${p.tone} piece laid into a disc`);
          }
        }
      }
    }
    expect(found).toEqual([]);
    expect(rooms).toBeGreaterThan(40);
    expect(laidOn).toBeGreaterThan(150);
    expect(centred).toBeGreaterThan(4);
  }, 120000);
});
