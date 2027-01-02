/**
 * Where the points of interest stand (round 61; data/pois.ts): each at the ground laid for it (a monument's: monumentPlan.ts; a secret's
 * scene: scenePlan.ts) or, with none, at its spot on the land (poiSpots.ts), with the guard that stands about it (posts like any other foe's, and so kept, rested and saved as theirs are), the place its chest
 * is set down, its maze of walls, what else is raised about it, and the thing somebody sends one there for (errandSpots.ts). Planned after everything else in the region, on streams of its own,
 * so that no earlier prop, post or id moves. Pure: no Three.js.
 */

import type { XZ } from '../core/geom';
import { createRng, type Rng } from '../core/rng';
import { bodyOf } from '../data/bodies';
import { errandAt } from '../data/errands';
import { poisOf, type PoiDef } from '../data/pois';
import type { RegionDef } from '../data/regions';
import { getEntity } from '../data/registry';
import { START_SIGN } from '../data/sites';
import { POI, WORLD } from '../data/tuning';
import { errandSpot } from './errandSpots';
import type { Feature } from './features';
import { monumentOf, type MonumentPlace } from './monumentPlan';
import { FIRST_HOUR, gentle, groundOf } from './planSpawns';
import { CELLS, MAZE_HALF, spots } from './poiSpots';
import { worldLayout, type SpawnPoint } from './placements';
import { makeProp, type Prop } from './props';
import { mazeScene, sceneOf, type ScenePlace } from './scenePlan';

export { CELLS, MAZE_HALF } from './poiSpots';

export interface PoiSite {
  def: PoiDef;
  x: number;
  z: number;
  r: number; // metres: how far its influence reaches (its feature's footprint, or a maze's half-width)
  chest: XZ | null; // where the hoard is set down, if it has one
  flask: XZ | null; // where its flasks of lamp oil lie, if it has any (round 106)
  keep: XZ | null; // where its keepsake lies, if it has one (data/keepsakes.ts)
  vessel: XZ | null; // where an oil for the lantern lies, if it has one (data/lanternOils.ts)
  errand: XZ | null; // where the thing somebody sends one here for lies (data/errands.ts; 2026-12-27)
  yaw: number; // the way it looks
  fx?: { x: number; y: number; z: number; r?: number }; // where its phenomenon stands, if its scene says (world/sceneKit.ts `fx`), and how far that reaches
}

/** Ground laid for a place before this is planned: a monument's (monumentPlan.ts), or a secret's scene (scenePlan.ts). */
type Laid = Pick<MonumentPlace, 'x' | 'z' | 'front' | 'radius' | 'posts' | 'chest' | 'flask'> & Partial<Pick<ScenePlace, 'r' | 'keep' | 'vessel' | 'fx'>>;

export interface PoiPlan {
  sites: PoiSite[];
  props: Prop[];
  spawns: SpawnPoint[];
}

const SEED = 0x70c1;
const hashOf = (s: string): number => [...s].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261) >>> 0;

/** The passages of a maze: walls kept between cells, carved by a walk that never closes on itself, with its mouth in the south wall. */
export function mazeWalls(rng: Rng): { right: boolean[][]; up: boolean[][]; mouth: number } {
  const right = Array.from({ length: CELLS }, () => Array<boolean>(CELLS).fill(true)); // a wall on the east side of cell (i, j)
  const up = Array.from({ length: CELLS }, () => Array<boolean>(CELLS).fill(true)); // a wall on the north side of cell (i, j)
  const seen = new Set<number>([0]);
  const stack: [number, number][] = [[0, 0]];
  while (stack.length) {
    const [i, j] = stack[stack.length - 1];
    const opts = ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const).filter(([a, b]) => i + a >= 0 && j + b >= 0 && i + a < CELLS && j + b < CELLS && !seen.has((i + a) * CELLS + j + b));
    if (!opts.length) {
      stack.pop();
      continue;
    }
    const [a, b] = opts[Math.floor(rng() * opts.length)];
    if (a === 1) right[i][j] = false;
    else if (a === -1) right[i - 1][j] = false;
    else if (b === 1) up[i][j] = false;
    else up[i][j - 1] = false;
    seen.add((i + a) * CELLS + j + b);
    stack.push([i + a, j + b]);
  }
  return { right, up, mouth: Math.floor(rng() * CELLS) };
}

/** A maze's centre of cell (i, j), and its walls as props: runs of wall along each line, the outer wall open at the mouth. */
function mazeProps(cx: number, cz: number, rng: Rng): { props: Prop[]; cell: (i: number, j: number) => XZ } {
  const { right, up, mouth } = mazeWalls(rng);
  const c = POI.cell;
  const [x0, z0] = [cx - MAZE_HALF, cz - MAZE_HALF];
  const props: Prop[] = [];
  const wall = (x: number, z: number, half: number, along: 'x' | 'z', a: number): void => void props.push(makeProp('wall', x, z, rng, along === 'x' ? 0 : -Math.PI / 2, [half + (along === 'x' ? 0.38 : 0.235), 0.3 - (a % 4) * 0.008, POI.walls])); // (no two that lap in one plane)
  for (let line = 0; line <= CELLS; line++) {
    for (const along of ['x', 'z'] as const) {
      for (let k = 0, run = 0; k <= CELLS; k++) {
        const solid = k < CELLS && (along === 'x'
          ? (line === 0 ? k !== mouth : line === CELLS ? true : up[k][line - 1]) // the lines running east: the south wall (its mouth open), the north wall, and the walls over each cell
          : (line === 0 || line === CELLS ? true : right[line - 1][k])); // the lines running north
        if (solid) run++;
        else if (run) {
          for (let a = 0; a < run; a += 2) { // in pieces of two passages at most, each standing on the ground at its own middle (a long run on a slope would float at one end and sink at the other)
            const half = (Math.min(2, run - a) * c) / 2;
            const mid = (k - run + a) * c + half;
            if (along === 'x') wall(x0 + mid, z0 + line * c, half, 'x', a);
            else wall(x0 + line * c, z0 + mid, half, 'z', a);
          }
          run = 0;
        }
      }
    }
  }
  return { props, cell: (i, j) => ({ x: x0 + (i + 0.5) * c, z: z0 + (j + 0.5) * c }) };
}

/** `open`: whether (x, z) may be built or stood on at all (not on a site's ground, nor on the trail to an arena's gate; regionPlan.ts). */
export function planPois(region: RegionDef, features: readonly Feature[], props: readonly Prop[], posts: readonly SpawnPoint[], defs: readonly PoiDef[] = poisOf(region.id), open: (x: number, z: number) => boolean = () => true): PoiPlan {
  const plan: PoiPlan = { sites: [], props: [], spawns: [] };
  if (!defs.length) return plan;
  const base = groundOf(region, props);
  const w = worldLayout();
  const start = w.signs.find((s) => s.id === START_SIGN);
  const early = (x: number, z: number): boolean => !!start && Math.hypot(start.x - x, start.z - z) < FIRST_HOUR;
  const found: { def: PoiDef; x: number; z: number; r: number; yaw: number; rng: Rng; maze?: ReturnType<typeof mazeProps>; work?: Laid }[] = [];
  const spotOf = spots(region, features, props, posts, open);
  for (const def of defs) {
    const rng = createRng(hashOf(def.id) ^ SEED ^ WORLD.seed);
    const work: Laid | undefined = 'site' in def.at ? monumentOf(def.id) : sceneOf(region.id, def.id); // ground laid for it already, its pieces among `props`: a monument's, or a secret's scene
    const spot = 'site' in def.at ? work && { x: work.x, z: work.z, r: work.radius } : work ? { x: work.x, z: work.z, r: work.r ?? work.radius } : spotOf(def);
    if (!spot) continue;
    const maze = def.maze ? mazeProps(spot.x, spot.z, rng) : undefined;
    const dressed = maze && mazeScene(region, def, spot, maze.cell); // what stands in its passages (scenePlan.ts)
    if (maze) plan.props.push(...maze.props, ...(dressed?.props ?? []));
    for (const [kind, n] of def.dress ?? []) {
      for (let k = 0, tries = 0; k < n && tries < n * 12; tries++) {
        const [a, d] = [rng() * 6.2832, 2 + rng() * Math.max(2, spot.r * 0.8)];
        const [x, z] = [spot.x + Math.sin(a) * d, spot.z + Math.cos(a) * d];
        if (!base.clear(x, z) || !open(x, z) || posts.some((p) => Math.hypot(p.at.x - x, p.at.z - z) < 3)) continue;
        plan.props.push(makeProp(kind, x, z, rng));
        k++;
      }
    }
    found.push({ def, x: spot.x, z: spot.z, r: spot.r, yaw: work ? Math.atan2(work.front.x, work.front.z) : 'yaw' in spot ? spot.yaw : 0, rng, maze, work: work ?? dressed });
  }
  const set = groundOf(region, [...props, ...plan.props]); // with what was just raised in it
  for (const { def, x, z, r, yaw, rng, maze, work } of found) {
    const clear = 'near' in def.at && def.at.as === 'shore' ? set.ashore : set.clear;
    const free = (p: XZ, own?: XZ | null): boolean => (p === own ? set.laid : clear)(p.x, p.z) && open(p.x, p.z) && !set.beyond(p.x, p.z); // (`own`: where its scene has it; not shut in a house's wing: round 112)
    let chest: XZ | null = null;
    if (def.hoard) {
      const tries = maze ? [maze.cell(CELLS >> 1, CELLS >> 1), maze.cell(CELLS >> 1, (CELLS >> 1) + 1), maze.cell((CELLS >> 1) + 1, CELLS >> 1)] : [...(work?.chest ? [work.chest] : []), { x, z }, ...Array.from({ length: 30 }, (_, k) => ({ x: x + Math.sin(k * 1.9) * (1.5 + (k % 5) * r * 0.1), z: z + Math.cos(k * 1.9) * (1.5 + (k % 5) * r * 0.1) })), ...Array.from({ length: 60 }, (_, k) => ({ x: x + Math.sin(k * 2.4) * (3 + (k % 6) * r * 0.12), z: z + Math.cos(k * 2.4) * (3 + (k % 6) * r * 0.12) }))]; // (and further out, only where the near ground is crowded: a landmark's pyramids)
      chest = tries.find((p) => free(p, work?.chest)) ?? null;
    }
    let flask: XZ | null = null;
    if (def.flasks) { // a flask or two of lamp oil lie about the heart, clear of the chest (round 106)
      const spots = [...(work?.flask ? [work.flask] : []), ...Array.from({ length: 48 }, (_, k) => ({ x: x + Math.cos(k * 2.3 + 0.7) * (2.5 + (k % 6) * r * 0.1), z: z + Math.sin(k * 2.3 + 0.7) * (2.5 + (k % 6) * r * 0.1) }))];
      flask = spots.find((p) => free(p, work?.flask) && (!chest || Math.hypot(p.x - chest.x, p.z - chest.z) > 2)) ?? null;
    }
    const apart = (p: XZ, q: XZ | null): boolean => !q || Math.hypot(p.x - q.x, p.z - q.z) > 2;
    let keep: XZ | null = null;
    if (def.keep) { // its keepsake lies at the heart too, clear of the chest and the flasks (no foe's post is moved for it: the land is as it was)
      const mid = CELLS >> 1;
      const spots = maze ? [maze.cell(mid, mid + 1), maze.cell(mid + 1, mid), maze.cell(mid - 1, mid), maze.cell(mid, mid - 1), maze.cell(mid, mid)] : [...(work?.keep ? [work.keep] : []), ...Array.from({ length: 96 }, (_, k) => ({ x: x + Math.cos(k * 2.3 + 3.6) * (2.5 + (k % 8) * r * 0.1), z: z + Math.sin(k * 2.3 + 3.6) * (2.5 + (k % 8) * r * 0.1) }))];
      keep = spots.find((p) => free(p, work?.keep) && apart(p, chest) && apart(p, flask)) ?? null;
    }
    let vessel: XZ | null = null;
    if (def.vessel) { // an oil for the lantern, clear of all three
      const apart = (p: XZ, q: XZ | null): boolean => !q || Math.hypot(p.x - q.x, p.z - q.z) > 1.8;
      const spots = [...(work?.vessel ? [work.vessel] : []), ...Array.from({ length: 96 }, (_, k) => ({ x: x + Math.cos(k * 2.3 + 5.1) * (2.5 + (k % 8) * r * 0.1), z: z + Math.sin(k * 2.3 + 5.1) * (2.5 + (k % 8) * r * 0.1) }))];
      vessel = spots.find((p) => free(p, work?.vessel) && apart(p, chest) && apart(p, flask) && apart(p, keep)) ?? null;
    }
    plan.sites.push({ def, x, z, r, chest, flask, keep, vessel, errand: null, yaw, ...(work?.fx && { fx: work.fx }) });
    const foes = def.foes;
    if (!foes) continue;
    const cells = maze ? Array.from({ length: CELLS * CELLS }, (_, k) => maze.cell(k % CELLS, Math.floor(k / CELLS))).filter((p) => Math.hypot(p.x - x, p.z - (z - MAZE_HALF)) > 6) : null;
    for (let k = 0, tries = 0, placed = 0; placed < foes.n && tries < foes.n * 40; tries++, k++) {
      let id = foes.ids[Math.floor(rng() * foes.ids.length)];
      for (let t = 0; early(x, z) && !gentle(id) && t < 6; t++) id = foes.ids[Math.floor(rng() * foes.ids.length)];
      if (!getEntity(id) || (early(x, z) && !gentle(id))) continue;
      const fixed = work?.posts[k]; // a monument's guard stands where its blueprint posts it, first
      const a = fixed ? Math.atan2(fixed.x - x, fixed.z - z) : rng() * 6.2832;
      const at = fixed ?? (cells ? cells[Math.floor(rng() * cells.length)] : { x: x + Math.sin(a) * (2.5 + rng() * Math.max(2.5, r * 0.7)), z: z + Math.cos(a) * (2.5 + rng() * Math.max(2.5, r * 0.7)) });
      if (!(fixed ? set.laid : clear)(at.x, at.z) || !open(at.x, at.z) || plan.spawns.some((s) => Math.hypot(s.at.x - at.x, s.at.z - at.z) < 1.6) || posts.some((s) => Math.hypot(s.at.x - at.x, s.at.z - at.z) < 1.6) || (chest && Math.hypot(chest.x - at.x, chest.z - at.z) < 1.5) || (flask && Math.hypot(flask.x - at.x, flask.z - at.z) < 1.5)) continue;
      plan.spawns.push({ id: `poi:${def.id}:${placed}`, entity: id, region: region.id, at: { x: at.x, z: at.z, yaw: a }, unique: false });
      placed++;
    }
  }
  const stand = [...props, ...plan.props];
  const guards = [...posts, ...plan.spawns].map(({ at, entity }) => {
    const kind = getEntity(entity);
    return { x: at.x, z: at.z, ...(kind ? bodyOf(kind) : { radius: 0, height: 0 }) };
  });
  for (const site of plan.sites) { // and, once every guard is posted, what somebody sends one here to fetch (2026-12-27; no draw, no post moved)
    if (!errandAt(site.def.id)) continue;
    const clear = 'near' in site.def.at && site.def.at.as === 'shore' ? set.ashore : set.clear;
    site.errand = errandSpot(site, {
      props: stand,
      posts: guards,
      come: site.yaw,
      others: [site.chest, site.flask, site.keep, site.vessel],
      free: (p) => clear(p.x, p.z) && open(p.x, p.z) && !set.beyond(p.x, p.z),
    });
  }
  return plan;
}
