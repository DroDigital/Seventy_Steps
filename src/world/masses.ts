/**
 * What stands gathered on a planted land (2027-01-02; data/plantings.ts `Mass`; docs/FLORA_OUTER.md): each of its masses set down whole by its plan (massForms.ts), along the roads first, now on one side and now
 * on the other, and then over the land, each so far from the next. Every piece that is solid stands only where something may be rooted (groves.ts `fit`: no way, site, post, glade or secret); what hangs over a piece
 * goes with it; and a mass that would lose too much of itself is not stood there at all. Pure.
 */

import type { XZ } from '../core/geom';
import type { Rng } from '../core/rng';
import type { Mass } from '../data/plantings';
import { MASS_FORMS, type MassPiece } from './massForms';
import type { Prop } from './props';
import { surface } from './terrain';
import type { Rect } from './worldMap';

export interface MassGround {
  readonly rect: Rect;
  readonly rng: Rng;
  readonly roads: readonly { readonly pts: readonly XZ[]; readonly width: number; readonly street: boolean }[];
  /** Whether something of `half` metres may be rooted here, `apart` from what else stands. */
  readonly fit: (x: number, z: number, half: number, apart: number) => boolean;
  readonly put: (p: Prop, slim?: boolean) => void;
  readonly wants: (likes: NonNullable<Mass['likes']>, x: number, z: number) => number;
}

/** The share of a mass's solid pieces there must be room for. */
const WHOLE = 0.6;
/** Times each place along a road is tried for. */
const TRIES = 7;
/** From any point of a road so many masses that stand over a man are to be seen near by: of such a height, so near (metres); asked for so often along it, and tried for so many times. */
const SEEN = { many: 2, high: 4, within: 37, every: 9, tries: 26 } as const;

export function layMasses(masses: readonly Mass[], g: MassGround): void {
  const { rng: r, rect } = g;
  const had: { x: number; z: number; apart: number }[] = [];
  const great: XZ[] = [];
  const stand = (m: Mass, x: number, z: number, least = 0): boolean => {
    if (had.some((o) => Math.hypot(o.x - x, o.z - z) < Math.max(o.apart, m.apart))) return false;
    const yaw = m.turn ? m.turn.at + (r() - 0.5) * m.turn.wander : r() * Math.PI * 2;
    const size = m.size[0] + (m.size[1] - m.size[0]) * r();
    const pieces = MASS_FORMS[m.form]!(r, size);
    const high = pieces.some((q) => q.of === undefined && q.size[2] >= SEEN.high);
    if (least && !high) return false;
    const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
    const at = (q: MassPiece): XZ => ({ x: x + q.x * c + q.z * s, z: z - q.x * s + q.z * c });
    const own = pieces.map(() => Math.floor(r() * 1e6));
    const fits = pieces.map((q) => {
      if (q.of !== undefined) return true;
      const p = at(q);
      const half = Math.max(q.size[0], q.size[1]);
      return g.fit(p.x, p.z, half, half + 1.2);
    });
    const solid = pieces.filter((q) => q.of === undefined).length;
    if (!fits[0] || fits.filter((f, k) => f && pieces[k]!.of === undefined).length < solid * WHOLE) return false;
    pieces.forEach((q, k) => {
      if (!fits[q.of ?? k]) return;
      const p = at(q);
      const foot = q.of === undefined ? p : at(pieces[q.of]!); // (what hangs, hangs so high over the ground its own piece stands on)
      const [w, d, h] = q.size;
      g.put({
        kind: 'set', x: p.x, y: surface(foot.x, foot.z) + (q.y ?? 0), z: p.z, w, d, h, yaw: yaw + (q.yaw ?? 0), seed: own[k]!,
        set: { id: q.id, scale: 1, round: q.of === undefined && !q.boxy, walk: q.of !== undefined, ...(q.v !== undefined && { v: q.v }) },
      });
    });
    had.push({ x, z, apart: m.apart });
    if (high) great.push({ x, z });
    return true;
  };
  for (const m of masses) {
    if (!m.road) continue;
    for (const road of g.roads) {
      if (road.street) continue;
      let side = r() < 0.5 ? 1 : -1;
      let left = m.road.every * (0.3 + 0.5 * r());
      for (let k = 1; k < road.pts.length; k++) {
        const [a, b] = [road.pts[k - 1]!, road.pts[k]!];
        const long = Math.hypot(b.x - a.x, b.z - a.z);
        for (; left < long; left += m.road.every) {
          for (let n = 0; n < TRIES; n++) {
            const t = Math.min(1, Math.max(0, (left + (r() - 0.5) * m.road.every * 0.5) / long));
            const out = ((road.width / 2 + m.road.off[0] + (m.road.off[1] - m.road.off[0]) * r()) / long) * (n < TRIES - 2 ? side : -side);
            if (stand(m, a.x + (b.x - a.x) * t - (b.z - a.z) * out, a.z + (b.z - a.z) * t + (b.x - a.x) * out)) break;
          }
          side = -side;
        }
        left -= long;
      }
    }
  }
  const byRoad = masses.filter((m) => m.road);
  /** Gives each point of the roads its two, where there is any room for them. */
  const seen = (): void => {
    for (const road of byRoad.length ? g.roads : []) {
      for (let k = 1; k < (road.street ? 0 : road.pts.length); k++) {
        const [a, b] = [road.pts[k - 1]!, road.pts[k]!];
        const long = Math.hypot(b.x - a.x, b.z - a.z);
        for (let on = SEEN.every / 2; on < long; on += SEEN.every) {
          const [x, z] = [a.x + ((b.x - a.x) * on) / long, a.z + ((b.z - a.z) * on) / long];
          for (let n = 0; n < SEEN.tries && great.filter((q) => Math.hypot(q.x - x, q.z - z) < SEEN.within).length < SEEN.many; n++) {
            const m = byRoad[n % byRoad.length]!;
            const [turn, out] = [r() * Math.PI * 2, road.width / 2 + m.road!.off[0] + (SEEN.within - 4 - road.width / 2 - m.road!.off[0]) * (n / SEEN.tries)];
            stand({ ...m, size: [m.size[0] * (1 - (0.3 * n) / SEEN.tries), m.size[0] * 1.1], apart: m.apart * 0.62 }, x + Math.sin(turn) * out, z + Math.cos(turn) * out, SEEN.high);
          }
        }
      }
    }
  };
  seen();
  const km2 = ((rect.x1 - rect.x0) * (rect.z1 - rect.z0)) / 1e6;
  for (const m of masses) {
    let left = Math.round(m.per * km2);
    for (let tries = left * 30; tries > 0 && left > 0; tries--) {
      const [x, z] = [rect.x0 + 8 + (rect.x1 - rect.x0 - 16) * r(), rect.z0 + 8 + (rect.z1 - rect.z0 - 16) * r()];
      if (m.likes && r() >= g.wants(m.likes, x, z)) continue;
      if (stand(m, x, z)) left--;
    }
  }
  seen(); // (once more: another throw of the dice where there was no room for two)
}
