import type { Head } from '../../src/render/chambers/kit/curve';
import { boundDoor, grille, panelDoor, plankDoor, portcullis } from '../../src/render/chambers/kit/leaves';
import { Parts, wind, type Slot, type V3 } from '../../src/render/chambers/kit/mesh';
import { opening, type Opening, type OpeningOptions } from '../../src/render/chambers/kit/openings';
import { wall } from '../../src/render/chambers/kit/wall';
import { casement, loop, sash, windowIn } from '../../src/render/chambers/kit/windows';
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
  const w = opening({ head: { kind: 'equilateral', wide: 5, high: 9 }, thick: 3.2, orders: 6, step: 0.42, recess: 0.36, arris: 'gothic', shafts: true, impost: 'impost', hood: 'hood', voussoir: 0.42, course: 0.6, steps: 3, seed: 5 });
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

const inWall = (list: readonly { x: number; w: Opening }[], x0: number, x1: number, high: number, thick: number, slot: Slot = 'wall'): Parts => {
  const parts = new Parts();
  for (const { x, w } of list) parts.add(w.parts, { at: [x, 0, 0] });
  wall(parts, { x0, x1, y1: high, slot, holes: list.map(({ x, w }) => w.front.map((p) => [p[0] + x, p[1]] as const)) });
  const back = new Parts();
  wall(back, { x0: -x1, x1: -x0, y1: high, slot, holes: list.map(({ x, w }) => w.back.map((p) => [-p[0] - x, p[1]] as const)) });
  parts.add(back, { at: [0, 0, -thick], yaw: Math.PI });
  parts.add(slab('floor', [(x0 + x1) / 2, -0.3, 0], [x1 - x0, 0.3, 14]));
  return parts;
};
const moonIn: V3 = [-0.35, 0.62, -0.75];
SCENES.windows1 = () => {
  const t = 1;
  const list = [
    { x: -7.6, w: windowIn({ head: { kind: 'lancet', wide: 0.8, high: 3, sill: 1.4 }, thick: t, tracery: 'lancet', glass: 'lattice', bars: 'saddle', seed: 1 }) },
    { x: -4.6, w: windowIn({ head: { kind: 'equilateral', wide: 2, high: 3.6, sill: 1.2 }, thick: t, tracery: 'plate', orders: 2, arris: 'roll', glass: 'lattice', broken: 0.4, seed: 2 }) },
    { x: -0.6, w: windowIn({ head: { kind: 'equilateral', wide: 2.6, high: 4.4, sill: 1 }, thick: t, tracery: 'oculus', orders: 2, arris: 'gothic', hood: 'hood', seed: 3 }) },
    { x: 3.8, w: windowIn({ head: { kind: 'equilateral', wide: 3, high: 4.6, sill: 1 }, thick: t, tracery: 'intersecting', lights: 3, orders: 1, arris: 'hollow', glass: 'lattice', broken: 0.55, seed: 4 }) },
    { x: 8, w: windowIn({ head: { kind: 'equilateral', wide: 2.4, high: 4.2, sill: 1 }, thick: t, tracery: 'three', arris: 'chamfer', seed: 5 }) },
  ];
  return { parts: inWall(list, -10, 10, 6.5, t).add(figure(), { at: [1.6, 0, 1.4] }), moon: moonIn, views: { left: { eye: [-4, 1.7, 6], to: [-4, 2.4, 0], fov: 66 }, right: { eye: [4, 1.7, 6], to: [4, 2.6, 0], fov: 66 }, near: { eye: [-3.4, 2.6, 2.2], to: [-4.7, 3.2, 0] }, near2: { eye: [0.6, 3, 2.3], to: [-0.6, 3.6, 0] } } };
};
SCENES.windows2 = () => {
  const t = 0.8;
  const list = [
    { x: -7.4, w: loop({ sill: 1.1, thick: t, high: 1.6, seed: 3 }) },
    { x: -5, w: windowIn({ head: { kind: 'flat', wide: 1.7, high: 2, sill: 1.1 }, thick: t, tracery: 'mullioned', lights: 3, glass: 'lattice', broken: 0.3, hood: 'hood', arris: 'hollow', seed: 6 }) },
    { x: -2, w: windowIn({ head: { kind: 'segment', wide: 0.9, high: 1.2, sill: 1.5 }, thick: t, bars: 'grate', seed: 7 }) },
    { x: 0.8, w: sash({ wide: 0.95, high: 1.8, sill: 0.75, thick: t, seed: 8, broken: 0.25 }) },
    { x: 3.4, w: casement({ wide: 1.1, high: 1.1, sill: 1.1, thick: t, seed: 9, lights: 2, ajar: 0.5 }) },
    { x: 6.4, w: sash({ wide: 0.95, high: 1.8, sill: 0.75, thick: t, seed: 10, boarded: true, broken: 0.7 }) },
  ];
  return { parts: inWall(list, -9.4, 9, 4.2, t).add(figure(), { at: [2.1, 0, 1] }), moon: moonIn, skin: 'house', views: { left: { eye: [-4.6, 1.7, 5], to: [-4.6, 1.7, 0], fov: 66 }, right: { eye: [3.6, 1.7, 5], to: [3.6, 1.6, 0], fov: 66 }, sash: { eye: [1.6, 1.6, 1.8], to: [0.8, 1.6, 0] }, back: { eye: [-5.6, 1.7, -4.4], to: [-5.4, 1.7, -0.8], fov: 66 } } };
};
SCENES.leaves = () => {
  const t = 0.9;
  const heads: Head[] = [{ kind: 'flat', wide: 1, high: 2.1 }, { kind: 'flat', wide: 0.95, high: 2.1 }, { kind: 'pointed', wide: 2.6, high: 3.6 }, { kind: 'round', wide: 1.2, high: 2.4 }, { kind: 'segment', wide: 2.8, high: 3.2 }];
  const xs = [-7.6, -5, -1.6, 2, 5.6];
  const list = heads.map((head, i) => ({ x: xs[i], w: opening({ head, thick: t, seed: i + 20, orders: i === 2 ? 2 : 1, arris: i === 2 ? 'roll' : 'chamfer' }) }));
  const parts = inWall(list, -9.4, 8.4, 4.6, t);
  const put = (i: number, p: Parts, x: number, yaw = 0): void => void parts.add(p, { at: [xs[i] + x, 0, list[i].w.door - 0.05], yaw });
  put(0, plankDoor({ head: { ...heads[0], wide: 1.1 }, seed: 2, worn: 0.6 }), -0.55, 0.25);
  put(1, panelDoor({ head: { ...heads[1], wide: 1.06 }, seed: 3 }), -0.53);
  const great: Head = { ...heads[2], wide: 2.72, high: 3.66 };
  put(2, boundDoor({ head: great, side: 'left', seed: 4 }), -1.36);
  put(2, boundDoor({ head: great, side: 'right', seed: 5 }), 1.36, 0.6);
  put(3, grille({ head: { ...heads[3], wide: 1.3 }, seed: 6 }), -0.65, 0.3);
  put(4, portcullis({ wide: 2.9, high: 3.4, seed: 7 }), 0);
  return { parts: parts.add(figure(), { at: [-3.4, 0, 1] }), views: { left: { eye: [-5, 1.7, 5], to: [-5, 1.6, 0], fov: 66 }, right: { eye: [3.6, 1.7, 5.4], to: [3.6, 1.7, 0], fov: 66 }, plank: { eye: [-7.2, 1.5, 1.9], to: [-7.6, 1.2, -0.3] }, panel: { eye: [-4.6, 1.5, 1.8], to: [-5, 1.2, -0.3] }, great: { eye: [-1, 1.6, 2.7], to: [-1.6, 1.7, -0.3], fov: 66 } } };
};
