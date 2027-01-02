/** What winds about the one who is held (render/heldCoil.ts), and that his body is still drawn high off the ground (render/heldTie.ts; 2027-01-02, docs/AFFLICTIONS.md §5). */

import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import type { Entity } from '../src/core/ecs';
import { closesOn, GRIPS } from '../src/data/grips';
import type { HeldPose } from '../src/data/holdStyles';
import { HOLD_COILS } from '../src/data/holdTuning';
import { loadFigureModels } from '../src/render/figureModels';
import { buildFigure, type Figure } from '../src/render/figures';
import { tieHold } from '../src/render/heldTie';
import { holdPoints, holdWays } from '../src/render/playerHeld';

const ME = 91 as Entity;
const grip = (move: string, t: number, more: Partial<HeldPose> = {}): HeldPose => ({ style: GRIPS[move].style, t, wrench: 0, hurt: 99, lift: 0, ...more });
const coils = (f: Figure): THREE.Mesh[] => f.root.children.filter((o): o is THREE.Mesh => o.name === 'coil');
const shown = (f: Figure): THREE.Mesh[] => coils(f).filter((m) => m.visible);

/** `f` held by `move` for `frames` of the picture. */
function hold(f: Figure, move: string, frames: number, more: Partial<HeldPose> = {}): void {
  for (let t = 0; t < frames; t++) tieHold(f, ME, grip(move, t, more), move, 1 / 60);
}

/** The points of a coil in the world, ring by ring: the middle of each. */
function rings(f: Figure, mesh: THREE.Mesh): THREE.Vector3[] {
  f.root.updateMatrixWorld(true);
  const pos = mesh.geometry.getAttribute('position');
  const of = mesh.geometry.getAttribute('uv');
  const out: THREE.Vector3[] = [];
  let sides = 1;
  while (of.getY(sides) === of.getY(0)) sides++;
  for (let v = 0; v < pos.count; v += sides) {
    const at = new THREE.Vector3();
    for (let j = 0; j < sides; j++) at.add(new THREE.Vector3().fromBufferAttribute(pos, v + j));
    out.push(at.divideScalar(sides).applyMatrix4(mesh.matrixWorld));
  }
  return out;
}

describe('the coil about who is held', () => {
  it('is for grips that wind, and begins on the side of him where its maker’s strand ends', () => {
    for (const [move, kinds] of Object.entries(HOLD_COILS)) {
      expect(GRIPS[move]?.style, move).toBe('wrapped');
      const ends = GRIPS[move].hands.map((_, i) => closesOn(GRIPS[move], i)!.slice(-1)).sort();
      expect(kinds.map((k) => k.from as string).sort(), move).toEqual(ends);
    }
  });

  it('goes round him, outside his body and no farther off than it is thick, between his hips and his arms’ pits', () => {
    for (const [move, kinds] of Object.entries(HOLD_COILS)) {
      const f = buildFigure('player');
      f.root.position.set(4, 1, -7);
      f.root.rotation.y = 0.8;
      hold(f, move, 40);
      const [on, ways] = [holdPoints(f), holdWays(f)];
      const middle = on.waistL.clone().add(on.waistR).multiplyScalar(0.5);
      expect(shown(f).length, move).toBe(kinds.length);
      for (const [i, mesh] of shown(f).entries()) {
        const path = rings(f, mesh);
        let round = 0;
        for (let n = 1; n < path.length; n++) {
          const [a, b] = [path[n - 1], path[n]].map((p) => Math.atan2(p.z - middle.z, p.x - middle.x));
          round += Math.atan2(Math.sin(b - a), Math.cos(b - a));
        }
        expect(Math.abs(round) / (2 * Math.PI), `${move}: round him`).toBeGreaterThan(kinds[i].turns * 0.93);
        for (const p of path) {
          const off = Math.hypot(p.x - middle.x, p.z - middle.z);
          expect(off, `${move}: outside him`).toBeGreaterThan(0.12);
          expect(off, `${move}: close on him`).toBeLessThan(0.36);
          expect(p.y, move).toBeGreaterThan(on.waistL.y - 0.1);
          expect(p.y, move).toBeLessThan(on.ribsL.y + 0.12);
        }
        const point = GRIPS[move].hands.map((_, h) => closesOn(GRIPS[move], h)!).find((p) => p.endsWith(kinds[i].from))!;
        expect(path[0].distanceTo(on[point].clone().addScaledVector(ways[point], kinds[i].root)), `${move}: on from the strand`).toBeLessThan(0.02);
      }
    }
  });

  it('runs round him as it takes hold, and falls slack and is gone when he is free; whatever does not wind has none', () => {
    const f = buildFigure('player');
    const length = (): number => rings(f, shown(f)[0]).reduce((sum, p, i, all) => sum + (i ? p.distanceTo(all[i - 1]) : 0), 0);
    hold(f, 'martin_rope', 14);
    const early = length();
    hold(f, 'martin_rope', 30);
    expect(length()).toBeGreaterThan(early * 2);
    for (let t = 0; t < 10; t++) tieHold(f, ME, null, null, 1 / 60);
    expect(shown(f).length, 'it runs back off him, and does not vanish').toBe(1);
    for (let t = 0; t < 30; t++) tieHold(f, ME, null, null, 1 / 60);
    expect(shown(f)).toEqual([]);
    hold(f, 'martin_rope', 30);
    expect(shown(f).length, 'and winds again').toBe(1);
    const other = buildFigure('player');
    hold(other, 'corpse_seize', 20);
    expect(coils(other)).toEqual([]);
  });

  it('he is looked for as high as he has been lifted', async () => {
    vi.stubGlobal('fetch', async () => new Response(Uint8Array.from(readFileSync('public/people/investigator.s7m')).buffer));
    try {
      await loadFigureModels(['investigator']);
    } finally {
      vi.unstubAllGlobals();
    }
    const f = buildFigure('player');
    hold(f, 'cthulhu_seize', 4, { lift: 4.9 });
    f.root.updateMatrixWorld(true);
    const lens = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 100);
    lens.position.set(2.7, 6.2, 0);
    lens.lookAt(0, 5.95, 0);
    lens.updateMatrixWorld(true);
    const seen = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(lens.projectionMatrix, lens.matrixWorldInverse));
    const levels = f.skin!.mesh.parent!.children as THREE.Mesh[];
    expect(levels.length).toBeGreaterThan(1);
    for (const mesh of levels) expect(seen.intersectsObject(mesh), mesh.name).toBe(true);
    expect(buildFigure('player').skin!.mesh.geometry.boundingSphere!.radius, 'and nobody else any higher').toBe(3);
  });
});
