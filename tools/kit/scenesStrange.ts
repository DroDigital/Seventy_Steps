import { both, cave, chamber, drips, less, passage, stump } from '../../src/render/chambers/kit/cave';
import { Parts, type V2 } from '../../src/render/chambers/kit/mesh';
import { arcade } from '../../src/render/chambers/kit/arcade';
import { pier } from '../../src/render/chambers/kit/piers';
import { weather } from '../../src/render/chambers/kit/shade';
import { spiral, spiralAt, type SpiralOptions } from '../../src/render/chambers/kit/stairs';
import { askew, band, cyclopean, flags, monolith, onepiece, rounded, starLine, wrongPortal, type BandKind } from '../../src/render/chambers/kit/strange';
import { barrel, dome } from '../../src/render/chambers/kit/vaults';
import { wall } from '../../src/render/chambers/kit/wall';
import { figure, SCENES, slab } from './scenes';

/** R'lyeh's: a portal as broad as a barn, its frames all leaning differently, in a wall of blocks as large as rooms. */
SCENES.cyclopean = () => {
  const parts = new Parts();
  const p = wrongPortal({ wide: 5, high: 8.4, frames: 4, seed: 3, leaf: true, wrong: 1.2, band: 'curves' });
  const own = new Parts();
  own.add(p.parts);
  own.add(cyclopean({ x0: -24, x1: 24, y0: -1.4, y1: 19, size: 4.2, gates: [{ line: p.front }], thick: 1.8, seed: 4, proud: 0.16 }));
  parts.add(askew(own, { lean: [0.5, 1.1], tip: 1.4, high: 19 }));
  parts.add(monolith({ high: 9, wide: 1.9, seed: 3, lean: [0.9, 0.3] }), { at: [-7.4, 0, 6] });
  parts.add(monolith({ high: 6.4, wide: 1.6, seed: 6, lean: [-0.5, 0.6] }), { at: [7.6, 0, 8.5] });
  parts.add(flags({ wide: 46, long: 20, kind: 'square', size: 3.3, seed: 2, joint: 0.03, worn: 0 }), { at: [0, 0, 10] });
  parts.add(figure(), { at: [1.5, 0, 3] });
  weather(parts, { reach: 2.4, rise: 1.6, damp: 0.5 });
  return { parts, skin: 'strange', sky: true, moon: [-0.55, 0.62, 0.5], views: { front: { eye: [-2.6, 1.7, 17], to: [0.8, 6, 0], fov: 68 }, near: { eye: [3.6, 1.7, 5.4], to: [-1.8, 4.6, -1], fov: 78 }, wall: { eye: [7.6, 1.7, 5.4], to: [9.6, 4, 0], fov: 66 } } };
};

/** A wall fitted like the Incas', near: to judge its joints. */
SCENES.fitted = () => {
  const parts = new Parts();
  parts.add(cyclopean({ x0: -6, x1: 6, y1: 6.4, size: 1.7, gates: [{ x: 1, wide: 1.5, high: 2.7, head: 1.1 }, { x: -3.2, sill: 1.5, wide: 0.9, high: 1.2, head: 0.7 }], seed: 7 }));
  parts.add(cyclopean({ x0: -4, x1: 4, y1: 6.4, size: 2.4, finish: 'sheer', seed: 5, proud: 0.02 }), { at: [6, 0, 4], yaw: -Math.PI / 2 });
  parts.add(slab('floor', [0, -0.3, 4], [14, 0.3, 10]));
  for (const x of [1, -3.2]) parts.add(slab('wall', [x, 0, -1.3], [2, 3.4, 0.1]));
  parts.add(figure(), { at: [-1, 0, 1] });
  weather(parts, { reach: 1.2 });
  return { parts, skin: 'strange', sky: true, moon: [-0.6, 0.6, 0.53], views: { far: { eye: [-2.4, 1.7, 7.4], to: [1.2, 2.6, 0], fov: 68 }, near: { eye: [-1.6, 1.6, 2.6], to: [-3.4, 1.6, 0], fov: 66 } } };
};

/** The Old Ones': a five-pointed hall under a dome, a ramp climbing its wall, the carved bands between plain ones, octagonal flags. */
SCENES.fivehall = () => {
  const parts = new Parts();
  const line = starLine(9, 0.74, 5, 0.3);
  const h = 9;
  line.forEach((p, i) => {
    const q = line[(i + 1) % line.length];
    const long = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const own = new Parts();
    const marks = [0, 2.1, 3.1, 5.3, 6.3, h];
    const kinds: BandKind[] = ['dots', 'arabesque'];
    marks.slice(0, -1).forEach((y, k) => {
      if (k % 2) own.add(band({ wide: long, high: marks[k + 1] - y, kind: kinds[(k - 1) / 2], seed: i * 3 + k, slot: 'wall' }), { at: [0, y, 0] });
      else wall(own, { x0: -long / 2, x1: long / 2, y0: y, y1: marks[k + 1] });
    });
    parts.add(own, { at: [(p[0] + q[0]) / 2, 0, (p[1] + q[1]) / 2], yaw: Math.atan2(p[1] - q[1], q[0] - p[0]) });
  });
  parts.add(dome({ outline: line, y: h, rise: 6, eye: 2.2, seed: 3 }));
  const ramp: SpiralOptions = { kind: 'ramp', r0: 3.2, r1: 5.1, rise: 7, sweep: 300, from: 30, core: 'open', outer: 'open', thick: 0.55, band: 'dots', seed: 2 };
  parts.add(spiral(ramp));
  // It rides on five piers, each with its head in the ramp's belly.
  for (let i = 0; i < 5; i++) {
    const [x, y, z] = spiralAt(ramp, 0.3 + i * 0.167, (ramp.r0 + ramp.r1) / 2, -0.38);
    parts.add(pier({ form: 'fivefold', r: 0.36, high: y, capital: 'slab', seed: 6 + i }), { at: [x, 0, z] });
  }
  parts.add(flags({ wide: 20, long: 20, kind: 'octagon', size: 1.5, seed: 3 }));
  parts.add(pier({ form: 'fivefold', r: 1, high: 12.5, seed: 4 }));
  parts.add(figure(), { at: [1.4, 0, 5.6] });
  weather(parts);
  return { parts, skin: 'strange', moon: [0.2, 0.96, 0.15], views: { in: { eye: [-2.6, 1.7, 6.6], to: [1, 4.6, -4], fov: 78 }, band: { eye: [-4.2, 1.8, 4.6], to: [-7.4, 2.8, 2], fov: 62 }, up: { eye: [2, 1.6, 6], to: [-1, 12, -2], fov: 84 } } };
};

/** The Great Race's: round arches, octagonal flags, shelves of books no man could reach, a barrel vault far overhead. */
SCENES.racehall = () => {
  const parts = new Parts();
  const [w, l, h] = [11, 24, 8];
  for (const s of [-1, 1]) {
    const own = new Parts();
    own.add(arcade({ bays: 4, bay: 6, spring: 4.6, top: h, thick: 1.6, kind: 'round', rise: 2.1, orders: 3, step: 0.4, recess: 0.28, arris: 'gothic', hood: 'hoodNorman', voussoir: 0.56, close: true, pier: { form: 'stepped' }, seed: 2 }));
    own.add(band({ wide: l, high: 0.7, kind: 'curves', seed: 5, slot: 'trim' }), { at: [0, 7.15, 0.0] });
    parts.add(own, { at: [(s * w) / 2, 0, 0], yaw: (-s * Math.PI) / 2 });
    const back = new Parts();
    back.add(cyclopean({ x0: -l / 2, x1: l / 2, y1: 8, size: 2.3, course: 1.2, beds: 'arched', seed: 4 + s, proud: 0.02 }));
    parts.add(back, { at: [s * (w / 2 + 4), 0, 0], yaw: (-s * Math.PI) / 2 });
  }
  parts.add(barrel({ wide: w, long: l, y: h, rise: w / 2, seed: 3 }));
  for (const s of [-1, 1]) parts.add(slab('wall', [0, 0, s * (l / 2 + 0.2)], [22, 14, 0.4]));
  for (const s of [-1, 1]) parts.add(slab('web', [s * (w / 2 + 2.4), 8, 0], [5, 0.3, l]));
  parts.add(flags({ wide: 20, long: l, kind: 'octagon', size: 2, seed: 4 }));
  parts.add(figure(), { at: [1, 0, 2.6] });
  weather(parts);
  return { parts, skin: 'strange', fires: [{ x: -1.5, y: 0.5, z: -5.4, kind: 'fire' }, { x: 2.6, y: 0.5, z: 3.2, kind: 'fire' }], views: { along: { eye: [-1.4, 1.7, 9.6], to: [0.6, 4.4, -6], fov: 74 }, side: { eye: [2, 1.7, 5], to: [-6, 3.4, 0.6], fov: 74 } } };
};

/** Kadath's: a hall cut out of one onyx, no joint in it; and K'n-yan's friezes on a wall, one of each kind. */
SCENES.onyxroom = () => {
  const parts = new Parts();
  const line = rounded([[-5, -8], [5, -8], [5, 8], [-5, 8]], 1.6, 7);
  parts.add(onepiece({ line, high: 10, cove: 2.4, lean: 0.3, foot: 0.25 }));
  parts.add(slab('floor', [0, -0.3, 0], [12, 0.3, 18]));
  for (const x of [-2.6, 2.6]) for (const z of [-4.5, 0, 4.5]) parts.add(pier({ form: 'onepiece', r: 0.55, high: 10, seed: 3 }), { at: [x, 0, z] });
  parts.add(figure(), { at: [0.6, 0, -1] });
  weather(parts, { damp: 0 });
  return { parts, skin: 'onyx', views: { in: { eye: [-0.6, 1.7, 6.8], to: [0.4, 4.4, -4], fov: 76 } } };
};
SCENES.friezes = () => {
  const parts = new Parts();
  (['fret', 'scale', 'dots', 'star', 'arabesque', 'curves'] as const).forEach((kind, i) => parts.add(band({ wide: 4, high: 0.8, kind, seed: 3 }), { at: [(i % 2) * 4.3 - 2.15, 0.3 + Math.floor(i / 2) * 1, 0] }));
  parts.add(slab('wall', [0, 0, -0.3], [9, 3.6, 0.28]));
  parts.add(slab('floor', [0, -0.3, 3], [9, 0.3, 8]));
  return { parts, skin: 'strange', sky: true, moon: [-0.7, 0.55, 0.45], views: { front: { eye: [0.3, 1.7, 3.3], to: [0, 1.7, 0], fov: 72 }, clay: { eye: [-1, 1.6, 2], to: [-2.2, 1.4, 0], fov: 60 } } };
};

/** A natural cave: a hall and a side chamber, a pillar, a way on, what drips. */
SCENES.cavern = () => {
  const parts = new Parts();
  const line: V2[] = [[-7, -6], [-2, -8], [5, -7], [8, -2], [6, 5], [0, 7], [-6, 5], [-8.5, 0]];
  const hollow = less(both(chamber({ line, high: 6.5 }), passage({ a: [5, 0, 4], b: [12.4, 0.6, 8], wide: 2.6, high: 2.8 }), passage({ a: [-7, 0, -3], b: [-11, 1.2, -5], wide: 3, high: 3.4, to: { wide: 4, high: 3 } })), stump(-2.6, -1.6, 0.9, 6));
  parts.add(cave({ hollow, min: [-14, -1.2, -10], max: [15, 8.6, 11], seed: 4, cell: 0.45, floor: -0.3 }));
  parts.add(drips({ min: [-6, -6], max: [6, 5], groups: 6, seed: 2, at: (x, z) => { let y = 0.5; if (hollow(x, y, z) < 0.5) return null; while (hollow(x, y, z) > 0.1 && y < 9) y += 0.1; return { roof: y + 0.25, floor: 0 }; } }));
  parts.add(slab('rock', [0, -0.3, 0], [32, 0.3, 24]));
  parts.add(figure(), { at: [1.4, 0, -1.4] });
  return { parts, fires: [{ x: -3.6, y: 0.5, z: 2.6, kind: 'fire' }], views: { in: { eye: [3.4, 1.7, 3.8], to: [-4, 2.6, -4], fov: 76 }, back: { eye: [-4.6, 1.7, -4], to: [4, 2.4, 3.4], fov: 76 }, up: { eye: [0.4, 1.6, 4.4], to: [0, 7, -2], fov: 80 } } };
};
