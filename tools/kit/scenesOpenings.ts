import { Parts, wind } from '../../src/render/chambers/kit/mesh';
import { opening, type OpeningOptions } from '../../src/render/chambers/kit/openings';
import { wall } from '../../src/render/chambers/kit/wall';
import { figure, SCENES, slab } from './scenes';

const row = (list: readonly (Omit<OpeningOptions, 'thick'> & { thick?: number })[], gap: number): { parts: Parts; ends: number[] } => {
  const parts = new Parts();
  const holes: (readonly (readonly [number, number])[])[] = [];
  const backs: typeof holes = [];
  const ends: number[] = [];
  list.forEach((o, i) => {
    const x = (i - (list.length - 1) / 2) * gap;
    const w = opening({ thick: 1.2, seed: i + 3, ...o });
    parts.add(w.parts, { at: [x, 0, 0] });
    holes.push(w.front.map((p) => [p[0] + x, p[1]] as const));
    backs.push(w.back.map((p) => [-p[0] - x, p[1]] as const));
    ends.push(x);
  });
  const [x0, x1] = [(-list.length / 2) * gap - 1, (list.length / 2) * gap + 1];
  wall(parts, { x0, x1, y1: 6, holes });
  const back = new Parts();
  wall(back, { x0: -x1, x1: -x0, y1: 6, holes: backs });
  parts.add(back, { at: [0, 0, -1.2], yaw: Math.PI });
  parts.add(slab('floor', [0, -0.3, 0], [x1 - x0, 0.3, 14]));
  return { parts, ends };
};

SCENES.doors1 = () => {
  const { parts } = row([
    { head: { kind: 'round', wide: 1.3, high: 2.6 }, orders: 1, arris: 'chamfer', keystone: true },
    { head: { kind: 'round', wide: 1.5, high: 2.9 }, orders: 3, arris: 'roll', shafts: true, impost: 'imposta', hood: 'hoodNorman', tympanum: true, step: 0.24 },
    { head: { kind: 'pointed', wide: 1.6, high: 3.2 }, orders: 3, arris: 'gothic', hood: 'hood', step: 0.24, recess: 0.22 },
    { head: { kind: 'fourcentred', wide: 1.6, high: 2.7 }, orders: 2, arris: 'hollow', hood: 'hood' },
  ], 4);
  parts.add(figure(), { at: [2.1, 0, 1] });
  return { parts, views: { front: { eye: [0, 1.7, 7.6], to: [0, 1.9, 0], fov: 68 }, near2: { eye: [-1.1, 1.65, 2.4], to: [-2.3, 1.9, 0], fov: 62 }, near3: { eye: [3.4, 1.65, 2.4], to: [2, 2.1, 0], fov: 62 }, near1: { eye: [-5, 1.65, 2.2], to: [-6.1, 1.7, 0], fov: 62 }, back: { eye: [0, 1.7, -7], to: [0, 1.9, 0], fov: 68 } } };
};
SCENES.doors2 = () => {
  const { parts } = row([
    { head: { kind: 'flat', wide: 1.2, high: 2.3 }, orders: 1, relieving: true },
    { head: { kind: 'trapezoid', wide: 1.8, high: 3 }, orders: 1, step: 0.45, arris: 'square' },
    { head: { kind: 'corbelled', wide: 1.7, high: 3.3 }, orders: 1, step: 0.3, arris: 'square' },
    { head: { kind: 'slab', wide: 1.6, high: 2.7 } },
    { head: { kind: 'broken', wide: 1.6, high: 2.6 } },
    { head: { kind: 'segment', wide: 2.4, high: 2.6 }, orders: 2, arris: 'chamfer', steps: 0 },
  ], 4);
  parts.add(figure(), { at: [0, 0, 1] });
  return { parts, views: { left: { eye: [-6, 1.7, 5.6], to: [-6, 1.7, 0], fov: 66 }, right: { eye: [6, 1.7, 5.6], to: [6, 1.7, 0], fov: 66 }, breach: { eye: [5, 1.6, 2.7], to: [6.2, 1.2, -0.4] }, wedge: { eye: [-0.8, 1.6, 2.8], to: [-2, 2, -0.4] } } };
};
SCENES.portal = () => {
  const parts = new Parts();
  const w = opening({ head: { kind: 'equilateral', wide: 5, high: 9 }, thick: 3.2, orders: 6, step: 0.42, recess: 0.36, arris: 'gothic', shafts: true, impost: 'impost', hood: 'hood', voussoir: 0.42, course: 0.6, steps: 3, seed: 5, head2: 0 } as never);
  parts.add(w.parts);
  wall(parts, { x0: -10, x1: 10, y0: -1, y1: 15, holes: [w.front] });
  parts.add(slab('floor', [0, -0.81, 6], [20, 0.3, 14]));
  parts.add(slab('floor', [0, -0.3, -6], [20, 0.29, 8]));
  parts.add(figure(), { at: [1.2, -0.51, 2.2] });
  return { parts, views: { front: { eye: [0, 1.3, 13], to: [0, 4.6, 0], fov: 60 }, side: { eye: [3.4, 1.2, 3.6], to: [-3, 4, -0.8], fov: 70 } }, floor: -0.5 };
};
SCENES.towerdoor = () => {
  const parts = new Parts();
  const w = opening({ head: { kind: 'pointed', wide: 1.2, high: 2.4 }, thick: 1, orders: 2, arris: 'chamfer' });
  parts.add(w.parts);
  const R = 3.4;
  wall(parts, { x0: -Math.PI * R, x1: Math.PI * R, y1: 5, holes: [w.front], cell: 0.7 });
  const bent = wind(parts, R, true);
  bent.add(slab('floor', [0, -0.3, 0], [9, 0.3, 9]));
  return { parts: bent, views: { in: { eye: [0.6, 1.7, 2.4], to: [0, 1.6, -3.4], fov: 66 } } };
};
