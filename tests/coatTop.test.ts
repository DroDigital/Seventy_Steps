import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { TOP, TOP_COLUMNS, TOP_NODES, TOP_ROWS } from '../src/render/coatTop';
import { looseOf, TOP_TEXELS } from '../src/render/coatTopRig';
import { loadFigureModels } from '../src/render/figureModels';
import { buildFigure, type Figure } from '../src/render/figures';
import { parseModel } from '../src/render/models/modelFormat';
import type { PlayerInput } from '../src/render/playerPose';
import { pose } from '../src/render/poses';
import { cadence } from '../src/render/stridePhase';
import { armedMoves, WEAPON_IDS } from '../src/data/weapons';
import { clothes } from './clothes';
import { STILL } from './figureSkinPoses';

vi.mock('../src/render/figureSheet', async (real) => ({ ...(await real<object>()), wearSheet: () => {} })); // (the picture he wears is put together on a graphics card, and there is none here: tests/modelSheet.test.ts)

beforeAll(async () => {
  vi.stubGlobal('fetch', async () => new Response(Uint8Array.from(readFileSync('public/people/investigator.s7m')).buffer));
  try {
    await loadFigureModels(['investigator']);
  } finally {
    vi.unstubAllGlobals();
  }
});

/** One who goes about, his clothes with him. */
function actor(hz = 60) {
  const f = buildFigure('player'), step = clothes(f);
  let [time, stride] = [0, 0];
  const go = (frames: number, how: (i: number) => Partial<PlayerInput>, seen?: () => void) => {
    for (let i = 0; i < frames; i++) {
      const p = how(i), speed = p.speed ?? 0;
      time += 1 / hz;
      stride += (2 * Math.PI * cadence(speed)) / hz;
      f.root.position.z += speed / hz;
      pose(f, { ...STILL, time, stride, weapon: 'cutlass', ...p });
      step(time, false, true);
      seen?.();
    }
  };
  return { f, go };
}
const cloth = (f: Figure) => f.skin!.top!.cloth;
/** How far the wool stands off him at a height, on one side of him, metres. */
const out = (f: Figure, row: number, column: number): number => cloth(f).off[3 * (row * TOP_COLUMNS + column)];
const [BACK, FRONT, MID] = [1, TOP_COLUMNS / 2, 5];

// the author, 2026-12-31: "Please consider implementing cloth simulation on the rest of the coat where appropriate, ensuring the effect remains subtle and realistic."
describe('the coat above his belt', () => {
  it('stands off his back as he runs, more the faster he goes, and lies as he stands when he stops', () => {
    const { f, go } = actor(), off: number[] = [];
    for (const speed of [0, 4.2, 6.4]) {
      go(70, () => ({ speed }));
      let sum = 0;
      go(60, () => ({ speed }), () => (sum += out(f, MID, BACK) / 60));
      off.push(sum);
    }
    expect(off[1] - off[0]).toBeGreaterThan(0.005);
    expect(off[2]).toBeGreaterThan(off[1] + 0.002);
    go(240, () => ({ time: 1 }));
    const still = cloth(f).off.slice();
    go(30, () => ({ time: 1 }));
    still.forEach((v, i) => expect(Math.abs(cloth(f).off[i] - v)).toBeLessThan(0.0005));
  });

  it('lies and folds the same wherever in the world he is', () => { // (each node hangs on whole weights: what one lacked would be so much of the way from the world's middle)
    const [near, far] = [[0, 0, 0], [900, 20, -700]].map((at) => {
      const { f, go } = actor();
      f.root.position.set(at[0], at[1], at[2]);
      go(50, () => ({ speed: 4.2 }));
      return cloth(f);
    });
    let [off, fold] = [0, 0];
    near.off.forEach((v, i) => (off = Math.max(off, Math.abs(v - far.off[i]))));
    near.folds.forEach((v, i) => (fold = Math.max(fold, Math.abs(v - far.folds[i]))));
    expect(off, 'how far it stands off').toBeLessThan(0.001);
    expect(fold, 'how high it folds').toBeLessThan(0.001);
  });

  it('is alive as he goes and never jerks, nor goes further than its cut lets it, in any gait or blow', () => {
    const { f, go } = actor(), c = cloth(f);
    go(1, () => ({})); // (before it he has never been drawn, and his clothes are not hung)
    let was = c.off.slice(), folds = c.folds.slice(), [least, last] = [1, -1];
    const seen = (gait = true): void => {
      let [jump, rise] = [0, 0];
      for (let i = 0; i < TOP_NODES; i++) {
        const most = c.most[i] + 1e-6;
        for (let k = 0; k < 3; k++) {
          const v = c.off[3 * i + k];
          if (!(v <= (k ? most * TOP.along : most) && v >= -most * (k ? TOP.along : TOP.within))) throw new Error(`node ${i} went ${v}`);
          jump = Math.max(jump, Math.abs(v - was[3 * i + k]));
        }
        for (let w = 4 * i; w < 4 * i + 4; w++) {
          if (!(c.folds[w] >= 0 && c.folds[w] <= c.high[i] + 1e-6)) throw new Error(`node ${i} is folded ${c.folds[w]}`);
          rise = Math.max(rise, Math.abs(c.folds[w] - folds[w]));
        }
      }
      expect(jump).toBeLessThan(gait ? 0.0055 : 0.012); // (a blow here is cut off as none is in the game: the harder on it)
      expect(rise).toBeLessThan(0.003);
      [was, folds] = [c.off.slice(), c.folds.slice()];
    };
    for (const [from, to] of [[0, 1.4], [1.4, 4.2], [4.2, 6.4], [6.4, 4.2]]) go(70, (i) => ({ speed: from + (to - from) * Math.min(1, i / 12) }), () => seen());
    go(60, () => ({ speed: 4.2 }), () => {
      seen();
      [least, last] = [Math.min(least, out(f, MID, BACK)), Math.max(last, out(f, MID, BACK))];
    });
    expect(last - least, 'at his back, in a jog').toBeGreaterThan(0.004);
    for (const weapon of WEAPON_IDS) for (const move of ['light1', 'heavy1', 'roll'] as const) {
      const def = armedMoves(weapon)[move];
      go(50, (i) => ({ weapon, move, def, frame: i }), () => seen(false));
      go(20, () => ({ weapon }), () => seen(false));
    }
  });

  it('is held at the belt, at the yoke and at the seam of the collar, and hardly gives where it is buttoned', () => {
    const { f, go } = actor(), c = cloth(f);
    go(90, () => ({ speed: 6.4 }));
    TOP_ROWS.forEach((y, row) => {
      if (y !== 1.19 && y !== 1.5 && y !== 1.57) return;
      for (let s = 0; s < TOP_COLUMNS; s++) expect(c.most[row * TOP_COLUMNS + s] + c.high[row * TOP_COLUMNS + s]).toBe(0);
    });
    expect(c.most[MID * TOP_COLUMNS + BACK]).toBeGreaterThan(3 * c.most[MID * TOP_COLUMNS + FRONT]);
  });

  it('goes the same whatever the picture’s rate', () => {
    const at = [30, 60, 144].map((hz) => {
      const { f, go } = actor(hz);
      go(2 * hz, () => ({ time: 1 }));
      return cloth(f).off.slice();
    });
    for (const off of at) off.forEach((v, i) => expect(Math.abs(v - at[1][i])).toBeLessThan(0.001));
  });

  it('is laid in his texture of joints, a row under them, for every point of his coat, his strap and its brass, and for no other', () => {
    const { f, go } = actor();
    go(60, () => ({ speed: 4.2 }));
    const mesh = f.skin!.mesh, material = mesh.material as THREE.ShaderMaterial;
    expect(material.defines).toHaveProperty('LOOSE_COAT');
    mesh.onBeforeRender(null!, null!, null!, null!, null!, null!);
    const { image } = material.uniforms.uBones.value as THREE.DataTexture, data = image.data as Float32Array;
    expect(image.height).toBe(2);
    expect(image.width).toBeGreaterThanOrEqual(TOP_NODES * TOP_TEXELS);
    const node = MID * TOP_COLUMNS + BACK, texel = 4 * (image.width + TOP_TEXELS * node);
    expect(Math.hypot(data[texel], data[texel + 1], data[texel + 2])).toBeCloseTo(Math.hypot(...cloth(f).off.subarray(3 * node, 3 * node + 3)), 5);
    expect([...data.subarray(texel + 8, texel + 12)]).toEqual([...cloth(f).folds.subarray(4 * node, 4 * node + 4)]);
    const model = parseModel(Uint8Array.from(readFileSync('public/people/investigator.s7m')).buffer);
    for (const level of model.lods) {
      const loose = looseOf(model, level);
      let back = 0;
      for (let v = 0; v < level.verts; v++) {
        const takes = loose[4 * v + 2] / 65535, [x, y, z] = level.pos.subarray(3 * v, 3 * v + 3);
        if (![1, 13, 16].includes(level.part[v]) || y <= TOP_ROWS[0]) expect(takes).toBe(0);
        else if (level.part[v] === 1 && z < -0.05 && Math.abs(x) < 0.05 && y < 1.45) {
          back++;
          expect(takes, `at his back, ${y}`).toBe(1);
        }
      }
      expect(back).toBeGreaterThan(3);
    }
  });
});
