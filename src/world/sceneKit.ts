/**
 * What a secret's scene is set with (docs/POI_SCENES.md; world/scenes/*.ts are the scenes, world/scenePlan.ts stands them): the monuments'
 * kit (monumentKit.ts: baked models, built pieces, the world's own props, in a frame of `a` out of its front and `c` to its left), and what a
 * place that tells one line needs besides: ground that is levelled softly or left as the land lies, a pool, the spot its phenomenon
 * rises from, things strewn about by chance and off the way in, and the smoke, mist and motes its pieces give off. Pure: no Three.js.
 */

import type { XZ } from '../core/geom';
import type { Glow } from '../data/arenaSets';
import { MODEL_INFO } from '../data/models/index';
import type { HouseStyle } from '../data/regionFeatures';
import { SET_KITS } from '../data/setKits';
import type { Vec3 } from '../data/tuning';
import { makeKit, type AC, type Kit, type KitSpec, type MonumentSite } from './monumentKit';
import type { EmitAt, Put } from './placeKit';
import type { Prop, Stuff } from './props';
import { padDistance } from './sitePads';

/** A pool dug in a scene's ground: its outline (a radius, or points of the frame), its depth, and the look of its water. */
export interface ScenePool {
  shape: number | readonly AC[];
  at: AC;
  depth: number; // metres its bed is dug under the level
  under: number; // metres its surface lies under the level
  bank: number; // metres its bank takes to rise
  tint: Vec3;
  foam: Vec3;
  glow?: number;
  flow?: readonly [a: number, c: number]; // m/s, in the frame
}

/** Where a phenomenon stands, if not at the scene's middle over its ground. */
export interface FxSpot {
  a: number;
  c: number;
  y: number; // metres over the level
  r?: number; // metres it reaches (a ring's, a curtain's, the motes')
}

export interface StrewOpt {
  at?: AC; // about here (the middle)
  arc?: readonly [number, number]; // degrees, 0 the front
  gap?: number; // metres kept from every piece standing
  apart?: number; // ...and from each other
  way?: number; // half the breadth of the way in from the front, kept clear (1.7; 0: strewn over it too)
}

/** How a piece is set: as `Kit.model` and `Kit.built` have it, whichever it is. */
export interface SceneOpt extends Omit<Put, 'face'> {
  face?: number; // degrees its front is turned from the scene's, to the left
  size?: readonly [w: number, d: number, h: number]; // a built piece's half length, half depth and height, where not its kit's
  glow?: Glow;
  v?: number;
  stuff?: Stuff;
}
/** Sets pieces in a frame of their own within the scene's. */
export type Setter = (id: string, a: number, c: number, o?: SceneOpt) => Prop;

export interface SceneKit extends Kit {
  /** A piece at (a, c), a baked model or a built one, whichever its name is. */
  put: Setter;
  /** Things set together: `fn` is given a setter whose (0, 0) is (a, c) and whose front is turned `face` degrees. */
  group(a: number, c: number, face: number, fn: (put: Setter, at: (a: number, c: number) => AC) => void): void;
  /** A house as the towns' are built, shut and lived in or not: its half length, half depth and height to the eaves. */
  house(a: number, c: number, size: readonly [w: number, d: number, h: number], style: HouseStyle, face?: number, o?: { y?: number; seed?: number }): Prop;
  land: boolean; // its pieces stand on the land as it lies, each at its own foot: nothing is levelled (a strand, a street, a maze's passages)
  pools: ScenePool[];
  fxAt: FxSpot | null;
  keepAt: XZ | null;
  /** Where its keepsake lies. */
  keep(a: number, c: number): void;
  vesselAt: XZ | null;
  /** Where an oil for the lantern lies in what it comes in (data/pois.ts `vessel`). */
  vessel(a: number, c: number): void;
  /** The middle of a maze's passage (i, j), in the frame (a maze's scene alone). */
  cell(i: number, j: number): AC;
  /** The phenomenon's spot (data/pois.ts `fx`). */
  fx(a: number, c: number, y?: number, r?: number): void;
  pool(shape: number | readonly AC[], o: { at?: AC; depth?: number; under?: number; bank?: number; tint: Vec3; foam?: Vec3; glow?: number; flow?: readonly [number, number] }): void;
  /** `n` things set by chance between `near` and `far` metres from a point, clear of what stands and of the way in: `fn` is given each one's place and its number. */
  strew(n: number, near: number, far: number, fn: (a: number, c: number, i: number) => void, o?: StrewOpt): void;
  /** The moon through a rent in the cloud, over (a, c): a pale light with nothing about it, for a place that has no lamp of its own (`power` 1; `wide`: as many times as far as it reaches of itself). */
  moon(a: number, c: number, y?: number, power?: number, wide?: number): void;
  /** A light of one of the three hues with nothing about it. */
  glow(a: number, c: number, hue: Glow, y?: number, power?: number, wide?: number): void;
  /** What a piece gives off (world/placeEmit.ts). */
  smoke(a: number, c: number, y: number, o?: Partial<EmitAt>): void;
  mist(a: number, c: number, r: number, o?: Partial<EmitAt>): void;
  embers(a: number, c: number, y: number, o?: Partial<EmitAt>): void;
  motes(a: number, c: number, r: number, colour: Vec3, o?: Partial<EmitAt>): void;
  /** Where a frame's point stands in it again. */
  frame(x: number, z: number): AC;
}

const RAD = Math.PI / 180;

/** A scene's kit on a site: nothing stood yet. */
export function makeSceneKit(site: MonumentSite, spec: KitSpec, id: string): SceneKit {
  const kit = makeKit(site, spec, id) as SceneKit;
  const f = site.front;
  kit.land = false;
  kit.pools = [];
  kit.fxAt = null;
  kit.keepAt = null;
  kit.keep = (a, c) => void (kit.keepAt = kit.at(a, c));
  kit.vesselAt = null;
  kit.vessel = (a, c) => void (kit.vesselAt = kit.at(a, c));
  kit.cell = () => [0, 0];
  kit.radius = 9;
  kit.put = (pid, a, c, o = {}) => {
    const { size, glow, v, stuff, ...rest } = o;
    if (MODEL_INFO[pid]) {
      const p = kit.model(pid, a, c, rest);
      if (p.set) p.set.boxed = true;
      return p;
    }
    const k = SET_KITS[pid];
    if (!k && !size) throw new Error(`scene ${id}: no piece '${pid}'`);
    const [n, st] = [o.s ?? 1, o.stretch ?? [1, 1, 1]];
    const [w, d, h] = size ?? [k!.w * n * st[0], k!.d * n * st[2], k!.h * n * st[1]];
    const p = kit.built(pid, a, c, [w, d, h], {
      face: o.face ?? 0, walk: o.walk ?? k?.walk ?? false, round: o.round ?? k?.round ?? false,
      ...(o.y !== undefined && { y: o.y }), ...(o.tint && { tint: o.tint }), ...(glow && { glow }), ...(o.lit && { lit: o.lit }), ...(o.flame && { flame: o.flame }), ...(o.hue && { hue: o.hue }), ...(v !== undefined && { v }), ...(stuff && { stuff }),
    });
    if (k?.foot && p.set && w !== k.w) p.set.scale = w / k.w; // (it is solid on as much of its foot as it was made smaller by: world/props.ts)
    return p;
  };
  kit.group = (a, c, face, fn) => {
    const [cs, sn] = [Math.cos(face * RAD), Math.sin(face * RAD)];
    const at = (p: number, q: number): AC => [a + p * cs - q * sn, c + p * sn + q * cs];
    fn((pid, p, q, o = {}) => kit.put(pid, ...at(p, q), { ...o, face: face + (o.face ?? 0) }), at);
  };
  kit.house = (a, c, size, style, face = 0, o = {}) => {
    const p = kit.prop('house', a, c, size, face, o.y ?? 0);
    p.style = style;
    p.noWing = true;
    if (o.seed !== undefined) p.seed = o.seed;
    return p;
  };
  kit.fx = (a, c, y = 0, r) => void (kit.fxAt = { a, c, y, ...(r !== undefined && { r }) });
  kit.frame = (x, z) => [(x - site.x) * f.x + (z - site.z) * f.z, (x - site.x) * -f.z + (z - site.z) * f.x];
  kit.pool = (shape, o) => {
    const [depth, under, bank, at] = [o.depth ?? 1, o.under ?? 0.25, o.bank ?? 1.6, o.at ?? ([0, 0] as const)];
    kit.mound(shape, -depth, bank, at);
    kit.pools.push({ shape, at, depth, under, bank, tint: o.tint, foam: o.foam ?? [o.tint[0] * 2.2, o.tint[1] * 2.2, o.tint[2] * 2.2], ...(o.glow && { glow: o.glow }), ...(o.flow && { flow: o.flow }) });
  };
  kit.strew = (n, near, far, fn, o = {}) => {
    const [a0, c0] = o.at ?? [0, 0];
    const [d0, d1] = o.arc ?? [0, 360];
    const [gap, apart, way] = [o.gap ?? 0.5, o.apart ?? 1.2, o.way ?? 1.7];
    const mine: AC[] = [];
    for (let i = 0, tries = 0; i < n && tries < n * 24; tries++) {
      const deg = (d0 + kit.rng() * (d1 - d0)) * RAD;
      const d = Math.sqrt(near * near + kit.rng() * (far * far - near * near));
      const [a, c] = [a0 + Math.cos(deg) * d, c0 + Math.sin(deg) * d];
      if (way > 0 && a > 0 && Math.abs(c) < way) continue;
      const p = kit.at(a, c);
      const stands = kit.props.some((q) => !q.set?.walk && Math.hypot(q.x - p.x, q.z - p.z) < Math.max(q.w, q.d) + gap);
      const kept = [...kit.posts, ...(kit.chestAt ? [kit.chestAt] : []), ...(kit.flaskAt ? [kit.flaskAt] : []), ...(kit.keepAt ? [kit.keepAt] : []), ...(kit.vesselAt ? [kit.vesselAt] : [])].some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 1.5);
      const off = kit.pads.some((q) => Math.abs((q.level ?? site.y) - site.y) > 0.05 && padDistance(q, p.x, p.z) < q.blend); // (over a pool or a pit it hung at the level of the floor about it)
      if (stands || kept || off || mine.some((q) => Math.hypot(q[0] - a, q[1] - c) < apart)) continue;
      mine.push([a, c]);
      fn(a, c, i++);
    }
  };
  kit.moon = (a, c, y = 5, power = 1, wide = 1) => void kit.put('sc_light', a, c, { y, flame: power, lit: 'moon', stretch: [1, wide, 1] }); // (said to be the moon's: a monument's pieces take its anomaly's hue, and so did this)
  kit.glow = (a, c, hue, y = 1.2, power = 1, wide = 1) => void kit.put('sc_light', a, c, { y, flame: power, glow: hue, stretch: [1, wide, 1] });
  const emit = (e: EmitAt): void => kit.court.emit(e);
  kit.smoke = (a, c, y, o = {}) => emit({ at: [a, c], y: [y, y + 0.3], r: 0.25, rate: 2.2, life: [4, 7], size: [0.6, 1.1], grow: 2.6, colour: [0.2, 0.2, 0.22], alpha: 0.24, rise: 0.7, drift: 0.25, shape: 'wisp', ...o });
  kit.mist = (a, c, r, o = {}) => emit({ at: [a, c], y: [0.15, 0.9], r, rate: 2.4, life: [7, 11], size: [1.6, 3], grow: 1.6, colour: [0.5, 0.53, 0.6], alpha: 0.11, rise: 0.02, drift: 0.25, shape: 'wisp', ...o });
  kit.embers = (a, c, y, o = {}) => emit({ at: [a, c], y: [y, y + 0.4], r: 0.35, rate: 4, life: [1.6, 3.2], size: [0.04, 0.09], colour: [1, 0.62, 0.25], end: [0.35, 0.06, 0.02], alpha: 0.95, rise: 1.2, drift: 0.4, shape: 'spark', glow: true, ...o });
  kit.motes = (a, c, r, colour, o = {}) => emit({ at: [a, c], y: [0.2, 2.6], r, rate: 5, life: [4, 8], size: [0.05, 0.12], colour, alpha: 0.85, rise: 0.18, drift: 0.2, shape: 'disc', glow: true, ...o });
  return kit;
}
