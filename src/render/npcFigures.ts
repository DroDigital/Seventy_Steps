/**
 * The people met in the dream as figures (render only), built like the investigator from large blocks
 * but each their own (round 35: they were a coat, a head and a hat in five colours; now each has what
 * the story gives them, and a coat with a collar, lapels, buttons, a belt and tails that swing as
 * they walk; a face with brows, nose, eyes, ears, a moustache or a beard; a hat with its band; hair
 * cut one way or another; boots; gloves; and, by who they are, spectacles, a watch chain, a satchel,
 * a doctor's bag, a cane, a pipe, a flask, a shawl, a conquistador's morion and cuirass, a sailor's
 * knitted cap, a priest's tall hat and staff). Unarmed, and without the investigator's lantern.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { WARE_SHOWN } from '../data/fxTuning';
import { ACTS, SEATED } from '../data/npcActs';
import { SITS_AWAY } from '../data/sitsAway';
import { npcDef, type NpcLook } from '../data/npcs';
import { careOther } from '../data/careFolk/others';
import { waiting } from '../data/placeFolk';
import { SHOPS, WARES, type WareId } from '../data/wares';
import { bevel, coatForms, coatSkirt, faceForms, fist, foreArm, loft, prism, shin, shoe, thigh, upperArm } from './bodyKit';
import { jointsOf, skinFigure } from './figureSkin';
import { ownJoints, wearGown } from './gown';
import { cylinder, part as hung, shade, skeleton, type Figure, type Loose } from './figures';
import { bag, beltFlask, mouthPipe, staff, walkingStick } from './npcBaggage';
import { disc, stud } from './propCraft';
import { addProps } from './npcProps';
import { foldingChair } from './personActs/waitingRoom';
import { tallManFigure } from './tallManFigure';
import { HIM } from '../data/strangers';
import { box, tint } from './meshKit';
import { ANOMALY, BASE, mixRgb, type Rgb } from './palette';

const COATS: Readonly<Record<NpcLook['coat'], Rgb>> = {
  tweed: mixRgb(BASE.rust, BASE.bone, 0.35),
  black: mixRgb(BASE.charcoal, BASE.seaGrey, 0.05),
  grey: mixRgb(BASE.seaGrey, BASE.charcoal, 0.35),
  rust: mixRgb(BASE.rust, BASE.charcoal, 0.2),
  robe: mixRgb(BASE.bone, BASE.seaGrey, 0.35),
};
const HAIR: Readonly<Record<NpcLook['hair'], Rgb>> = { grey: mixRgb(BASE.bone, BASE.seaGrey, 0.5), dark: BASE.charcoal, white: BASE.bone };

type Cut = 'combed' | 'short' | 'wild' | 'long' | 'bald';
type Item = 'spectacles' | 'chain' | 'satchel' | 'bag' | 'cane' | 'pipe' | 'flask' | 'shawl' | 'morion' | 'cuirass' | 'knit' | 'staff' | 'scarf' | 'braces' | 'gloves' | 'moustache';
/** What each is, beyond their coat, hat and beard: their hair, how pale, a waistcoat's colour, and what they carry or wear. */
const WHO: Readonly<Record<string, { cut: Cut; pipeAt?: readonly [number, number]; skin?: number; vest?: Rgb; tie?: Rgb; build?: readonly [height: number, width: number]; shoulder?: number; scarf?: Rgb; items: readonly Item[] }>> = {
  peaslee: { build: [1.02, 0.96], cut: 'combed', vest: [0.42, 0.34, 0.2], tie: [0.3, 0.16, 0.14], items: ['spectacles', 'chain', 'moustache'] },
  gilman: { build: [1.03, 0.9], cut: 'wild', skin: 0.92, tie: [0.28, 0.3, 0.34], items: ['satchel', 'scarf'] },
  morgan: { build: [0.99, 1.08], cut: 'short', vest: [0.3, 0.3, 0.32], tie: [0.2, 0.2, 0.22], items: ['bag', 'gloves', 'moustache'] },
  kuranes: { build: [1.07, 0.93], cut: 'long', skin: 1.04, items: ['staff'] },
  zadok: { pipeAt: [0.097, 0.157], build: [0.92, 0.98], cut: 'wild', skin: 0.84, items: ['flask', 'pipe', 'braces'] },
  wilmarth: { build: [1.0, 0.94], cut: 'combed', vest: [0.3, 0.34, 0.3], tie: [0.34, 0.2, 0.18], items: ['spectacles', 'satchel', 'scarf'] },
  willett: { build: [0.98, 1.0], cut: 'short', vest: [0.2, 0.2, 0.24], tie: [0.22, 0.22, 0.24], items: ['bag', 'chain'] },
  curtis: { pipeAt: [0.144, 0.126], build: [1.02, 1.14], cut: 'wild', skin: 0.86, items: ['braces', 'pipe'] },
  dyer: { build: [1.05, 1.1], cut: 'short', vest: [0.34, 0.3, 0.26], tie: [0.3, 0.3, 0.34], items: ['spectacles', 'gloves', 'scarf', 'moustache'] },
  nathaniel: { build: [0.97, 0.95], cut: 'combed', skin: 0.94, vest: [0.4, 0.32, 0.22], items: ['spectacles', 'cane', 'chain'] },
  zamacona: { build: [0.95, 1.1], cut: 'short', skin: 0.82, items: ['morion', 'cuirass'] },
  johansen: { build: [1.0, 1.08], cut: 'short', skin: 0.88, items: ['knit', 'braces'] },
  akeley: { build: [1.01, 0.88], cut: 'wild', skin: 0.9, items: ['shawl', 'cane'] },
  carter: { build: [1.04, 0.96], cut: 'combed', vest: [0.26, 0.22, 0.3], tie: [0.36, 0.14, 0.18], items: ['satchel', 'cane', 'gloves'] },
  nasht: { cut: 'long', skin: 0.96, items: ['staff'] },
  iwanicki: { build: [1.02, 1.02], cut: 'bald', items: [] }, // (broad, and no taller than others: the breadth is the body's own)
  clapham_lee: { build: [1.02, 1.02], cut: 'bald', items: [] }, // (tall, and straight as he was told to stand)
  majors_man: { build: [1.2, 1.2], cut: 'bald', items: [] }, // (well over two metres with his head sunk in his collar)
  ed: { build: [0.88, 0.88], cut: 'bald', items: [] }, // (whoever has a body of their own has its breadth in the body: one scale both ways, or a sleeve grows longer as it is raised)
  civil_man: { build: [0.97, 0.97], cut: 'bald', items: [] }, // (the man at the shore end of the planks, in Zadok Allen's night: his hat is his act's, render/careActs/civilMan.ts)
  surveyor: { build: [1.01, 0.95], cut: 'combed', scarf: [0.62, 0.6, 0.56], tie: [0.3, 0.32, 0.36], items: ['scarf'] },
  alice: { build: [0.88, 0.88], shoulder: 0.225, cut: 'bald', items: [] }, // (a small woman; her hat makes some of it)
};

const slab = (w: number, h: number, d: number, x: number, y: number, z: number, c: Rgb, rz = 0): THREE.BufferGeometry => box(w, h, d, 0, 0, 0, c).rotateZ(rz).translate(x, y, z);

function hat(look: NpcLook, dark: Rgb, band: Rgb): THREE.BufferGeometry | null {
  switch (look.hat) {
    case 'fedora':
      return mergeGeometries([cylinder(0.215, 0.215, 0.025, 0.26, dark), cylinder(0.12, 0.135, 0.14, 0.33, dark), box(0.03, 0.03, 0.2, 0, 0.395, 0, shade(dark, 0.8)), cylinder(0.138, 0.138, 0.035, 0.295, band)]);
    case 'bowler':
      return mergeGeometries([cylinder(0.17, 0.17, 0.025, 0.26, dark), tint(new THREE.SphereGeometry(0.125, 9, 6, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 0.27, 0.01), dark), cylinder(0.128, 0.128, 0.03, 0.285, band)]);
    case 'cap':
      return mergeGeometries([box(0.24, 0.07, 0.25, 0, 0.285, 0, dark), box(0.2, 0.025, 0.12, 0, 0.255, 0.16, shade(dark, 0.85)), box(0.245, 0.03, 0.255, 0, 0.255, 0, shade(dark, 0.9))]);
    case 'band':
      return mergeGeometries([box(0.23, 0.04, 0.24, 0, 0.235, 0.01, shade(ANOMALY.green, 0.8)), box(0.05, 0.05, 0.03, 0, 0.24, 0.135, shade(ANOMALY.green, 1.1))]);
    default:
      return null;
  }
}

/** Hair, cut one way or another, over the skull (the hat sits on it). Round 116: a cap turned to the skull's crown from the brow up and a fall behind, where blocks were; the cut adds a parting, tufts, a long fall or the temples' locks. */
function hairOf(cut: Cut, c: Rgb): THREE.BufferGeometry[] {
  const lock = (x: number, top: number, low: number): THREE.BufferGeometry => prism(x, (top + low) / 2, -0.015, 0.03, 0.15, 0.028, 0.13, top - low, c, 0.008); // at a temple, down to the ear
  if (cut === 'bald') return [lock(-0.104, 0.19, 0.09), lock(0.104, 0.19, 0.09)];
  const cap = loft([{ y: 0.19, rx: 0.106, rz: 0.11, z: 0.006 }, { y: 0.226, rx: 0.103, rz: 0.108, z: 0.004 }, { y: 0.252, rx: 0.074, rz: 0.084 }, { y: 0.266, rx: 0.03, rz: 0.036, z: -0.004 }], c, 10, 2.6);
  const back = loft([{ y: 0.06, rx: 0.088, rz: 0.05, z: -0.06 }, { y: 0.2, rx: 0.104, rz: 0.06, z: -0.052 }], shade(c, 0.95), 10, 2.4);
  if (cut === 'combed') return [cap, back, prism(0.04, 0.262, 0.01, 0.06, 0.16, 0.05, 0.14, 0.012, shade(c, 1.12), 0.004), lock(-0.105, 0.2, 0.12), lock(0.105, 0.2, 0.12)]; // the parting's sheen
  if (cut === 'wild') return [cap, back, ...([[-0.08, 0.27, 0.03, 0.4], [0.06, 0.275, -0.02, -0.5], [-0.11, 0.2, -0.05, 0.9], [0.11, 0.19, -0.06, -0.9], [0, 0.24, -0.1, 0]] as const).map(([x, y, z, rz]) => slab(0.07, 0.06, 0.06, x, y, z, c, rz)), lock(-0.112, 0.2, 0.08), lock(0.112, 0.2, 0.08)];
  if (cut === 'long') return [cap, back, prism(0, -0.04, -0.105, 0.2, 0.04, 0.22, 0.05, 0.3, shade(c, 0.95), 0.012), lock(-0.11, 0.2, -0.04), lock(0.11, 0.2, -0.04)];
  return [cap, back, lock(-0.106, 0.2, 0.13), lock(0.106, 0.2, 0.13)];
}

/** A moustache in two halves, each drooping at its end (round 116: one block across the lip before). */
const moustache = (c: Rgb): THREE.BufferGeometry[] => ([-1, 1] as const).map((side) => slab(0.065, 0.022, 0.03, side * 0.032, 0.072, 0.138, shade(c, 1.05), side * -0.28));

/** How freely each hat sits on the head in a breeze (a cap is snug; a bowler or a fedora is not). */
const HAT_FREE: Readonly<Partial<Record<NpcLook['hat'], number>>> = { fedora: 1, bowler: 0.75, cap: 0.4, band: 0.3 };

/** What a merchant shows of a ware they still hold: a star-stone pinned to the lapel (it glows a little), a silver vial in the breast pocket. */
function wareToken(f: Figure, ware: WareId, steel: Rgb, brass: Rgb): THREE.Object3D | undefined {
  const at = WARE_SHOWN[ware as keyof typeof WARE_SHOWN];
  if (!at) return undefined;
  const token = new THREE.Group();
  token.position.set(at.x, at.y, at.z);
  f.torso.add(token);
  if (ware === 'star_stone') {
    const shape = new THREE.Shape();
    const { size } = WARE_SHOWN.star_stone;
    for (let i = 0; i < 10; i++) {
      const [r, a] = [i % 2 ? size * 0.45 : size, Math.PI / 2 + (i * Math.PI) / 5];
      if (i) shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      else shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    hung(f, token, tint(new THREE.ExtrudeGeometry(shape, { depth: 0.008, bevelThickness: .002, bevelSize: .001, bevelSegments: 1 }), mixRgb(ANOMALY.green, BASE.bone, 0.35)), 'cloth', at.glow);
    hung(f, token, stud(size*.23,brass,0,0,.012), 'cloth');
  } else hung(f, token, mergeGeometries([cylinder(.014,.014,.06,-.005,steel), cylinder(.008,.014,.012,.031,steel),
    disc(.01,.012,brass).translate(0,.043,0),disc(.015,.02,ANOMALY.green)]), 'cloth', at.glow);
  return token;
}

/** Whose body somebody has, the one who waits at a place among them (data/placePeople/; 2026-12-28): their own, or another's; from their `n`th standing on, it may be another than before. */
export function bodyOf(id: string, n = 0): string {
  if (id === HIM[0]) return 'investigator'; // (tallManBody.ts: cut out of it)
  const waits = waiting(id)?.body;
  if (waits?.kind !== 'person') return npcDef(id)?.figure ?? id;
  return waits.later?.filter(([from]) => from <= n).at(-1)?.[1] ?? waits.figure ?? id;
}

/** The person `id` as a figure, in the `n`th of the places they stand at (a plain grey stranger if the id is unknown). */
export function npcFigure(id: string, n = 0): Figure {
  const him = id === HIM[0] ? tallManFigure() : undefined; // (he wears the investigator's own coat)
  if (him) return him;
  const waits = waiting(id);
  const look: NpcLook = (waits?.body.kind === 'person' ? waits.body.look : npcDef(id)?.look ?? careOther(id)?.look) ?? { coat: 'grey', hat: 'none', hair: 'dark' };
  const asset = bodyOf(id, n);
  const who = WHO[asset] ?? { cut: 'short' as Cut, items: [] as readonly Item[] }; // (the trader at the lamps is built as Morgan)
  const has = (i: Item): boolean => who.items.includes(i);
  const robe = look.coat === 'robe';
  const f = skeleton('humanoid', { hip: 0.9, hunch: look.stoop ?? 0, shoulder: [who.shoulder ?? 0.27, 0.57], hipX: 0.11, neck: [0.63, 0], leg: 0.88, thigh: 0.42, upper: 0.3, fore: 0.28 });
  const body: THREE.Mesh[] = []; // 2026-12-06: what the one skin is made of (figureSkin.ts): every part of plain cloth made below, but the eyes, which close, and a band that glows
  const part = (fig: Figure, parent: THREE.Object3D, geo: THREE.BufferGeometry, texture: Parameters<typeof hung>[3], emissive = 0): THREE.Mesh => {
    const mesh = hung(fig, parent, geo, texture, emissive);
    if (texture === 'cloth' && !emissive) body.push(mesh);
    return mesh;
  };
  const coatC = shade(COATS[look.coat], 2);
  const sleeve = shade(COATS[look.coat], 2.3);
  const facing = shade(coatC, 0.78);
  const dark = shade(BASE.charcoal, 2);
  const trouser = shade(mixRgb(BASE.charcoal, COATS[look.coat], 0.35), 1.9);
  const pale = shade(BASE.bone, 1.9 * (who.skin ?? 1));
  const hair = shade(HAIR[look.hair], 1.8);
  const shirt = shade(BASE.bone, 1.7);
  const leather = shade(mixRgb(BASE.rust, BASE.charcoal, 0.5), 1.7);
  const brass = shade(mixRgb(BASE.bone, BASE.rust, 0.4), 1.5);
  const steel = shade(BASE.seaGrey, 1.9);
  const vest = who.vest ? shade(who.vest, 1.7) : null;

  // The coat: chest, shoulders, waist, lapels, collar, shirt, tie, waistcoat, buttons, belt; a robe hangs whole.
  const torso = [
    ...coatForms(coatC, { robe }),
    bevel(0.24, 0.05, 0.17, 0, 0.635, 0.01, shirt, 0.012), // the collar
    ...(robe ? [bevel(0.46, 0.07, 0.3, 0, 0.1, 0, facing, 0.015), bevel(0.55, 0.06, 0.36, 0, -0.84, 0, facing, 0.015), bevel(0.3, 0.3, 0.02, 0, 0.1, 0.16, shade(facing, 0.85), 0.006)] : [
      slab(0.075, 0.27, 0.022, -0.075, 0.45, 0.13, facing, -0.32), slab(0.075, 0.27, 0.022, 0.075, 0.45, 0.13, facing, 0.32), // lapels
      box(0.08, 0.12, 0.02, 0, 0.53, 0.128, shirt), ...(vest ? [bevel(0.2, 0.3, 0.02, 0, 0.3, 0.128, vest, 0.006)] : []),
      ...(who.tie ? [box(0.035, 0.17, 0.02, 0, 0.47, 0.137, shade(who.tie, 1.5))] : []),
      bevel(0.03, 0.03, 0.02, 0.06, 0.3, 0.14, brass, 0.006), bevel(0.03, 0.03, 0.02, 0.06, 0.2, 0.14, brass, 0.006),
      bevel(0.075, 0.03, 0.03, -0.13, 0.17, 0.126, facing, 0.008), bevel(0.075, 0.03, 0.03, 0.14, 0.17, 0.126, facing, 0.008), // pocket flaps
      bevel(0.012, 0.42, 0.012, 0, 0.3, -0.132, shade(coatC, 0.72), 0.003), // the back seam
      bevel(0.43, 0.05, 0.27, 0, 0.0, 0, leather, 0.012), bevel(0.06, 0.05, 0.025, 0, 0.0, 0.145, brass, 0.008),
    ]),
  ];
  if (has('chain')) torso.push(slab(0.1, 0.012, 0.012, -0.05, 0.28, 0.138, brass, -0.35), box(0.03, 0.04, 0.012, -0.1, 0.25, 0.14, brass));
  if (has('braces')) torso.push(box(0.03, 0.55, 0.02, -0.09, 0.32, 0.13, leather), box(0.03, 0.55, 0.02, 0.09, 0.32, 0.13, leather));
  const scarfC = shade(who.scarf ?? mixRgb(BASE.rust, BASE.charcoal, 0.4), 1.6);
  if (has('scarf')) torso.push(box(0.28, 0.07, 0.26, 0, 0.63, 0, scarfC)); // (its end hangs from a joint of its own, below)
  const shawl: THREE.BufferGeometry[] = []; // draped over the shoulders and down the back, its fringe at the hem: on a joint of its own at the shoulders, below
  if (has('shawl')) {
    const w = shade(mixRgb(BASE.rust, BASE.bone, 0.25), 1.6);
    shawl.push(prism(0, 0.55, 0, 0.62, 0.36, 0.36, 0.27, 0.17, w, 0.035), prism(0, 0.33, -0.15, 0.36, 0.05, 0.4, 0.05, 0.4, shade(w, 0.92), 0.02), bevel(0.38, 0.03, 0.06, 0, 0.12, -0.15, shade(w, 0.7), 0.01));
  }
  if (has('cuirass')) { // a breastplate with its ridge and rims, and the pauldrons
    torso.push(prism(0, 0.4, 0.01, 0.4, 0.27, 0.47, 0.3, 0.4, steel, 0.03), bevel(0.04, 0.34, 0.05, 0, 0.4, 0.165, shade(steel, 1.2), 0.012), bevel(0.46, 0.03, 0.31, 0, 0.215, 0.01, shade(steel, 0.8), 0.01));
    torso.push(prism(-0.27, 0.6, 0, 0.16, 0.2, 0.12, 0.16, 0.08, shade(steel, 0.95), 0.02), prism(0.27, 0.6, 0, 0.16, 0.2, 0.12, 0.16, 0.08, shade(steel, 0.95), 0.02));
  }
  const gear: THREE.BufferGeometry[] = [];
  if (has('satchel')) gear.push(slab(0.045, 0.66, 0.02, 0, 0.33, 0.131, leather, 0.72), box(0.17, 0.15, 0.08, -0.2, -0.06, 0.04, leather), box(0.18, 0.03, 0.09, -0.2, 0.02, 0.04, shade(leather, 0.8)));
  if (has('bag')) gear.push(box(0.24, 0.17, 0.1, 0.27, -0.28, 0.0, dark), box(0.26, 0.03, 0.11, 0.27, -0.19, 0.0, shade(dark, 1.2)), box(0.03, 0.05, 0.04, 0.27, -0.16, 0.04, brass));
  if (has('flask')) gear.push(box(0.06, 0.14, 0.04, -0.2, -0.05, 0.1, steel), box(0.03, 0.03, 0.03, -0.2, 0.04, 0.1, brass));
  if (has('staff')) gear.push(box(0.04, 1.5, 0.04, 0.34, -0.2, 0.1, shade(BASE.bone, 0.9)), box(0.1, 0.08, 0.08, 0.34, 0.58, 0.1, brass));
  part(f, f.torso, mergeGeometries([...torso, ...gear]), 'cloth');
  const loose: Loose = {};
  const hang = (geo: THREE.BufferGeometry, pivot: readonly [x: number, y: number, z: number]): THREE.Group => { // cloth on a joint of its own, hung from `pivot` (render/personLife.ts sways it; at rest it is where it was built)
    const joint = new THREE.Group();
    joint.position.set(...pivot);
    f.torso.add(joint);
    part(f, joint, geo.translate(-pivot[0], -pivot[1], -pivot[2]), 'cloth');
    return joint;
  };
  if (has('scarf')) loose.scarf = hang(slab(0.07, 0.3, 0.025, 0.07, 0.46, 0.14, scarfC, 0.1), [0.07, 0.6, 0.14]);
  else if (robe) loose.scarf = hang(bevel(0.06, 0.55, 0.02, 0, 0.3, 0.135, facing, 0.006), [0, 0.575, 0.135]); // the sash's hanging end
  if (shawl.length) loose.shawl = hang(mergeGeometries(shawl), [0, 0.6, -0.08]);
  const shop = npcDef(id)?.shop;
  for (const ware of shop ? SHOPS[shop] ?? [] : []) { // a merchant shows the rare things they still have to sell (render/personLife.ts hides what is sold)
    const token = WARES[ware].stock === undefined ? undefined : wareToken(f, ware, steel, brass);
    if (token) (loose.wares ??= {})[ware] = token;
  }
  if (!robe) {
    for (const side of [-1, 1] as const) { // the coat's tails, swinging with the legs
      const panel = new THREE.Group();
      f.body.add(panel);
      f.skirt.push(panel);
      part(f, panel, coatSkirt(side, coatC), 'cloth'); // (round 116: turned, where a flat panel was)
    }
  }

  // The head: a face with brow, nose, eyes, ears, jaw; moustache and beard; hair; spectacles; the hat.
  const head = [
    ...faceForms(pale),
    bevel(0.17, 0.025, 0.03, 0, 0.172, 0.112, shade(hair, 0.9), 0.008), // brow
    ...hairOf(look.hat === 'none' || who.cut !== 'short' ? who.cut : 'short', hair),
  ];
  if (look.beard) head.push(loft([{ y: -0.11, rx: 0.025, rz: 0.025, z: 0.105 }, { y: -0.05, rx: 0.065, rz: 0.045, z: 0.095 }, { y: 0.02, rx: 0.098, rz: 0.06, z: 0.075 }, { y: 0.085, rx: 0.104, rz: 0.06, z: 0.05 }], hair, 8, 2.2), ...moustache(hair)); // (round 116: a beard turned about the jaw, coming to its point)
  else if (has('moustache')) head.push(...moustache(hair));
  if (has('spectacles') || look.glasses) { // thin rims round the eyes, a bridge and the arms to the ears (round 38: they were two solid lenses and a bar across the face, and read as sunglasses)
    const rim = shade(BASE.charcoal, 1.6);
    for (const x of [-0.05, 0.05]) head.push(box(0.08, 0.008, 0.012, x, 0.18, 0.13, rim), box(0.08, 0.008, 0.012, x, 0.12, 0.13, rim), box(0.008, 0.06, 0.012, x - 0.04, 0.15, 0.13, rim), box(0.008, 0.06, 0.012, x + 0.04, 0.15, 0.13, rim));
    head.push(box(0.03, 0.008, 0.012, 0, 0.165, 0.13, rim), box(0.01, 0.008, 0.12, -0.1, 0.165, 0.07, rim), box(0.01, 0.008, 0.12, 0.1, 0.165, 0.07, rim));
  }
  const pipe: THREE.BufferGeometry[] = [];
  if (has('pipe')) pipe.push(box(0.025, 0.025, 0.12, 0.04, 0.05, 0.17, leather), box(0.05, 0.06, 0.05, 0.04, 0.08, 0.235, dark));
  part(f, f.head, mergeGeometries([...head, ...pipe]), 'cloth');
  loose.eyes = new THREE.Group(); // eyes: the white of them, and the dark of them, on a joint of their own at the eye line, so they can close (figureBlink.ts)
  loose.eyes.position.set(0, 0.15, 0.125);
  f.head.add(loose.eyes);
  hung(f, loose.eyes, mergeGeometries([
    box(0.045, 0.026, 0.02, -0.05, 0, -0.002, shade(BASE.bone, 1.15)), box(0.045, 0.026, 0.02, 0.05, 0, -0.002, shade(BASE.bone, 1.15)),
    box(0.02, 0.024, 0.022, -0.05, 0, 0.001, dark), box(0.02, 0.024, 0.022, 0.05, 0, 0.001, dark),
  ]), 'cloth');
  const h = hat(look, dark, shade(look.coat === 'black' ? BASE.rust : BASE.charcoal, 1.4));
  if (h) { // a brimmed hat sits on a joint of its own at the crown, so a gust and a turn of the head can lift and lag it
    const crown = new THREE.Group();
    crown.position.set(0, 0.2, 0);
    f.head.add(crown);
    part(f, crown, h.translate(0, -0.2, 0), 'cloth', look.hat === 'band' ? 0.6 : 0);
    if (look.hat) loose.hat = { group: crown, k: HAT_FREE[look.hat] ?? 0 };
  }
  if (has('morion')) part(f, f.head, mergeGeometries([tint(new THREE.SphereGeometry(0.135, 9, 6, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 0.24, 0), steel), cylinder(0.22, 0.2, 0.025, 0.245, steel), box(0.03, 0.09, 0.26, 0, 0.375, 0, shade(steel, 0.9))]), 'cloth');
  if (has('knit')) part(f, f.head, mergeGeometries([cylinder(0.125, 0.135, 0.12, 0.27, shade(mixRgb(BASE.seaGrey, BASE.charcoal, 0.5), 1.8)), cylinder(0.14, 0.14, 0.04, 0.22, shade(mixRgb(BASE.seaGrey, BASE.charcoal, 0.3), 1.6)), box(0.05, 0.05, 0.05, 0, 0.36, 0, shade(BASE.bone, 1.2))]), 'cloth');

  // Arms: the sleeve and cuff, a hand (gloved for some), what they hold.
  const glove = has('gloves') ? leather : pale;
  for (const [arm, elbow, hand] of [[f.armR, f.elbowR, f.handR], [f.armL, f.elbowL, f.handL]]) {
    part(f, arm, upperArm(sleeve), 'cloth');
    part(f, elbow, mergeGeometries(foreArm(sleeve, shirt, shade(shirt, 0.85))), 'cloth');
    part(f, hand, mergeGeometries(fist(glove)), 'cloth');
  }
  if (has('cane')) loose.cane = part(f, f.handR, walkingStick(), 'wood');

  // Legs: trousers, boots with a heel and a toecap.
  for (const [leg, knee, foot] of [[f.legR, f.kneeR, f.footR], [f.legL, f.kneeL, f.footL]]) {
    const cloth = robe ? coatC : trouser;
    part(f, leg, thigh(cloth), 'cloth');
    part(f, knee, mergeGeometries(shin(cloth, robe ? facing : shade(trouser, 0.85))), 'cloth');
    part(f, foot, mergeGeometries(shoe(leather, shade(BASE.charcoal, 0.9))), 'cloth');
  }
  f.loose = loose;
  const skin = skinFigure(f, body, jointsOf(f, { hat: loose.hat?.group, scarf: loose.scarf, shawl: loose.shawl, ...ownJoints(f, asset) }), undefined, asset);
  wearGown(f);
  if (skin.fitted) {
    // These props used to be triangles in the old torso and head. Keep their attachment frames.
    const carried: THREE.BufferGeometry[] = [];
    if (has('bag')) loose.bag = hung(f, f.handL, bag(true), 'cloth');
    if (has('satchel')) carried.push(bag(false));
    if (has('flask')) carried.push(beltFlask());
    if (has('staff')) loose.staff = hung(f, f.handL, staff(), 'cloth');
    if (carried.length) hung(f, f.torso, mergeGeometries(carried), 'cloth');
    if (who.pipeAt) loose.pipe = hung(f, f.head, mouthPipe(...who.pipeAt), 'cloth');
    loose.eyes.visible = false; // the new face already has eyes
    if (look.hat === 'band' && loose.hat) loose.hat.group.visible = false;
  }
  f.root.scale.set(who.build?.[1] ?? 1, who.build?.[0] ?? 1, who.build?.[1] ?? 1); // each their own height and girth
  const act = ACTS[id] ?? ACTS[npcDef(id)?.figure ?? '']; // (the trader at the lamps leans and smokes as Morgan does)
  if (act) addProps(f, act.kind, SEATED.has(act.kind), act.post); // what they hold, and sit on, while they are at what they do (round 39)
  else if (waits && waits.act.kind !== 'still' && waits.act.kind !== 'own') addProps(f, waits.act.kind, SEATED.has(waits.act.kind)); // (an act of their own brings what it holds: render/personActs/)
  if (SITS_AWAY[id]) f.away = foldingChair(f);
  return f;
}
