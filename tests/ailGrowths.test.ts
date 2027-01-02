/** What grows on a body in the hold of an affliction and what it leaves on the ground (render/ails/growths.ts, groundMarks.ts; docs/AFFLICTION_LOOKS.md §3, §4). */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { AIL_GROUND } from '../src/data/ailLook';
import { createAilMarks, type AilMark } from '../src/render/ails/groundMarks';
import { rootsOn } from '../src/render/ails/growths';

const ball = new THREE.SphereGeometry(1, 24, 18);
const place = (geo: THREE.BufferGeometry, i: number): THREE.Vector3 => new THREE.Vector3().fromBufferAttribute(geo.getAttribute('position'), i);

describe('what grows on a skin', () => {
  it('stands all over it, the same places each time, and apart from one another', () => {
    const roots = rootsOn(ball, { count: 60 });
    expect(roots).toHaveLength(60);
    expect(rootsOn(ball, { count: 60 })).toEqual(roots);
    const at = roots.map((i) => place(ball, i));
    for (const axis of ['x', 'y', 'z'] as const) {
      expect(Math.max(...at.map((p) => p[axis])), axis).toBeGreaterThan(0.6);
      expect(Math.min(...at.map((p) => p[axis])), axis).toBeLessThan(-0.6);
    }
    const nearest = at.map((p, i) => Math.min(...at.map((q, k) => (k === i ? 9 : p.distanceTo(q)))));
    expect(nearest.reduce((a, b) => a + b) / 60, 'metres to the next, on the average').toBeGreaterThan(0.2);
  });

  it('stands only where it wants to, or in clusters', () => {
    const under = rootsOn(ball, { count: 40, wants: (n) => (n.y < -0.3 ? 1 : 0) });
    expect(under.every((i) => place(ball, i).y < 0.1)).toBe(true);
    const near = rootsOn(ball, { count: 40, near: { patches: 3, reach: 0.15 } }).map((i) => place(ball, i));
    const alone = near.filter((p) => near.filter((q) => p.distanceTo(q) < 0.45).length < 4);
    expect(alone.length).toBeLessThan(6);
  });

  it('grows on no skin that a coat lies over', () => {
    const geo = ball.clone();
    const p = geo.getAttribute('position');
    geo.setAttribute('aUnder', new THREE.BufferAttribute(Float32Array.from({ length: p.count }, (_, i) => (p.getX(i) > 0 ? 1 : 0)), 1));
    expect(rootsOn(geo, { count: 40 }).every((i) => p.getX(i) < 0.3)).toBe(true);
  });
});

describe('what it leaves on the ground', () => {
  it('lies along the slope, is drawn while there is any of it, and is gone when the last is', () => {
    const scene = new THREE.Scene();
    const marks = createAilMarks(scene, (x) => x * 0.5);
    const mesh = scene.children[0] as THREE.InstancedMesh;
    marks.update(0);
    expect(mesh.visible).toBe(false);
    for (const kind of Object.keys(AIL_GROUND.kinds) as AilMark[]) marks.lay(kind, 2, 3, 1.5, 1);
    marks.update(1);
    expect([mesh.visible, mesh.count]).toEqual([true, 3]);
    const m = new THREE.Matrix4();
    mesh.getMatrixAt(0, m);
    const up = new THREE.Vector3().setFromMatrixColumn(m, 1).normalize();
    expect(up.x / up.y, 'it leans with the ground').toBeCloseTo(-0.5, 2);
    expect(new THREE.Vector3().setFromMatrixPosition(m).y).toBeGreaterThan(1);
    marks.update(1 + 1.3 * Math.max(...Object.values(AIL_GROUND.kinds).map((k) => k.lasts)));
    expect([mesh.visible, mesh.count]).toEqual([false, 0]);
  });

  it('has room for the last of them: the oldest give way', () => {
    const scene = new THREE.Scene();
    const marks = createAilMarks(scene, () => 0);
    for (let i = 0; i < AIL_GROUND.most + 20; i++) marks.lay('soot', i, 0, 1, 0);
    marks.update(0.1);
    expect((scene.children[0] as THREE.InstancedMesh).count).toBe(AIL_GROUND.most);
  });
});
