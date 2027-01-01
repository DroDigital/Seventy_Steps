import { Parts, type V2, type V3 } from '../../src/render/chambers/kit/mesh';
import { opening } from '../../src/render/chambers/kit/openings';
import { pier } from '../../src/render/chambers/kit/piers';
import { fallenRail, rail, type RailKind } from '../../src/render/chambers/kit/rails';
import { weather } from '../../src/render/chambers/kit/shade';
import { flight, flightLine, giantStairs, ladder, ramp, spiral, spiralLine, type SpiralOptions } from '../../src/render/chambers/kit/stairs';
import { dome, circle } from '../../src/render/chambers/kit/vaults';
import { wall } from '../../src/render/chambers/kit/wall';
import { loop } from '../../src/render/chambers/kit/windows';
import { figure, SCENES, slab } from './scenes';

const roundWall = (r: number, y1: number, holes: { x: number; front: readonly V2[]; parts: Parts }[]): Parts => {
  const own = new Parts();
  const round = Math.PI * 2 * r;
  wall(own, { x0: -round / 2, x1: round / 2, y1, cell: 0.6, holes: holes.map((h) => h.front.map(([a, b]): V2 => [a + h.x, b])) });
  for (const h of holes) own.add(h.parts, { at: [h.x, 0, 0] });
  return own.bend(([x, y, z]) => [Math.sin(x / r) * (r - z), y, -Math.cos(x / r) * (r - z)]);
};

SCENES.towerstair = () => {
  const parts = new Parts();
  const s: SpiralOptions = { r0: 0.22, r1: 1.5, rise: 9, sweep: 900, from: 30, seed: 3 };
  parts.add(spiral(s));
  parts.add(roundWall(1.52, 12.5, [0, 1, 2].map((i) => ({ x: [2.2, -3, 0.4][i], ...loop({ sill: [2.2, 5, 7.9][i], high: 1.1, thick: 1.2, seed: i }) }))));
  parts.add(dome({ outline: circle(1.52, 24), y: 12.4, rise: 1.2, seed: 2 }));
  parts.add(slab('floor', [0, -0.3, 0], [4, 0.3, 4]));
  weather(parts, { damp: 0.5 });
  return { parts, moon: [0.3, 0.5, 0.8], views: { foot: { eye: [0.2, 1.7, 1.15], to: [0.3, 2.4, -1], fov: 78 }, up: { eye: [-0.9, 4.2, -0.9], to: [0.5, 5.6, -0.9], fov: 84 }, down: { eye: [0.85, 9.4, 0.75], to: [-0.2, 7.2, 1], fov: 84 } } };
};

SCENES.greatstair = () => {
  const parts = new Parts();
  const f = { wide: 3.2, rise: 2.9, long: 5.2 };
  parts.add(flight({ ...f, seed: 2, sides: ['open', 'open'] }), { at: [-3.4, 0, -4] });
  for (const s of [-1, 1] as const) parts.add(rail({ kind: 'balustrade', line: flightLine(f, s, 0.16), seed: 3 + s, ends: [true, true], gone: s > 0 ? [[2.2, 3.6]] : [] }), { at: [-3.4, 0, -4] });
  parts.add(slab('floor', [-3.4, 2.56, 2.4], [5, 0.34, 2.4]));
  parts.add(rail({ kind: 'pierced', line: [[-5.8, 2.9, 1.3], [-5.8, 2.9, 3.5], [-1, 2.9, 3.5], [-1, 2.9, 1.3], [-1.7, 2.9, 1.3]], seed: 2 }));
  // a joiner's stair beside it, and an iron one
  const t = { wide: 1.05, rise: 2.9, long: 3.9, kind: 'timber' as const };
  parts.add(flight({ ...t, sides: ['open', 'string'], seed: 4, gone: [9] }), { at: [1.2, 0, -3] });
  parts.add(rail({ kind: 'turned', line: flightLine(t, -1, 0.05), seed: 4, worn: 0.1 }), { at: [1.2, 0, -3] });
  const i: SpiralOptions = { kind: 'iron', r0: 0.06, r1: 0.85, rise: 3.4, sweep: 420, from: 200, outer: 'open', seed: 5 };
  parts.add(spiral(i), { at: [4.6, 0, -1.4] });
  parts.add(rail({ kind: 'iron', line: spiralLine(i, 0.83), seed: 5, ends: [true, true], post: 1.2 }), { at: [4.6, 0, -1.4] });
  parts.add(fallenRail({ kind: 'balustrade', seed: 3 }), { at: [-5.6, 0, -1.6] });
  parts.add(slab('floor', [0, -0.3, 0], [16, 0.3, 14]));
  const back = new Parts();
  wall(back, { x0: -8, x1: 8, y1: 6 });
  parts.add(back, { at: [0, 0, 4.6], yaw: Math.PI });
  parts.add(figure(), { at: [-0.6, 0, -2.4] });
  weather(parts);
  return { parts, views: { stone: { eye: [-4.6, 1.7, -7.4], to: [-3, 1.6, 0], fov: 68 }, side: { eye: [0.4, 1.7, -4.6], to: [-3.4, 1.4, -1.2], fov: 70 }, timber: { eye: [2.9, 1.7, -4.8], to: [1.1, 1.3, -1], fov: 66 }, under: { eye: [-0.2, 1.5, -0.2], to: [1.6, 1.5, -1.6], fov: 74 }, iron: { eye: [3, 1.7, -4.2], to: [4.7, 1.9, -1.4], fov: 62 } } };
};

SCENES.rails = () => {
  const parts = new Parts();
  const kinds: RailKind[] = ['parapet', 'pierced', 'balustrade', 'iron', 'timber', 'turned', 'plank', 'rope', 'kerb'];
  kinds.forEach((kind, i) => {
    const [x, z] = [((i % 3) - 1) * 4.6, -Math.floor(i / 3) * 3.4];
    parts.add(rail({ kind, line: [[x - 1.9, 0, z - 1], [x - 1.9, 0, z], [x + 1.9, 0, z]], seed: i, gone: i % 2 ? [[3.2, 3.9]] : undefined, worn: 0.12 }));
  });
  parts.add(slab('floor', [0, -0.3, -3], [16, 0.3, 14]));
  parts.add(figure(), { at: [-2.3, 0, 1] });
  weather(parts);
  return { parts, moon: [-0.5, 0.6, 0.6], views: { front: { eye: [0, 1.9, 4.2], to: [0, 0.4, 0], fov: 74 }, second: { eye: [0, 1.9, 0], to: [0, 0.4, -3.9], fov: 76 }, third: { eye: [0, 1.9, -3.6], to: [0, 0.4, -7.3], fov: 76 }, near: { eye: [-0.6, 1.5, 1.5], to: [0.6, 0.6, 0], fov: 66 }, near2: { eye: [-4.6, 1.5, -1.9], to: [-3.6, 0.6, -3.4], fov: 66 } } };
};

SCENES.well = () => {
  // A great shaft with a ramp round it, for what had no use for stairs; and giants' steps down into it.
  const parts = new Parts();
  const r = 9;
  const s: SpiralOptions = { kind: 'ramp', r0: 5.6, r1: r, rise: 14, sweep: 500, from: 180, core: 'open', seed: 4 };
  parts.add(spiral(s));
  const d = opening({ head: { kind: 'round', wide: 3.4, high: 5 }, thick: 2, orders: 1, step: 0.7, voussoir: 0.7, course: 0.9, seed: 4 });
  parts.add(roundWall(r + 0.02, 22, [{ x: 0, ...d }]));
  parts.add(rail({ kind: 'parapet', line: spiralLine(s, 5.8).slice(20, 52), seed: 2, slot: 'trim' }));
  for (let i = 0; i < 5; i++) parts.add(ladder({ high: 3, look: (['iron', 'wood', 'rope', 'holds', 'iron'] as const)[i], seed: i }), { at: [-3 + i * 1.5, 0, 2], yaw: Math.PI });
  parts.add(slab('wall', [0, 0, 2.3], [9, 4, 0.5]));
  parts.add(slab('floor', [0, -0.3, 0], [19, 0.3, 19]));
  parts.add(figure(), { at: [1, 0, -3.4] });
  weather(parts);
  return { parts, skin: 'strange', moon: [0.2, 0.95, 0.1], views: { foot: { eye: [0, 1.7, 1.4], to: [0, 5, -7], fov: 78 }, up: { eye: [0.5, 1.7, 1.2], to: [0, 16, -5], fov: 86 }, ladders: { eye: [0, 1.7, -2.4], to: [0, 1.7, 2], fov: 74 } } };
};

SCENES.giants = () => {
  const parts = new Parts();
  parts.add(giantStairs({ wide: 11, steps: 7, rise: 1.25, tread: 1.9, cut: { at: 2.6, wide: 1.5 }, seed: 3 }), { at: [0, 0, 0], yaw: Math.PI });
  for (const s of [-1, 1]) for (let i = 0; i < 2; i++) parts.add(pier({ form: 'cyclopean', r: 1.2, high: 15, seed: 4 + s + i * 2 }), { at: [s * 7, 0, -2 - i * 7] });
  parts.add(ramp({ wide: 2.4, rise: 1.25, long: 4, seed: 2 }), { at: [-8.2, 0, 4], yaw: Math.PI });
  parts.add(slab('floor', [0, -0.3, 0], [24, 0.3, 34]));
  parts.add(figure(), { at: [1.2, 0, 1.4] });
  weather(parts);
  return { parts, skin: 'strange', moon: [-0.5, 0.7, 0.4], views: { front: { eye: [-0.6, 1.7, 8], to: [0, 4.4, -6], fov: 70 }, cut: { eye: [3.6, 1.7, 3], to: [2.4, 1.3, -1.6], fov: 66 } } };
};
