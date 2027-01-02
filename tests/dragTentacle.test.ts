/** The arm that takes hold of who falls in the sea (render/dragTentacle.ts), played through a whole drowning: it is one limb from root to tip, never wrung between two of its rings, never a throttled neck. */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { WATER } from '../src/data/tuning';
import { createDragTentacle } from '../src/render/dragTentacle';
import type { Particles } from '../src/render/particles';
import { SIDES } from '../src/render/sights/armBody';
import { fallSystem } from '../src/systems/falls';
import { createWorldGame } from '../src/systems/game';

const RINGS = 35;

describe('the arm that seizes a swimmer', () => {
  it('is never wrung: each ring lies as the one before it, and it keeps its thickness between them', () => {
    const g = createWorldGame();
    const tr = g.ecs.c.transform.get(g.player.id)!;
    let died = false;
    g.events.on('Died', () => void (died = true));
    tr.pos = { x: -500, y: g.world.ground(-500, 220), z: 220 };
    tr.prev = { ...tr.pos };
    for (let i = 0; i < 700 && !g.player.falling; i++) {
      tr.prev = { ...tr.pos };
      tr.pos.x -= 0.07;
      tr.pos.y = g.world.ground(tr.pos.x, tr.pos.z);
      g.frame++;
      fallSystem(g);
    }
    const scene = new THREE.Scene();
    const arm = createDragTentacle(scene, g, { spawn: () => undefined } as unknown as Particles);
    const mesh = scene.children[0] as THREE.Mesh;
    const pos = mesh.geometry.getAttribute('position') as THREE.BufferAttribute;
    const [a, b, c, d] = [0, 0, 0, 0].map(() => new THREE.Vector3());
    let [seen, worst, least] = [0, 0, 9];
    for (let k = 0; k < WATER.max + 30 && !died; k++) {
      g.frame++;
      fallSystem(g);
      arm.update(g.frame / 60, 1);
      if (!mesh.visible) continue;
      seen++;
      for (let i = 4; i + 1 < RINGS - 1; i++) {
        const middle = (ring: number, out: THREE.Vector3): THREE.Vector3 => {
          out.set(0, 0, 0);
          for (let j = 0; j < SIDES; j++) out.add(d.fromBufferAttribute(pos, ring * SIDES + j));
          return out.divideScalar(SIDES);
        };
        const side = (ring: number, out: THREE.Vector3): THREE.Vector3 => {
          middle(ring, c);
          return out.fromBufferAttribute(pos, ring * SIDES).sub(c);
        };
        side(i, a);
        side(i + 1, b);
        worst = Math.max(worst, a.angleTo(b));
        least = Math.min(least, a.clone().normalize().add(b.clone().normalize()).length() / 2); // how wide the tube is half way between them
      }
    }
    expect(seen).toBeGreaterThan(60);
    expect((worst * 180) / Math.PI).toBeLessThan(75);
    expect(least).toBeGreaterThan(0.75);
  });
});
