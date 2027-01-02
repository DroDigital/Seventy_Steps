/**
 * The pieces of an arena's set drawn (round 61; data/arenaSets.ts says where each stands): a baked model (modelKit.ts), laid over
 * the prop job's colours, with a lantern's flame in its housing, or the light of a fire at other models' tops when lit (no flame is built for it: the pixel flame, flames.ts, is its picture); a built piece from `KITS` below. Feet at the
 * origin, facing +z, as every prop's. Render only.
 */

import { MODEL_INFO } from '../data/models/index';
import type { LightKind } from '../data/tuning';
import { scaleOf, type Prop, type WallSpan } from '../world/props';
import { bowlFire, candleFire, fireSpot, flameSize } from './fireSpot';
import { modelPieces } from './modelKit';
import { modelLantern } from './modelLantern';
import { LANTERN_MODELS } from '../world/lanternModels';
import { ashlar, colonnade, crystal, dam, cliff, grove, hedge, kerb, slabs as slabWall, spill, terrace } from './setShapesHouse';
import { gatehouse, keep } from './setShapesKeep';
import { bonesLaid } from './setShapesBones';
import { bookcase, bookcaseLow, bookpile, bookshelf } from './setShapesBooks';
import { petrified, trapdoor } from './setShapesCrypt';
import { banner, idol, meteor, pipes } from './setShapesRelic';
import { hornTree, skullPole, totem } from './setShapesRite';
import { pylon, sphinx, ziggurat } from './setShapesMonument';
import { hexped, slab, trilith } from './setShapesStone';
import { bier, bier_empty, cleft, dream_sphinx, priest, vent } from './setShapesDream';
import { towerHorn, towerRound, towerSpire, towerSquare } from './setShapesTower';
import { paving } from './floors/lay';
import { LORE_SHAPES } from './lore/index';
import { MASS_SHAPES } from './masses/index';
import { SCENE_SHAPES } from './scenes/index';
import type { Rgb } from './palette';
import { workGalley, workMole, workPier, workPile, workSkiff } from './pierShapes';
import type { Piece } from './propShapes';
import { workColossus } from './workShapesColossi';
import { workBell, workClock, workFrame, workGallows, workGem, workGnomon, workHorn, workRing, workSails, workWheel } from './workShapesFigures';
import { workBelfry, workCap, workColumn, workDome, workDrum, workLighthouse, workStar, workTwist } from './workShapesTowers';
import { workArchSpan, workFloor, workGable, workLintel, workRoof, workStair, workWall } from './workShapesWalls';

/** A flame standing at (x, y, z): a light alone, where the cone's was (its width over the foot), and the pixel flame its picture (round 87: a cone was built here), as large as `flame` says, standing on the foot. */
function flame(kind: LightKind, at: readonly [number, number, number], size = 0.3): Piece {
  return { mat: 'glow', ...fireSpot(kind, at, flameSize(size), at[1] + size) };
}

/** The built pieces: name → its pieces from the prop. */
const KITS: Readonly<Record<string, (p: Prop, c: Rgb) => Piece[]>> = {
  totem, skull_pole: skullPole, horn_tree: hornTree,
  pylon, sphinx, trilith, ziggurat, slab, hexped, idol, pipes, banner, meteor,
  cleft, priest, vent, dream_sphinx, bier, bier_empty, // round 122: the Cavern of Flame's flame and its priests' effigies; round 123: the fissures fire breaks out of; 2027-01-02: what the sculptures of the Stairs stand on
  ...(__DEMO__ ? {} : { court_paving: paving }), // 2026-12-25: a court's floor, a stone at a time
  bones_laid: bonesLaid, // 2026-12-22: the dead where they fell
  bookcase, bookcase_low: bookcaseLow, bookshelf, bookpile, // round 79: a reading room's furniture
  ...(__DEMO__ ? {} : { petrified, tyog: petrified, trapdoor }), // 2026-12-22: the crypt on Yaddith-Gho's, which the demo has not
  house_ashlar: ashlar, house_dam: dam, house_cliff: cliff, house_grove: grove, house_colonnade: colonnade, house_hedge: hedge, house_slabs: slabWall, house_crystal: crystal, house_terrace: terrace, // round 63: the walls of a house, and its towers
  house_tower_square: towerSquare, house_tower_round: towerRound, house_tower_spire: towerSpire, house_tower_horn: towerHorn,
  house_keep: keep, house_gatehouse: gatehouse, // round 67: a walled court's keep, and the span over its gate
  house_kerb: kerb, house_spill: spill, // round 68: a river's kerb, and a dam's spillway
  // the monuments' pieces (world/monumentKit.ts): walls and what spans them, towers and their crowns, figures and engines
  work_wall: workWall, work_roof: workRoof, work_gable: workGable, work_lintel: workLintel, work_arch: workArchSpan, work_stair: workStair, work_floor: workFloor,
  work_column: workColumn, work_belfry: workBelfry, work_lighthouse: workLighthouse, work_drum: workDrum, work_dome: workDome, work_cap: workCap, work_twist: workTwist, work_star: workStar,
  work_colossus: workColossus, work_ring: workRing, work_frame: workFrame, work_horn: workHorn, work_gnomon: workGnomon, work_sails: workSails, work_gallows: workGallows, work_bell: workBell, work_clock: workClock, work_gem: workGem, work_wheel: workWheel,
  work_pier: workPier, work_pile: workPile, work_mole: workMole, work_skiff: workSkiff, work_galley: workGalley, // the harbours' (world/piers.ts)
  ...LORE_SHAPES, // 2026-12-12: the lore pass's own (render/lore/shapes*.ts)
  ...SCENE_SHAPES, // 2026-12-25: the secrets' scenes' (render/scenes/)
  ...(__DEMO__ ? {} : MASS_SHAPES), // 2027-01-02: what stands gathered on the lands that are not of the earth (render/masses/)
};

/** Fit a wall's render geometry to the planes shared with its neighbours. */
function joinWall(pieces: Piece[], half: number, span: WallSpan): void {
  const { min, max, minSlope = 0, maxSlope = 0 } = span;
  for (const { geo } of pieces) {
    if (!geo) continue;
    const position = geo.getAttribute('position');
    const normal = geo.getAttribute('normal');
    for (let i = 0; i < position.count; i++) {
      const z = position.getZ(i);
      const across = (position.getX(i) + half) / (2 * half);
      const low = min + z * minSlope;
      const high = max + z * maxSlope;
      position.setX(i, low + (high - low) * across);
      // Transform normals with the local scale and shear of the wall section.
      const nx = normal.getX(i) * (2 * half) / (high - low);
      const shear = minSlope + (maxSlope - minSlope) * across;
      normal.setXYZ(i, nx, normal.getY(i), normal.getZ(i) - nx * shear);
    }
  }
}

/** A set piece's pieces in its own frame. */
export function setPieces(p: Prop, c: Rgb): Piece[] {
  const look = p.set;
  if (!look) return [];
  const info = MODEL_INFO[look.id];
  if (info) {
    const out: Piece[] = modelPieces(p, c);
    if (LANTERN_MODELS[look.id]) out.push(...modelLantern(p));
    else if (look.lit) {
      const [sx, sy, sz] = scaleOf(look);
      const [bowls, wicks] = [(info.anchors ?? []).filter((a) => a[3] > 0), (info.anchors ?? []).filter((a) => a[3] === 0)]; // a fixture's own fire, filling its bowl, or its candles' flames (the baker's anchors)
      for (const [x, y, z, r] of bowls) out.push({ mat: 'glow', ...bowlFire(look.lit, [x * sx, y * sy, z * sz], r * sx, look.flame === undefined ? undefined : flameSize(look.flame)) });
      if (wicks.length) out.push({ mat: 'glow', ...candleFire(look.lit, wicks.map(([x, y, z]) => [x * sx, y * sy, z * sz] as const), look.flame === undefined ? 0.6 : flameSize(look.flame) * 0.6) });
      if (!info.anchors?.length) out.push(flame(look.lit, [0, info.y1 * sy * 0.98, 0], look.flame));
    }
    if (look.wallSpan) joinWall(out, p.w, look.wallSpan);
    return out;
  }
  const pieces = KITS[look.id]?.(p, c) ?? [];
  if (look.wallSpan) joinWall(pieces, p.w, look.wallSpan);
  return pieces;
}
