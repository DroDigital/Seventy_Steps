/**
 * What a strange land is built up of (2027-01-02; docs/FLORA_OUTER.md, "They are empty"; data/plantings.ts `Company`): its own great things, by companies that were one thing once: a rank of pipes by their length
 * along a road, a curve of ribs open to what they all lean to, a heap of drums; or on rounds about the realm's heart, as the seats of a court are. Laid with the land's plan, before its groves and its sculpts
 * and after all else, on a stream of their own, so nothing else has moved by them; never on a way, a site, a post, or where something is to be found or read (`fit`, world/groves.ts); and nothing of them
 * stands before the great thing in the sky, as one sees that from a road, a gate or a sign. Pure.
 */

import type { XZ } from '../core/geom';
import { createRng, hash2 } from '../core/rng';
import type { Company, Planting } from '../data/plantings';
import { WORLD } from '../data/tuning';
import { heartOf } from './landHeart';
import { makeProp, type Prop } from './props';
import { surface } from './terrain';
import type { Rect } from './worldMap';

/** What they are laid by. */
export interface CompanyGround {
  /** Whether something of `half` metres may be rooted there, so far from what else stands (`apart`), and so far over the 3 m all keep from a way. */
  readonly fit: (x: number, z: number, half: number, apart: number) => boolean;
  readonly put: (p: Prop) => void;
  readonly roads: readonly { readonly pts: readonly XZ[]; readonly width: number; readonly street: boolean }[];
  /** The gates and the signs: whence the sky is looked at, besides the roads. */
  readonly eyes: readonly XZ[];
}

/** Metres an eye stands over the ground (the lens, behind him and over his head). */
const EYE = 2.6;
/** The share of a company there has to be room for, or there is none of it. */
const ENOUGH = 0.55;
/** A piece as broad as this must have its ends on nearly the same ground: metres one may lie from the other, for each metre of its height. */
const LEVEL = 0.16;

interface Piece { readonly x: number; readonly z: number; readonly w: number; readonly d: number; readonly h: number; readonly yaw: number }

/** The point of the roads nearest to (x, z), and the one every so many metres of them. */
function roadPoints(roads: CompanyGround['roads'], every: number): (XZ & { readonly along: number; readonly half: number })[] {
  const out: (XZ & { along: number; half: number })[] = [];
  for (const r of roads) {
    if (r.street) continue;
    let left = every * 0.5;
    for (let k = 1; k < r.pts.length; k++) {
      const [a, b] = [r.pts[k - 1]!, r.pts[k]!];
      const long = Math.hypot(b.x - a.x, b.z - a.z);
      for (; left < long; left += every) out.push({ x: a.x + ((b.x - a.x) * left) / long, z: a.z + ((b.z - a.z) * left) / long, along: Math.atan2(b.x - a.x, b.z - a.z), half: r.width / 2 });
      left -= long;
    }
  }
  return out;
}

export function layCompanies(planting: Planting, rect: Rect, ground: CompanyGround): void {
  const rng = createRng((hash2(rect.x0, rect.z0, WORLD.seed + 7703) * 4294967296) >>> 0);
  const heart = heartOf(planting);
  const way = roadPoints(ground.roads, 6);
  const eyes = [...way, ...ground.eyes];
  const { sight } = planting;

  /** Whether what is `h` high at (x, z), half as broad as `w`, stands before the great thing in the sky, from anywhere one looks at it. */
  const before = (x: number, z: number, h: number, w: number): boolean => {
    if (!sight) return false;
    const over = surface(x, z) + h;
    return eyes.some((e) => {
      const [dx, dz] = [x - e.x, z - e.z];
      const far = Math.hypot(dx, dz);
      if (far < 1 || far > (h + 12) / sight.low) return false;
      const aside = Math.abs(((Math.atan2(dx, dz) - sight.at + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
      return aside < sight.half + w / far && over - surface(e.x, e.z) - EYE > sight.low * far;
    });
  };
  const nearestWay = (x: number, z: number): XZ | null => {
    let [best, at]: [number, XZ | null] = [Infinity, null];
    for (const p of way) {
      const d = Math.hypot(p.x - x, p.z - z);
      if (d < best) [best, at] = [d, p];
    }
    return at;
  };
  const range = ([lo, hi]: readonly [number, number], t: number): number => lo + (hi - lo) * t;
  const sized = (m: Company, h: number): { w: number; d: number } => {
    const w = Math.min(m.within?.[1] ?? Infinity, Math.max(m.within?.[0] ?? 0, m.wide * h));
    return { w, d: m.deep ? (m.deep / m.wide) * w : 0 };
  };
  const stands = (p: Piece): boolean => {
    const half = Math.max(p.w, p.d);
    if (!ground.fit(p.x, p.z, half, half) || before(p.x, p.z, p.h, half)) return false;
    if (!p.d) return true;
    const [ax, az] = [Math.cos(p.yaw) * p.w, -Math.sin(p.yaw) * p.w];
    return Math.abs(surface(p.x + ax, p.z + az) - surface(p.x - ax, p.z - az)) < 0.35 + LEVEL * p.h;
  };

  const set = (m: Company, p: Piece): void => ground.put({ ...makeProp(m.kind, p.x, p.z, rng, p.yaw, [p.w, p.d, p.h]), form: m.form });

  /** A company about (x, z), its long side along `along` (a bearing), its front to `front`, its heights that share of what they would be. */
  const company = (m: Company, x: number, z: number, along: number, front: number, low = 1): boolean => {
    const many = m.many[Math.floor(rng() * m.many.length)]!;
    const turned = rng() < 0.5 ? 1 : -1;
    const pieces: Piece[] = [];
    for (let k = 0; k < many; k++) {
      const t = many < 2 ? 0.5 + 0.5 * rng() : k / (many - 1);
      const on = (k - (many - 1) / 2) * m.step * turned;
      let [px, pz, h] = [x, z, range(m.tall, t) * (0.94 + 0.12 * rng())];
      if (m.set === 'heap') {
        const [a, far] = [along + k * 2.4 + rng() * 0.5, k ? m.step * (0.85 + 0.35 * Math.sqrt(k - 1)) : 0];
        [px, pz, h] = [x + Math.sin(a) * far, z + Math.cos(a) * far, range(m.tall, k ? 0.6 * rng() : 0.7 + 0.3 * rng())];
      } else if (m.set === 'raft') {
        const slid = (rng() - 0.5) * 1.6;
        [px, pz, h] = [x + Math.sin(front) * on + Math.cos(front) * slid, z + Math.cos(front) * on - Math.sin(front) * slid, range(m.tall, rng())];
      } else {
        const back = m.set === 'bow' ? -(((t - 0.5) * 2) ** 2) * many * m.step * 0.2 : 0; // (its ends come forward)
        [px, pz] = [x + Math.sin(along) * on - Math.sin(front) * back, z + Math.cos(along) * on - Math.cos(front) * back];
        if (m.set === 'bow') h = range(m.tall, 1 - Math.abs(t * 2 - 1) * 0.8) * (0.9 + 0.2 * rng());
      }
      const yaw = m.faces === 'heart' && heart ? Math.atan2(heart.x - px, heart.z - pz) : m.faces || m.set === 'raft' ? front + (m.set === 'raft' ? (rng() - 0.5) * 0.08 : 0) : rng() * Math.PI * 2;
      h *= low;
      const piece: Piece = { x: px, z: pz, h, yaw, ...sized(m, h) };
      if (stands(piece)) pieces.push(piece);
    }
    if (pieces.length < Math.max(1, many * ENOUGH)) return false;
    for (const p of pieces) set(m, p);
    return true;
  };

  for (const m of planting.companies ?? []) {
    if ('roads' in m.by) {
      const { roads: every, off } = m.by;
      let side = rng() < 0.5 ? 1 : -1;
      for (const p of roadPoints(ground.roads, every)) { // (at the first place of some that there is room for it)
        for (let tries = 0; tries < 12; tries++) {
          const s = tries < 7 ? side : -side;
          const out = p.half + range(off, rng());
          const on = (rng() - 0.5) * every * 0.8;
          const [x, z] = [p.x + Math.cos(p.along) * out * s + Math.sin(p.along) * on, p.z - Math.sin(p.along) * out * s + Math.cos(p.along) * on];
          const to = nearestWay(x, z);
          const front = m.faces === 'heart' && heart ? Math.atan2(heart.x - x, heart.z - z) : to ? Math.atan2(to.x - x, to.z - z) : 0;
          if (!company(m, x, z, front + Math.PI / 2 + (rng() - 0.5) * 0.3, front, tries % 2 ? 0.6 : 1)) continue; // (if not as tall as they would be, then lower: there may be something in the sky behind them)
          side = -s;
          break;
        }
      }
    } else if ('rounds' in m.by) {
      if (!heart) continue;
      const { rounds: [first, last, apart], share } = m.by;
      for (let r = first; r <= last; r += apart) {
        const many = Math.floor((Math.PI * 2 * r) / m.step);
        const [own, arcs] = [rng() * Math.PI * 2, 3 + Math.floor(r / 60)];
        const round: Piece[] = []; // (the whole round of them is looked at before any is set: they stand closer than two things that have nothing to do with each other)
        for (let k = 0; k < many; k++) {
          const a = (k / many) * Math.PI * 2;
          const wave = 0.5 + 0.5 * Math.sin(a * arcs + own) * Math.cos(a * 2 + own * 1.7); // (in long stretches, and broken)
          if (wave > share + (rng() - 0.5) * 0.16) continue;
          const [out, h] = [r + (rng() - 0.5) * 0.5, range(m.tall, 0.15 + 0.7 * Math.min(1, (r - first) / Math.max(1, last - first)) + 0.15 * rng())];
          const [x, z] = [heart.x + Math.sin(a) * out, heart.z + Math.cos(a) * out];
          const p: Piece = { x, z, h, yaw: a + Math.PI + (rng() - 0.5) * 0.06, ...sized(m, h) };
          if (stands(p)) round.push(p);
        }
        for (const p of round) set(m, p);
      }
    } else if ('about' in m.by) {
      const { about, off } = m.by;
      for (const e of ground.eyes) {
        const from = rng();
        for (let k = 0; k < about; k++) {
          for (let tries = 0; tries < 14; tries++) {
            const [a, out] = [((k + from + (rng() - 0.5) * 0.7) / about) * Math.PI * 2, range(off, rng())];
            const [x, z] = [e.x + Math.sin(a) * out, e.z + Math.cos(a) * out];
            const front = m.faces === 'heart' && heart ? Math.atan2(heart.x - x, heart.z - z) : a + Math.PI; // (by a road: to him who stands there)
            if (company(m, x, z, front + Math.PI / 2, front, tries > 7 ? 0.65 : 1)) break;
          }
        }
      }
    } else {
      const km2 = ((rect.x1 - rect.x0) * (rect.z1 - rect.z0)) / 1e6;
      let left = Math.round(m.by.per * km2);
      for (let tries = left * 14; tries > 0 && left > 0; tries--) {
        const [x, z] = [rect.x0 + 10 + (rect.x1 - rect.x0 - 20) * rng(), rect.z0 + 10 + (rect.z1 - rect.z0 - 20) * rng()];
        const to = nearestWay(x, z);
        const front = m.faces === 'heart' && heart ? Math.atan2(heart.x - x, heart.z - z) : to ? Math.atan2(to.x - x, to.z - z) : rng() * 6.283;
        if (company(m, x, z, front + Math.PI / 2, front)) left--;
      }
    }
  }
}
