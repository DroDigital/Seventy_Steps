import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { GATE_CLEAR, GATE_FRAME, GATE_FRAMES, GATE_SOLID } from '../src/data/gateFrames';
import { GATE_OPENING } from '../src/render/gateOpenings';
import { gateFrame } from '../src/render/gateFrames';
import { GATE_WALK } from '../src/systems/gateWalk';
import { worldLayout } from '../src/world/placements';
import { createWorldCollision } from '../src/world/worldCollision';
import { colliderBounds } from '../src/world/colliders';
import { yawOfDir } from '../src/world/worldMap';

/** Whether (x, y) is within the outline. */
const within = (o: readonly (readonly [number, number])[], x: number, y: number): boolean => {
  let odd = false;
  for (let i = 0, j = o.length - 1; i < o.length; j = i++) {
    const [[ax, ay], [bx, by]] = [o[i]!, o[j]!];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) odd = !odd;
  }
  return odd;
};

describe("the gates' openings (2026-12-24)", () => {
  it('holds the walk through it, and a body on it, in every frame', () => {
    for (const theme of GATE_FRAMES) {
      for (const x of [-GATE_WALK.opening + 0.05, 0, GATE_WALK.opening - 0.05]) for (const y of [0.7, 1.2, 1.9]) expect(within(GATE_OPENING[theme], x, y), `${theme} at ${x}, ${y}`).toBe(true);
    }
  });

  it('is closed all round by its frame: no light of the veil shows past the frame it is in', () => {
    // From square before it and square behind it, a hand's breadth outside the opening's edge there is something of the frame (what drifts and turns is let go: the wrecks of the Outer Dark's hold their light themselves).
    const open = new Set(['void', 'spheres']);
    for (const theme of GATE_FRAMES) {
      if (open.has(theme)) continue;
      const meshes = gateFrame(theme).map((p) => new THREE.Mesh(p.geo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })));
      const o = GATE_OPENING[theme];
      const missed: string[] = [];
      for (let i = 0; i < o.length; i++) {
        const [[ax, ay], [bx, by]] = [o[i]!, o[(i + 1) % o.length]!];
        const long = Math.hypot(bx - ax, by - ay);
        for (let d = 0.05; d < long; d += 0.25) {
          const [x, y] = [ax + ((bx - ax) * d) / long, ay + ((by - ay) * d) / long];
          if (y < 0.12) continue; // the threshold: the ground's
          const [nx, ny] = [((by - ay) / long) * 0.08, (-(bx - ax) / long) * 0.08]; // outward: the outlines run anticlockwise
          const ray = new THREE.Raycaster(new THREE.Vector3(x + nx, y + ny, 6), new THREE.Vector3(0, 0, -1));
          if (ray.intersectObjects(meshes, false).length === 0) missed.push(`${x.toFixed(2)},${y.toFixed(2)}`);
        }
      }
      expect(missed, theme).toEqual([]);
    }
  });

  it('stops a body where the frame stands, and nowhere on the way through', () => {
    for (const theme of GATE_FRAMES) for (const [a0, a1, o0, o1] of GATE_SOLID[theme]) {
      expect(a0, theme).toBeGreaterThanOrEqual(GATE_CLEAR);
      expect(a1 - a0, theme).toBeGreaterThan(0.4);
      expect(o1 - o0, theme).toBeGreaterThan(0.4);
    }
    const col = createWorldCollision();
    for (const g of worldLayout().gates) {
      const yaw = yawOfDir(g.face);
      const at = (a: number, o: number): [number, number] => [g.x + Math.cos(yaw) * a + Math.sin(yaw) * o, g.z - Math.sin(yaw) * a + Math.cos(yaw) * o];
      const solid = (a: number, o: number): boolean => {
        const [x, z] = at(a, o);
        return col.near!(x - 1, z - 1, x + 1, z + 1).some((c) => { const b = colliderBounds(c); return b.x0 < x && b.x1 > x && b.z0 < z && b.z1 > z && (c.kind === 'box' ? c.max.y : c.y1) > g.y + 0.6 && (c.kind === 'box' ? c.min.y : c.y0) < g.y + 1.6; });
      };
      for (let o = -1.25; o <= 3; o += 0.25) for (const a of [-1.4, 0, 1.4]) expect(solid(a, o), `${g.id}: the way through at ${a}, ${o}`).toBe(false);
      for (const k of [-1, 1]) expect(solid(k * 2.4, 0), `${g.id} (${GATE_FRAME[g.id]}): its frame`).toBe(true);
    }
  });
});
