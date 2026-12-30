/**
 * The supplies a hand finds (2026-12-10, rebuilt from round 106's): a box of revolver cartridges, its tray standing open with eight rounds
 * upright in their card dividers (two gone) and its printed lid thrown down beside it, three loose rounds spilled about; and lamp oil, a
 * glass bottle stoppered with a rag and tied with twine, half full of amber oil behind its label, and a second one fallen on its side,
 * its rag out, oil dripping from its neck into a dark pool. The names a pose moves: `ammo-gleam`, `oil-drip`, `oil-ripple`, `oil-gleam`.
 */
import * as THREE from 'three';
import type { Figure } from './figures';
import { box, tint } from './meshKit';
import { cyl, gem, lathe, lootSkeleton, merge, named, put, ring, shadeLow } from './lootKit';
import type { Rgb } from './palette';

const CARD: Rgb = [0.4, 0.25, 0.15];
const INK: Rgb = [0.16, 0.1, 0.07];
const PAPER: Rgb = [0.78, 0.69, 0.5];
const RED: Rgb = [0.52, 0.12, 0.08];
const BRASS: Rgb = [0.8, 0.6, 0.28];
const LEAD: Rgb = [0.5, 0.47, 0.44];
const SILVER: Rgb = [0.9, 0.93, 0.98];
const BLUE: Rgb = [0.14, 0.2, 0.36]; // the band of a box of silver

/** Where the rounds stand in the tray, each `[x, z]`: two rows of five, two of them gone. */
export const ROUNDS: readonly (readonly [number, number])[] = [-0.15, -0.075, 0, 0.075, 0.15].flatMap((x, i) =>
  [-0.062, 0.062].filter((_, k) => !(i === 3 && k === 0) && !(i === 1 && k === 1)).map((z) => [x, z] as const));

/** A cartridge standing on its base: a rimmed brass case and a round-nosed bullet, of lead or of silver (what a foe has dropped is made of them too: foeLootFigures.ts). */
export function round(metal: Rgb = LEAD): [THREE.BufferGeometry, THREE.BufferGeometry] {
  const casing = lathe([[0, 0], [0.029, 0], [0.029, 0.009], [0.025, 0.012], [0.025, 0.118], [0.0235, 0.122]], BRASS, 8);
  const bullet = lathe([[0.0235, 0.12], [0.0235, 0.14], [0.02, 0.16], [0.012, 0.174], [0, 0.18]], metal, 8);
  return [casing, bullet];
}

/** A box of cartridges: lead under a red band, or silver under a blue one (2026-12-27). */
export function ammoFigure(silver = false): Figure {
  const f = lootSkeleton();
  const [metal, band] = silver ? [SILVER, BLUE] : [LEAD, RED];
  // The tray: card walls about a floor, a band of the maker's paper round it, and the dividers that keep the rounds apart.
  const tray = [box(0.42, 0.03, 0.29, 0, 0.015, 0, CARD), box(0.42, 0.12, 0.02, 0, 0.09, 0.135, CARD), box(0.42, 0.12, 0.02, 0, 0.09, -0.135, CARD), box(0.02, 0.12, 0.25, -0.2, 0.09, 0, CARD), box(0.02, 0.12, 0.25, 0.2, 0.09, 0, CARD)];
  tray.push(box(0.424, 0.05, 0.294, 0, 0.09, 0, PAPER), box(0.426, 0.012, 0.296, 0, 0.09, 0, band));
  for (const x of [-0.112, -0.037, 0.037, 0.112]) tray.push(box(0.006, 0.08, 0.25, x, 0.07, 0, CARD));
  tray.push(box(0.38, 0.08, 0.006, 0, 0.07, 0, CARD));
  put(f, f.body, shadeLow(merge(tray), 0.6, 0.15), 'cloth');
  // The lid thrown down beside it, face up and askew: its label, a red band, a ring with the calibre's mark, fine lines of print.
  const lidParts = [box(0.43, 0.035, 0.3, 0, 0.0175, 0, CARD), box(0.34, 0.004, 0.22, 0, 0.037, 0, PAPER), box(0.34, 0.005, 0.04, 0, 0.039, 0.06, band)];
  lidParts.push(tint(new THREE.TorusGeometry(0.035, 0.006, 4, 16).rotateX(Math.PI / 2), INK).translate(-0.1, 0.04, -0.035), box(0.02, 0.005, 0.02, -0.1, 0.04, -0.035, band));
  for (const [w, z] of [[0.18, -0.02], [0.15, -0.045], [0.12, -0.07]] as const) lidParts.push(box(w, 0.005, 0.006, 0.05, 0.04, z, INK));
  put(f, f.body, merge(lidParts.map((g) => g.rotateZ(0.08).rotateY(0.35).translate(0.12, 0, 0.36))), 'cloth');
  // The rounds: eight upright in the tray, and three spilled on the ground by it.
  const [cases, heads]: THREE.BufferGeometry[][] = [[], []];
  for (const [x, z] of ROUNDS) {
    const [c, b] = round(metal);
    cases.push(c.translate(x, 0.03, z));
    heads.push(b.translate(x, 0.03, z));
  }
  for (const [x, z, yaw, lying] of [[-0.3, 0.06, 0.4, 1], [-0.27, -0.14, 2.1, 1], [0.3, -0.12, 0, 0]] as const) {
    const [c, b] = round(metal);
    for (const g of [c, b]) {
      if (lying) g.translate(0, -0.09, 0).rotateZ(Math.PI / 2).rotateY(yaw).translate(x, 0.027, z);
      else g.translate(x, 0, z);
    }
    cases.push(c);
    heads.push(b);
  }
  put(f, f.body, merge(cases), 'metal', 0.38);
  put(f, f.body, merge(heads), 'metal', silver ? 0.45 : 0.12);
  // The light caught on the bullets' noses: a glint that runs along the rows (poseLoot).
  const gleam = named(f.root, 'ammo-gleam', 0.215);
  put(f, gleam, merge([gem(0.016, 2.4, PAPER), gem(0.012, 2.2, PAPER).rotateZ(Math.PI / 2)]), 'glow', 0.9);
  return f;
}

const GLASS: Rgb = [0.62, 0.66, 0.6];
const OIL: Rgb = [0.72, 0.45, 0.13];
const RAG: Rgb = [0.7, 0.62, 0.48];
const TWINE: Rgb = [0.45, 0.36, 0.22];

/** A bottle's glass, from its foot up: a heavy base, the body, the shoulder, the neck and its lip. */
const BOTTLE: readonly (readonly [number, number])[] = [[0, 0], [0.046, 0], [0.05, 0.008], [0.05, 0.12], [0.044, 0.14], [0.024, 0.158], [0.017, 0.165], [0.017, 0.198], [0.021, 0.2], [0.021, 0.212], [0.015, 0.214]];

/** One bottle standing at the origin: glass, its oil to `fill`, its label, and (unless `open`) the rag in its neck tied with twine. */
export function bottle(fill: number, open: boolean): { glass: THREE.BufferGeometry; oil: THREE.BufferGeometry; dry: THREE.BufferGeometry[] } {
  const glass = lathe(BOTTLE, GLASS, 10);
  const oil = lathe([[0, 0.006], [0.044, 0.006], [0.045, 0.012], [0.045, fill], [0, fill]], OIL, 10);
  const dry = [tint(new THREE.CylinderGeometry(0.0515, 0.0515, 0.06, 10, 1, true, -1.2, 2.4), PAPER).translate(0, 0.07, 0), tint(new THREE.CylinderGeometry(0.052, 0.052, 0.012, 10, 1, true, -1.2, 2.4), RED).translate(0, 0.085, 0)];
  if (!open) {
    dry.push(cyl(0.02, 0.016, 0.03, RAG, 6).translate(0, 0.218, 0), gem(0.022, 1.2, RAG).translate(0.004, 0.238, 0), gem(0.012, 2.2, RAG).rotateZ(0.9).translate(0.022, 0.236, 0.006));
    dry.push(tint(new THREE.TorusGeometry(0.02, 0.003, 3, 10).rotateX(Math.PI / 2), TWINE).translate(0, 0.205, 0), gem(0.006, 4, TWINE).rotateZ(1.2).translate(0.03, 0.198, 0));
  }
  return { glass, oil, dry };
}

export function oilFigure(): Figure {
  const f = lootSkeleton();
  const up = bottle(0.1, false);
  const [x0, z0] = [-0.1, -0.03];
  // The fallen one: on its side, neck toward the other's foot, its oil lying low in it, its rag beside, a pool spreading from its mouth.
  const down = bottle(0.07, true);
  const lay = (g: THREE.BufferGeometry): THREE.BufferGeometry => g.rotateZ(Math.PI / 2).rotateY(-0.5).translate(0.17, 0.05, 0.1);
  const lowOil = lathe([[0, 0.006], [0.044, 0.006], [0.045, 0.012], [0.045, 0.15], [0, 0.15]], OIL, 10).scale(0.62, 1, 1).translate(-0.016, 0, 0); // what is left lies along its lower side
  put(f, f.body, merge([up.oil.translate(x0, 0, z0), lay(lowOil)]), 'liquid');
  put(f, f.body, shadeLow(merge([...up.dry.map((g) => g.translate(x0, 0, z0)), ...down.dry.map(lay), cyl(0.02, 0.016, 0.03, RAG, 6).rotateZ(1.3).translate(0.05, 0.012, 0.22), gem(0.02, 1.1, RAG).translate(0.07, 0.012, 0.215)]), 0.6, 0.2), 'cloth');
  put(f, f.body, merge([up.glass.translate(x0, 0, z0), lay(down.glass)]), 'glass');
  const Y = new THREE.Vector3(0, 1, 0);
  const mouth = new THREE.Vector3(0, 0.214, 0).applyAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI / 2).applyAxisAngle(Y, -0.5).add(new THREE.Vector3(0.17, 0.05, 0.1));
  const out = new THREE.Vector3(-1, 0, 0).applyAxisAngle(Y, -0.5); // the way the neck points
  // The pool, flat on the ground under the mouth and run out beyond it; the drip falls from the lip into it.
  const pool = tint(new THREE.CircleGeometry(0.08, 12).rotateX(-Math.PI / 2).scale(1.35, 1, 0.85).rotateY(0.5), [0.2, 0.11, 0.04]).translate(mouth.x + out.x * 0.05, 0.004, mouth.z + out.z * 0.05);
  put(f, f.body, pool, 'liquid');
  const drip = named(f.root, 'oil-drip', mouth.y - 0.024, mouth.x + out.x * 0.004, mouth.z + out.z * 0.004);
  put(f, drip, gem(0.009, 1.6, OIL), 'liquid');
  const ripple = named(f.root, 'oil-ripple', 0.007, drip.position.x, drip.position.z);
  put(f, ripple, ring(0.03, 0.0025, [0.9, 0.66, 0.3], 16), 'glow', 0.7);
  const gleam = named(f.root, 'oil-gleam', 0.15, x0 + 0.03, z0 + 0.035); // a catch of light on the standing bottle's shoulder
  put(f, gleam, merge([gem(0.012, 2.6, [1, 0.92, 0.7]), gem(0.009, 2.2, [1, 0.92, 0.7]).rotateZ(Math.PI / 2)]), 'glow');
  return f;
}
