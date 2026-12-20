import { describe, expect, it } from 'vitest';
import { FILLET, floorJoints, inlayLay, nearestJoint, SNAP } from '../src/render/floorInlay';
import { siteOrigin, SITE_SEED } from '../src/render/siteMaterials';
import { psxJoints } from '../src/render/textures';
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
  it('no inlay lies over another', () => {
    const found: string[] = [];
    for (const d of worldLayout().dungeons) {
      for (const [ri, room] of d.layout.rooms.entries()) {
        const inlays = d.parts.filter((p): p is BoxPart | CylPart => p.look === 'inlay' && d.layout.rooms[p.room] === room);
        const inside = (p: BoxPart | CylPart, x: number, z: number): boolean => {
          if (p.shape === 'box') return x > p.min.x && x < p.max.x && z > p.min.z && z < p.max.z;
          const r = Math.hypot(x - p.x, z - p.z);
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
});

/**
 * 2026-12-20 (asked: the crypt's floor lines were "ghosting/doubled"): a stone inlay is the floor's own flags, a shade off; its edges are
 * laid on the flags' joints where they fall near one (render/floorInlay.ts inlayLay), so no edge runs a hand's breadth from a joint.
 */
describe('floor inlays on the flags', () => {
  it('finds the slab\'s joints a metre apart each way', () => {
    const { x, y } = psxJoints('slab', SITE_SEED);
    expect(x.length).toBe(4);
    expect(y.length).toBe(4);
    for (const lines of [x, y]) for (let i = 1; i < lines.length; i++) expect(lines[i] - lines[i - 1]).toBe(32);
    expect(psxJoints('stone', SITE_SEED).x).toEqual([]); // (its heads are staggered: no joint runs the pattern's height)
    expect(psxJoints('cobble', SITE_SEED)).toEqual({ x: [], y: [] });
  });

  it('lays no straight edge a hand\'s breadth from a joint, centres a fillet on one, and keeps every edge in its order', () => {
    const found: string[] = [];
    let [laidOn, centred] = [0, 0];
    for (const d of worldLayout().dungeons) {
      const at = siteOrigin(d.layout.origin);
      for (const room of d.layout.rooms) {
        const kit = kitOfRoom(d.layout, room);
        const parts = d.parts.filter((p) => p.room === room.index);
        const boxes = parts.filter((p): p is BoxPart => p.look === 'inlay' && p.shape === 'box' && p.tone !== 'libraryRunner');
        if (!boxes.some((p) => p.tone !== 'rug' && p.tone !== 'gilt')) continue; // (carpets alone: no flags of the floor's own are shown)
        const lay = inlayLay(parts, kit.floor, at);
        const joints = floorJoints(kit.floor, at);
        for (const [axis, lines, f] of [['x', joints.x, lay.x], ['z', joints.z, lay.z]] as const) {
          const name = `${d.layout.def.id}/${room.def.id} ${axis}`;
          const edges = [...new Set(boxes.flatMap((p) => [p.min[axis], p.max[axis]]))].sort((a, b) => a - b);
          const laid = edges.map(f);
          for (let i = 1; i < laid.length; i++) if (!(laid[i] > laid[i - 1])) found.push(`${name}: edges ${edges[i - 1]} and ${edges[i]} meet or cross once laid`);
          const spans = boxes.map((p) => [f(p.min[axis]), f(p.max[axis])] as const);
          const fillets = spans.filter(([a, b]) => b - a < FILLET);
          const onJoint = new Set<string>();
          for (const c of laid) {
            const j = nearestJoint(c, lines);
            if (j !== null && Math.abs(c - j) < 1e-6) onJoint.add(j.toFixed(4));
          }
          for (const [a, b] of fillets) {
            const j = nearestJoint((a + b) / 2, lines);
            if (j !== null && Math.abs((a + b) / 2 - j) < 1e-6) {
              onJoint.add(j.toFixed(4));
              centred++;
            }
          }
          for (const [a, b] of spans) {
            const fillet = fillets.some(([p, q]) => p === a && q === b) && onJoint.has(nearestJoint((a + b) / 2, lines)?.toFixed(4) ?? '');
            for (const c of [a, b]) {
              const j = nearestJoint(c, lines);
              if (j === null) continue;
              const gap = Math.abs(c - j);
              if (gap < 1e-6) laidOn++;
              else if (gap < SNAP && !fillet && !onJoint.has(j.toFixed(4))) found.push(`${name}: an edge ${gap.toFixed(3)} m from a joint`);
            }
          }
        }
      }
    }
    expect(found).toEqual([]);
    expect(laidOn).toBeGreaterThan(50);
    expect(centred).toBeGreaterThan(4);
  }, 120000);
});
