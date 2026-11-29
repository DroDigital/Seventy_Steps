/**
 * Houses (spec §2, low-poly): a stone footing, walls in the town's material (clapboard, brick, weathered
 * planks or stone), a roof (Arkham's gambrels, steep gables of brick, the sagging low roofs of hill
 * hovels, the flat parapets of older stone towns), chimneys, framed windows with mullions and sills
 * and, on clapboard, shutters (a few faintly lit), a door with its step, and on some a porch. In the
 * house's own frame: front toward +z, feet at y = 0.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createRng, type Rng } from '../core/rng';
import { houseAddons, type HouseAddons } from '../world/houseAddons';
import type { Prop } from '../world/props';
import { box, tileUv, tint } from './meshKit';
import { BASE, mixRgb, scaleRgb, type Rgb } from './palette';
import type { PropMat, SolidPiece } from './propShapes';
import { houseLookOf, type HouseLook } from '../data/houseLooks';
import { boards, cornerBoards, cupola, doorHood, dormers, noExtra, turret, widowWalk, type Extra } from './houseExtras';
import { roof } from './houseRoof';
import { portico, stack } from './civicForms';

const TRIM: Rgb = scaleRgb(BASE.bone, 1.1);
const PANE: Rgb = scaleRgb(BASE.charcoal, 0.5);
const LIT: Rgb = scaleRgb(mixRgb(BASE.bone, [1, 0.78, 0.45], 0.6), 0.85);
const DOOR: Rgb = scaleRgb(mixRgb(BASE.rust, BASE.charcoal, 0.5), 1.4);

// Round 35 (every house was the same house in a grey): what a town's houses are painted, built of and roofed with, each house taking its own; round 111: by the realm (data/houseLooks.ts).
const pick = <T,>(rng: Rng, list: readonly T[]): T => list[Math.floor(rng() * list.length)];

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
function paneBox(w: number, h: number, d: number, x: number, y: number, z: number, seed: number): THREE.BufferGeometry {
  const g = box(w, h, d, x, y, z, LIT);
  g.setAttribute('aPane', new THREE.Float32BufferAttribute(new Array(g.getAttribute('position').count).fill(seed), 1));
  g.setAttribute('aPaneUv', g.getAttribute('uv').clone()); // where on the glass (0..1), for whoever passes behind it (paneLife.ts; round 35)
  return g;
}

// Round 19: the glass stood 1.5 cm before a slab of frame and 2 cm behind its mullions, and the PS1's
// snapping moves a face's depth by more than that on a wall seen aslant: windows flickered, lit and
// dark, as the view turned. Now nothing lies behind the glass but the wall, 7 cm back, and the frame
// stands about it, its mullions 7 cm before it.
const GLASS = 0.04; // the glass's middle, out from the wall's face (0.06 thick)

/** A window's frame about its glass, its cross of mullions and its sill, and shutters if it has them; (x, y, z) on the wall's face, `turn` a quarter turn for a side wall. */
function frame(x: number, y: number, z: number, out: number, turn: boolean, shutters: boolean): THREE.BufferGeometry[] {
  const at = (w: number, h: number, d: number, dx: number, dy: number, dz: number, c: Rgb): THREE.BufferGeometry =>
    turn ? box(d, h, w, x + dz * out, y + dy, z + dx, c) : box(w, h, d, x + dx, y + dy, z + dz * out, c);
  const parts = [
    ...[-1, 1].map((s) => at(0.95, 0.125, 0.12, 0, s * 0.5875, 0.065, TRIM)), // head and foot
    ...[-1, 1].map((s) => at(0.125, 1.05, 0.12, s * 0.4125, 0, 0.065, TRIM)), // the jambs
    at(0.05, 1.05, 0.1, 0, 0, 0.09, TRIM),
    at(0.7, 0.05, 0.1, 0, 0.08, 0.09, TRIM),
    at(1.1, 0.08, 0.18, 0, -0.68, 0.1, TRIM),
  ];
  if (shutters) for (const s of [-1, 1]) parts.push(at(0.42, 1.25, 0.04, s * 0.72, 0, 0.05, DOOR));
  return parts;
}

function windows(w: number, d: number, top: number, rng: Rng, lit: number, shutters: boolean, door = true, skipSide = 0, boarded = 0): { frames: THREE.BufferGeometry[]; panes: THREE.BufferGeometry[]; glows: Lit[] } {
  const frames: THREE.BufferGeometry[] = [];
  const panes: THREE.BufferGeometry[] = [];
  const glows: Lit[] = [];
  const floors = top > 9.2 ? [0.2, 0.47, 0.74] : top > 4.6 ? [0.35, 0.72] : [0.42]; // (three storeys of windows on an inn: 2026-11-28; no house stood so tall before)
  for (const f of floors) {
    const y = 0.4 + top * f;
    for (const side of [-1, 1]) {
      for (let x = -w + 1.3; x <= w - 1.2; x += 2.3) {
        if (door && side > 0 && f === floors[0] && Math.abs(x) < 1.1) continue; // the door
        const z = side * (d + GLASS);
        frames.push(...frame(x, y, side * d, side, false, shutters));
        const on = rng() < lit; // one draw: a lit window glows in the lamplight's colour
        const seed = seedOf(x, y, z, w, d);
        if (on) glows.push({ geo: paneBox(0.7, 1.05, 0.06, x, y, z, seed), at: [x, y, side * (d + GLASS + 0.52)], glass: [x, y, z], pane: seed });
        else {
          panes.push(box(0.7, 1.05, 0.06, x, y, z, PANE));
          if (boarded && seed < boarded) frames.push(...boards(x, y, side * d, side, false, scaleRgb(DOOR, 1.3))); // round 111: planked over (by where it is, so the house's draws are left as they were)
        }
      }
      if (side === skipSide) continue; // the side a wing joins
      const x = side * (w + GLASS);
      frames.push(...frame(side * w, y, 0, side, true, shutters));
      const on = rng() < lit;
      const seed = seedOf(x, y, 0, w, d);
      if (on) glows.push({ geo: paneBox(0.06, 1.05, 0.7, x, y, 0, seed), at: [side * (w + GLASS + 0.52), y, 0], glass: [x, y, 0], pane: seed });
      else {
        panes.push(box(0.06, 1.05, 0.7, x, y, 0, PANE));
        if (boarded && seed < boarded) frames.push(...boards(side * w, y, 0, side, true, scaleRgb(DOOR, 1.3)));
      }
    }
  }
  return { frames, panes, glows };
}

/** A lower wing built onto a side of the house (round 35): its walls, its roof and gables, and its windows, all in the house's own frame. Its size is houseAddons' (round 110: the collider's). */
function wing(part: NonNullable<HouseAddons['wing']>, tone: Rgb, rng: Rng, look: HouseLook, inner: number, stone: Rgb): { walls: THREE.BufferGeometry; footing: THREE.BufferGeometry; roof: THREE.BufferGeometry; gables: THREE.BufferGeometry; win: ReturnType<typeof windows> } {
  const { side, ww, wwd, hw, at, z0 } = part; // (at: its middle, along x, sunk a little into the wall it joins; z0: flush with the back, so its front stands behind the house's)
  const topw = 0.4 + hw;
  const rh = wwd * 0.9;
  const walls = tileUv(box(ww * 2, hw, wwd * 2, at, 0.4 + hw / 2, z0, tone), ww * 2, hw);
  const out = Math.abs(at) + ww + 0.2; // round 116: a footing of its own from the house's (`inner`, its half breadth) out past its walls, as the house's is, so the wing no longer stands 25 cm over the ground
  const footing = tileUv(box(out - inner, 0.7, wwd * 2 + 0.4, (side * (out + inner)) / 2, 0.05, z0, stone), out - inner, 0.7);
  const r = roof([[-wwd - 0.3, topw - 0.2], [0, topw + rh], [wwd + 0.3, topw - 0.2]], ww, 0.3, topw, wwd);
  r.roof.translate(at, 0, z0);
  r.gables.translate(at, 0, z0);
  tileUv(r.gables, 1, 1);
  const win = windows(ww, wwd, hw, rng, look.lit, false, false, -side, look.boarded);
  for (const g of [...win.frames, ...win.panes, ...win.glows.map((l) => l.geo)]) g.translate(at, 0, z0);
  return { walls, footing, roof: r.roof, gables: tint(r.gables, tone), win: { ...win, glows: win.glows.map((l) => ({ ...l, at: [l.at[0] + at, l.at[1], l.at[2] + z0], glass: [l.glass[0] + at, l.glass[1], l.glass[2] + z0] })) } };
}

/** A house's pieces, in its realm's look (round 111: data/houseLooks.ts; with no region, round 35's). */
export function housePieces(p: Prop, c: Rgb, region?: string): SolidPiece[] {
  const rng = createRng(p.seed);
  const look = houseLookOf(region);
  const extra = createRng(p.seed * 13 + 5); // what a realm adds draws from its own stream, so a house without it is as it was
  const style = p.style ?? 'clapboard';
  const { w, d } = p;
  const h = style === 'hovel' ? Math.min(p.h, 3.4) : style === 'brick' ? p.h + 1.5 : p.h;
  const [wx, wd] = style === 'hovel' ? [w * 0.75, d * 0.75] : [w, d];
  const top = 0.4 + h; // the eaves
  const tone0 = scaleRgb(mixRgb(BASE.bone, BASE.seaGrey, 0.25 + 0.35 * rng()), 1.25);
  const tone = style === 'clapboard' || style === 'hovel' ? scaleRgb(mixRgb(pick(rng, look.paints), tone0, 0.35), 1.2) : tone0; // each house its own paint (round 35)
  const wallMat: PropMat = style === 'clapboard' ? 'clapboard' : style === 'brick' ? 'brick' : style === 'stone' ? 'stone' : 'wood';
  const wallTint = style === 'brick' ? scaleRgb(pick(rng, look.bricks), 1.25) : style === 'stone' ? scaleRgb(c, 0.95 + 0.12 * (rng() - 0.5)) : tone;
  const walls = tileUv(box(wx * 2, h, wd * 2, 0, 0.4 + h / 2, 0, wallTint), wx * 2, h);
  const footing = tileUv(box(wx * 2 + 0.4, 0.7, wd * 2 + 0.4, 0, 0.05, 0, scaleRgb(c, 0.7)), wx * 2, 0.7);

  const flat = style === 'stone' && !look.steep; // round 111: Ulthar's stone houses have steep slate roofs
  const pitch = (style === 'stone' ? 1.25 : 0.78) + 0.45 * rng(); // steep and shallow roofs
  const rh = (style === 'brick' ? wd * 1.15 : style === 'hovel' ? wd * 0.6 : wd * 0.95) * pitch;
  const over = style === 'stone' ? 0.2 : 0.25 + 0.2 * rng();
  const form = rng();
  const profile: [number, number][] =
    flat
      ? [[-wd - 0.05, top], [-wd + 0.01, top + 0.6], [wd - 0.01, top + 0.6], [wd + 0.05, top]]
      : style === 'clapboard' && form < look.gambrel
        ? [[-wd - over, top - 0.2], [-wd * 0.62, top + rh * 0.78], [0, top + rh], [wd * 0.62, top + rh * 0.78], [wd + over, top - 0.2]] // a gambrel
        : style !== 'hovel' && style !== 'stone' && form > 1 - look.saltbox
          ? [[-wd - over, top - 0.2], [-wd * 0.25, top + rh], [wd + over, top - 0.2]] // a saltbox: the ridge off the middle, one slope long and shallow
          : [[-wd - over, top - 0.2], [0, top + rh], [wd + over, top - 0.2]];
  const ridge = profile.reduce((a, q) => (q[1] > a[1] ? q : a));
  const sag = flat ? 0 : (style === 'hovel' ? 0.25 : 0) + look.sag;
  if (sag) ridge[1] -= sag;
  const { roof: roofGeo, gables } = roof(profile, wx, flat ? 0 : over, top, wd);
  const roofTint = flat ? scaleRgb(c, 0.8) : scaleRgb(pick(rng, look.roofs), 1.15);

  const chimneys: THREE.BufferGeometry[] = [];
  const drawn = style === 'brick' ? [-1, 1] : flat ? [] : rng() < 0.2 ? [] : [rng() < 0.5 ? -1 : 1];
  const stacks = p.civic === 'nave' || p.civic === 'stack' ? [] : drawn; // (a church's nave and a mill's shed have no hearth's chimney: 2026-11-28)
  const smoke = stacks.map((s): [number, number, number] => [s * wx * 0.7, top + rh + 1.3, -wd * 0.2]); // the top of each stack
  const stackC = scaleRgb(pick(extra, look.bricks), 1.05); // round 117: a chimney is the town's brick, not all one pale stone
  for (const s of stacks) chimneys.push(tileUv(box(0.8, rh + 1.6, 0.8, s * wx * 0.7, top + (rh + 1.6) / 2 - 0.3, -wd * 0.2, stackC), 0.8, rh + 1.6), box(1.08, 0.2, 1.08, s * wx * 0.7, top + rh + 1.35, -wd * 0.2, scaleRgb(stackC, 0.8))); // and its cap, standing a hand and more out of it

  // Round 111: what the realm adds, from its own draws: a turret at a gable end, a widow's walk or a cupola on the ridge. A turret stands on the
  // side its house's wing is not on (round 110's wing is walled, so the two must not meet); the side is drawn either way, as it was.
  const addons = houseAddons(p); // its wing, bay and porch, from their own stream: the very parts the colliders hold (round 110)
  const turreted = style !== 'hovel' && !flat && extra() < look.turret;
  const sideDraw: 1 | -1 | 0 = turreted ? (extra() < 0.5 ? -1 : 1) : 0;
  const turretSide: 0 | 1 | -1 = turreted ? (addons.wing ? (-addons.wing.side as 1 | -1) : sideDraw) : 0;
  const onRidge = style === 'hovel' || flat ? 0 : extra();
  const adds: Extra[] = [];
  if (turretSide) adds.push(turret(turretSide, wx, wd, profile, wallTint, roofTint, TRIM, PANE));
  if (!flat && style !== 'hovel' && extra() < look.dormer) adds.push(dormers(profile, wx, wd, extra, wallTint, TRIM, PANE)); // round 117
  const crown = flat ? undefined : p.civic === 'walk' || p.civic === 'cupola' ? p.civic : undefined; // a town's named building wears what its tale says (2026-11-28)
  if (crown === 'walk' || (!crown && onRidge && onRidge < look.walk)) adds.push(widowWalk(ridge[1], ridge[0], TRIM));
  else if (crown === 'cupola' || (!crown && onRidge && onRidge < look.walk + look.cupola)) adds.push(cupola(ridge[1], ridge[0], wallTint, roofTint, TRIM, PANE));
  const front = p.civic === 'portico' ? portico(p, wd, top, TRIM, c) : undefined;
  if (front) adds.push(front);
  if (p.civic === 'stack') { // a mill's stack, standing well over its ridge
    const st = stack(wx, wd, ridge[1], stackC);
    chimneys.push(...st.geo);
    smoke.push(st.top);
  }
  const add = adds.reduce((a, b) => ({ wall: [...a.wall, ...b.wall], roof: [...a.roof, ...b.roof], trim: [...a.trim, ...b.trim] }), noExtra());

  const { frames, panes, glows } = windows(wx, wd, h, rng, look.lit, style === 'clapboard' && rng() < look.shutters, true, turretSide, look.boarded);
  const doorC = pick(rng, look.doors);
  const door = [box(1.1, 2.1, 0.1, 0, 0.4 + 1.05, wd + 0.05, doorC), box(1.3, 0.12, 0.12, 0, 0.4 + 2.15, wd + 0.06, TRIM)];
  if (style === 'clapboard') door.push(...cornerBoards(wx, wd, h, addons.wing?.side ?? 0, TRIM)); // round 117
  if (!addons.porch && style !== 'hovel' && extra() < look.hood) door.push(...doorHood(wd, extra() < look.pediment, TRIM));
  const step = box(1.8, 0.25, 1.1, 0, 0.125, wd + 0.35, scaleRgb(c, 0.75)); // its back face inside the footing, not within a hand of its front (round 35: the audit); its top 15 cm under the footing's, not 10 (round 110: the ray audit's fight on seeds 1 and 3)
  const stones = [footing, tileUv(step, 1, 1), ...(front?.floor ?? [])];
  if (addons.porch) { // round 116: each post on a stone pad set in the ground (they stood on the air 25 cm over it)
    door.push(box(2.6, 0.12, 1.6, 0, 0.4 + 2.7, wd + 0.8, DOOR));
    for (const s of [-1, 1]) door.push(box(0.14, 2.85, 0.14, s * 1.15, 0.25 + 1.425, wd + 1.5, TRIM)), stones.push(tileUv(box(0.32, 0.3, 0.32, s * 1.15, 0.1, wd + 1.5, scaleRgb(c, 0.75)), 1, 1));
  }

  const body = [walls, ...add.wall];
  if (!flat) { // a soffit under each eave, from the wall out to the roof's edge: a roof that rises steeply over its overhang stood well above the wall's top and left a slit between them, open to the sky (found by the view audit on seeds it had not been run on)
    for (const side of [-1, 1]) body.push(tileUv(box((wx + over) * 2, 0.04, over + 0.2, 0, top - 0.22, side * (wd + (over - 0.2) / 2), wallTint), 2, 1));
  }
  const roofs = [roofGeo, ...add.roof.map((g) => (g.deleteAttribute('color'), g))]; // tinted with the roof below
  const gabs = [tint(tileUv(gables, 1, 1), wallTint)];
  const extras: THREE.BufferGeometry[] = [...frames, ...panes, ...door, ...add.trim];
  const glowing = [...glows];
  if (addons.wing) { // a wing built on, lower, with its own roof (round 110: the collider's; a turret stands on the other side)
    const wg = wing(addons.wing, wallTint, addons.rng, look, wx + 0.2, scaleRgb(c, 0.7));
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
  }
  if (!flat) for (const side of [-1, 1]) { // a small window in each gable, up under the ridge
    if (side === turretSide) continue; // behind the turret
    const y = top + rh * 0.3;
    for (const k of [-1, 1]) extras.push(box(0.12, 0.1, 0.76, side * (wx + 0.05), y + k * 0.33, 0, TRIM), box(0.12, 0.56, 0.1, side * (wx + 0.05), y, k * 0.33, TRIM)); // its frame: four bars about the glass, none over it (the depth fight audit)
    const seed = seedOf(side * wx, y, 0, wx, wd);
    const gx = side * (wx + GLASS + 0.04);
    if (rng() < look.lit) glowing.push({ geo: paneBox(0.06, 0.56, 0.56, gx, y, 0, seed), at: [gx + side * 0.52, y, 0], glass: [gx, y, 0], pane: seed });
    else extras.push(box(0.06, 0.56, 0.56, gx, y, 0, PANE));
  }
  const pieces: SolidPiece[] = [
    { mat: wallMat, geo: mergeGeometries([...body, ...gabs]) },
    { mat: 'stone', geo: mergeGeometries(stones) },
    { mat: flat ? 'stone' : 'shingle', geo: tint(mergeGeometries(roofs), roofTint) },
    { mat: 'trim', geo: tileUv(mergeGeometries(extras), 1, 1) }, // relief on the walls, drawn nearer than they are (round 21)
  ];
  if (chimneys.length) pieces.push({ mat: 'brick', geo: mergeGeometries(chimneys), smoke });
  for (const g of glowing) pieces.push({ mat: 'pane', geo: g.geo, light: 'window', at: g.at, glass: g.glass, pane: g.pane });
  return pieces;
}
