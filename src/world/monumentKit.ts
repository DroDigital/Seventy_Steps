/**
 * What a monument is built with (data/monuments.ts says which stands where; world/monuments/*.ts are the blueprints): a frame on its
 * own levelled ground (`a` out of its front, `c` to the left of it, metres from its middle) and the pieces stood in it. A piece is a
 * baked model (data/models, through the boss places' kit: world/placeKit.ts), a built piece sized by its own box (render/workShapes*.ts,
 * and the houses' walls and towers), or one of the world's own props. What is overhead (a roof, a lintel, an arch's span) has no
 * collider; a doorway is a gap between two lengths of wall. The blueprint also says where its guard may stand, where its chest lies,
 * how broad its ground is and what it is paved with, and what earth it heaps or digs. Deterministic from where it stands. Pure: no Three.js.
 */

import type { XZ } from '../core/geom';
import type { Rng } from '../core/rng';
import type { Glow, GroundSpec } from '../data/arenaSets';
import type { MonumentSpec } from '../data/monuments';
import type { PropKind } from '../data/regions';
import type { LightKind, Vec3 } from '../data/tuning';
import { makeCourt, type Court, type Put } from './placeKit';
import type { FireHue, Prop, SetLook, Stuff } from './props';
import { circleFootprint, polygonFootprint, type Pad } from './sitePads';
import { isPaving, isStair } from './walkOver';

export interface MonumentSite {
  x: number;
  z: number;
  y: number; // the level of its ground
  front: XZ; // the way its front looks
}

/** How a built piece is set. */
export interface Opt {
  face?: number; // degrees its front (+z) is turned from the monument's front, to the left (default 0)
  y?: number; // metres off the level
  tint?: Vec3;
  glow?: Glow;
  lit?: LightKind;
  flame?: number;
  hue?: FireHue; // the colour that burns in, where that is not fire's own
  walk?: boolean; // overhead or underfoot: no collider
  round?: boolean;
  v?: number; // the piece's variant
  stuff?: Stuff;
}

export type AC = readonly [a: number, c: number];
/** How a kit's pieces are coloured where they do not say: a monument's row, or a secret's scene, which has no blueprint to name (world/scenePlan.ts). */
export type KitSpec = Omit<MonumentSpec, 'form'>;

export interface Kit {
  readonly site: MonumentSite;
  readonly spec: KitSpec;
  readonly court: Court; // the boss places' kit, for baked models in runs and rings
  readonly rng: Rng;
  readonly props: Prop[];
  readonly pads: Pad[]; // the earth it heaps or digs, after its level
  readonly posts: XZ[];
  radius: number; // metres its level ground reaches
  paved: number | undefined; // ...and how far of that is its own floor (0.7 of it unless said): beyond, the land's ground and growth come back
  ground: GroundSpec | undefined;
  chestAt: XZ | null;
  flaskAt: XZ | null;
  at(a: number, c: number): XZ;
  /** A baked model at (a, c): turned by `face` degrees from the front. */
  model(id: string, a: number, c: number, o?: Omit<Put, 'face'> & { face?: number }): Prop;
  /** A built piece at (a, c): `w` its half length (along its own x), `d` its half depth, `h` its height. */
  built(id: string, a: number, c: number, size: readonly [w: number, d: number, h: number], o?: Opt): Prop;
  /** One of the world's props (a tree, a headstone, a landmark's spire), sized as its kind is unless told. */
  prop(kind: PropKind, a: number, c: number, size?: readonly [number, number, number], face?: number, y?: number): Prop;
  /** A length of built wall from one point to another, `h` high and `thick` through, its inward face toward the middle. */
  wall(id: string, from: AC, to: AC, h: number, thick: number, o?: Opt): Prop;
  /** Walls along a line of points, with doorways: `[segment, share along it, width]`. */
  walls(id: string, pts: readonly AC[], h: number, thick: number, o?: Opt & { closed?: boolean; doors?: readonly (readonly [number, number, number])[] }): void;
  /** `n` things about (a, c) at `radius`: `fn` is given each one's place and the degrees it stands at. */
  ring(n: number, radius: number, fn: (a: number, c: number, deg: number, i: number) => void, o?: { at?: AC; start?: number; arc?: readonly [number, number] }): void;
  /** Where a guard may stand, the chest lies, the flasks lie. */
  post(a: number, c: number): void;
  chest(a: number, c: number): void;
  flask(a: number, c: number): void;
  /** Earth heaped (`rise` > 0) or dug (< 0) within a circle, or an outline of points, sloping to the level over `blend` metres. */
  mound(shape: number | readonly AC[], rise: number, blend: number, at?: AC): void;
}

const RAD = Math.PI / 180;

/** A kit on a site: nothing stood yet. */
export function makeKit(site: MonumentSite, spec: KitSpec, id: string): Kit {
  const f = site.front;
  const l = { x: -f.z, z: f.x };
  const court = makeCourt({ x: site.x, z: site.z, y: site.y, radius: 20, front: f });
  const props = court.props;
  const at = (a: number, c: number): XZ => ({ x: site.x + f.x * a + l.x * c, z: site.z + f.z * a + l.z * c });
  const yawOf = (face = 0): number => {
    const [cs, sn] = [Math.cos(face * RAD), Math.sin(face * RAD)];
    return Math.atan2(f.x * cs + l.x * sn, f.z * cs + l.z * sn);
  };
  let seed = [...id].reduce((h, ch) => (Math.imul(h, 31) + ch.charCodeAt(0)) | 0, 9000) & 0xffff;
  const lookOf = (pid: string, o: Opt): SetLook => ({
    id: pid, scale: 1, round: !!o.round, walk: !!o.walk,
    ...((o.tint ?? spec.tint) && { tint: o.tint ?? spec.tint }), ...((o.glow ?? spec.glow) && { glow: o.glow ?? spec.glow }),
    ...(o.lit && { lit: o.lit }), ...(o.flame && { flame: o.flame }), ...(o.hue && { hue: o.hue }), ...(o.v !== undefined && { v: o.v }), ...(o.stuff && { stuff: o.stuff }),
  });
  const kit: Kit = {
    site, spec, court, rng: court.rng, props, pads: [], posts: [], radius: 18, paved: undefined, ground: undefined, chestAt: null, flaskAt: null, at,
    model(mid, a, c, o = {}) {
      const { face, ...rest } = o;
      return court.add(mid, a, c, { tint: spec.tint, ...rest, yaw: rest.yaw ?? yawOf(face) });
    },
    built(pid, a, c, [w, d, h], o = {}) {
      const p = at(a, c);
      const prop: Prop = { kind: 'set', x: p.x, y: site.y + (o.y ?? 0), z: p.z, w, d, h, yaw: yawOf(o.face), seed: seed++, set: lookOf(pid, o), ...(o.walk && (isPaving(pid) || isStair(pid)) && { laid: true }) }; // (2026-12-22: a floor or a flight, built a hand proud of the ground, is drawn where it is planned: a finger of every one lay under the turf)
      props.push(prop);
      return prop;
    },
    prop(kind, a, c, size, face, y = 0) {
      const p = at(a, c);
      const r = kit.rng;
      const sz = size ?? ({ tree: [0.32, 0, 7], pine: [0.28, 0, 10], rock: [1.4, 0, 1.1], grave: [0.35, 0.12, 1], cross: [0.1, 0, 1.4], obelisk: [0.4, 0, 3], bush: [0.9, 0, 0.9], lamp: [0.12, 0, 3.4], log: [1.7, 0.25, 0.45], pillar: [0.6, 0, 5], monolith: [0.7, 0.42, 4.5] } as Partial<Record<PropKind, readonly [number, number, number]>>)[kind] ?? [1, 1, 1];
      const prop: Prop = { kind, x: p.x, y: site.y + y, z: p.z, w: sz[0], d: sz[1], h: sz[2], yaw: face === undefined ? r() * Math.PI * 2 : yawOf(face), seed: Math.floor(r() * 1e6) };
      props.push(prop);
      return prop;
    },
    wall(pid, from, to, h, thick, o = {}) {
      const [P, Q] = [at(from[0], from[1]), at(to[0], to[1])];
      const len = Math.hypot(Q.x - P.x, Q.z - P.z) || 1;
      const [dx, dz] = [(Q.x - P.x) / len, (Q.z - P.z) / len];
      const mid = { x: (P.x + Q.x) / 2, z: (P.z + Q.z) / 2 };
      let yaw = Math.atan2(-dz, dx); // its length along its own x
      if (-dz * (site.x - mid.x) + dx * (site.z - mid.z) < 0) yaw += Math.PI; // its inward face (+z) toward the middle
      const prop: Prop = { kind: 'set', x: mid.x, y: site.y + (o.y ?? 0), z: mid.z, w: len / 2, d: thick / 2, h, yaw, seed: seed++, set: lookOf(pid, o) };
      props.push(prop);
      return prop;
    },
    walls(pid, pts, h, thick, o = {}) {
      const n = o.closed ? pts.length : pts.length - 1;
      for (let i = 0; i < n; i++) {
        const [A, B] = [pts[i]!, pts[(i + 1) % pts.length]!];
        const len = Math.hypot(B[0] - A[0], B[1] - A[1]);
        const u = [(B[0] - A[0]) / len, (B[1] - A[1]) / len] as const;
        const cuts = (o.doors ?? []).filter(([seg]) => seg === i).map(([, t, w]) => [t * len - w / 2, t * len + w / 2] as const).sort((p, q) => p[0] - q[0]);
        let from = -thick / 2; // lapped over the corner
        for (const [c0, c1] of [...cuts, [len + thick / 2, 0] as const]) {
          if (c0 - from > 0.6) kit.wall(pid, [A[0] + u[0] * from, A[1] + u[1] * from], [A[0] + u[0] * c0, A[1] + u[1] * c0], h, thick, o);
          from = c1;
        }
      }
    },
    ring(n, radius, fn, o = {}) {
      const [a0, c0] = o.at ?? [0, 0];
      const [d0, d1] = o.arc ?? [0, 360];
      const full = d1 - d0 >= 360;
      for (let i = 0; i < n; i++) {
        const deg = full ? (o.start ?? 0) + d0 + (i * 360) / n : d0 + (d1 - d0) * (n === 1 ? 0.5 : i / (n - 1)); // (an arc runs from its first degree to its last)
        fn(a0 + Math.cos(deg * RAD) * radius, c0 + Math.sin(deg * RAD) * radius, deg, i);
      }
    },
    post: (a, c) => void kit.posts.push(at(a, c)),
    chest: (a, c) => void (kit.chestAt = at(a, c)),
    flask: (a, c) => void (kit.flaskAt = at(a, c)),
    mound(shape, rise, blend, where = [0, 0]) {
      const fp = typeof shape === 'number' ? ((p) => circleFootprint(p.x, p.z, shape))(at(where[0], where[1])) : polygonFootprint(shape.map(([a, c]) => at(a + where[0], c + where[1])));
      kit.pads.push({ kind: 'shape', shape: fp, blend, level: site.y + rise });
    },
  };
  return kit;
}
