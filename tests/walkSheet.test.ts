/** The pictures taken of whoever walks into a gate (render/walkSheet.ts, docs/VEIL.md): all of them is in the picture, whatever carries them; from how many sides; and what light they are in. */

import { describe, expect, it } from 'vitest';
import { MOUNT_SHAPES } from '../src/data/mounts';
import { meanOf, sidesFor, WALK_FRAME } from '../src/render/walkSheet';

describe('the pictures of whoever walks into a gate', () => {
  it('hold all of them and of what carries them, from any side', () => {
    const { size: [wide, high], middle: [up, ahead], near } = WALK_FRAME.rides;
    for (const [id, shape] of Object.entries(MOUNT_SHAPES)) {
      const nose = Math.max(...shape.map(([z, r]) => z + r));
      const tail = Math.min(...shape.map(([z, r]) => z - r));
      expect(Math.max(nose - ahead, ahead - tail), `${id}: from aside`).toBeLessThan(wide / 2);
      expect(ahead - tail, `${id}: its tail, to an eye behind it`).toBeLessThan(near);
    }
    expect(up + high / 2).toBeGreaterThan(3); // whoever sits on it, hat and all
    const walks = WALK_FRAME.walks;
    expect(walks.middle[0] + walks.size[1] / 2).toBeGreaterThan(2.2);
    expect(walks.middle[0] - walks.size[1] / 2).toBeLessThan(-0.2); // (the boots, seen from above)
  });

  it('have square pixels, as fine for one on foot as the game shows them close by', () => {
    for (const [name, { cell, size }] of Object.entries(WALK_FRAME)) expect(cell[0] / size[0] / (cell[1] / size[1]), name).toBeCloseTo(1, 1);
    expect(WALK_FRAME.walks.cell[0] / WALK_FRAME.walks.size[0]).toBeGreaterThan(95);
  });

  it('are taken from one side where they are seen from there in the far land too, and from more the farther round that is', () => {
    expect(sidesFor(0)).toBe(1);
    expect(sidesFor(0.05)).toBe(1);
    expect(sidesFor(0.3)).toBe(2);
    let was = 1;
    for (let a = 0; a <= Math.PI; a += 0.05) {
      expect(sidesFor(a)).toBeGreaterThanOrEqual(was);
      was = sidesFor(a);
    }
    expect(was).toBe(5);
  });

  it('tell the light they are in by the last side alone, by what is seen of them, and by nothing where there is next to nothing', () => {
    const [wide, high, sides] = [30, 30, 2];
    const pixels = new Uint8Array(wide * sides * high * 4);
    for (let y = 0; y < high; y++) {
      for (let x = 0; x < wide * sides; x++) {
        const at = (y * wide * sides + x) * 4;
        if (x < wide) pixels.set([255, 0, 0, 255], at); // (the first side)
        else if (y > 9) pixels.set([40, 60, 90, 255], at);
        else pixels.set([200, 200, 200, 0], at); // (nobody)
      }
    }
    expect(meanOf(pixels, wide, high, sides)).toEqual([40, 60, 90]);
    expect(meanOf(new Uint8Array(wide * high * 4), wide, high, 1)).toBeNull();
  });
});
