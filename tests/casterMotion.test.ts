/**
 * What casts, told apart by whether it stands or moves (2026-12-30: render/casterMotion.ts): the lamps' maps keep the one and draw the other in every frame.
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { CASTER_MOTION } from '../src/data/fxTuning';
import { createCasterMotion, type SortedCasters } from '../src/render/casterMotion';
import { castersIn, LAMP_CASTER, LANTERN_CASTER } from '../src/render/casterScene';

function hall(): { scene: THREE.Scene; put: (layer?: number) => THREE.Mesh; look: () => SortedCasters } {
  const scene = new THREE.Scene();
  const apart = createCasterMotion();
  return {
    scene,
    put(layer = LANTERN_CASTER) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2));
      m.layers.enable(layer);
      scene.add(m);
      return m;
    },
    look() {
      scene.updateMatrixWorld();
      return apart(castersIn(scene));
    },
  };
}
const { settle, both, slack } = CASTER_MOTION;

describe('what casts, told apart', () => {
  it('takes a thing for standing till it stirs, and says where it stood', () => {
    const h = hall();
    const [wall, door] = [h.put(), h.put()];
    door.position.set(5, 0, 0);
    let s = h.look();
    expect([s.still.children, s.moving.children, s.left]).toEqual([[wall, door], [], []]);
    h.look();
    door.position.x = 6;
    s = h.look();
    expect([s.still.children, s.moving.children]).toEqual([[wall], [door]]);
    expect(s.left).toEqual([{ x: 5, y: 0, z: 0, r: expect.closeTo(Math.sqrt(3)) }]);
    expect(s.balls).toEqual([{ x: 6, y: 0, z: 0, r: expect.closeTo(Math.sqrt(3)) }]);
    door.position.x = 7;
    s = h.look();
    expect(s.left).toEqual([]); // told once
    expect(s.balls[0]!.x).toBe(7);
  });

  it('puts it back among what stands once it has lain still, and leaves it nowhere out in between', () => {
    const h = hall();
    const door = h.put();
    h.look();
    door.position.x = 1;
    h.look();
    const [still, moving]: [number[], number[]] = [[], []];
    for (let i = 1; i <= settle + both + 5; i++) {
      const s = h.look();
      if (s.still.children.length) still.push(i);
      if (s.moving.children.length) moving.push(i);
      expect(s.still.children.length + s.moving.children.length).toBeGreaterThan(0);
    }
    expect(still[0]).toBe(settle);
    expect(moving.at(-1)).toBe(settle + both - 1); // (every map that is kept has been drawn with it by then)
  });

  it('sees it turn, swing, be written anew and move as one of a crowd', () => {
    const h = hall();
    const [turned, written, held] = [h.put(), h.put(LAMP_CASTER), h.put()];
    const hand = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1));
    hand.layers.enable(LANTERN_CASTER);
    held.add(hand);
    const crowd = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), undefined, 3);
    crowd.layers.enable(LANTERN_CASTER);
    for (let i = 0; i < 3; i++) crowd.setMatrixAt(i, new THREE.Matrix4().makeTranslation(i * 4, 0, 0));
    h.scene.add(crowd);
    expect(h.look().moving.children).toHaveLength(0);
    turned.rotation.y = 0.01;
    expect(h.look().moving.children).toEqual([turned]);
    written.geometry.getAttribute('position').needsUpdate = true;
    expect(h.look().moving.children).toEqual([turned, written]);
    hand.position.x = 0.1; // what hangs on it
    expect(h.look().moving.children).toEqual([turned, written, held]);
    crowd.setMatrixAt(2, new THREE.Matrix4().makeTranslation(8, 3, 0));
    crowd.instanceMatrix.needsUpdate = true;
    const s = h.look();
    expect(s.moving.children).toEqual([turned, written, held, crowd]);
    const b = s.balls.at(-1)!;
    for (const [x, y] of [[0, 0], [4, 0], [8, 3]] as const) expect(Math.hypot(x - b.x, y - b.y, b.z) + Math.sqrt(3) / 2).toBeLessThanOrEqual(b.r + 1e-6); // the ball has every one of them
  });

  it('lets a thing tremble by less than a map can tell, and does not let it creep away by that', () => {
    const h = hall();
    const thing = h.put();
    h.look();
    for (let i = 0; i < 20; i++) {
      thing.position.x = (i % 2) * slack * 0.5;
      expect(h.look().moving.children).toHaveLength(0);
    }
    let moved = false;
    for (let i = 0; i < 10; i++) {
      thing.position.x += slack * 0.5;
      moved ||= h.look().moving.children.length > 0;
    }
    expect(moved).toBe(true);
  });

  it('takes what is written as it goes, whose ball says nothing, to be anywhere', () => {
    const h = hall();
    const cloth = h.put();
    cloth.frustumCulled = false;
    h.look();
    cloth.geometry.getAttribute('position').needsUpdate = true;
    expect(h.look().balls).toEqual([expect.objectContaining({ r: Infinity })]);
  });
});
