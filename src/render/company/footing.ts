/**
 * Where a small animal that keeps the investigator company may set its feet, and what the lens sees of it (2027-01-02; docs/OUTSIDENESS.md 8.4): the open ground, the tops of walls as
 * they are drawn (perches.ts), and the places behind something where it comes out and is gone again. It walks round what stands about, and through nothing. Read-only on the simulation.
 */

import * as THREE from 'three';
import type { V3 } from '../../core/geom';
import { SIM, WORLD } from '../../data/tuning';
import { isBroken } from '../../systems/breakables';
import type { Game } from '../../systems/components';
import { propKey } from '../../world/breakables';
import { chunkContent } from '../../world/chunks';
import { colliderGap, raycast, type Collider } from '../../world/colliders';
import { inlandWater } from '../../world/inlandWater';
import type { Prop } from '../../world/props';
import { roadShare } from '../../world/regionPlan';
import { trodden } from '../../world/shutInAt';
import { inDungeon } from '../../world/terrain';
import { chunkOf } from '../../world/worldMap';
import { drawnOf, under } from '../perches';

const solid = (c: Collider): boolean => !c.fall;
const top = (c: Collider): readonly [number, number] => (c.kind === 'box' ? [c.min.y, c.max.y] : [c.y0, c.y1]);

/** The ground there, or null where nobody walks: in water, under the earth, or too near what stands. */
export function footAt(g: Game, x: number, z: number, room = 0.14): number | null {
  if (inDungeon(x, z)) return null;
  const y = g.world.ground(x, z);
  if (y < (inlandWater(x, z) ?? WORLD.seaLevel) + 0.02) return null;
  for (const c of [...g.world.colliders, ...(g.world.near?.(x - 1, z - 1, x + 1, z + 1) ?? [])]) {
    const [y0, y1] = top(c);
    if (solid(c) && !g.world.off.has(c) && y0 < y + 0.3 && y1 > y + 0.06 && colliderGap(c, x, z) < room) return null;
  }
  return y;
}

/** Whether the ground there is bare (a road, a street, a worn place), so that grass does not hide something a hand high. */
export function bareAt(x: number, z: number): boolean {
  const { roads, region } = chunkContent(chunkOf(x), chunkOf(z));
  return roadShare(roads, x, z) > 0.05 || (!!region && trodden(region, x, z));
}

/** Whether it gets from the one to the other straight on: nothing between, and no bank too steep. */
export function wayTo(g: Game, a: V3, x: number, z: number): boolean {
  const d = Math.hypot(x - a.x, z - a.z);
  let y = a.y;
  for (let s = 0.3; s < d + 0.3; s += 0.3) {
    const k = Math.min(1, s / Math.max(d, 1e-6));
    const foot = footAt(g, a.x + (x - a.x) * k, a.z + (z - a.z) * k);
    if (foot === null || Math.abs(foot - y) > 0.34) return false;
    y = foot;
  }
  return true;
}

/** What the lens has of the world now. */
export class Sight {
  private readonly frustum = new THREE.Frustum();
  private readonly m = new THREE.Matrix4();
  private readonly ball = new THREE.Sphere();
  readonly eye = new THREE.Vector3();

  constructor(private readonly g: Game) {}

  look(camera: THREE.Camera): void {
    this.eye.setFromMatrixPosition(camera.matrixWorld);
    this.frustum.setFromProjectionMatrix(this.m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  }

  /** Whether any of a small body there, `tall` metres, is seen: in the picture's frame, a hand's breadth more, and nothing before it. */
  sees(x: number, y: number, z: number, tall: number): boolean {
    this.ball.center.set(x, y + tall / 2, z);
    this.ball.radius = tall + 0.35;
    if (!this.frustum.intersectsSphere(this.ball)) return false;
    const { eye, g } = this;
    const d = Math.hypot(x - eye.x, z - eye.z) || 1;
    const [sx, sz] = [(-(z - eye.z) / d) * tall, ((x - eye.x) / d) * tall];
    for (const [side, up] of [[0, tall], [0, 0.06], [1, tall / 2], [-1, tall / 2]] as const) {
      if (raycast(g.world, eye, { x: x + sx * side, y: y + up, z: z + sz * side }, solid) > 0.985) return true;
    }
    return false;
  }
}

/** A place out of sight from which it gets to `to` (or to which it gets from there), `from` to `far` metres from `about`, the nearer `ahead` (radians) the better; null, if there is none now. */
export function hidden(g: Game, sight: Sight, about: V3, [from, far]: readonly [number, number], ahead: number, spread: number, tall: number, seed: number, to?: V3): V3 | null {
  let [best, least]: [V3 | null, number] = [null, Infinity];
  for (let i = 0; i < 44; i++) {
    const k = (i * 0.618034 + seed * 0.37) % 1;
    const off = (k * 2 - 1) * spread;
    const d = from + (far - from) * ((i * 0.754878 + seed * 0.71) % 1);
    const [x, z] = [about.x + Math.sin(ahead + off) * d, about.z + Math.cos(ahead + off) * d];
    const cost = Math.abs(off) * 2 + Math.abs(d - (from + far) / 2) * 0.3;
    if (cost >= least) continue;
    const y = footAt(g, x, z, 0.2);
    if (y === null || sight.sees(x, y, z, tall + 0.1)) continue;
    if (to && !wayTo(g, { x, y, z }, to.x, to.z) && !wayTo(g, { x, y, z }, (x + to.x) / 2 + (to.z - z) * 0.3, (z + to.z) / 2 - (to.x - x) * 0.3)) continue;
    [best, least] = [{ x, y, z }, cost];
  }
  return best;
}

/** The top of a wall, as a way along it: points a step apart, from one end to the other. */
export interface Ledge { pts: readonly V3[]; of: Prop }

const walls = new WeakMap<Prop, Ledge | null>();
const LEDGE = { high: [0.45, 1.65], long: 1.5, step: 0.25, rough: 0.17 } as const;

/** The longest even way along a wall's top, as the wall is drawn; null for what is none. */
function ledgeOf(p: Prop, region: string | undefined): Ledge | null {
  const kept = walls.get(p);
  if (kept !== undefined) return kept;
  const d = drawnOf(p, region);
  let [run, best]: [V3[], V3[]] = [[], []];
  const [s, c] = [Math.sin(p.yaw), Math.cos(p.yaw)];
  for (let u = -p.w + 0.18; u <= p.w - 0.18; u += LEDGE.step) {
    const [x, z] = [p.x + u * c, p.z - u * s];
    const y = under(d, x, z, p.y + p.h, false, { below: 0.5, above: 0.5 });
    const last = run.at(-1);
    if (y === null || (last && Math.abs(last.y - y) > LEDGE.rough)) run = [];
    if (y !== null) run.push({ x, y, z });
    if (run.length > best.length) best = [...run];
  }
  const ledge = (best.length - 1) * LEDGE.step >= LEDGE.long ? { pts: best, of: p } : null;
  walls.set(p, ledge);
  return ledge;
}

const like = (p: Prop): boolean => (p.kind === 'wall' || p.kind === 'ruin' || (p.kind === 'set' && !!p.set && !p.set.walk && p.w > 0.9 && p.d < 0.75)) && p.h >= LEDGE.high[0] && p.h <= LEDGE.high[1] && p.w * 2 >= LEDGE.long;

/** The walls about `at` it could go along, nearest first. At most one that was never looked at before is measured in a call. */
export function ledgesNear(g: Game, at: V3, reach: number): Ledge[] {
  const out: [Ledge, number][] = [];
  let fresh = 0;
  for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) {
    const chunk = chunkContent(chunkOf(at.x) + i, chunkOf(at.z) + k);
    for (const p of chunk.props) {
      if (!like(p) || Math.hypot(p.x - at.x, p.z - at.z) > reach + p.w || isBroken(g, propKey(p))) continue;
      if (!walls.has(p) && ++fresh > 1) continue;
      const l = ledgeOf(p, (chunk.region ?? chunk.coast)?.id);
      if (l) out.push([l, Math.min(...[l.pts[0]!, l.pts.at(-1)!].map((e) => Math.hypot(e.x - at.x, e.z - at.z)))]);
    }
  }
  return out.filter(([, d]) => d < reach).sort((a, b) => a[1] - b[1]).map(([l]) => l);
}

/** Frames a second the clips are made for. */
export const HZ = SIM.hz;
