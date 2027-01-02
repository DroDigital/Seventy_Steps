/**
 * Prop shapes (spec §2: low-poly, vertex-coloured): each prop as a few pieces, each tagged with the
 * material it merges into. Crosses, obelisks, broken walls, dry-stone field walls, rail fences, iron
 * street lamps, fire pits and altars here; the trees, conifers, rocks, bushes, stumps, logs, headstones,
 * pillars and monoliths in their realm's forms (round 111: treeForms, pineForms, rockForms, shrubForms,
 * stoneForms). Houses are houseMesh.ts's.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createRng, type Rng } from '../core/rng';
import { isWorkForm } from '../data/works';
import type { LightKind } from '../data/tuning';
import type { Prop } from '../world/props';
import { formOf, lookOf, type PillarForm, type PropLook, type RockForm, type Weights } from '../data/propLooks';
import { PLANTINGS } from '../data/plantings';
import { heartOf } from '../world/landHeart';
import { landmarkPieces } from './landmarkShapes';
import { isOwnStone, ownStone, seared } from './ownStones';
import { pineOf } from './pineForms';
import { outerPieces } from './outerForms';
import { rockOf } from './rockForms';
import { bushOf, logOf, stumpOf } from './shrubForms';
import { graveOf, monolithOf, pillarOf } from './stoneForms';
import { treeOf } from './treeForms';
import { floraProp } from './floraKit';
import { fenceOf, wallOf } from './fieldForms';
import { ruinOf } from './ruinForms';
import { setPieces } from './setShapes';
import { steeplePieces } from './steepleShape';
import { IRON, streetLantern } from './streetLantern';
import type { Burns } from './fireSeat';
import type { FlameHue } from './flameRamp';
import type { Move } from './motion';
import { fireSpot } from './fireSpot';
import { box, tileUv, tint } from './meshKit';
import { cyl, join, lump, stem, topCoat } from './propKit';
import { BASE, mixRgb, scaleRgb, type Rgb } from './palette';

export type PropMat = 'stone' | 'wood' | 'bark' | 'leaf' | 'foliage' | 'clapboard' | 'brick' | 'shingle' | 'glow' | 'rune' | 'pane' | 'trim' | 'door' | 'dressing' | 'glass' | 'rock' | 'slab' | 'cobble' | 'cloth' | 'metal' | 'bone' | 'glassware' | 'liquid' | 'mirror' | 'wax' | 'film'; // 'rune': an inscription cut in stone that wakes as the investigator nears and pulses (2026-12-14, render/inscribe.ts); 'trim': wood that stands off a wall (a house's frames, panes and door), drawn nearer than it is (round 21); 'door': what a house's door is made of (2026-12-31, render/houseDoor.ts); 'dressing': stone that does (2026-12-12: quoins, string courses, a mended patch)
/** A piece that has its geometry: all but the light of a fire, which has none (round 87). */
export type SolidPiece = Piece & { geo: THREE.BufferGeometry };
/** The pieces of `pieces` that have geometry. */
export const solids = (pieces: readonly Piece[]): SolidPiece[] => pieces.filter((q): q is SolidPiece => q.geo !== undefined);
export interface Piece {
  mat: PropMat;
  geo?: THREE.BufferGeometry; // none (round 87): a light alone, at `at`; a fire or a flame is the pixel flame's (flames.ts), no cone of embers is built for it
  light?: LightKind; // a lamp's glass, a fire, a lit window: it lights the world about it (worldLights.ts)...
  halo?: number; // a housed oil flame has a smaller halo than an open flame
  haloGain?: number;
  at?: readonly [number, number, number]; // ...from here in the prop's frame (else from its middle: a piece with no geometry must say)
  flame?: number; // the pixel flame of a fire, torch or lamp here, this many times the size its kind has (render/worldLights.ts; default 1)
  seat?: number; // and its foot this far from the light (under it, negative), where its kind's `base` does not say
  burns?: Burns; // what burns here, where its kind of light does not say; how wide it lies; and each of its wicks, in the prop's frame (render/fireSeat.ts)
  bed?: number;
  wicks?: readonly (readonly [number, number, number, number?])[];
  power?: number; // how much of its kind's light it gives (1; 0: seen to burn, and lights nothing)
  wide?: number; // how far its light reaches, as a multiple of its kind's (1): the moon over a whole monument
  leans?: readonly [number, number, number]; // the way its flames go, of length 1, in the prop's frame, where that is not up
  hue?: FlameHue; // the colour it burns in, where neither fire's own nor its prop's (`SetLook.hue`)
  swings?: Move; // the motion of what it burns in, in the prop's frame, where that moves (render/motion.ts)
  glass?: readonly [number, number, number]; // a window's pane: its glow sits there, seen only from before it (worldLights.ts)
  pane?: number; // a lit window's seed: who lives behind it (paneLife.ts; round 18)
  smoke?: readonly (readonly [number, number, number])[]; // the tops of the chimneys this piece is, in the prop's frame: smoke goes up from them (chimneys.ts; round 34)
}

const BARK: Rgb = scaleRgb(mixRgb(BASE.charcoal, BASE.rust, 0.35), 1.7);

function cross(p: Prop, rng: Rng, c: Rgb): Piece[] {
  const stone = rng() < 0.5;
  const tone = stone ? scaleRgb(c, 0.9) : scaleRgb(BARK, 1.1);
  const geo = mergeGeometries([box(0.14, p.h, 0.12, 0, p.h / 2, 0, tone), box(0.62, 0.12, 0.12, 0, p.h * 0.72, 0, tone)]).rotateZ((rng() - 0.5) * 0.2);
  return [{ mat: stone ? 'stone' : 'wood', geo: tileUv(geo, 1, 1) }];
}

function obelisk(p: Prop, rng: Rng, c: Rgb): Piece[] {
  const tone = scaleRgb(c, 0.92 + 0.12 * rng());
  const broken = rng() < 0.28;
  const lean = (rng() - 0.5) * 0.045;
  const plinthH = 0.28;
  const socleH = 0.26;
  const collarH = 0.14;
  const y0 = plinthH + socleH;
  const shaftH = broken ? p.h * (0.62 + 0.18 * rng()) : p.h - collarH;
  const topR = broken ? p.w * (0.64 + 0.14 * (1 - shaftH / p.h)) : p.w * 0.56;
  // Level stepped plinth and chamfered socle stacked cleanly at y = 0
  const baseParts: THREE.BufferGeometry[] = [
    tileUv(box(p.w * 3.1, plinthH, p.w * 3.1, 0, plinthH / 2, 0, scaleRgb(tone, 0.74)), p.w * 3, 0.5),
    tint(tileUv(new THREE.CylinderGeometry(p.w * 1.16, p.w * 1.48, socleH, 4).rotateY(Math.PI / 4).translate(0, plinthH + socleH / 2, 0), p.w * 3, 0.5), scaleRgb(tone, 0.84)),
  ];
  // Leaning shaft stacked cleanly end-to-end: collar -> lower shaft -> mid band -> upper shaft -> cap/pyramidion (zero overlapping faces)
  const bandH = 0.1;
  const loH = shaftH * 0.46;
  const hiH = Math.max(0.2, shaftH - loH - bandH);
  const midR = p.w + (topR - p.w) * (loH / Math.max(shaftH, 0.5));
  const shaftParts: THREE.BufferGeometry[] = [
    tint(tileUv(new THREE.CylinderGeometry(p.w * 1.02, p.w * 1.16, collarH, 4).rotateY(Math.PI / 4).translate(0, collarH / 2, 0), p.w * 3, 0.4), scaleRgb(tone, 1.04)),
    tint(tileUv(new THREE.CylinderGeometry(midR, p.w, loH, 4, Math.max(1, Math.ceil(loH / 1.4))).rotateY(Math.PI / 4).translate(0, collarH + loH / 2, 0), p.w * 3, loH), tone),
    tint(tileUv(new THREE.CylinderGeometry(midR * 1.08, midR * 1.08, bandH, 4).rotateY(Math.PI / 4).translate(0, collarH + loH + bandH / 2, 0), p.w * 3, 0.3), scaleRgb(tone, 1.1)),
    tint(tileUv(new THREE.CylinderGeometry(topR, midR, hiH, 4, Math.max(1, Math.ceil(hiH / 1.4))).rotateY(Math.PI / 4).translate(0, collarH + loH + bandH + hiH / 2, 0), p.w * 3, hiH), scaleRgb(tone, 1.02)),
  ];
  const yTop = collarH + loH + bandH + hiH;
  if (broken) {
    // Sheared fracture stump stacked cleanly on top + fallen pyramidion resting clear beside the plinth
    shaftParts.push(tint(new THREE.CylinderGeometry(topR * 0.42, topR, 0.24, 4).rotateY(Math.PI / 4 + 0.16).translate(0, yTop + 0.12, 0), scaleRgb(tone, 0.88)));
    const fallenA = rng() * Math.PI * 2;
    baseParts.push(
      tint(new THREE.ConeGeometry(p.w * 0.52, p.w * 1.12, 4).rotateZ(Math.PI * 0.46).rotateY(fallenA).translate(Math.cos(fallenA) * p.w * 2.3, p.w * 0.34, Math.sin(fallenA) * p.w * 2.3), scaleRgb(tone, 0.96)),
    );
  } else {
    const capCollarH = 0.12;
    shaftParts.push(
      tint(tileUv(new THREE.CylinderGeometry(topR * 1.12, topR, capCollarH, 4).rotateY(Math.PI / 4).translate(0, yTop + capCollarH / 2, 0), p.w * 2, 0.3), scaleRgb(tone, 1.08)),
      tint(new THREE.ConeGeometry(topR * 1.12, p.w * 1.28, 4).rotateY(Math.PI / 4).translate(0, yTop + capCollarH + p.w * 0.64, 0), scaleRgb(tone, 1.14)),
    );
  }
  const leanGeo = join(shaftParts).rotateZ(lean).translate(0, y0, 0);
  const stoneGeo = topCoat(join([...baseParts, leanGeo]), mixRgb(tone, [0.46, 0.52, 0.4], 0.42), 0.24);
  return [{ mat: 'stone', geo: stoneGeo }];
}

const LAMP_POST = {
  baseBot: 0.16, baseTop: 0.11, baseH: 0.5,
  shaftBot: 0.07, shaftTop: 0.05,
  collarR: 0.09, collarH: 0.08, collarAt: 0.6,
} as const;

/** The street lamp post's half-width at height y above its foot (base, taper and collar of `lamp` below), for fitting figures beside it (tests/traders.test.ts). */
export function lampPostRadius(y: number, h: number): number {
  const { baseBot, baseTop, baseH, shaftBot, shaftTop, collarR, collarH, collarAt } = LAMP_POST;
  if (y <= baseH) return baseBot + (baseTop - baseBot) * (Math.max(0, y) / baseH);
  if (y >= h * collarAt && y <= h * collarAt + collarH) return collarR;
  return shaftBot + (shaftTop - shaftBot) * Math.min(1, y / h);
}

/** A Victorian street lamp: a fluted base, a tapering post with a collar, a ladder bar, and its lantern (render/streetLantern.ts). */
function lamp(p: Prop): Piece[] {
  const { iron, glass, wick } = streetLantern(p.h);
  const post = join([
    cyl(LAMP_POST.baseBot, LAMP_POST.baseTop, LAMP_POST.baseH, 16, IRON), // the base
    cyl(LAMP_POST.shaftBot, LAMP_POST.shaftTop, p.h, 12, IRON),
    cyl(LAMP_POST.collarR, LAMP_POST.collarR, LAMP_POST.collarH, 12, IRON).translate(0, p.h * LAMP_POST.collarAt, 0), // a collar
    box(0.6, 0.04, 0.04, 0, p.h - 0.35, 0, IRON), // the lamplighter's ladder bar
    iron,
  ]);
  return [{ mat: 'metal', geo: tileUv(post, 1, 1) }, { mat: 'glassware', geo: glass }, { mat: 'glow', ...fireSpot('lamp', wick) }]; // (2026-12-12: iron, so the post glints under its own flame)
}

/**
 * A fire pit: a ring of fieldstones about a bed of ash, sticks leaned together over it as a fire is laid. Round 117: each stone is turned
 * where it lies (all nine were turned about the pit's middle after they were placed, and lay heaped on one spot beside the fire).
 */
function firepit(p: Prop, rng: Rng, c: Rgb): Piece[] {
  const stones: THREE.BufferGeometry[] = [];
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * Math.PI * 2 + rng() * 0.2;
    const g = lump(0.17 + 0.05 * rng(), 0.18 + 0.08 * rng(), rng, scaleRgb(c, 0.65 + 0.3 * rng()), scaleRgb(c, 0.4), 0.25, { seg: 8, rows: 5, floor: -0.4 });
    stones.push(g.scale(1.3, 1, 1).rotateY(-a).translate(Math.sin(a) * p.w, 0.04, Math.cos(a) * p.w));
  }
  stones.push(tint(tileUv(new THREE.CylinderGeometry(p.w * 0.8, p.w * 0.9, 0.08, 20).translate(0, 0.04, 0), 1, 1), scaleRgb(BASE.charcoal, 0.9))); // the ash
  const wood = Array.from({ length: 5 }, (_, k) => {
    const a = (k / 5) * Math.PI * 2 + rng() * 0.4;
    return stem([Math.sin(a) * p.w * 0.6, 0.05, Math.cos(a) * p.w * 0.6], [Math.sin(a + 0.3) * 0.06, 0.55 + 0.1 * rng(), Math.cos(a + 0.3) * 0.06], 0.05, 0.035, 8, scaleRgb(BARK, 0.45 + 0.2 * rng()));
  });
  return [{ mat: 'stone', geo: join(stones) }, { mat: 'wood', geo: join(wood) }, { mat: 'glow', light: 'fire', at: [0, 0.6, 0] }];
}

function altar(p: Prop, rng: Rng, c: Rgb): Piece[] {
  const [w, d, h] = [p.w, p.d, p.h];
  const tone = scaleRgb(c, 0.82 + 0.1 * rng());
  const stepH = 0.14;
  const topH = 0.22;
  const legH = Math.max(0.25, h - stepH - topH);
  // Broad stepped dais cleanly resting at y = 0 (propSettle lowers foot vertices cleanly on slopes)
  const parts: THREE.BufferGeometry[] = [
    tileUv(box(w * 2.38, stepH, d * 2.42, 0, stepH / 2, 0, scaleRgb(tone, 0.7)), w * 2.4, 0.4),
    tileUv(box(w * 2.02, 0.08, d * 1.98, 0, stepH + 0.04, 0, scaleRgb(tone, 0.8)), w * 2, 0.3),
    // Stepped underside cornice + overhanging sacrificial mensa slab
    tileUv(box(w * 1.92, 0.08, d * 1.88, 0, h - topH + 0.04, 0, scaleRgb(tone, 0.84)), w * 2, 0.3),
    tileUv(box(w * 2.16, topH - 0.06, d * 2.16, 0, h - (topH - 0.06) / 2, 0, scaleRgb(tone, 0.98)), w * 2.2, 0.5),
  ];
  // Moulded twin stone pedestal supports with bases and flared capitals
  for (const s of [-1, 1]) {
    const lx = s * w * 0.66;
    parts.push(
      tileUv(box(0.56, 0.1, d * 1.68, lx, stepH + 0.09, 0, scaleRgb(tone, 0.78)), 0.6, 0.2),
      tileUv(box(0.42, legH, d * 1.42, lx, stepH + 0.04 + legH / 2, 0, scaleRgb(tone, 0.86)), 0.5, legH),
      tileUv(box(0.58, 0.1, d * 1.66, lx, h - topH - 0.03, 0, scaleRgb(tone, 0.94)), 0.6, 0.2),
    );
  }
  // Recessed central stone panel between the supports on half of altars
  const trim: THREE.BufferGeometry[] = [];
  if (rng() < 0.6) {
    parts.push(tileUv(box(w * 0.92, legH * 0.88, d * 0.9, 0, stepH + 0.04 + legH * 0.48, 0, scaleRgb(tone, 0.72)), w, legH));
    for (const s of [-1, 1]) trim.push(box(w * 0.64, legH * 0.54, 0.04, 0, stepH + 0.04 + legH * 0.48, s * (d * 0.45 + 0.02), scaleRgb(tone, 0.46)));
  }
  // Raised carved kerb strips along the back/sides of the mensa + weathered offering cloth draped over the front edge
  parts.push(tileUv(box(w * 2.1, 0.05, 0.12, 0, h + 0.025, -d * 0.98, scaleRgb(tone, 1.06)), w * 2, 0.2));
  const stainC = scaleRgb(mixRgb(BASE.rust, BASE.charcoal, 0.32), 0.78);
  const cx = (rng() - 0.5) * 0.25;
  trim.push(
    box(w * 1.06, 0.06, d * 1.52, cx, h + 0.03, d * 0.18, stainC), // draped altar cloth on top
    box(w * 1.06, Math.min(0.46, legH * 0.6), 0.05, cx, h - Math.min(0.24, legH * 0.3), d * 1.09, scaleRgb(stainC, 0.88)), // hanging front drape
  );
  // Seed-varied ritual offerings on the mensa: offering bowl or stubby wax candles
  if (rng() < 0.55) {
    parts.push(tint(new THREE.CylinderGeometry(0.22, 0.14, 0.14, 16).translate(cx + w * 0.42, h + 0.07, -d * 0.12), scaleRgb(BASE.charcoal, 1.3)));
  }
  const wax: THREE.BufferGeometry[] = [];
  for (let k = 0; k < 2 + (p.seed % 3); k++) {
    const ch = 0.09 + 0.12 * rng();
    const sx = (k % 2 ? 1 : -1) * (w * 0.64 + (rng() - 0.5) * 0.22);
    const sz = (rng() - 0.5) * d * 0.9;
    wax.push(tint(new THREE.CylinderGeometry(0.032, 0.04, ch, 8).translate(sx, h + ch / 2, sz), scaleRgb(BASE.bone, 0.95)));
  }
  return [
    { mat: 'stone', geo: topCoat(join(parts), mixRgb(tone, [0.46, 0.5, 0.42], 0.35), 0.22) },
    { mat: 'trim', geo: join(trim) },
    { mat: 'wax', geo: join(wax) },
  ];
}

/**
 * A prop's pieces in its own frame (feet at the origin, facing +z); houses are handled apart. Round 111: the trees, conifers, rocks,
 * bushes, stumps, logs, headstones, pillars and monoliths are drawn in the forms of `region`'s look (data/propLooks.ts), one picked by
 * the prop's own seed; with no region, the hub's.
 */
export function propPieces(p: Prop, c: Rgb, region?: string): Piece[] {
  const look = lookOf(region);
  const planted = look.seared && !isOwnStone(p.form) && PLANTINGS[region!];
  const middle = planted ? heartOf(planted) : null;
  return middle ? seared(piecesOf(p, c, look, region), p, middle) : piecesOf(p, c, look, region);
}

function piecesOf(p: Prop, c: Rgb, look: PropLook, region?: string): Piece[] {
  const rng = createRng(p.seed);
  const form = <F extends string>(w: Weights<F>, fallback: F): F => formOf(w, createRng(p.seed * 31 + 7)(), fallback); // its own draw, so the form's builder draws as it would
  if (p.kind === 'tower' && look.landmark) return ownStone(look.landmark, p, c);
  if (isOwnStone(p.form)) return ownStone(p.form, p, c); // (2027-01-02: what the strange lands are built up of)
  if (isWorkForm(p.form)) return outerPieces(p.form, p, rng, c); // (2027-01-02: a piece of a company that was composed: data/works.ts)
  switch (p.kind) {
    case 'tree': { // round 125: the library's, modelled in Blender (render/floraKit.ts); the old forms while it is not read
      const f = (p.form ?? form(look.trees, 'dead')) as Parameters<typeof treeOf>[0];
      return floraProp('tree', f, p, look, region) ?? treeOf(f, p, rng, look);
    }
    case 'pine': {
      const f = (p.form ?? form(look.pines, 'fir')) as Parameters<typeof pineOf>[0];
      return floraProp('pine', f, p, look, region) ?? pineOf(f, p, rng, look);
    }
    case 'rock': {
      const f = form<RockForm>(look.rocks, 'boulder');
      return f === 'drum' ? ownStone(f, p, c) : isWorkForm(f) ? outerPieces(f, p, rng, c) : rockOf(f, p, rng, look.rock ? [c[0] * look.rock[0], c[1] * look.rock[1], c[2] * look.rock[2]] : c, look);
    }
    case 'pillar': {
      const f = form<PillarForm>(look.pillars, 'round');
      return f === 'pipe' ? ownStone(f, p, c) : isWorkForm(f) ? outerPieces(f, p, rng, c) : pillarOf(f, p, rng, c);
    }
    case 'monolith': {
      const f = form(look.monoliths, 'slab');
      return isWorkForm(f) ? outerPieces(f, p, rng, c) : monolithOf(f, p, rng, c, look);
    }
    case 'grave':
      return graveOf(form(look.graves, 'round'), p, rng, c, look);
    case 'cross':
      return cross(p, rng, c);
    case 'obelisk':
      return obelisk(p, rng, c);
    case 'ruin':
      return ruinOf(form(look.ruins, 'wall'), p, rng, c, look);
    case 'wall':
      return wallOf(form(look.walls, 'drystone'), p, rng, c, look);
    case 'fence':
      return fenceOf(form(look.fences, 'rail'), p, rng, look);
    case 'lamp':
      return lamp(p);
    case 'log':
      return logOf(form(look.logs, 'plain'), p, rng, look);
    case 'firepit':
      return firepit(p, rng, c);
    case 'bush': {
      const f = (p.form ?? form(look.bushes, 'round')) as Parameters<typeof bushOf>[0];
      return floraProp('bush', f, p, look, region) ?? bushOf(f, p, rng, c, look); // (crystal, tube and fungus are built here still)
    }
    case 'stump':
      return stumpOf(form(look.stumps, 'cut'), p, rng, look);
    case 'altar':
      return altar(p, rng, c);
    case 'house':
      return [];
    case 'set':
      return setPieces(p, c);
    case 'steeple':
      return steeplePieces(p, c, region);
    case 'spire':
    case 'tower':
    case 'cone':
    case 'pyramid':
    case 'block':
    case 'globe':
      return landmarkPieces(p, rng, c);
  }
}
