import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { burnsAt, footOf } from '../src/render/fireSeat';
import { kindled, putOutLooseFires } from '../src/render/looseFires';
import { createWayViews } from '../src/render/wayViews';
import { createWorldGame } from '../src/systems/game';
import { wayRuns } from '../src/systems/ways';
import { layTraps } from './wayTraps';
import { worldLayout } from '../src/world/placements';
import { goTo, run } from './worldHelpers';

/** Round 62: the built things of a way are made as the eye nears and put away as it leaves (render/wayViews.ts); put away, they give their buffers back. */
describe("a way's built things, put away", () => {

  it("give back the geometry and the materials made for them, and keep the views' own for good", () => {
    const g = createWorldGame();
    const a = worldLayout().arenas.find((x) => x.bosses[0] === 'simon_orne')!;
    goTo(g, a.x + a.front.x * (a.radius + 14), a.z + a.front.z * (a.radius + 14));
    run(g, 4);
    layTraps(g, wayRuns(g).find((r) => r.plan.boss === 'simon_orne')!); // (no authored way has a plate since round 68: the views are held to theirs all the same)
    expect(wayRuns(g).some((r) => r.plates.length > 0)).toBe(true);
    const scene = new THREE.Scene();
    const views = createWayViews(scene, g);
    const eye = new THREE.Vector3(...(() => { const p = g.ecs.c.transform.get(g.player.id)!.pos; return [p.x, p.y + 2, p.z] as const; })());
    views.update(eye, 0, false);
    const [geos, mats, shared] = [new Set<THREE.BufferGeometry>(), new Set<THREE.Material>(), new Set<THREE.Material>()];
    const groups = scene.children.filter((o): o is THREE.Group => o instanceof THREE.Group);
    expect(groups.length, 'a run is made').toBeGreaterThan(0);
    for (const grp of groups) grp.traverse((o) => o instanceof THREE.Mesh && (geos.add(o.geometry), mats.add(o.material as THREE.Material)));
    expect(geos.size).toBeGreaterThan(0);
    const disposed = { geos: 0, mats: new Set<THREE.Material>() };
    for (const geo of geos) geo.addEventListener('dispose', () => disposed.geos++);
    for (const mat of mats) mat.addEventListener('dispose', () => disposed.mats.add(mat));
    views.update(eye, 1, true); // the camera goes under a roof: every run is put away
    expect(scene.children.some((o) => o instanceof THREE.Group)).toBe(false);
    expect(disposed.geos, 'every geometry of the run').toBe(geos.size);
    expect(disposed.mats.size, 'the glow of each plate is its own').toBeGreaterThan(0);
    for (const mat of mats) if (!disposed.mats.has(mat)) shared.add(mat);
    expect(shared.size, 'the stone and the body are the views\' own, kept for the next run').toBeGreaterThan(0);
  });
});

/** 2026-12-23: a rite's lights burn as everything else does. Their flames were cones that swelled and shrank (no court has such a rite now; one that is given one is to have real fire). */
describe("a rite's lights", () => {
  afterEach(putOutLooseFires);

  it('stand dark until they are taken, then burn with a real flame and light their ground, and are put out with their court', () => {
    const g = createWorldGame();
    const a = worldLayout().arenas.find((x) => x.bosses[0] === 'simon_orne')!;
    goTo(g, a.x + a.front.x * (a.radius + 14), a.z + a.front.z * (a.radius + 14));
    run(g, 4);
    const court = wayRuns(g).find((r) => r.plan.boss === 'simon_orne')!;
    const p = g.ecs.c.transform.get(g.player.id)!.pos;
    for (const look of ['candle', 'brazier', 'lamp', 'fire'] as const) {
      court.plan = { ...court.plan, way: { ...court.plan.way, rite: { look, glow: 'purple', at: [{ d: 4, side: 0 }], order: 'near', clue: '', done: '', reward: { echoes: 0 } } } };
      court.lights = [0, 1].map((i) => ({ x: p.x + 2 + i, y: g.world.ground(p.x + 2 + i, p.z), z: p.z, height: 1.2, rank: i, lit: false }));
      const scene = new THREE.Scene();
      const views = createWayViews(scene, g);
      const eye = new THREE.Vector3(p.x, p.y + 2, p.z);
      views.update(eye, 0, false);
      expect([...kindled()], `${look}: before they are taken`).toEqual([]);
      court.lights[0]!.lit = true;
      views.update(eye, 0.1, false);
      const lit = [...kindled()];
      expect(lit, `${look}: the one that is taken`).toHaveLength(1);
      const [s] = lit;
      expect(burnsAt(s!), look).toBeDefined();
      let foot = -Infinity; // the top of what is built under the flame, within a hand of its middle
      for (const o of scene.children) if (o instanceof THREE.Group) for (const l of o.children) l.traverse((m) => {
        if (!(m instanceof THREE.Mesh)) return;
        const q = m.geometry.getAttribute('position');
        const v = new THREE.Vector3();
        m.updateWorldMatrix(true, false);
        for (let i = 0; i < q.count; i++) if (v.fromBufferAttribute(q, i).applyMatrix4(m.matrixWorld) && Math.hypot(v.x - s!.x, v.z - s!.z) < 0.16 && v.y <= footOf(s!) + 0.03) foot = Math.max(foot, v.y);
      });
      expect(footOf(s!) - foot, `${look}: its foot stands on what it burns in`).toBeLessThan(0.06);
      views.update(eye, 0.2, true);
      expect([...kindled()], `${look}: put away`).toEqual([]);
    }
  });
});
