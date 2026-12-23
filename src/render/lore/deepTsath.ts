/**
 * Tsath, the great city of blue-litten K'n-yan, and what lies under it ("The Mound", Lovecraft for Zealia Bishop; 2026-12-12). The
 * tale's own things, room by room: a city "of spires" where gold is the common metal, lit by the blue radiance of the vault; the
 * temples of Great Tulu, "the octopus-headed god", and of Yig, the father of serpents; below it red-litten Yoth, the ruined world of
 * the reptile people, with the vaults of Zin where their manuscripts lay; and lowest black N'kai, lightless, where "amorphous lumps of
 * viscous black slime" flowed "along stone channels" and worshipped "onyx and basalt images of Tsathoggua". So N'kai's hall is closed
 * by the god's own image, a squat onyx colossus over its far wall with its eyes all but shut, the slime running down the wall under
 * it into a trough where the formless things rise and sink, and the cavern's teeth stand about the hall. Render only.
 */

import { globeLamp } from '../lampForms';
import type { RoomOwnFn } from '../roomOwn';
import type { Rgb } from '../palette';
import { ball, cube, cyl, frame, hoop, lathe, limb, rnd, stand, type Frame } from './deepKit';
import { serpent, toad, tulu } from './deepFigures';
import { ASKEW, FACE, beyond, crown, pier, plinth, takeSpot, type Sky } from './deepSkyline';
import { TOP, wallFoot } from '../ruinTops';
import { onTop } from '../ruinWay';
import type { RoomCtx } from '../roomOwn';

const GOLD: Rgb = [1.25, 0.9, 0.3];
const BLUE: Rgb = [0.42, 0.62, 1.15];
const RED: Rgb = [1.1, 0.26, 0.12];
const ONYX: Rgb = [0.3, 0.3, 0.36];
const SLIME: Rgb = [0.05, 0.05, 0.07];
const CITY: Sky = { form: 'spire', stone: [0.72, 0.78, 0.95], cap: GOLD, lamp: BLUE, tall: [3, 13], every: 5, lamps: 0.45 };
const YOTH: Sky = { form: 'fang', stone: [0.7, 0.42, 0.36], lamp: RED, tall: [2, 9], every: 3.4, lamps: 0.25 };
const NKAI: Sky = { form: 'fang', stone: [0.26, 0.26, 0.3], tall: [3, 12], every: 3.2 };

/** A lamp of the blue fire on a chain across the room at `z`, from piers of the walls, swinging a little: gold, and a tall flame of it in a globe of clear glass (2026-12-23: a ball of light hung there). */
function chainLamp(x: RoomCtx, f: Frame, z: number, y: number, k: number): void {
  const m = { pivot: [0, y + 1.2, z] as const, axis: [0, 0, 1] as const, swing: 0.05, rate: 0.7 + (k % 3) * 0.13, phase: k * 1.7 };
  f.put('wall', [...pier(x, -f.half, z, [0.7, 0.76, 0.95], 0.6), ...pier(x, f.half, z, [0.7, 0.76, 0.95], 0.6)]);
  f.put('trim', limb([-f.half, TOP, z], [0, y + 1.2, z], 0.03, 0.03, [0.5, 0.4, 0.2], 4));
  f.put('trim', limb([f.half, TOP, z], [0, y + 1.2, z], 0.03, 0.03, [0.5, 0.4, 0.2], 4));
  f.put('wall', [cyl(0.03, 0.03, 0.66, 0, y + 0.56, z, GOLD, 4), hoop(0.58, 0.035, 0, y + 0.08, z, GOLD, 18), ...[0, 1, 2].map((j) => limb([0, y + 1.05, z], [Math.cos(j * 2.094) * 0.58, y + 0.08, z + Math.sin(j * 2.094) * 0.58], 0.014, 0.014, GOLD, 4))], m); // the rod it hangs by, and the ring of gold about it on three stays
  x.hang(globeLamp(2, [0.6, 0.78, 1], GOLD), [0, y + 0.6, z], m, 0, { hue: 'cold' });
}

/** A great arch of gold-banded stone over the way, its feet on piers of the side walls. */
function arch(x: RoomCtx, f: Frame, z: number, rise: number, c: Rgb): void {
  const n = 12;
  const span = f.half;
  f.put('wall', [...pier(x, -span, z, c), ...pier(x, span, z, c)]);
  for (let i = 0; i < n; i++) {
    const [a, b] = [(i / n) * Math.PI, ((i + 1) / n) * Math.PI];
    f.put('wall', limb([-Math.cos(a) * span, TOP - 0.1 + Math.sin(a) * rise, z], [-Math.cos(b) * span, TOP - 0.1 + Math.sin(b) * rise, z], 0.45, 0.45, i % 3 === 1 ? GOLD : c, 6));
  }
  f.put('wall', ball(0.9, 0, TOP - 0.1 + rise, z, GOLD, 1, [1, 1.3, 1])); // its keystone, a boss of gold
}

const city = (o: Partial<Sky> = {}, lamps = 0, far = 3): RoomOwnFn => (x) => {
  const f = frame(x);
  crown(x, f, { ...CITY, ...o }, x.r.i * 7 + x.r.j);
  beyond(x, f, { ...CITY, tall: [14, 30], ...o, lamps: 0.7 }, far, 5, 22, x.r.i * 5 + x.r.j * 3);
  for (let k = 0; k < lamps; k++) chainLamp(x, f, -f.half + ((k + 0.5) * 2 * f.half) / lamps, 4.2, k + x.r.i);
};

const yoth = (lamps = 0.25): RoomOwnFn => (x) => {
  const f = frame(x);
  crown(x, f, { ...YOTH, lamps }, x.r.i * 3 + x.r.j);
  beyond(x, f, { ...YOTH, tall: [10, 24], wide: 1.6 }, 4, 3, 16, x.r.j + 9);
};

function nkai(x: RoomCtx): void {
  const f = frame(x);
  const h = f.half;
  plinth(f, 24, 15, [0.24, 0.24, 0.28]);
  const idol = toad(ONYX, [1.3, 0.75, 0.2]);
  f.put('wall', idol.stone.map((g) => stand(g, 0, 6.6, h + 6.4, Math.PI, 1.42)));
  f.put('glow', idol.glow.map((g) => stand(g, 0, 6.6, h + 6.4, Math.PI, 1.42)));
  for (const s of [-1, 1]) { // the lesser images either side of him, of basalt, on the plinth's ends
    const less = toad([0.34, 0.34, 0.37], [0.5, 0.3, 0.1]);
    f.put('wall', less.stone.map((g) => stand(g, s * 9.6, 6.6, h + 3.6, Math.PI - s * 0.35, 0.36)));
  }
  // the slime: down the wall under him in three sheets, into the trough at its foot
  for (const [sx, w] of [[-5.5, 1.5], [0.4, 2.2], [6.2, 1.2]] as const) f.put('trim', cube(w, 5.9, 0.07, sx, 2.95, h - FACE - 0.05, SLIME));
  for (let i = -8; i <= 8; i++) { // the trough: a kerb of onyx along the wall's foot, broken where the hall's own things stand
    const p = x.at(i * 2, h - 2.3);
    if (x.avoid.some((a) => Math.hypot(a.x - p.x, a.z - p.z) < a.r + 1.5)) continue;
    f.put('wall', cube(2.02, 0.34, 0.3, i * 2, 0.17, h - 2.9, ONYX));
    f.put('wall', cube(2.02, 0.2, 1.5, i * 2, 0.1, h - 2, SLIME));
    if (i % 2 === 0) { // one of the formless things, heaving up out of it and sinking again
      const k = i + 20;
      f.put('wall', ball(0.55 + rnd(k, 1) * 0.3, i * 2 + rnd(k, 2) - 0.5, 0.05, h - 2, [0.07, 0.07, 0.1], 1, [1.2, 0.7 + rnd(k, 3) * 0.6, 0.9]), { pivot: [i * 2, 0, h - 2], bob: 0.22 + rnd(k, 4) * 0.2, bobRate: 0.35 + rnd(k, 5) * 0.3, phase: k * 2.1 });
    }
  }
  for (const [px, k] of [[-11, 3], [9.5, 5]] as const) { // two of them reared, feeling toward the image
    const m = { pivot: [px, 0, h - 2] as const, axis: [1, 0, 0] as const, swing: 0.09, rate: 0.4 + k * 0.03, phase: k };
    f.put('wall', [limb([px, 0, h - 2], [px + 0.2, 1.7, h - 1.9], 0.42, 0.2, [0.07, 0.07, 0.1], 7), ball(0.26, px + 0.2, 1.8, h - 1.9, [0.07, 0.07, 0.1], 1)], m);
  }
  crown(x, f, { ...NKAI, walls: 'lr' }, 5);
  beyond(x, f, { ...NKAI, tall: [16, 34], wide: 2.2, walls: 'lr' }, 7, 3, 14, 11);
  beyond(x, f, { ...NKAI, tall: [22, 40], wide: 2.6, walls: 'f' }, 3, 22, 34, 12);
}

/** The temple of Tsath: Great Tulu over the far wall, of the lustrous dark Tulu-metal on a plinth of gold; Yig's serpents on the side walls. */
function temple(x: RoomCtx): void {
  const f = frame(x);
  const h = f.half;
  plinth(f, 9, 8, [0.9, 0.7, 0.3]);
  const idol = tulu([0.34, 0.4, 0.46], [0.5, 1.1, 1.3]);
  f.put('wall', idol.stone.map((g) => stand(g, 0, 6.6, h + 3.6, Math.PI, 1.05)));
  f.put('glow', idol.glow.map((g) => stand(g, 0, 6.6, h + 3.6, Math.PI, 1.05)));
  for (const s of [-1, 1]) {
    const yig = serpent([0.5, 0.62, 0.4], [1.2, 0.9, 0.2]);
    f.put('wall', [cube(0.6, TOP + 0.1, 3.1, s * h, (TOP + 0.1) / 2, 3.4, GOLD), ...yig.stone.map((g) => stand(g, s * h, TOP + 0.05, 3.4, -s * Math.PI / 2, 0.62))]); // on a pier of gold in the wall (2026-12-22: beside the doorway: it stood half across it)
    f.put('glow', yig.glow.map((g) => stand(g, s * h, TOP + 0.05, 3.4, -s * Math.PI / 2, 0.62)));
    takeSpot(x, s * h, 3.4);
  }
  crown(x, f, { ...CITY, walls: 'n', tall: [4, 9] }, 3);
  for (const s of [-1, 1]) for (const z of [-6.6, -4.6, 6, 7.3]) { // gold finials along the side walls, clear of the piers the lamps' chains hang from
    f.put('wall', onTop(stand(cyl(0.5, 0.2, 3.4, 0, 0, 0, GOLD, 6), s * h, wallFoot(x, s * h, z, 0.45) - 0.03, z, ASKEW)));
    takeSpot(x, s * h, z);
  }
  chainLamp(x, f, -3, 4.4, 1);
  chainLamp(x, f, 3.5, 4.4, 2);
  for (const s of [-1, 1]) { // gold braziers on the plinth either side of the image: its gold is seen by fire
    const bx = s * 3.3;
    f.put('wall', [cyl(0.36, 0.2, 0.8, bx, 6.6 + 0.45, h + 1.4, GOLD, 12), lathe([[0.14, 0], [0.34, 0.06], [0.58, 0.24], [0.67, 0.4], [0.72, 0.43], [0.7, 0.47], [0.62, 0.44], [0.54, 0.3], [0, 0.2]], bx, 6.6 + 1.08, h + 1.4, GOLD, 18)]); // (2026-12-22: the bowls right way up: they were stood on their rims, the fire over them)
    f.bowl(bx, 6.6 + 1.52, h + 1.4, 0.57);
  }
}

export const TSATH_ROOMS: Readonly<Record<string, RoomOwnFn>> = {
  'tsath/blue_gate': (x) => {
    const f = frame(x);
    crown(x, f, { ...CITY, tall: [5, 16], walls: 'lr' }, 2);
    beyond(x, f, { ...CITY, tall: [16, 34], lamps: 0.8 }, 5, 6, 26, 4);
    arch(x, f, f.half - 1.5, 4.5, [0.7, 0.76, 0.95]);
    chainLamp(x, f, 0, 4.3, 0);
  },
  'tsath/guardhouse': city({ form: 'basalt', tall: [2, 7], every: 4 }, 1),
  'tsath/avenue': (x) => {
    const f = frame(x);
    crown(x, f, { ...CITY, tall: [6, 17], every: 4 }, 6);
    beyond(x, f, { ...CITY, tall: [18, 36], lamps: 0.8 }, 3, 6, 24, 8);
    for (const z of [-5, 0, 5]) arch(x, f, z, 5.5, [0.7, 0.76, 0.95]);
  },
  'tsath/market': city({ tall: [3, 9] }, 3, 4),
  'tsath/baths': city({ tall: [2, 8], lamps: 0.7 }, 1),
  'tsath/yoth': yoth(0.3),
  'tsath/yoth_steps': yoth(0.2),
  'tsath/red_yoth': (x) => {
    yoth(0.45)(x);
    const f = frame(x);
    for (const s of [-1, 1]) for (const z of [-4, 4]) { // the reptile people's broken columns, leaning over the walls
      f.put('wall', limb([s * f.half, 0, z], [s * (f.half - 2.6), 12 + rnd(z + 9, s + 2) * 4, z + s * 0.8], 0.3, 0.6, [0.62, 0.4, 0.36], 8));
    }
  },
  'tsath/serpent_vault': (x) => {
    const f = frame(x);
    crown(x, f, { ...YOTH, lamps: 0.15, walls: 'lr' }, 4);
    const yig = serpent([0.6, 0.5, 0.36], RED);
    f.put('wall', [cube(4.4, TOP + 0.1, 0.6, 0, (TOP + 0.1) / 2, f.half, [0.5, 0.36, 0.3]), ...yig.stone.map((g) => stand(g, 0, TOP + 0.05, f.half, Math.PI, 0.8))]);
    f.put('glow', yig.glow.map((g) => stand(g, 0, TOP + 0.05, f.half, Math.PI, 0.8)));
  },
  'tsath/dark_way': (x) => crown(x, frame(x), { ...NKAI, tall: [1.5, 6] }, 7),
  'tsath/rise': (x) => crown(x, frame(x), { ...NKAI, tall: [1.5, 7], lamp: BLUE, lamps: 0.2 }, 8),
  'tsath/cloister': city({ tall: [2, 6], every: 3.2, lamps: 0.2 }, 0, 1),
  'tsath/temple': temple,
  'tsath/temple_stair': (x) => crown(x, frame(x), { ...NKAI, tall: [2, 8], cap: GOLD }, 9),
  'tsath/span': (x) => {
    const f = frame(x);
    crown(x, f, { ...NKAI, tall: [2, 9] }, 10);
    beyond(x, f, { ...NKAI, tall: [12, 26], wide: 1.8 }, 4, 3, 14, 3);
  },
  'tsath/nkai': nkai,
};
