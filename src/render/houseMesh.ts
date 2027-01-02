/**
 * Houses (spec §2, low-poly): a stone footing, walls in the town's material (clapboard, brick, weathered
 * planks or stone), a roof (Arkham's gambrels, steep gables of brick, the sagging low roofs of hill
 * hovels, the flat parapets of older stone towns), chimneys, framed windows with mullions and sills
 * and, on clapboard, shutters (a few faintly lit), a door with its step, and on some a porch. In the
 * house's own frame: front toward +z, feet at y = 0.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Rng } from '../core/rng';
import { STEP, TREAD, type HouseAddons } from '../world/houseAddons';
import { planFront, shuttersClear, shuttersFit, windowColumns, WINDOW_REACH, type Front } from '../world/houseFront';
import type { Prop } from '../world/props';
import { box, tileUv, tint, worldUv } from './meshKit';
import { BASE, mixRgb, scaleRgb, type Rgb } from './palette';
import type { PropMat, SolidPiece } from './propShapes';
import type { HouseLook } from '../data/houseLooks';
import { boards, cornerBoards, cupola, doorHood, dormers, noExtra, turret, widowWalk, type Extra } from './houseExtras';
import { roof } from './houseRoof';
import { gableWindowY, houseShape, ridgeDrop, stackSpot, turretSpot, wingCovers, wingProfile } from './houseShape';
import { portico, stack } from './civicForms';
import { createRng } from '../core/rng';
import { casing, chimneyPots, courses, DOOR_DEEPER, DOOR_OPENING, doorCase, glassDepth, quoins, recessOf, wear, WINDOW_OPENING, type HouseStyle, type Taken } from './houseDetail';
import { joined, leafSpec } from './houseDoor';
import { piercedBox, type Opening } from './wallOpenings';
import { shutInFront, shutOf, type Shut } from './shutInFront';

const ORIGIN = { x: 0, z: 0 } as const;
const TRIM: Rgb = scaleRgb(BASE.bone, 1.1);
const PANE: Rgb = scaleRgb(BASE.charcoal, 0.5);
const LIT: Rgb = scaleRgb(mixRgb(BASE.bone, [1, 0.78, 0.45], 0.6), 0.85);
const DOOR: Rgb = scaleRgb(mixRgb(BASE.rust, BASE.charcoal, 0.5), 1.4);

// Round 35 (every house was the same house in a grey): what a town's houses are painted, built of and roofed with, each house taking its own; round 111: by the realm (data/houseLooks.ts).
const pick = <T,>(rng: Rng, list: readonly T[]): T => list[Math.floor(rng() * list.length)];

/** The window rows of a wall `top` high, as shares of its height (three storeys of windows on an inn: 2026-11-28; no house stood so tall before). */
const floorsOf = (top: number): readonly number[] => (top > 9.2 ? [0.2, 0.47, 0.74] : top > 4.6 ? [0.35, 0.72] : [0.42]);
/** A wing's: two rows in a wall just high enough for them are spread a little, or the heads of the one stand on the sills of the other (2026-12-28). */
const wingFloors = (top: number): readonly number[] => (top > 4.6 && top < 5.5 ? [0.3, 0.74] : floorsOf(top));

/** A lit window's glass, where its light spills from (half a metre out from the wall), and the glass's middle, where its glow sits. */
interface Lit {
  geo: THREE.BufferGeometry;
  at: [number, number, number];
  glass: [number, number, number];
  pane: number; // its seed (paneLife.ts)
}

/** A lit pane's seed, from where it is on its house (the house's random draws are left as they were). */
const seedOf = (x: number, y: number, z: number, w: number, d: number): number => {
  const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719 + w * 4.1 + d * 7.3) * 43758.5453;
  return s - Math.floor(s);
};

/** A lit pane, carrying its seed to every vertex. */
function paneBox(w: number, h: number, d: number, x: number, y: number, z: number, seed: number, c = LIT): THREE.BufferGeometry {
  const g = box(w, h, d, x, y, z, c);
  g.setAttribute('aPane', new THREE.Float32BufferAttribute(new Array(g.getAttribute('position').count).fill(seed), 1));
  g.setAttribute('aPaneUv', g.getAttribute('uv').clone()); // where on the glass (0..1), for whoever passes behind it (paneLife.ts; round 35)
  return g;
}

// Round 19: the glass stood 1.5 cm before a slab of frame and 2 cm behind its mullions, and the PS1's
// snapping moves a face's depth by more than that on a wall seen aslant: windows flickered, lit and
// dark, as the view turned. 2026-12-12: a window is set into the wall, which is cut for it (wallOpenings.ts):
// its glass stands a hand within the wall's face, its sash's bars 7 cm before it, and nothing lies behind
// it but the dark back of its opening, 13 cm on.
const SHUT_CLEAR = { x: 3, y: 3.4 } as const; // metres of a shut-in's front, either side of the door and up it, that the town's wear leaves alone: their window and their lantern are there
const GLASS = 0.04; // where a lit window's glow sits and its light is cut off, out from the wall's face (as before the glass was set back)

/** A window set in its wall (2026-12-12: houseDetail.ts): its sash and bars within the opening, its lintel and sill, and shutters if it has them; (x, y, z) on the wall's face, `turn` a quarter turn for a side wall. */
function frame(x: number, y: number, z: number, out: number, turn: boolean, shutters: boolean, style: HouseStyle, stone: Rgb): THREE.BufferGeometry[] {
  const at = (w: number, h: number, d: number, dx: number, dy: number, dz: number, c: Rgb): THREE.BufferGeometry =>
    turn ? box(d, h, w, x + dz * out, y + dy, z + dx, c) : box(w, h, d, x + dx, y + dy, z + dz * out, c);
  const parts = casing(at, style, TRIM, stone);
  if (shutters) for (const s of [-1, 1]) parts.push(at(0.42, 1.25, 0.04, s * 0.82, 0, 0.03, DOOR)); // (beside the casing boards, on the wall)
  return parts;
}

/** A wall's windows: their sashes and dressings, their dark panes, their lit ones, and the openings the wall is cut with for them. */
interface Windows {
  frames: THREE.BufferGeometry[];
  panes: THREE.BufferGeometry[];
  glows: Lit[];
  dark: [number, number][]; // of the front's upper row, the middles of those that are dark and that nobody has planked over: one of them may be lit later (laidLights.ts)
  cuts: Opening[];
  taken: Taken[]; // the stretches of wall they keep, for what is laid between them
}

/** How a wall's windows are hung (2026-12-28): a house's front by its plan (world/houseFront.ts), a wing's or a back's by their columns alone. */
interface Hang {
  floors: readonly number[]; // the rows, as shares of the wall's height
  front?: Front; // the front's windows, about its door
  skipSide?: number; // a side with no windows
  covered?: (side: -1 | 1, foot: number) => boolean; // whether something is built against that side over a window whose sill is so high
  boarded?: number;
  shut?: Shut; // whoever has shut themselves up behind it (shutInFront.ts)
}

function windows(w: number, d: number, top: number, rng: Rng, lit: number, shutters: boolean, style: HouseStyle, stone: Rgb, { floors, front, skipSide = 0, covered, boarded = 0, shut }: Hang): Windows {
  const frames: THREE.BufferGeometry[] = [];
  const panes: THREE.BufferGeometry[] = [];
  const glows: Lit[] = [];
  const dark: [number, number][] = [];
  const cuts: Opening[] = [];
  const taken: Taken[] = [];
  const reach = shutters ? WINDOW_REACH.shuttered : WINDOW_REACH.plain;
  const keep = (face: Taken['face'], at: number, y: number): number => taken.push({ face, at, half: reach, y0: y - WINDOW_REACH.down, y1: y + WINDOW_REACH.up });
  const columns = windowColumns(w);
  const [deep, set] = [recessOf(style), glassDepth(style)]; // how deep the wall is cut, and where in the cut the glass stands
  for (const f of floors) {
    const wallY = 0.4 + top * f;
    const planked = shut ? (f === floors[0] ? 1 : 0.6) : boarded; // (2026-12-27: whoever is shut in has planked over their ground floor)
    for (const side of [-1, 1]) {
      const doored = !!front && side > 0;
      const low = doored && f === floors[0];
      const row = doored ? (low ? front.low : front.high) : columns;
      const rowY = shut && low ? shut.front.window.y : wallY; // (their front row stands where a person does: world/shutInHouse.ts)
      const draws = columns.filter((x) => !low || Math.abs(x) >= 1.1).map(() => rng()); // one draw a column: a lit window glows in the lamplight's colour (as many as before the front was planned about its door, so the house's other draws are left as they were)
      for (const [k, x] of row.entries()) {
        const theirs = !!shut && low && x === shut.front.window.x; // the one window of theirs that is lit
        const y = rowY;
        const z = side * (d + GLASS);
        const gz = side * (d + set); // the glass itself, within the wall
        frames.push(...frame(x, y, side * d, side, false, shutters && !(shut && low), style, stone));
        cuts.push({ face: side > 0 ? '+z' : '-z', at: x, y, ...WINDOW_OPENING, deep });
        keep(side > 0 ? '+z' : '-z', x, y);
        const seed = theirs ? shut.seed : seedOf(x, y, z, w, d);
        const on = shut ? theirs : (draws[k] ?? seed) < lit;
        if (on) glows.push({ geo: paneBox(0.7, 1.05, 0.06, x, y, gz, seed, theirs ? shut.dim : LIT), at: [x, y, side * (d + GLASS + 0.52)], glass: [x, y, z], pane: seed });
        else {
          panes.push(box(0.7, 1.05, 0.06, x, y, gz, PANE));
          if (planked && seed < planked) frames.push(...boards(x, y, side * d, side, false, scaleRgb(DOOR, 1.3))); // round 111: planked over (by where it is, so the house's draws are left as they were)
          else if (doored && f === floors[floors.length - 1]) dark.push([x, y]);
        }
      }
      if (side === skipSide) continue; // the side a turret stands in, or a wing's that joins the house
      const on = rng() < lit && !shut;
      const y = wallY;
      if (covered?.(side as -1 | 1, y - WINDOW_REACH.down)) continue; // (2026-12-28: a wing is built against it, and its gable ran up through the window)
      const x = side * (w + GLASS);
      const gx = side * (w + set);
      frames.push(...frame(side * w, y, 0, side, true, shutters, style, stone));
      cuts.push({ face: side > 0 ? '+x' : '-x', at: 0, y, ...WINDOW_OPENING, deep });
      keep(side > 0 ? '+x' : '-x', 0, y);
      const seed = seedOf(x, y, 0, w, d);
      if (on) glows.push({ geo: paneBox(0.06, 1.05, 0.7, gx, y, 0, seed), at: [side * (w + GLASS + 0.52), y, 0], glass: [x, y, 0], pane: seed });
      else {
        panes.push(box(0.06, 1.05, 0.7, gx, y, 0, PANE));
        if (planked && seed < planked) frames.push(...boards(side * w, y, 0, side, true, scaleRgb(DOOR, 1.3)));
      }
    }
  }
  if (front) cuts.push({ face: '+z', at: 0, y: 0.4 + DOOR_OPENING.h / 2, ...DOOR_OPENING, deep: deep + DOOR_DEEPER });
  return { frames, panes, glows, dark, cuts, taken };
}

/** A lower wing built onto a side of the house (round 35): its walls, its roof and gables, and its windows, all in the house's own frame. Its size is houseAddons' (round 110: the collider's). */
function wing(part: NonNullable<HouseAddons['wing']>, tone: Rgb, rng: Rng, look: HouseLook, inner: number, stone: Rgb, style: HouseStyle, shut: boolean): { walls: THREE.BufferGeometry; footing: THREE.BufferGeometry; roof: THREE.BufferGeometry; gables: THREE.BufferGeometry; win: Windows } {
  const { side, ww, wwd, hw, at, z0 } = part; // (at: its middle, along x, sunk a little into the wall it joins; z0: flush with the back, so its front stands behind the house's)
  const topw = 0.4 + hw;
  const out = Math.abs(at) + ww + 0.2; // round 116: a footing of its own from the house's (`inner`, its half breadth) out past its walls, as the house's is, so the wing no longer stands 25 cm over the ground
  const footing = worldUv(box(out - inner, 0.7, wwd * 2 + 0.4, (side * (out + inner)) / 2, 0.05, z0, stone), ORIGIN);
  const r = roof(wingProfile(part), ww, 0.3, topw, wwd);
  r.roof.translate(at, 0, z0);
  r.gables.translate(at, 0, z0);
  tileUv(r.gables, 1, 1);
  const win = windows(ww, wwd, hw, rng, shut ? 0 : look.lit, false, style, stone, { floors: wingFloors(hw), skipSide: -side, boarded: shut ? 0.8 : look.boarded });
  const walls = piercedBox(ww, wwd, 0.4, hw, at, z0, win.cuts, tone); // (2026-12-12: cut for its windows)
  for (const g of [...win.frames, ...win.panes, ...win.glows.map((l) => l.geo)]) g.translate(at, 0, z0);
  return { walls, footing, roof: r.roof, gables: tint(r.gables, tone), win: { ...win, glows: win.glows.map((l) => ({ ...l, at: [l.at[0] + at, l.at[1], l.at[2] + z0], glass: [l.glass[0] + at, l.glass[1], l.glass[2] + z0] })) } };
}

/** A house's pieces, in its realm's look (round 111: data/houseLooks.ts; with no region, round 35's). */
export function housePieces(p: Prop, c: Rgb, region?: string): SolidPiece[] {
  const shape = houseShape(p, c, region); // its size, roof and what stands on it, planned (2026-11-29: houseShape.ts)
  const { rng, extra, look, style, h, wx, wd, top, wallTint, flat, rh, over, profile, ridge, roofTint, stacks, stackC, addons, turretSide, crown } = shape;
  const wallMat: PropMat = style === 'clapboard' ? 'clapboard' : style === 'brick' ? 'brick' : style === 'stone' ? 'stone' : 'wood';
  const footing = worldUv(box(wx * 2 + 0.4, 0.7, wd * 2 + 0.4, 0, 0.05, 0, scaleRgb(c, 0.7)), ORIGIN); // (2026-12-12: by where each face is; its top was drawn with 0.7 m of stone over the house's whole depth)
  const { roof: roofGeo, gables } = roof(profile, wx, flat ? 0 : over, top, wd);

  const chimneys: THREE.BufferGeometry[] = [];
  const smoke = stacks.map((s): [number, number, number] => [stackSpot(s, wx, wd).x, top + rh + 1.3, stackSpot(s, wx, wd).z]); // the top of each stack
  for (const s of stacks) {
    const { x, z } = stackSpot(s, wx, wd);
    chimneys.push(tileUv(box(0.8, rh + 1.6, 0.8, x, top + (rh + 1.6) / 2 - 0.3, z, stackC), 0.8, rh + 1.6), box(1.08, 0.2, 1.08, x, top + rh + 1.35, z, scaleRgb(stackC, 0.8))); // and its cap, standing a hand and more out of it
    if (style !== 'hovel') chimneys.push(...chimneyPots(x, top + rh + 1.45, z, [0.62, 0.36, 0.28])); // 2026-12-12: and its pots
  }

  const adds: Extra[] = [];
  if (turretSide) adds.push(turret(turretSpot(turretSide, wx, wd), profile, wallTint, roofTint, TRIM, PANE));
  if (shape.dormers.length) adds.push(dormers(shape.dormers, wallTint, TRIM, PANE)); // round 117
  if (crown === 'walk') adds.push(widowWalk(ridge[1], ridge[0], ridgeDrop(profile, 0.6), TRIM));
  else if (crown === 'cupola') adds.push(cupola(ridge[1], ridge[0], ridgeDrop(profile, 0.65), wallTint, roofTint, TRIM, PANE));
  const front = p.civic === 'portico' ? portico(p, wd, top, profile, TRIM, c) : undefined;
  if (front) adds.push(front);
  if (p.civic === 'stack') { // a mill's stack, standing well over its ridge
    const st = stack(wx, wd, ridge[1], stackC);
    chimneys.push(...st.geo);
    smoke.push(st.top);
  }
  const add = adds.reduce((a, b) => ({ wall: [...a.wall, ...b.wall], roof: [...a.roof, ...b.roof], trim: [...a.trim, ...b.trim] }), noExtra());

  const dressed: Rgb = scaleRgb(c, 1.12); // the pale dressed stone of its lintels, sills, quoins and courses
  const shut = shutOf(p); // 2026-12-27: somebody has shut themselves up in it (shutInFront.ts)
  const bay = addons.bay;
  const plan = { masonry: style === 'brick' || style === 'stone', porch: addons.porch, bay: bay?.x ?? null }; // 2026-12-28: the front's windows about its door, its porch and its bay
  const shutters = style === 'clapboard' && rng() < look.shutters && (shut ? shuttersClear(wx, shut.front.rows.high, plan) : shuttersFit(wx, plan));
  const { frames, panes, glows, dark, cuts, taken } = windows(wx, wd, h, rng, look.lit, shutters, style, dressed, {
    floors: floorsOf(h),
    front: shut ? shut.front.rows : planFront(wx, { ...plan, shutters }),
    skipSide: turretSide,
    covered: (side, foot) => wingCovers(shape, side, shutters ? WINDOW_REACH.shuttered : WINDOW_REACH.plain, foot),
    boarded: look.boarded,
    shut,
  });
  if (bay) taken.push({ face: '+z', at: bay.x, half: 1.05, y0: bay.by - 0.75, y1: bay.by + 1.1 });
  if (addons.porch) taken.push({ face: '+z', at: 0, half: 1.3, y0: 0, y1: 3.2 });
  const walls = piercedBox(wx, wd, 0.4, h, 0, 0, cuts, wallTint); // 2026-12-12: the wall cut for its windows and its doorway (wallOpenings.ts); its outline is the box its collider is
  const doorC = pick(rng, look.doors);
  const hooded = !addons.porch && style !== 'hovel' && extra() < look.hood;
  const leaf = shut ? shut.leaf : leafSpec(look, style, doorC, p.seed);
  const cased = doorCase(wd, style, leaf, TRIM, dressed, !hooded); // 2026-12-12: the leaf set back in a deep case (houseDetail.ts); 2026-12-31: joined as a door is (houseDoor.ts)
  const door: THREE.BufferGeometry[] = [];
  if (style === 'clapboard') door.push(...cornerBoards(wx, wd, h, addons.wing?.side ?? 0, TRIM)); // round 117
  if (hooded) cased.door.push(...doorHood(wd, extra() < look.pediment, TRIM).map((g, i) => joined(g, 40 + i, false, leaf.peeled, leaf.seed)));
  const step = box(1.8, 0.25, 1.1, 0, 0.125, wd + 0.35, scaleRgb(c, 0.75)); // its back face inside the footing, not within a hand of its front (round 35: the audit); its top 15 cm under the footing's, not 10 (round 110: the ray audit's fight on seeds 1 and 3)
  const stones = [footing, tileUv(step, 1, 1), ...(front?.floor ?? [])];
  if (p.tread) stones.push(tileUv(box(STEP.w + 2 * TREAD.out, 0.26, STEP.d + TREAD.out, 0, TREAD.h - 0.13, wd + STEP.z + TREAD.out / 2, scaleRgb(c, 0.7)), 1, 1)); // 2026-12-28: and a lower one about it, where the land falls away before a lit door
  if (addons.porch) { // round 116: each post on a stone pad set in the ground (they stood on the air 25 cm over it)
    const timbers = [box(2.6, 0.12, 1.6, 0, 0.4 + 2.7, wd + 0.8, DOOR)]; // 2026-12-31: of the wood its door is of (they were cut from the planks, whose nails and joints lay over a post in squares), each post on a base and under a capital
    for (const s of [-1, 1]) {
      const [x, z] = [s * 1.15, wd + 1.5];
      timbers.push(box(0.14, 2.85, 0.14, x, 0.25 + 1.425, z, TRIM), box(0.19, 0.34, 0.19, x, 0.25 + 0.17, z, scaleRgb(TRIM, 0.92)));
      timbers.push(box(0.17, 0.03, 0.17, x, 2.885, z, scaleRgb(TRIM, 0.9)), box(0.21, 0.09, 0.21, x, 3.005, z, scaleRgb(TRIM, 1.06)));
      stones.push(tileUv(box(0.32, 0.3, 0.32, x, 0.1, z, scaleRgb(c, 0.75)), 1, 1));
    }
    cased.door.push(...timbers.map((g, i) => joined(g, 60 + i, false, leaf.peeled, leaf.seed)));
  }

  const body = [walls, ...add.wall];
  if (!flat) { // a soffit under each eave, from the wall out to the roof's edge: a roof that rises steeply over its overhang stood well above the wall's top and left a slit between them, open to the sky (found by the view audit on seeds it had not been run on)
    for (const side of [-1, 1]) body.push(tileUv(box((wx + over) * 2, 0.04, over + 0.2, 0, top - 0.22, side * (wd + (over - 0.2) / 2), wallTint), 2, 1));
  }
  const worn = wear(createRng(p.seed * 29 + 11), wx, wd, h, style, look.boarded, wallTint, addons.wing?.side ?? turretSide, taken, shut && SHUT_CLEAR); // 2026-12-12: houseDetail.ts, from a stream of its own
  const dress = [...worn.dressing, ...cased.stone]; // (2026-12-12: and the doorway's threshold, which lies 6 cm over the footing through the wall's depth now: two faces of one stone that near fight as the view turns)
  // masonry a few centimetres proud of the wall: drawn nearer than it, as the trim is
  door.push(...worn.trim);
  const bands = courses(wx, wd, h, floorsOf(h), style, !flat, TRIM, dressed);
  door.push(...bands.trim);
  dress.push(...bands.dressing);
  if (style === 'brick' || style === 'stone') dress.push(...quoins(wx, wd, h, addons.wing?.side ?? 0, dressed));
  const roofs = [roofGeo, ...add.roof.map((g) => (g.deleteAttribute('color'), g))]; // tinted with the roof below
  const gabs = [tint(tileUv(gables, 1, 1), wallTint)];
  const extras: THREE.BufferGeometry[] = [...frames, ...panes, ...door, ...add.trim];
  const glowing = [...glows];
  const theirs = shut && shutInFront(shut, wd, style);
  if (theirs) extras.push(...theirs.trim);
  if (addons.wing) { // a wing built on, lower, with its own roof (round 110: the collider's; a turret stands on the other side)
    const wg = wing(addons.wing, wallTint, addons.rng, look, wx + 0.2, scaleRgb(c, 0.7), style, !!shut);
    body.push(wg.walls);
    stones.push(wg.footing);
    roofs.push(wg.roof);
    gabs.push(wg.gables);
    extras.push(...wg.win.frames, ...wg.win.panes);
    glowing.push(...wg.win.glows);
  }
  if (addons.bay) { // a bay window on the front, standing out of the wall: its box is one the colliders hold
    const { x: bx, by } = addons.bay;
    body.push(tileUv(box(1.9, 1.7, 0.7, bx, by + 0.15, wd + 0.3, wallTint), 1.9, 1.7));
    extras.push(box(2.1, 0.1, 0.9, bx, by + 1.05, wd + 0.35, TRIM), box(2.1, 0.1, 0.9, bx, by - 0.7, wd + 0.35, TRIM)); // its roof and sill
    const seed = seedOf(bx, by, wd, wx, wd);
    if (rng() < look.lit + 0.05) glowing.push({ geo: paneBox(1.3, 1.0, 0.06, bx, by + 0.15, wd + 0.67, seed), at: [bx, by + 0.15, wd + 1.19], glass: [bx, by + 0.15, wd + 0.67], pane: seed });
    else extras.push(box(1.3, 1.0, 0.06, bx, by + 0.15, wd + 0.67, PANE));
    extras.push(box(1.3, 0.05, 0.05, bx, by + 0.15, wd + 0.745, TRIM)); // the bars of its sash, before its glass as every other window's are (2026-12-28: dark, or lit and put out for the night, it was a black hole in the wall)
    for (const dx of [-0.325, 0, 0.325]) extras.push(box(0.05, 1.0, 0.05, bx + dx, by + 0.15, wd + 0.755, TRIM));
  }
  if (!flat) for (const side of [-1, 1] as const) { // a small window in each gable, up under the ridge
    if (side === turretSide) continue; // behind the turret
    const y = gableWindowY(shape, side);
    if (y === null) { // no room for it under the roof, or over a wing's (2026-11-29: a hovel's poked through its sagging ridge, and a wing's roof buried half of one); its draw is kept
      rng();
      continue;
    }
    for (const k of [-1, 1]) extras.push(box(0.12, 0.1, 0.76, side * (wx + 0.05), y + k * 0.33, 0, TRIM), box(0.12, 0.56, 0.1, side * (wx + 0.05), y, k * 0.33, TRIM)); // its frame: four bars about the glass, none over it (the depth fight audit)
    const seed = seedOf(side * wx, y, 0, wx, wd);
    const gx = side * (wx + GLASS + 0.04);
    if (rng() < look.lit && !shut) glowing.push({ geo: paneBox(0.06, 0.56, 0.56, gx, y, 0, seed), at: [gx + side * 0.52, y, 0], glass: [gx, y, 0], pane: seed });
    else extras.push(box(0.06, 0.56, 0.56, gx, y, 0, PANE));
  }
  const pieces: SolidPiece[] = [
    { mat: wallMat, geo: mergeGeometries([...body, ...gabs]), dark },
    { mat: 'stone', geo: mergeGeometries(stones) },
    { mat: flat ? 'stone' : 'shingle', geo: tint(mergeGeometries(roofs), roofTint) },
    { mat: 'trim', geo: tileUv(mergeGeometries(extras), 1, 1) }, // relief on the walls, drawn nearer than they are (round 21)
  ];
  pieces.push({ mat: 'door', geo: mergeGeometries(cased.door) }, { mat: 'metal', geo: mergeGeometries(cased.metal) });
  if (dress.length) pieces.push({ mat: 'dressing', geo: mergeGeometries(dress) });
  if (chimneys.length) pieces.push({ mat: 'brick', geo: mergeGeometries(chimneys), smoke });
  for (const g of glowing) pieces.push({ mat: 'pane', geo: g.geo, light: 'window', at: g.at, glass: g.glass, pane: g.pane });
  if (theirs) pieces.push(...theirs.pieces);
  return pieces;
}
