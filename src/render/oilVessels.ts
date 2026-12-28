/**
 * What the six oils for the lantern come in (2026-12-28; docs/LANTERN.md, data/lanternOils.ts), each its own thing, so that a hand that has not burnt
 * one yet still tells it from the rest: a physician's square bottle with tears of olibanum lying in the rose oil; a flat tin from the expedition's
 * stores, dented, its paint worn to the metal at the corners; a cruet from an altar, gilt at the neck and sealed with wax; a black onion bottle out of
 * the river under Kingsport, its weed still about its neck; a chemist's round flask with Ibn Ghazi's grey powder sinking through it; a ribbed jar of
 * the old glass of Sarnath in its stand, sealed with a king's head. They lie on the ground (foeLootFigures.ts), stand in the menus (curios.ts) and are
 * taken in the hand to pour (lanternPour.ts), where what stops their mouths comes off. Each stands on its foot at the origin, about 0.2 m high, in the materials of the loot's
 * kit. Render only.
 */
import * as THREE from 'three';
import { LANTERN_OILS, type LanternOilId } from '../data/lanternOils';
import { cyl, gem, jitter, lathe, merge, ring, rivet, type LootMat } from './lootKit';
import { box, tint } from './meshKit';
import { mixRgb, scaleRgb, type Rgb } from './palette';

type Pieces = Partial<Record<LootMat, THREE.BufferGeometry>>;
export interface Vessel {
  parts: Pieces;
  high: number; // metres from its foot to its top
  lie: { r: number; x: number; z: number }; // laid on its side: its middle's height over the ground, and how it is turned from standing
  mouth: number; // the height its oil runs out at...
  spout?: number; // ...and how far its spout stands from its middle, where it has one at the side (x)
}
/** A vessel as it is made: what stops it by itself. */
interface Made extends Vessel {
  stopper: Pieces;
}

const hex = (c: string): Rgb => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255) as unknown as Rgb;
/** An oil's own colour, deep as it is in the glass. */
const oilOf = (id: LanternOilId, k = 0.9): Rgb => scaleRgb(hex(LANTERN_OILS[id].dry), k);

const PAPER: Rgb = [0.82, 0.75, 0.58];
const INK: Rgb = [0.17, 0.12, 0.1];
const CORK: Rgb = [0.56, 0.42, 0.27];
const WAX: Rgb = [0.52, 0.09, 0.08];
const TALLOW: Rgb = [0.86, 0.79, 0.6];
const GILT: Rgb = [0.93, 0.73, 0.32];
const TIN: Rgb = [0.6, 0.62, 0.62];
const WEED: Rgb = [0.13, 0.2, 0.13];
const TWINE: Rgb = [0.5, 0.41, 0.27];

type Profile = readonly (readonly [number, number])[];
/** A form of flat sides: turned on `sides` faces, one of them square to +z. */
const faced = (q: Profile, c: Rgb, sides: number): THREE.BufferGeometry => lathe(q.map(([r, y]) => [r / Math.cos(Math.PI / sides), y] as const), c, sides).rotateY(Math.PI / sides);
/** A strip of a hand's writing along x at (x, y, z): words of every length. */
const written = (w: number, x: number, y: number, z: number, seed: number, c = INK): THREE.BufferGeometry[] => {
  const out: THREE.BufferGeometry[] = [];
  for (let at = -w / 2, k = 0; at < w / 2 - 0.004; k++) {
    const long = Math.min(w / 2 - at, 0.006 + 0.012 * Math.abs(Math.sin(seed * 7.3 + k * 2.9)));
    out.push(box(long, 0.0022, 0.0012, x + at + long / 2, y + 0.0009 * Math.sin(seed + k * 1.7), z, c));
    at += long + 0.0035;
  }
  return out;
};
/** From its middle out, what a thing stands on, as it shows when he tips it up to pour and as it lies on the ground: a boss (the scar of a glass-blower's rod, a rivet), a hollow, dark inside, the bead it stands on. Shares of its radius and of the hollow's depth, and how light. */
const FOOT = [[0, 0.45, 1.05], [0.14, 0.45, 1.15], [0.21, 1, 0.42], [0.46, 0.94, 0.5], [0.7, 0.6, 0.68], [0.79, 0.04, 1.15], [0.91, 0, 1.34], [1, 0.24, 1.1]] as const;
const foot = (r: number, deep: number, c: Rgb, sides = 16): THREE.BufferGeometry => {
  const geo = new THREE.LatheGeometry(FOOT.map(([out, up]) => new THREE.Vector2(Math.max(1e-4, out * r), up * deep)), sides);
  const col = new Float32Array(geo.getAttribute('position').count * 3);
  for (let i = 0; i < col.length / 3; i++) col.set(scaleRgb(c, FOOT[i % FOOT.length][2]), i * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
};
/** A drip run down from (r, y) at the angle `a`: wax, or the oil itself. */
const drip = (r: number, y: number, a: number, long: number, c: Rgb): THREE.BufferGeometry => gem(0.0052, long / 0.0052 / 2, c).translate(Math.sin(a) * r, y - long / 2, Math.cos(a) * r);
/** A tube along points. */
const wire = (at: readonly (readonly [number, number, number])[], r: number, c: Rgb, steps = at.length * 5, sides = 5): THREE.BufferGeometry =>
  tint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(at.map(([x, y, z]) => new THREE.Vector3(x, y, z))), steps, r, sides, false), c);

/** A physician's square bottle, a ground stopper under red wax, one measure a line down its label; the resin has not all gone into the oil. */
function olibanum(): Made {
  const rose = oilOf('olibanum', 0.94);
  const tears = [[-0.02, 0.016, 0.012, 0.011], [0.017, 0.014, -0.014, 0.009], [0.006, 0.015, 0.02, 0.008], [-0.012, 0.013, -0.019, 0.0075], [0.024, 0.0125, 0.012, 0.0065], [-0.001, 0.021, 0.001, 0.0085]] as const;
  const label = [box(0.062, 0.066, 0.0016, 0, 0.066, 0.0432, PAPER), box(0.058, 0.0016, 0.002, 0, 0.0955, 0.0434, WAX), box(0.058, 0.0016, 0.002, 0, 0.0365, 0.0434, WAX)];
  [0.086, 0.076, 0.066, 0.056, 0.046].forEach((y, i) => label.push(...written(i === 0 ? 0.034 : 0.05 - 0.008 * (i % 2), 0, y, 0.0442, i + 1)));
  const wax: THREE.BufferGeometry[] = [];
  for (const [a, long] of [[0.4, 0.03], [1.7, 0.018], [2.9, 0.036], [4.2, 0.022], [5.4, 0.013]] as const) wax.push(drip(0.0195, 0.158, a, long, scaleRgb(WAX, 1.12)));
  return {
    parts: {
      liquid: merge([faced([[0, 0.007], [0.037, 0.007], [0.037, 0.098], [0, 0.099]], rose, 4), ...tears.map(([x, y, z, r], i) => gem(r, 1.15, jitter([0.95, 0.72, 0.42], i, 0.3)).rotateZ(i).translate(x, y, z))]),
      glass: faced([[0.031, 0.0012], [0.041, 0.0012], [0.043, 0.005], [0.043, 0.112], [0.039, 0.124], [0.02, 0.134], [0.0165, 0.139], [0.0165, 0.158], [0.0215, 0.16], [0.0215, 0.167]], [0.86, 0.76, 0.72], 4),
      cloth: merge([...label, ...wax, foot(0.0355, 0.0058, mixRgb(rose, [0.95, 0.88, 0.84], 0.35))]),
    },
    stopper: { cloth: merge([cyl(0.0185, 0.021, 0.026, WAX, 9).translate(0, 0.166, 0), rivet(0.0185, WAX).translate(0, 0.179, 0)]) },
    high: 0.198, lie: { r: 0.044, x: -Math.PI / 2, z: 0 }, mouth: 0.165,
  };
}

/** A flat petrol tin of the expedition's: pressed with a cross, a red band round it and a number stencilled on; the paint is off at every edge, and one side is stove in. */
function petrol(): Made {
  const paint: Rgb = [0.33, 0.37, 0.34];
  const [w, h, d] = [0.058, 0.142, 0.031];
  const shell = new THREE.BoxGeometry(w * 2, h, d * 2, 8, 10, 4).toNonIndexed();
  const pos = shell.getAttribute('position');
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    let [x, y, z] = [pos.getX(i), pos.getY(i), pos.getZ(i)];
    const [u, v] = [Math.abs(x) / w, Math.abs(y) / (h / 2)];
    const cross = Math.max(0, 1 - Math.abs(u - v) * 6) * (u < 0.86 && v < 0.86 ? 1 : 0); // the cross pressed in both faces to stiffen them
    const dent = Math.max(0, 1 - Math.hypot((x - 0.026) / 0.034, (y - 0.02) / 0.04)) * (z > 0 ? 1 : 0);
    z -= Math.sign(z) * (0.0042 * cross + 0.0125 * dent);
    x += 0.0016 * Math.sin(y * 90 + z * 40);
    const under = y < -h / 2 + 1e-5 && u < 0.98 && Math.abs(z) < d * 0.98; // its foot, pressed in within the seam
    pos.setXYZ(i, x, y + h / 2 + (under ? 0.0042 : 0), z);
    const edge = Math.max(u > 0.98 ? 1 : 0, v > 0.98 ? 1 : 0, Math.abs(z) / d > 0.96 && u > 0.84 ? 0.7 : 0);
    const band = Math.abs(y - 0.03) < 0.013 ? 1 : 0;
    const worn = Math.min(1, 0.75 * edge + 0.5 * dent + 0.35 * cross + (Math.sin(x * 310 + y * 170) * Math.sin(y * 260 - z * 90) > 0.62 ? 0.7 : 0));
    const base = mixRgb(paint, [0.6, 0.15, 0.11], band);
    col.set(scaleRgb(mixRgb(mixRgb(base, TIN, worn), [0.36, 0.2, 0.12], 0.5 * Math.max(0, 0.35 - (y + h / 2) / h)), under ? 0.5 : 1), i * 3); // rust climbs from the foot
  }
  shell.setAttribute('color', new THREE.BufferAttribute(col, 3));
  shell.computeVertexNormals();
  const spout = [cyl(0.0135, 0.0155, 0.02, TIN, 10).translate(0.03, 0.15, 0)];
  const cap = [cyl(0.0165, 0.0165, 0.013, [0.72, 0.56, 0.3], 10).translate(0.03, 0.166, 0), cyl(0.0175, 0.0175, 0.0028, [0.78, 0.62, 0.34], 10).translate(0.03, 0.1595, 0)];
  const handle = wire([[-0.046, 0.141, 0], [-0.043, 0.163, 0], [-0.02, 0.171, 0], [0.004, 0.163, 0], [0.008, 0.141, 0]], 0.0036, TIN, 14);
  const stencil = [box(0.022, 0.0036, 0.0008, -0.024, 0.116, 0.0302, TALLOW), box(0.0036, 0.017, 0.0008, -0.0336, 0.124, 0.0302, TALLOW), box(0.0036, 0.017, 0.0008, -0.0146, 0.124, 0.0302, TALLOW)];
  return {
    parts: {
      metal: merge([shell, ...spout, handle, ...[1, -1].map((s) => box(0.092, 0.002, 0.0042, 0, 0, 0, scaleRgb(TIN, 1.05)).rotateY(s * 0.46).translate(0, 0.0026, 0))]),
      cloth: merge([...stencil, wire([[0.041, 0.1565, 0.009], [0.049, 0.155, 0.013], [0.052, 0.144, 0.02], [0.047, 0.13, 0.027]], 0.0014, TWINE, 14, 4), box(0.026, 0.016, 0.0014, 0.045, 0.121, 0.0305, PAPER).rotateZ(-0.02), ...written(0.02, 0.0425, 0.124, 0.0315, 3), ...written(0.016, 0.0425, 0.118, 0.0315, 5)]),
      liquid: merge([drip(0.0142, 0.156, 0.2, 0.016, oilOf('petrol')), drip(0.0142, 0.156, 2.1, 0.01, oilOf('petrol'))].map((g) => g.translate(0.03, 0, 0))),
    },
    stopper: { metal: merge(cap) },
    high: 0.173, lie: { r: 0.031, x: -Math.PI / 2, z: 0 }, mouth: 0.16, spout: 0.03,
  };
}

/** A cruet from an altar: a gilt foot and collar, a handle of the same glass, a cross on its lid, and a candle's wax run down over all of it to keep it shut. */
function sanctuary(): Made {
  const gold = oilOf('sanctuary', 1);
  const lid = [
    lathe([[0.0192, 0.1555], [0.0205, 0.157], [0.0205, 0.161], [0.0155, 0.166], [0.0165, 0.172], [0.0085, 0.182], [0.004, 0.186], [0, 0.1865]], GILT, 14),
    box(0.0042, 0.03, 0.0042, 0, 0.2, 0, GILT), box(0.018, 0.0042, 0.0042, 0, 0.204, 0, GILT), rivet(0.0036, [0.62, 0.08, 0.1]).translate(0, 0.204, 0.0028),
  ];
  const metal = [
    foot(0.0352, 0.0062, GILT), box(0.036, 0.0022, 0.0056, 0, 0.0024, 0, scaleRgb(GILT, 1.12)), box(0.0056, 0.0022, 0.036, 0, 0.0024, 0, scaleRgb(GILT, 1.12)), // (a cross in the hollow of its foot)
    lathe([[0.034, 0.0006], [0.036, 0.004], [0.03, 0.009], [0.016, 0.014], [0.0125, 0.022], [0.017, 0.028], [0.012, 0.031]], GILT, 14),
    lathe([[0.0165, 0.145], [0.019, 0.147], [0.0175, 0.152], [0.0192, 0.1555], [0.0165, 0.1558], [0.0155, 0.147]], GILT, 14),
    ring(0.0432, 0.0016, GILT, 22).translate(0, 0.0725, 0),
  ];
  for (let i = 0; i < 8; i++) metal.push(gem(0.0052, 1.7, scaleRgb(GILT, i % 2 ? 0.74 : 1)).translate(Math.sin((i * Math.PI) / 4) * 0.0405, 0.05, Math.cos((i * Math.PI) / 4) * 0.0405)); // the work about its belly
  const wax: THREE.BufferGeometry[] = [];
  for (const [a, long] of [[0.9, 0.04], [2.2, 0.022], [3.6, 0.052], [4.9, 0.028], [5.9, 0.016]] as const) wax.push(drip(0.0212, 0.164, a, long, jitter(TALLOW, a, 0.1)));
  return {
    parts: {
      liquid: lathe([[0, 0.033], [0.012, 0.033], [0.031, 0.044], [0.0385, 0.062], [0.0375, 0.08], [0.028, 0.099], [0.026, 0.1015], [0, 0.102]], gold, 14),
      glass: merge([
        lathe([[0.011, 0.03], [0.034, 0.042], [0.0425, 0.061], [0.0415, 0.082], [0.0305, 0.103], [0.0185, 0.121], [0.0155, 0.135], [0.0175, 0.148]], [0.88, 0.86, 0.76], 14),
        wire([[0.0165, 0.139, 0], [0.043, 0.142, 0], [0.054, 0.119, 0], [0.051, 0.092, 0], [0.0395, 0.0765, 0]], 0.0044, [0.88, 0.86, 0.76], 16, 6),
      ]),
      metal: merge(metal),
      cloth: merge(wax),
    },
    stopper: { metal: merge(lid), cloth: cyl(0.0125, 0.0215, 0.013, TALLOW, 10).translate(0, 0.166, 0) },
    high: 0.2155, lie: { r: 0.0425, x: 0, z: Math.PI / 2 - 0.16 }, mouth: 0.1555,
  };
}

/** A squat black bottle, two hundred years in the water: its glass gone cloudy, its neck bound with weed, what is in it blacker than it is. */
function river(): Made {
  const body: Profile = [[0.044, 0.0004], [0.049, 0.0008], [0.056, 0.006], [0.0625, 0.026], [0.06, 0.046], [0.046, 0.066], [0.0255, 0.083], [0.0165, 0.1], [0.0145, 0.138], [0.0185, 0.142], [0.0185, 0.15], [0.0145, 0.154]];
  const weed: THREE.BufferGeometry[] = [];
  for (let k = 0; k < 3; k++) { // wound about the neck and hanging down the shoulder
    const at: [number, number, number][] = [];
    for (let i = 0; i <= 9; i++) {
      const a = k * 2.1 + i * 0.78;
      const down = i / 9;
      const r = 0.0172 + 0.0445 * Math.max(0, down - 0.42) ** 1.15;
      at.push([Math.sin(a) * r, 0.128 - 0.082 * down - 0.006 * Math.sin(i * 1.7 + k), Math.cos(a) * r]);
    }
    weed.push(wire(at, 0.0026 - 0.0004 * k, jitter(WEED, k, 0.3), 26, 4));
    for (let i = 2; i < 9; i += 2) weed.push(gem(0.0062, 1.9, jitter(WEED, i + k * 3, 0.4)).rotateZ(0.7 + i).translate(at[i][0] * 1.07, at[i][1], at[i][2] * 1.07));
  }
  const silt = Array.from({ length: 7 }, (_, i) => rivet(0.004 + 0.002 * Math.abs(Math.sin(i * 3.1)), jitter([0.32, 0.29, 0.22], i, 0.3)).translate(Math.sin(i * 1.9) * 0.057, 0.008 + 0.006 * Math.abs(Math.sin(i * 5.3)), Math.cos(i * 1.9) * 0.057));
  return {
    parts: {
      liquid: lathe([[0, 0.0185], [0.022, 0.017], [0.042, 0.0085], [0.05, 0.007], [0.0575, 0.026], [0.0555, 0.045], [0.0425, 0.062], [0.022, 0.081], [0, 0.082]], oilOf('river', 0.62), 14),
      glass: lathe(body, [0.42, 0.56, 0.46], 14),
      cloth: merge([...weed, ...silt, foot(0.048, 0.015, [0.2, 0.28, 0.21])]), // (pushed up from under, as they blew them then)
    },
    stopper: { cloth: merge([cyl(0.0125, 0.0115, 0.022, CORK, 8).translate(0, 0.157, 0), rivet(0.0135, scaleRgb(CORK, 0.72)).translate(0, 0.166, 0)]) },
    high: 0.179, lie: { r: 0.0625, x: 0.22, z: Math.PI / 2 - 0.36 }, mouth: 0.15,
  };
}

/** A round flask with a long neck, the powder hanging in its oil in shelves that never quite settle, and a few grains of it that shine; its cork is wired down. */
function ghazi(): Made {
  const ash = oilOf('ghazi');
  const shelves: THREE.BufferGeometry[] = [];
  for (const [y, r, c] of [[0.0185, 0.0325, 0.62], [0.033, 0.0445, 0.8], [0.0485, 0.0485, 1], [0.064, 0.0445, 1.12]] as const) shelves.push(lathe([[0, y - 0.006], [r * 0.93, y - 0.006], [r, y], [r * 0.95, y + 0.006], [0, y + 0.006]], jitter(scaleRgb(ash, c), y * 900, 0.1), 14).rotateY(y * 40));
  const grains = Array.from({ length: 13 }, (_, i) => {
    const a = i * 2.39996;
    const r = 0.042 * Math.sqrt((i + 0.5) / 13);
    return gem(0.0023 + 0.0013 * Math.abs(Math.sin(i * 7.7)), 1.3, mixRgb(hex(LANTERN_OILS.ghazi.flame), [1, 1, 1], 0.35)).translate(Math.sin(a) * r, 0.026 + 0.048 * Math.abs(Math.sin(i * 1.3 + 0.4)), Math.cos(a) * r);
  });
  const tied = [ring(0.0142, 0.0014, TIN, 12).translate(0, 0.143, 0), wire([[-0.0145, 0.143, 0], [-0.013, 0.163, 0], [0, 0.1745, 0], [0.013, 0.163, 0], [0.0145, 0.143, 0]], 0.0012, TIN, 16, 4), wire([[0, 0.143, -0.0145], [0, 0.163, -0.013], [0, 0.1745, 0], [0, 0.163, 0.013], [0, 0.143, 0.0145]], 0.0012, TIN, 16, 4)];
  const star = Array.from({ length: 5 }, (_, i) => box(0.0014, 0.014, 0.0012, 0, 0.004, 0, INK).rotateZ((i * Math.PI * 2) / 5).translate(0.033, 0.0955, 0.0405));
  return {
    parts: {
      liquid: merge(shelves),
      glow: merge(grains),
      glass: lathe([[0.017, 0.0006], [0.021, 0.0012], [0.032, 0.006], [0.046, 0.022], [0.0525, 0.045], [0.048, 0.068], [0.0345, 0.087], [0.0185, 0.0975], [0.0142, 0.106], [0.0136, 0.14], [0.0172, 0.146], [0.0172, 0.15]], [0.8, 0.8, 0.86], 16),
      cloth: merge([foot(0.0205, 0.0036, mixRgb(ash, [0.86, 0.86, 0.92], 0.4)), wire([[0.0142, 0.139, 0], [0.024, 0.128, 0.018], [0.031, 0.112, 0.036]], 0.0012, TWINE, 12, 4), box(0.027, 0.029, 0.0014, 0.033, 0.0965, 0.0395, PAPER).rotateX(0.02), ...star]),
    },
    stopper: { metal: merge(tied), cloth: cyl(0.0138, 0.0118, 0.022, CORK, 8).translate(0, 0.161, 0) },
    high: 0.1765, lie: { r: 0.0525, x: 0.12, z: Math.PI / 2 - 0.3 }, mouth: 0.15,
  };
}

/** A jar out of Sarnath: ribbed glass a workman trailed with gold in waves, too pointed to stand but for the little stand it kept, and a king's worn head for its seal. */
function dothur(): Made {
  const red = oilOf('dothur');
  const jar: Profile = [[0, 0.018], [0.009, 0.02], [0.017, 0.034], [0.031, 0.062], [0.0395, 0.092], [0.0385, 0.112], [0.0285, 0.128], [0.0175, 0.136], [0.0155, 0.148], [0.021, 0.156], [0.0215, 0.16]];
  const glass = new THREE.LatheGeometry(jar.map(([r, y]) => new THREE.Vector2(Math.max(1e-4, r), y)), 24);
  const pos = glass.getAttribute('position');
  for (let i = 0; i < pos.count; i++) { // ribbed, as it was drawn over a core of sand
    const [x, z] = [pos.getX(i), pos.getZ(i)];
    const k = 1 + 0.045 * Math.cos(Math.atan2(x, z) * 12) * Math.min(1, Math.hypot(x, z) / 0.03);
    pos.setXYZ(i, x * k, pos.getY(i), z * k);
  }
  glass.computeVertexNormals();
  const trail: THREE.BufferGeometry[] = [];
  for (const [y, r, up] of [[0.071, 0.0352, 0.0055], [0.087, 0.0396, 0.0065], [0.103, 0.0405, 0.0055]] as const) {
    trail.push(wire(Array.from({ length: 25 }, (_, i) => [Math.sin((i * Math.PI) / 12) * r, y + (i % 2 ? up : -up) * 0.55, Math.cos((i * Math.PI) / 12) * r] as const), 0.0013, GILT, 72, 4));
  }
  const ears = [1, -1].map((s) => wire([[s * 0.017, 0.147, 0], [s * 0.034, 0.149, 0], [s * 0.043, 0.134, 0], [s * 0.0345, 0.1185, 0]], 0.0032, scaleRgb(GILT, 0.86), 14, 5));
  const stand = [ring(0.034, 0.0036, [0.5, 0.36, 0.2], 20).translate(0, 0.0036, 0), ring(0.0235, 0.003, [0.56, 0.41, 0.23], 18).translate(0, 0.045, 0), ...[0, 1, 2].map((i) => wire([[0.034, 0.004, 0], [0.0285, 0.022, 0], [0.0235, 0.045, 0]], 0.0026, [0.56, 0.41, 0.23], 8, 5).rotateY((i * Math.PI * 2) / 3))];
  const king: THREE.BufferGeometry[] = [ // the seal: a face with nothing left of it but its brow and beard, and the crown it had
    cyl(0.0205, 0.0225, 0.007, [0.62, 0.45, 0.24], 12).translate(0, 0.163, 0),
    tint(new THREE.SphereGeometry(0.0145, 10, 8).scale(0.86, 1.15, 0.92), [0.72, 0.54, 0.3]).translate(0, 0.18, 0),
    gem(0.0085, 1.5, [0.62, 0.45, 0.24]).translate(0, 0.17, 0.0092), box(0.015, 0.003, 0.004, 0, 0.1845, 0.0112, [0.6, 0.43, 0.23]), gem(0.0032, 1.6, [0.7, 0.52, 0.29]).translate(0, 0.18, 0.0136),
    cyl(0.0142, 0.0132, 0.006, GILT, 12).translate(0, 0.191, 0),
  ];
  for (let i = 0; i < 6; i++) king.push(gem(0.0034, 2.1, GILT).translate(Math.sin((i * Math.PI) / 3) * 0.0128, 0.1985, Math.cos((i * Math.PI) / 3) * 0.0128));
  return {
    parts: {
      liquid: lathe([[0, 0.022], [0.006, 0.023], [0.014, 0.036], [0.0275, 0.063], [0.0355, 0.092], [0.035, 0.11], [0.0255, 0.1245], [0, 0.125]], red, 18),
      glass: tint(glass, [0.9, 0.52, 0.46]),
      metal: merge([...trail, ...ears, ...stand]),
    },
    stopper: { metal: merge(king) },
    high: 0.206, lie: { r: 0.0425, x: 0.1, z: Math.PI / 2 - 0.12 }, mouth: 0.156,
  };
}

const FORMS: Readonly<Record<LanternOilId, () => Made>> = { olibanum, petrol, sanctuary, river, ghazi, dothur };

/** An oil's vessel, shut, standing at the origin: built anew at each call (whoever keeps it may move it). */
export function oilVessel(id: LanternOilId): Vessel {
  const { stopper, parts, ...v } = FORMS[id]();
  const shut: Pieces = { ...parts };
  for (const [mat, geo] of Object.entries(stopper) as [LootMat, THREE.BufferGeometry][]) shut[mat] = shut[mat] ? merge([shut[mat], geo]) : geo;
  return { ...v, parts: shut };
}
/** ...and opened, to pour from. */
export function openVessel(id: LanternOilId): Vessel {
  const { stopper: _, ...v } = FORMS[id]();
  return v;
}
