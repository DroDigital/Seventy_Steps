/**
 * Where the lizards of the desert lie (2027-01-01; docs/FAUNA_REALMS.md): on the faces of a fallen block that look to the light, as it is drawn (render/perches.ts), one beside another and all the one
 * way, broadside to the warmth; and the ways each has from there, over the stone's top and down behind its edge, where it is in a crack in the blink of an eye.
 */

import type { V3 } from '../core/geom';
import { BASK } from '../data/lifeTuning';
import type { Nest } from '../world/haunts';
import type { Prop } from '../world/props';
import { surface } from '../world/terrain';
import { drawnOf, open, under, type Drawn } from './perches';

/** A place on a stone: how the stone rises there along x and along z. */
interface Face extends V3 { dx: number; dz: number }

const BAND = { below: 6, above: 3 };
const topOf = (d: Drawn, x: number, z: number, y: number): number | null => under(d, x, z, y, false, BAND);

/** What the stone is at (x, z), if it is even enough there for one to lie on. */
function faceAt(d: Drawn, x: number, z: number, y: number): Face | null {
  const r = BASK.lies;
  const o = topOf(d, x, z, y);
  if (o === null || o - surface(x, z) < BASK.up[0]) return null;
  const [e, w, n, s] = [topOf(d, x + r, z, y), topOf(d, x - r, z, y), topOf(d, x, z + r, y), topOf(d, x, z - r, y)];
  if (e === null || w === null || n === null || s === null) return null;
  if (Math.abs((e + w) / 2 - o) > BASK.even || Math.abs((n + s) / 2 - o) > BASK.even) return null;
  const [dx, dz] = [(e - w) / (2 * r), (n - s) / (2 * r)];
  return Math.hypot(dx, dz) > BASK.steep ? null : { x, y: o, z, dx, dz };
}

const known = new WeakMap<Prop, Face[]>();

/** The places of a stone that one may lie on: looked for once, for all that are to lie there. */
function facesOf(p: Prop, d: Drawn): Face[] {
  const have = known.get(p);
  if (have) return have;
  const r = Math.min(BASK.about, Math.hypot(p.w, p.d) * 0.6 + 0.3);
  const ground = surface(p.x, p.z);
  const out: Face[] = [];
  const [i0, j0] = [((p.seed % 97) / 97) * BASK.grid, ((p.seed % 89) / 89) * BASK.grid];
  for (let i = i0 - r; i <= r; i += BASK.grid) for (let j = j0 - r; j <= r; j += BASK.grid) {
    const f = faceAt(d, p.x + i, p.z + j, p.y + p.h);
    if (f && f.y - ground <= BASK.up[1] && open(d, f.x, f.y, f.z)) out.push(f);
  }
  known.set(p, out);
  return out;
}

/** The way from where it lies to where it is not seen, each step a place it is at: over the stone as it is drawn, and down behind the first edge. */
function wayFrom(d: Drawn, at: V3, yaw: number): V3[] {
  const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
  const out: V3[] = [{ x: at.x, y: at.y, z: at.z }];
  let y = at.y;
  for (let k = 1; k * BASK.step < BASK.farthest; k++) {
    const [x, z] = [at.x + s * k * BASK.step, at.z + c * k * BASK.step];
    const top = topOf(d, x, z, y + 0.2);
    if (top === null || top < y - BASK.edge || top < surface(x, z)) break;
    if (top > y + BASK.edge) return []; // (a wall of it: no way)
    out.push({ x, y: (y = top), z });
  }
  const [last, foot] = [out[out.length - 1]!, surface(at.x + s * out.length * BASK.step, at.z + c * out.length * BASK.step)];
  const down = Math.min(0.5, Math.max(0.12, last.y - foot));
  for (let k = 1; k <= 4; k++) out.push({ x: last.x + s * (0.05 + 0.012 * k), y: last.y - (down * k) / 4, z: last.z + c * (0.05 + 0.012 * k) }); // (over the edge, head first)
  return out;
}

/** How near a place is to one that lies there already, all of them lying along `yaw`: as far as it is, and before it or behind it by so much less as it is longer than broad. */
function besideOne(o: Nest, f: Face, yaw: number): number {
  const along = (f.x - o.x) * Math.sin(yaw) + (f.z - o.z) * Math.cos(yaw);
  const across = Math.sqrt(Math.max(0, (f.x - o.x) ** 2 + (f.y - o.y) ** 2 + (f.z - o.z) ** 2 - along * along));
  return Math.hypot((along * BASK.apart[0]) / BASK.long, across);
}

/** Where one of them lies on its stone, `taken` lying there already; none if there is no room for it, or nothing it could hide behind. `light`: the way the light is. */
export function warmPlace(n: Nest, region: string | undefined, taken: readonly Nest[], light: { x: number; y: number; z: number }): Nest | null {
  const p = n.on!;
  const d = drawnOf(p, region);
  const ground = surface(p.x, p.z);
  const room = BASK.apart[0] * (1.05 + BASK.looser * ((n.seed % 89) / 89)); // (they lie as they came, and not ruled off)
  let [best, most]: [Face | null, number] = [null, -Infinity];
  for (const f of facesOf(p, d)) {
    const beside = taken.reduce((m, o) => Math.min(m, besideOne(o, f, taken[0]!.yaw!)), Infinity);
    if (beside < BASK.apart[0]) continue;
    const long = Math.hypot(f.dx, 1, f.dz);
    const warm = (light.y - f.dx * light.x - f.dz * light.z) / long;
    const worth = warm * 2 + (taken.length ? -Math.abs(beside - room) * 1.6 : 0) + (f.y - ground) * 0.12;
    if (worth > most) [best, most] = [f, worth];
  }
  if (!best || (taken.length && taken.every((o) => Math.hypot(o.x - best!.x, o.z - best!.z) > BASK.apart[1]))) return null;
  const broad = Math.atan2(light.x, light.z) + Math.PI / 2;
  const yaw = (taken[0]?.yaw ?? broad + (p.seed & 1 ? Math.PI : 0)) + (((n.seed % 101) / 101) - 0.5) * BASK.askew * (taken.length ? 1 : 0.3) + (taken.length && n.seed % 7 === 0 ? Math.PI : 0); // (one in some the other way about)
  const ways = Array.from({ length: BASK.ways }, (_, k) => wayFrom(d, best!, (k / BASK.ways) * Math.PI * 2)).filter((w) => w.length > 0);
  return ways.length ? { ...n, x: best.x, y: best.y, z: best.z, yaw, rises: { x: best.dx, z: best.dz }, ways } : null;
}
