/**
 * What the six oils for the lantern come in (2026-12-28, the tin and the river's bottle made anew the day after; docs/LANTERN.md, data/lanternOils.ts), each its own thing, so that a hand that has not
 * burnt one yet still tells it from the rest: a physician's square bottle with tears of olibanum lying in the rose oil; a flat petrol tin of the Miskatonic expedition's, dented, its enamel worn to the
 * metal at the corners, with a star of dots pricked in it by whatever went through the camp's stores; a cruet from an altar, gilt at the neck and sealed with wax; an onion bottle
 * as good as black out of the river under Kingsport, limed and barnacled, its weed still about its neck; a chemist's round flask with Ibn Ghazi's grey powder sinking through it; a ribbed jar of
 * the old glass of Sarnath in its stand, sealed with a king's head. They lie on the ground (foeLootFigures.ts), stand in the menus (curios.ts) and are
 * taken in the hand to pour (lanternPour.ts), where what stops their mouths comes off. Each stands on its foot at the origin, about 0.2 m high, in the materials of the loot's
 * kit; the forms they are made of are in vesselKit.ts. Render only.
 */
import * as THREE from 'three';
import { fbm } from '../core/noise';
import { LANTERN_OILS, type LanternOilId } from '../data/lanternOils';
import { smoothstep } from './figureJoints';
import { cyl, gem, jitter, lathe, merge, ring, rivet, type LootMat } from './lootKit';
import { box, tint } from './meshKit';
import { mixRgb, scaleRgb, type Rgb } from './palette';
import { crust, drip, dyed, foot, loft, seated, sewn, skinAt, strap, stroke, wire, written, type Profile, type Ring, type Spot } from './vesselKit';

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

/** A ring of a loft as wide as it is deep: a square bottle's, or its round neck's where it is all corner. */
const even = (half: number, round: number, y: number): Ring => [half, half, round, y];

/** A physician's square bottle, a ground stopper under red wax, one measure a line down its label; the resin has not all gone into the oil, and lies in tears along its foot. */
function olibanum(): Made {
  const rose = oilOf('olibanum', 0.94);
  const [amber, deep]: Rgb[] = [[0.93, 0.66, 0.34], [0.5, 0.25, 0.14]];
  const tears = [[-0.029, 0.0345, 0.0072, 1], [-0.014, 0.0362, 0.0058, 2], [0.0045, 0.0355, 0.0078, 3], [0.0215, 0.036, 0.0062, 4], [0.0362, 0.022, 0.0074, 5], [0.0358, 0.002, 0.0056, 6], [0.035, -0.021, 0.0068, 7], [-0.0362, 0.014, 0.0066, 8], [-0.0355, -0.012, 0.0074, 9], [0.013, -0.0356, 0.0072, 10], [-0.017, -0.036, 0.006, 11]] as const;
  const blown = (p: Spot): number => -0.0011 * fbm((p.x + p.z * 1.3) * 62 + 9, p.y * 54, 17, 2) * smoothstep(0.003, 0.012, p.y) * (1 - smoothstep(0.128, 0.137, p.y)); // (no side of it is quite flat: it catches a light in places and never as one sheet)
  const label = [box(0.062, 0.062, 0.0016, 0, 0.068, 0.0432, PAPER), box(0.058, 0.0016, 0.002, 0, 0.0955, 0.0434, WAX), box(0.058, 0.0016, 0.002, 0, 0.0405, 0.0434, WAX)];
  label.push(box(0.019, 0.0042, 0.0012, -0.0105, 0.0872, 0.0442, INK), box(0.0165, 0.0042, 0.0012, 0.0105, 0.0872, 0.0442, INK)); // its name, in capitals
  [0.077, 0.0685, 0.06, 0.0515].forEach((y, i) => label.push(...written(0.05 - 0.008 * (i % 2), 0, y, 0.0442, i + 1, INK)));
  const wax: THREE.BufferGeometry[] = [];
  for (const [a, long, bead] of [[0.42, 0.03, 0.0031], [1.65, 0.018, 0.0027], [2.9, 0.036, 0.0033], [4.2, 0.022, 0.0028], [5.75, 0.0135, 0.0026]] as const) wax.push(drip(0.0197, 0.157, a, long, scaleRgb(WAX, 1.12), bead));
  const oil = [even(0.0001, 0.0001, 0.0062), even(0.0392, 0.0045, 0.0062), even(0.0412, 0.0056, 0.0088), even(0.0412, 0.0056, 0.02), even(0.0412, 0.0056, 0.034), even(0.0412, 0.0056, 0.05), even(0.0412, 0.0056, 0.066), even(0.0412, 0.0056, 0.082), even(0.0412, 0.0056, 0.0965), even(0.0415, 0.0058, 0.0986), even(0.0415, 0.0058, 0.0986), even(0.0385, 0.005, 0.0968), even(0.0001, 0.0001, 0.0964)];
  return {
    parts: {
      liquid: loft(oil, (q) => (q.y > 0.0966 ? scaleRgb(rose, 1.14) : scaleRgb(mixRgb(deep, rose, smoothstep(0.002, 0.062, q.y)), 0.86 + 0.34 * q.corner))), // (thick and brown where the resin lies, clear above; and its corners gather the light)
      glass: loft([even(0.031, 0.004, 0.0012), even(0.0405, 0.005, 0.0012), even(0.043, 0.0065, 0.0046), ...[0.02, 0.036, 0.052, 0.068, 0.084, 0.098, 0.11].map((y) => even(0.043, 0.0065, y)), even(0.0427, 0.0072, 0.1138), even(0.0412, 0.0088, 0.1182),
        even(0.0382, 0.0112, 0.1224), even(0.034, 0.0138, 0.1262), even(0.0289, 0.0164, 0.1292), even(0.0238, 0.0185, 0.1318), even(0.0178, 0.0178, 0.1374), even(0.0165, 0.0165, 0.1418), even(0.0165, 0.0165, 0.1576), even(0.0165, 0.0165, 0.1576),
        even(0.0212, 0.0212, 0.159), even(0.0222, 0.0222, 0.1628), even(0.0214, 0.0214, 0.1665), even(0.0168, 0.0168, 0.167)], [0.86, 0.76, 0.72], blown, [6, 6, 5]),
      metal: merge(tears.map(([x, z, r, i]) => tint(new THREE.SphereGeometry(r, 9, 7).scale(1, 0.84, 1), jitter(amber, i, 0.22)).translate(x, 0.0068 + r * 0.8, z))),
      cloth: merge([...label, ...wax, foot(0.0355, 0.0058, mixRgb(rose, deep, 0.5))]),
    },
    stopper: { cloth: dyed(lathe([[0.0186, 0.151], [0.0206, 0.1525], [0.0212, 0.158], [0.0203, 0.1635], [0.0196, 0.172], [0.0192, 0.181], [0.0176, 0.189], [0.0138, 0.1948], [0.007, 0.1974], [0, 0.198]], WAX, 18), (a, y) => scaleRgb(WAX, 0.84 + 0.34 * fbm((a / (Math.PI * 2)) * 6 + 12, y * 90, 3, 2, 6, 0))) },
    high: 0.198, lie: { r: 0.044, x: -Math.PI / 2, z: 0 }, mouth: 0.165,
  };
}

const TIN_SIDE = { w: 0.058, h: 0.142, d: 0.031, round: 0.009 } as const;
const BAND = [0.084, 0.118] as const; // the red one about its shoulders, from and to
const PRESS = { mid: 0.045, w: 0.0455, h: 0.0315 } as const; // the panel pressed into both its broad faces, and the cross that stiffens it
/** How far the pressed cross stands up in its panel at a place on a broad face, 0 to 1. */
function crossAt(x: number, y: number): number {
  const [a, b, v] = [PRESS.w - 0.004, PRESS.h - 0.004, y - PRESS.mid];
  const off = Math.min(Math.abs(x * b - v * a), Math.abs(x * b + v * a)) / Math.hypot(a, b);
  return Math.max(1 - smoothstep(0.0012, 0.0044, off), 1 - smoothstep(0.0088, 0.0112, Math.hypot(x, v)));
}
/** How far a place on one of its broad faces stands out of the flat, metres: it swells a little with what it holds, the panel is pressed in, and the front is stove in low on the right. */
function pressed(x: number, y: number, front: boolean): number {
  const u = x / (TIN_SIDE.w - TIN_SIDE.round), v = (y - TIN_SIDE.h / 2) / (TIN_SIDE.h / 2);
  const panel = smoothstep(0, 0.0036, Math.min(PRESS.w - Math.abs(x), PRESS.h - Math.abs(y - PRESS.mid)));
  const stove = front ? 1 - smoothstep(0, 1, Math.hypot((x - 0.028) / 0.0245, (y - 0.041) / 0.031 + 0.25 * (x - 0.028) / 0.0245)) : 0;
  const at = Math.max(0, 1 - u * u);
  return 0.0012 * at * Math.max(0, 1 - v * v) + panel * (-0.0019 + 0.0025 * crossAt(x, y)) - 0.0088 * stove * smoothstep(0, 0.2, at);
}

/** A flat petrol tin of the expedition's: a seam rolled at its head and its foot, a cross pressed in to stiffen it, M.U. stencilled on a red band; the enamel is off at every edge, rust has the foot, and in it something has pricked a star of dots with great care. */
function petrol(): Made {
  const { w, h, d, round } = TIN_SIDE;
  const [enamel, red, rust, brass]: Rgb[] = [[0.31, 0.37, 0.31], [0.62, 0.13, 0.1], [0.4, 0.21, 0.11], [0.76, 0.57, 0.28]];
  const out = (o: number, y: number): Ring => [w + o, d + o, round + o, y];
  const seam = (y: number, up: 1 | -1): Ring[] => ([[0.0002, 0.0056], [0.0014, 0.0042], [0.0016, 0.0024], [0.0011, 0.0006], [-0.0004, 0], [-0.0022, 0.0003]] as const).map(([o, k]) => out(o, y + up * k));
  const [from, to] = [0.0066, h - 0.0066];
  const rows = Array.from({ length: 73 }, (_, i) => from + ((to - from) * i) / 72).filter((y) => BAND.every((b) => Math.abs(y - b) > 0.0008)).concat(BAND.flatMap((b) => [b - 0.0002, b + 0.0002])).sort((a, b) => a - b);
  const across = (y: number): Ring[] => [0.002, 0.2, 0.4, 0.6, 0.8].map((k) => [(w - 0.0036) * k, (d - 0.0036) * k, (round - 0.0036) * k, y]); // (a plate, from its middle out)
  const foots: Ring[] = [...across(0.0034), out(-0.0036, 0.0034), out(-0.0036, 0.0034), ...seam(0, 1).reverse()];
  const deck: Ring[] = [...seam(h, -1), out(-0.0036, h - 0.0026), out(-0.0036, h - 0.0026), ...across(h - 0.0026).reverse()];
  const press = (p: Spot): number => (Math.abs(p.nz) > 0.999 && p.y > from && p.y < to ? pressed(p.x, p.y, p.nz > 0) : 0);
  const paint = (p: Spot): Rgb => {
    const [a, b] = [p.x + p.z * 1.7, p.y + p.z * 0.3]; // (what has befallen it goes round its corners unbroken)
    const [rough, fine] = [fbm(a * 105, b * 78, 11, 3), fbm(a * 260, b * 260, 23, 2)];
    const rim = Math.max(0, 1 - p.y / 0.0062, 1 - (h - p.y) / 0.0062);
    const high = Math.abs(p.nz) > 0.999 && p.y < BAND[0] ? crossAt(p.x, p.y) * smoothstep(0, 0.004, Math.min(PRESS.w - Math.abs(p.x), PRESS.h - Math.abs(p.y - PRESS.mid))) : 0;
    const letters = Math.abs(p.nz) > 0.999 && Math.abs(p.x) < 0.034 && p.y > BAND[0] && p.y < BAND[1] ? 0.12 : 0; // (what it says can still be read)
    const bare = smoothstep(0.56, 0.64, 0.56 * rough + 0.22 * fine + 0.3 * p.corner + 0.55 * rim + 0.17 * high - letters);
    const plate = Math.abs(p.x) < w - 0.003 && Math.abs(p.z) < d - 0.003; // the sheets its foot and its head are shut with, sunk inside their seams: bare tin, and he shows the lower one as he pours
    const eaten = smoothstep(0.5, 0.74, 0.66 * fbm(a * 85 + 40, b * 48, 37, 3) + (plate ? 0.1 : 0.4 * Math.max(0, 1 - p.y / 0.036) + 0.16 * rim));
    const under = scaleRgb(plate ? scaleRgb(TIN, 0.74) : p.y > BAND[0] && p.y < BAND[1] ? red : enamel, 0.8 + 0.42 * rough);
    return mixRgb(mixRgb(under, scaleRgb(TIN, 0.72 + 0.5 * fine), bare * 0.9), scaleRgb(rust, 0.7 + 0.6 * fine), eaten * 0.85);
  };
  const front = (x: number, y: number): number => d + pressed(x, y, true) + 0.0004;
  const back = (x: number, y: number): number => d + pressed(x, y, false) + 0.0004;
  const [low, top] = [0.0905, 0.1115];
  const letters = (z: typeof front): THREE.BufferGeometry[] => [ // M.U., cut with the bridges a stencil has
    stroke(-0.0245, low, -0.0245, top, [0.0044, 0.0044], z, TALLOW), stroke(-0.0087, low, -0.0087, top, [0.0044, 0.0044], z, TALLOW),
    stroke(-0.0174, low + 0.0052, -0.0199, top, [0.0022, 0.0034], z, TALLOW), stroke(-0.0158, low + 0.0052, -0.0133, top, [0.0022, 0.0034], z, TALLOW),
    stroke(-0.0024, low, -0.0024, low + 0.0038, [0.0038, 0.0038], z, TALLOW),
    stroke(0.0054, low + 0.0062, 0.0054, top, [0.0044, 0.0044], z, TALLOW), stroke(0.0186, low + 0.0062, 0.0186, top, [0.0044, 0.0044], z, TALLOW), stroke(0.012, low, 0.012, low + 0.0049, [0.0118, 0.0176], z, TALLOW),
    stroke(0.0252, low, 0.0252, low + 0.0038, [0.0038, 0.0038], z, TALLOW),
  ];
  const pricks: THREE.BufferGeometry[] = []; // five arms of three, as they stand on the soapstones; no tool of the expedition's made them
  for (let k = 0; k < 15; k++) {
    const [arm, r] = [((k % 5) * Math.PI * 2) / 5, 0.0042 + 0.0036 * Math.floor(k / 5)];
    const [x, y] = [-0.0318 + Math.sin(arm) * r, PRESS.mid + Math.cos(arm) * r];
    for (const [size, c, up] of [[0.0016, scaleRgb(TIN, 1.35), 0.0002], [0.00078, [0.07, 0.06, 0.05] as Rgb, 0.0005]] as const) pricks.push(tint(new THREE.CircleGeometry(size, 7), c).translate(x, y, front(x, y) + up));
  }
  const neck: Profile = [[0.0172, h - 0.003], [0.0168, h - 0.0012], [0.0142, h + 0.0006], [0.0135, h + 0.003], [0.0135, 0.1584], [0.0146, 0.1592], [0.0146, 0.1604], [0.0116, 0.1606]];
  const knob = new THREE.LatheGeometry([[0.0152, 0.1566], [0.0176, 0.1568], [0.0176, 0.1568], [0.0178, 0.1592], [0.0166, 0.1598], [0.0166, 0.1598], [0.0168, 0.1688], [0.0152, 0.1706], [0.0152, 0.1706], [0.0098, 0.1706], [0.0088, 0.1698], [0.0001, 0.1698]].map(([r, y]) => new THREE.Vector2(r, y)), 56);
  const grip = knob.getAttribute('position');
  for (let i = 0; i < grip.count; i++) { // milled, for a hand in a mitten
    const [x, y, z] = [grip.getX(i), grip.getY(i), grip.getZ(i)];
    const k = y > 0.1597 && y < 0.1695 && Math.hypot(x, z) > 0.016 ? 1 + 0.036 * Math.cos(Math.atan2(x, z) * 28) : 1;
    grip.setXYZ(i, x * k, y, z * k);
  }
  knob.computeVertexNormals();
  const bail = strap([[-0.0465, h - 0.002, 0], [-0.0462, h + 0.013, 0], [-0.0395, h + 0.0236, 0], [-0.0205, h + 0.0262, 0], [-0.0015, h + 0.0236, 0], [0.0052, h + 0.013, 0], [0.0055, h - 0.002, 0]], (p) => new THREE.Vector3(p.x + 0.0205, p.y - h - 0.006, 0), () => 0.0104, 0.0021, () => scaleRgb(TIN, 1.06), 40);
  const feet = [-0.0465, 0.0055].map((x) => box(0.0125, 0.0014, 0.0145, x, h - 0.0021, 0, TIN)).concat([-0.0502, -0.0428, 0.0018, 0.0092].map((x) => rivet(0.0016, scaleRgb(TIN, 1.2)).translate(x, h - 0.0012, 0)));
  const tag = merge([box(0.018, 0.027, 0.0013, 0.003, 0.114, 0.0607, PAPER), ...written(0.013, 0.003, 0.1212, 0.0616, 3, INK), ...written(0.0115, 0.003, 0.1152, 0.0616, 5, INK), ...written(0.0125, 0.003, 0.1092, 0.0616, 8, INK)]).rotateY(-Math.PI / 2); // on its narrow side
  return {
    parts: {
      metal: merge([loft([...foots, ...rows.map((y) => out(0, y)), ...deck], paint, press, [34, 11, 5]), lathe(neck, TIN, 22).translate(0.03, 0, 0), bail, wire([[-0.0365, h + 0.0252, 0], [-0.0205, h + 0.0266, 0], [-0.0045, h + 0.0252, 0]], 0.0034, scaleRgb(TIN, 0.94), 10, 9), ...feet]),
      cloth: merge([...letters(front), ...letters(back).map((g) => g.rotateY(Math.PI)), ...pricks, tag, wire([[-0.0462, h + 0.004, 0.003], [-0.0545, h + 0.004, 0.0035], [-0.0606, h - 0.003, 0.0032], [-0.0608, 0.1262, 0.003]], 0.0008, TWINE, 14, 4),
        lathe([[0.0114, 0.1605], [0.0112, 0.149], [0, 0.149]], [0.05, 0.05, 0.05], 16).translate(0.03, 0, 0)]), // (and the dark in its neck)
    },
    stopper: { metal: merge([tint(knob, brass), box(0.0235, 0.0032, 0.0042, 0, 0.1712, 0, scaleRgb(brass, 1.1))]).translate(0.03, 0, 0) },
    high: 0.173, lie: { r: d, x: -Math.PI / 2, z: 0 }, mouth: 0.16, spout: 0.03,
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
  for (let i = 0; i < 8; i++) { // little lamps in gilt, hung from the ring about its belly
    const own = scaleRgb(GILT, i % 2 ? 0.78 : 1);
    metal.push(...[wire([[0, 0.0722, 0.0448], [0, 0.066, 0.0452], [0, 0.0585, 0.0428]], 0.001, own, 6, 4), gem(0.0052, 1.7, own).translate(0, 0.0508, 0.0424)].map((g) => g.rotateY((i * Math.PI) / 4)));
  }
  const wax: THREE.BufferGeometry[] = [];
  for (const [a, long] of [[0.9, 0.04], [2.2, 0.022], [3.6, 0.052], [4.9, 0.028], [5.9, 0.016]] as const) wax.push(drip(0.0212, 0.164, a, long, jitter(TALLOW, a, 0.1)));
  return {
    parts: {
      liquid: lathe([[0, 0.033], [0.012, 0.033], [0.031, 0.044], [0.0385, 0.062], [0.0375, 0.08], [0.028, 0.099], [0.026, 0.1015], [0, 0.102]], gold, 28),
      glass: merge([
        lathe([[0.011, 0.03], [0.034, 0.042], [0.0425, 0.061], [0.0415, 0.082], [0.0305, 0.103], [0.0185, 0.121], [0.0155, 0.135], [0.0175, 0.148]], [0.88, 0.86, 0.76], 28),
        wire([[0.0165, 0.139, 0], [0.043, 0.142, 0], [0.054, 0.119, 0], [0.051, 0.092, 0], [0.0395, 0.0765, 0]], 0.0044, [0.88, 0.86, 0.76], 16, 6),
      ]),
      metal: merge(metal),
      cloth: merge(wax),
    },
    stopper: { metal: merge(lid), cloth: cyl(0.0125, 0.0215, 0.013, TALLOW, 10).translate(0, 0.166, 0) },
    high: 0.2155, lie: { r: 0.0425, x: 0, z: Math.PI / 2 - 0.16 }, mouth: 0.1555,
  };
}

const ONION: Profile = [[0.044, 0.0004], [0.0495, 0.0008], [0.0555, 0.0045], [0.06, 0.013], [0.0625, 0.0255], [0.0618, 0.037], [0.0584, 0.0485], [0.0518, 0.0592], [0.0428, 0.0688], [0.0336, 0.0776], [0.0256, 0.0868], [0.0199, 0.0975], [0.0168, 0.1105], [0.0153, 0.1245], [0.0146, 0.139]];
const TAU = Math.PI * 2;
/** What light does in the skins that old glass comes away in: from the edge of a patch inward, as it lies thicker. */
const PATINA: readonly (readonly [at: number, c: Rgb])[] = [[0, [0.15, 0.17, 0.1]], [0.14, [0.46, 0.37, 0.16]], [0.27, [0.17, 0.36, 0.28]], [0.39, [0.19, 0.25, 0.38]], [0.51, [0.39, 0.22, 0.31]], [0.64, [0.45, 0.34, 0.17]], [0.78, [0.18, 0.34, 0.25]], [0.9, [0.2, 0.24, 0.36]], [1, [0.36, 0.22, 0.3]]];
function patina(k: number): Rgb {
  const i = PATINA.findIndex(([at]) => at >= k);
  if (i <= 0) return PATINA[i < 0 ? PATINA.length - 1 : 0][1];
  const [[k0, a], [k1, b]] = [PATINA[i - 1], PATINA[i]];
  return mixRgb(a, b, (k - k0) / (k1 - k0));
}
/** An onion bottle two hundred years in the water: glass as good as black, coming away here and there in skins that have every colour; limed and barnacled at the foot and up the side it lay on; weed still wound round its neck, and on its shoulder the seal of whoever had it blown. What is in it is blacker than it is; in the neck, where that ends, lies a line of the light it will burn with. */
function river(): Made {
  const [black, lime, silt, shell]: Rgb[] = [[0.13, 0.19, 0.11], [0.56, 0.55, 0.46], [0.27, 0.24, 0.16], [0.66, 0.63, 0.55]];
  const about = (a: number, n: number): number => (a / TAU + 2) * n; // (so many of the noise's cells once about it, that it closes on itself)
  const LAY = 1.25; // the side it lay on
  const flakes = crust(ONION, (a, y) => {
    const k = fbm(about(a, 5), y * 46 + 9, 41, 3, 5, 0) - 0.55 + 0.05 * smoothstep(0.03, 0.06, y);
    return y > 0.006 && y < 0.096 && k > 0 ? 0.0001 + 0.0035 * k : 0;
  }, (a, y, thick) => scaleRgb(patina(Math.min(1, (thick - 0.0001) / 0.0008)), 0.6 + 0.62 * fbm(about(a, 20), y * 200, 5, 2, 20, 0)), 150, 72);
  const chalk = crust(ONION, (a, y) => {
    const lay = Math.max(0, Math.cos(a - LAY)) ** 2;
    const k = fbm(about(a, 9), y * 74, 17, 3, 9, 0) - 0.66 + 0.4 * (1 - smoothstep(0, 0.015 + 0.05 * lay, y));
    return k > 0 && y < 0.098 ? (0.0005 + 0.0016 * smoothstep(0, 0.2, k)) * (0.55 + 0.9 * fbm(about(a, 44), y * 260, 29, 2, 44, 0)) : 0;
  }, (a, y, thick) => scaleRgb(mixRgb(silt, lime, smoothstep(0.0003, 0.0014, thick)), 0.68 + 0.62 * fbm(about(a, 44), y * 260, 29, 2, 44, 0)), 210, 96);
  const barnacles = ([[1.02, 0.0125, 0.0058], [1.17, 0.021, 0.0066], [1.0, 0.0275, 0.0044], [1.34, 0.0145, 0.005], [1.38, 0.0265, 0.0056], [1.2, 0.034, 0.0048], [1.42, 0.0375, 0.004], [-0.62, 0.0135, 0.0058], [-0.78, 0.0205, 0.0046], [-0.47, 0.0205, 0.0042], [2.9, 0.0135, 0.0054], [3.08, 0.0205, 0.0044], [-2.3, 0.012, 0.005]] as const).flatMap(([a, y, r], i) => {
    const plates = lathe([[r, 0], [r * 0.9, r * 0.36], [r * 0.62, r * 0.78], [r * 0.34, r * 0.86]], jitter(shell, i, 0.16), 6).toNonIndexed();
    plates.computeVertexNormals(); // (six plates to a shell)
    const shut = lathe([[r * 0.34, r * 0.86], [r * 0.2, r * 0.62], [0, r * 0.68]], [0.36, 0.32, 0.25], 6).toNonIndexed();
    return [plates, shut].map((g) => seated(g.rotateY(i * 1.7), ONION, a, y, r * 0.12));
  });
  const weed: THREE.BufferGeometry[] = [];
  const wrack = (a0: number, turns: number, y0: number, y1: number, hangs: number, w: number, i: number): void => { // wound so far about the neck, then hanging down the shoulder on the glass
    const at = Array.from({ length: 19 }, (_, k) => {
      const u = k / 18;
      const wound = smoothstep(0, 1 - hangs, u), down = Math.max(0, (u - 1 + hangs) / hangs);
      const a = a0 + turns * wound + 0.2 * Math.sin(down * 5 + i * 2) * down;
      const skin = skinAt(ONION, a, y0 - 0.012 * wound + (y1 - y0 + 0.012) * down ** 0.9);
      const p = skin.at.addScaledVector(skin.out, 0.0017 + 0.0012 * i + 0.001 * Math.sin(u * 17 + i));
      return [p.x, p.y, p.z] as const;
    });
    const leaf = jitter(WEED, i, 0.24);
    weed.push(strap(at, (p) => skinAt(ONION, Math.atan2(p.x, p.z), p.y).out, (u) => w * (0.84 + 0.16 * Math.sin(u * 27 + i * 1.9)) * Math.min(1, 0.5 + u * 5) * (1 - smoothstep(0.8, 1, u) * 0.9), 0.0014, (_, edge) => mixRgb(scaleRgb(leaf, 0.78), scaleRgb(mixRgb(leaf, [0.52, 0.5, 0.2], 0.55), 1.12), edge), 90, (u) => 0.3 * Math.sin(u * 34 + i) * smoothstep(1 - hangs, 1, u)));
    for (const [k, s] of [[13, 1], [15, -1]] as const) { // and a bladder or two of those that kept it up
      const [x, y, z] = at[k], a = Math.atan2(x, z) + (s * w * 0.42) / Math.hypot(x, z);
      weed.push(seated(tint(new THREE.SphereGeometry(0.0031, 9, 7).scale(0.8, 0.8, 1.25), [0.42, 0.41, 0.17]), ONION, a, y, -0.0016 - 0.0012 * i));
    }
  };
  wrack(-2.4, TAU + 1.35, 0.1135, 0.048, 0.42, 0.0112, 0);
  wrack(3.2, -TAU + 1.1, 0.1105, 0.064, 0.36, 0.0098, 1);
  wrack(0.6, 3.4, 0.1085, 0.04, 0.55, 0.0106, 2);
  const [pad, worn] = [scaleRgb(black, 1.7), mixRgb(black, [0.72, 0.78, 0.56], 0.5)];
  const seal = [ // his arms, pressed in while the glass was soft: a chevron between three stars
    lathe([[0.0138, -0.001], [0.0134, 0.0016], [0.012, 0.0031], [0.0104, 0.0029], [0.0096, 0.0016], [0.0001, 0.0016]], pad, 26),
    ...[1, -1].map((s) => box(0.0112, 0.0014, 0.0026, 0, 0, 0, worn).rotateY(s * 0.72).translate(s * 0.0036, 0.0018, 0.0006)),
    ...([[-0.0046, -0.0042], [0.0046, -0.0042], [0, 0.0056]] as const).map(([x, z]) => gem(0.0021, 1, worn).translate(x, 0.0018, z)),
  ].map((g) => seated(g, ONION, 0.3, 0.0545, 0.0006));
  const [cork, tie] = [[0.36, 0.25, 0.15] as Rgb, [0.6, 0.51, 0.34] as Rgb];
  return {
    parts: {
      liquid: lathe([[0, 0.0185], [0.022, 0.017], [0.042, 0.0085], [0.0505, 0.0075], [0.0578, 0.0145], [0.0602, 0.0255], [0.0595, 0.0368], [0.0562, 0.048], [0.0496, 0.0584], [0.0406, 0.068], [0.0314, 0.0768], [0.0236, 0.086], [0.018, 0.0968], [0.0149, 0.11], [0.0138, 0.1195], [0, 0.1206]], scaleRgb(oilOf('river'), 0.36), 36),
      glow: lathe([[0.0137, 0.1196], [0.0141, 0.1206], [0.0138, 0.1217], [0.009, 0.1219]], scaleRgb(hex(LANTERN_OILS.river.flame), 0.9), 24),
      glass: lathe([...ONION, [0.0146, 0.1404], [0.0178, 0.1412], [0.019, 0.1434], [0.0178, 0.1456], [0.0148, 0.1464], [0.0147, 0.1505], [0.0153, 0.1532], [0.014, 0.1545]], black, 36), // (the string its cork was tied down by ran under the ridge)
      metal: merge([flakes, ...seal]),
      cloth: merge([chalk, ...barnacles, ...weed, foot(0.048, 0.015, scaleRgb(black, 1.15))]), // (pushed up from under, as they blew them then)
    },
    stopper: { cloth: merge([lathe([[0.0118, 0.146], [0.0124, 0.156], [0.0138, 0.158], [0.0143, 0.165], [0.0128, 0.1712], [0.0072, 0.1738], [0, 0.1745]], cork, 14), ...[0, Math.PI / 2].map((a) => wire([[0.0158, 0.1402, 0], [0.0176, 0.151, 0], [0.0158, 0.1645, 0], [0.0095, 0.1752, 0], [-0.0095, 0.1752, 0], [-0.0158, 0.1645, 0], [-0.0176, 0.151, 0], [-0.0158, 0.1402, 0]], 0.0011, tie, 34, 5).rotateY(a + 0.5)), ring(0.0162, 0.0014, scaleRgb(tie, 0.9), 20).translate(0, 0.1398, 0)]) },
    high: 0.177, lie: { r: 0.0625, x: 0.22, z: Math.PI / 2 - 0.36 }, mouth: 0.15,
  };
}

const BULB = { r: 0.0525, y: 0.0482 } as const;
/** The bulb of a round flask, `in` of its wall, from its foot to the height `to`. */
const bulb = (inside: number, from: number, to: number, n: number): [number, number][] => Array.from({ length: n + 1 }, (_, i) => {
  const [lo, hi] = [from, to].map((y) => Math.acos(Math.min(1, Math.max(-1, (BULB.y - y) / (BULB.r - inside)))));
  const t = lo + ((hi - lo) * i) / n;
  return [Math.sin(t) * (BULB.r - inside), BULB.y - Math.cos(t) * (BULB.r - inside)];
});
/** A round flask with a long neck off a chemist's shelf: Ibn Ghazi's powder has not dissolved, and never settles either: it goes about in the oil in veils, and lies thick at the foot; its cork is wired down, and whoever mixed it drew a horned moon on its tag and wrote what it would do. */
function ghazi(): Made {
  const ash = oilOf('ghazi');
  const [deep, veil] = [mixRgb(scaleRgb(ash, 0.46), [0.2, 0.15, 0.34], 0.45), mixRgb(ash, [0.95, 0.94, 1], 0.6)];
  const about = (a: number, n: number): number => (a / TAU + 4) * n;
  const oil = dyed(lathe([[0, 0.0058], ...bulb(0.0024, 0.0058, 0.0745, 34), [0.0385, 0.0752], [0.03, 0.0742], [0, 0.074]], ash, 60), (a, y, r) => {
    const drawn = fbm(about(a, 3), y * 24, 5, 2, 3, 0) - 0.5; // (it is still turning from the last time it was shaken)
    const k = fbm(about(a + y * 26 + drawn * 2.6, 5), y * 44 + drawn * 5, 61, 3, 5, 0);
    const veils = smoothstep(0.42, 1, 1 - Math.abs(k - 0.5) * 3.6);
    const lies = 1 - smoothstep(0.009, 0.024, y + 0.04 * drawn + 0.011 * Math.cos(a - 0.9)); // (to one side, as he carried it: seen from beneath with it in the middle, it was an eye)
    return mixRgb(mixRgb(deep, veil, 0.92 * veils * (y > 0.0735 && r < 0.037 ? 0.6 : 1)), scaleRgb(veil, 0.86), lies * 0.9);
  });
  const grains = Array.from({ length: 11 }, (_, i) => { // and here and there a grain of it that shines
    const [a, y] = [i * 2.39996, 0.027 + 0.043 * Math.abs(Math.sin(i * 1.3 + 0.4))];
    const r = Math.sqrt((BULB.r - 0.0021) ** 2 - (BULB.y - y) ** 2);
    return gem(0.0019 + 0.001 * Math.abs(Math.sin(i * 7.7)), 1.3, mixRgb(hex(LANTERN_OILS.ghazi.flame), [1, 1, 1], 0.35)).translate(Math.sin(a) * r, y, Math.cos(a) * r);
  });
  const tied = [ring(0.0142, 0.0014, TIN, 12).translate(0, 0.143, 0), wire([[-0.0145, 0.143, 0], [-0.013, 0.163, 0], [0, 0.1745, 0], [0.013, 0.163, 0], [0.0145, 0.143, 0]], 0.0012, TIN, 16, 4), wire([[0, 0.143, -0.0145], [0, 0.163, -0.013], [0, 0.1745, 0], [0, 0.163, 0.013], [0, 0.143, 0.0145]], 0.0012, TIN, 16, 4)];
  const moon = new THREE.Shape(); // horned: the arc of one circle, and back by a wider one
  moon.absarc(0, 0, 0.0062, 0.85, TAU - 0.85, false);
  moon.quadraticCurveTo(-0.0052, 0, 0.0062 * Math.cos(0.85), 0.0062 * Math.sin(0.85));
  const tag = [box(0.027, 0.034, 0.0014, 0, 0, 0, PAPER), tint(new THREE.ShapeGeometry(moon, 14), INK).translate(0.0008, 0.0056, 0.0011), ...written(0.02, 0, -0.0062, 0.0011, 4, INK), ...written(0.0175, 0, -0.0114, 0.0011, 9, INK)].map((g) => g.rotateZ(0.05).rotateX(-0.16).rotateY(0.62).translate(0.0345, 0.0945, 0.0405));
  return {
    parts: {
      liquid: oil,
      glow: merge(grains),
      glass: lathe([[0.017, 0.0006], [0.021, 0.0006], ...bulb(0, 0.0012, 0.0962, 22), [0.0163, 0.1008], [0.0145, 0.1068], [0.0139, 0.116], [0.0136, 0.14], [0.0172, 0.146], [0.0172, 0.15]], [0.8, 0.8, 0.86], 32),
      cloth: merge([dyed(lathe([[0, 0.0016], [0.009, 0.0014], [0.0165, 0.0008], [0.0202, 0.0006]], veil, 28), (a, _, r) => scaleRgb(mixRgb(deep, veil, 0.55 + 0.4 * fbm(about(a, 4), r * 190, 23, 3, 4, 0)), 0.92)), wire([[0.0142, 0.139, 0.002], [0.024, 0.13, 0.016], [0.0318, 0.117, 0.033], [0.0337, 0.1085, 0.0385]], 0.0012, TWINE, 14, 4), ...tag]),
    },
    stopper: { metal: merge(tied), cloth: cyl(0.0138, 0.0118, 0.022, CORK, 14).translate(0, 0.161, 0) },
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
  sewn(glass, jar.length);
  const trail: THREE.BufferGeometry[] = [];
  for (const [y, r, up] of [[0.071, 0.0352, 0.0055], [0.087, 0.0396, 0.0065], [0.103, 0.0405, 0.0055]] as const) {
    trail.push(wire(Array.from({ length: 25 }, (_, i) => [Math.sin((i * Math.PI) / 12) * r, y + (i % 2 ? up : -up) * 0.55, Math.cos((i * Math.PI) / 12) * r] as const), 0.0013, GILT, 72, 4));
  }
  const ears = [1, -1].map((s) => wire([[s * 0.017, 0.147, 0], [s * 0.034, 0.149, 0], [s * 0.043, 0.134, 0], [s * 0.0345, 0.1185, 0]], 0.0032, scaleRgb(GILT, 0.86), 14, 5));
  const stand = [ring(0.034, 0.0036, [0.5, 0.36, 0.2], 20).translate(0, 0.0036, 0), ring(0.0235, 0.003, [0.56, 0.41, 0.23], 18).translate(0, 0.045, 0), ...[0, 1, 2].map((i) => wire([[0.034, 0.004, 0], [0.0285, 0.022, 0], [0.0235, 0.045, 0]], 0.0026, [0.56, 0.41, 0.23], 8, 5).rotateY((i * Math.PI * 2) / 3))];
  const king: THREE.BufferGeometry[] = [ // the seal: a face with nothing left of it but its brow and beard, and the crown it had
    cyl(0.0205, 0.0225, 0.007, [0.62, 0.45, 0.24], 12).translate(0, 0.163, 0),
    tint(new THREE.SphereGeometry(0.0145, 10, 8).scale(0.86, 1.15, 0.92), [0.72, 0.54, 0.3]).translate(0, 0.18, 0),
    loft([[0.0001, 0.0001, 0.0001, 0.1662], [0.0078, 0.0036, 0.0014, 0.1662], [0.0092, 0.0046, 0.0018, 0.1675], [0.0094, 0.0048, 0.0018, 0.1705], [0.0094, 0.0048, 0.0018, 0.1735], [0.0096, 0.005, 0.0018, 0.1765], [0.0082, 0.0044, 0.0018, 0.179], [0.0001, 0.0001, 0.0001, 0.1796]], (q) => scaleRgb([0.62, 0.45, 0.24], 0.78 + 0.34 * Math.abs(Math.sin(q.x * 1000)) * (0.6 + 0.4 * Math.abs(Math.sin(q.y * 1000)))), undefined, [16, 2, 2]).translate(0, 0, 0.0088),
    box(0.0148, 0.0026, 0.0044, 0, 0.1856, 0.0112, [0.58, 0.42, 0.22]), gem(0.0034, 1.5, [0.74, 0.55, 0.31]).translate(0, 0.1822, 0.0142), ...[1, -1].map((x) => box(0.0034, 0.0013, 0.002, x * 0.0047, 0.1832, 0.0121, [0.2, 0.13, 0.07])),
    cyl(0.0142, 0.0132, 0.006, GILT, 12).translate(0, 0.191, 0),
  ];
  for (let i = 0; i < 6; i++) king.push(gem(0.0034, 2.1, GILT).translate(Math.sin((i * Math.PI) / 3) * 0.0128, 0.1985, Math.cos((i * Math.PI) / 3) * 0.0128));
  return {
    parts: {
      liquid: lathe([[0, 0.022], [0.006, 0.023], [0.014, 0.036], [0.0275, 0.063], [0.0355, 0.092], [0.035, 0.11], [0.0255, 0.1245], [0, 0.125]], red, 32),
      glass: tint(glass, [0.9, 0.52, 0.46]),
      metal: merge([...trail, ...ears, ...stand]),
    },
    stopper: { metal: merge(king) },
    high: 0.206, lie: { r: 0.0425, x: 0.1, z: Math.PI / 2 - 0.12 }, mouth: 0.156,
  };
}

const FORMS: Readonly<Record<LanternOilId, () => Made>> = { olibanum, petrol, sanctuary, river, ghazi, dothur };

const formed = new Map<LanternOilId, Made>();
/** An oil's vessel as it is made, once: the tin and the river's bottle take a twentieth of a second, which is spent as the investigator is built and not when a foe drops one. */
function form(id: LanternOilId): Made {
  let v = formed.get(id);
  if (!v) formed.set(id, (v = FORMS[id]()));
  return v;
}
const copied = (pieces: Pieces): Pieces => Object.fromEntries((Object.entries(pieces) as [LootMat, THREE.BufferGeometry][]).map(([mat, geo]) => [mat, geo.clone()]));

/** An oil's vessel, shut, standing at the origin: a copy at each call (whoever keeps it may move it). */
export function oilVessel(id: LanternOilId): Vessel {
  const { stopper, parts, ...v } = form(id);
  const shut = copied(parts);
  for (const [mat, geo] of Object.entries(stopper) as [LootMat, THREE.BufferGeometry][]) shut[mat] = shut[mat] ? merge([shut[mat], geo]) : geo.clone();
  return { ...v, parts: shut };
}
/** ...and opened, to pour from. */
export function openVessel(id: LanternOilId): Vessel {
  const { stopper: _, parts, ...v } = form(id);
  return { ...v, parts: copied(parts) };
}
