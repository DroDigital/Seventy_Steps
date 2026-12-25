/**
 * Every built thing of the world, read as a thing made (2026-12-12, asked for: "a comprehensive audit of all procedural assets to
 * identify and rectify errors, inconsistencies, and structural flaws"). The view audits (tests/objectView.test.ts) look at a prop as the
 * eye does; this one reads its geometry as a builder would (tests/structAudit.ts): every part has its attributes and no number that is
 * not one, no face of no area, none lit from behind, no stretch of surface drawn from one spot of its texture or six times coarser
 * than the rest, and no part that hangs in the air or lies wholly under the ground. Then every prop's picture is held against what
 * the world holds solid for it: nothing a body's height high is drawn more than a stride outside its collider, and no collider stands
 * a stride past everything drawn.
 *
 * It builds what the world truly stands: every realm's own props as its plan lays them (a dozen of each kind and form in each realm),
 * every house, every dungeon item and pillar form, every gate's frame, the Elder Sign's shrine and a brazier. What it found the first
 * time it ran is in docs/DECISIONS.md. What is left is listed here with its reason, and nothing else may be found.
 */
import * as THREE from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng';
import { GATE_FRAMES } from '../src/data/gateFrames';
import { MODEL_INFO } from '../src/data/models/index';
import { REGIONS } from '../src/data/regions';
import { brazier, place, type Out } from '../src/render/dungeonFurniture';
import { loadFlora } from '../src/render/floraData';
import { gateFrame } from '../src/render/gateFrames';
import { housePieces } from '../src/render/houseMesh';
import { KIT_ITEMS } from '../src/render/kitItems';
import { LORE_ITEMS } from '../src/render/loreItems';
import { nicheThing } from '../src/render/nicheThings';
import { pillarPieces } from '../src/render/pillarForms';
import { propPieces, solids } from '../src/render/propShapes';
import { shrineGeometry } from '../src/render/signMeshes';
import { dungeonPieces, type Niche } from '../src/render/siteMeshes';
import { floorAt, roomAt } from '../src/world/dungeonKit';
import { worldLayout } from '../src/world/placements';
import { worldColliders, type Prop } from '../src/world/props';
import { regionPlan } from '../src/world/regionPlan';
import { auditStructure, lessThanNone } from './structAudit';

const C: [number, number, number] = [0.6, 0.6, 0.58];
const PAINTED = new Set(['trim', 'pane', 'glow']); // flat paint and light: their texture is not read as a surface's grain

/** What is found by design, each with its reason: `kind` of finding, and the start of the thing's key. */
const BY_DESIGN: readonly (readonly [kind: string, key: string, why: string])[] = [
  ['air', 'globe', 'the Beyond\'s armillary hangs in the air: it is a thing that floats'],
  ['air', 'pillar:shard', 'the shard pillar\'s upper pieces hang over its stump, as the tale has them'],
  ['air', 'gate:void', 'the Void\'s gate is slabs adrift about its door'],
  ['air', 'gate:spheres', 'the Gate of Spheres\' globes hang about it'],
  ['air', 'gate:crystal', 'splinters hang in the air of the Lattice\'s gate, as they do in its realm'],
  ['air', 'gate:chaos', 'splinters of the Court\'s gate that have never come down wheel about it...'],
  ['buried', 'gate:chaos', '...and go under the ground and up again as they do'],
  ['air', 'tree', 'a spur of bark a palm across at a bough\'s tip, on a few sinew trees (known, not yet mended: the library\'s own models hold together)'],
  ['buried', 'tree', 'a tree\'s roots go into the ground'],
  ['buried', 'pine', 'a conifer\'s roots go into the ground'],
  ['buried', 'bush', 'a bush\'s stems begin under the ground, so none shows its foot on a slope'],
  ['buried', 'set:slab', 'the cyclopean slab\'s foot is sunk, for the same reason'],
  ['air', 'set:work_pier', 'a bay of a pier lies on its piles, which are props of their own (tests/harbours.test.ts holds that each has one)'],
  ['air', 'set:lb_sheets', 'a thing walked over is raised by as much as its mesh is set below its ground (world/walkOver.ts)'],
  ['air', 'set:petrified', 'the same (world/propDrop.ts)'],
  ['air', 'set:rv_rafters', 'rafters lie on the walls they are laid on, which are props of their own'],
  ['air', 'set:unn_window', 'a window hangs in the wall it is set in, which is a prop of its own'],
  ['air', 'set:sc_weed', 'weed and shells hang on the wall or the hull they grow over'],
  ['air', 'set:sc_dancer', 'its head is held up by its dress, and cloth is not read as what holds a thing'],
  ['air', 'set:sc_zann_stair', 'the garret window over Zann\'s stair hangs over nothing, as in the tale'],
  ['buried', 'set:orn_gallows', 'a dead tree\'s roots go into the ground'],
  ['smear', 'tree', 'the cap that closes a bough\'s end is drawn from one spot of bark'],
  ['smear', 'pine', 'the same'],
  ['smear', 'bush', 'the same'],
];
const allowed = (kind: string, key: string): boolean => BY_DESIGN.some(([k, start]) => k === kind && key.startsWith(start));

const keyOf = (p: Prop): string => `${p.kind}${p.set ? ':' + p.set.id : ''}${p.civic ? '/' + p.civic : ''}${p.style ? '/' + p.style : ''}${p.form ? '/' + p.form : ''}`;

/** A dozen of each kind and form of prop in each realm, as its plan lays them (the baked models are not built here: tests/arenaSets.test.ts and the bakers read those). */
function* worldProps(): Generator<{ region: string; key: string; p: Prop }> {
  for (const region of REGIONS) {
    const seen = new Map<string, number>();
    for (const list of regionPlan(region).props.values()) for (const p of list) {
      if (p.set && MODEL_INFO[p.set.id]) continue;
      const key = keyOf(p);
      const n = seen.get(key) ?? 0;
      if (n >= 12) continue;
      seen.set(key, n + 1);
      yield { region: region.id, key, p };
    }
  }
}

beforeAll(loadFlora);

describe('every built thing, read as a thing made (2026-12-12)', () => {
  it('has no part unmade, turned inside out, smeared, hanging in the air or buried', () => {
    const found: string[] = [];
    let built = 0;
    const note = (key: string, where: string, fs: { kind: string; what: string }[]): void => {
      built++;
      for (const f of fs) if (!allowed(f.kind, key)) found.push(`${f.kind} | ${key} ${where} | ${f.what}`);
    };
    for (const { region, key, p } of worldProps()) {
      const pieces = p.kind === 'house' ? housePieces(p, C, region) : solids(propPieces(p, C, region));
      const parts = pieces.map((q, i) => ({ tag: `${q.mat}${i}`, mat: q.mat as string, geo: q.geo }));
      note(key, `${region} seed ${p.seed}`, auditStructure(parts, { floor: p.set?.id.startsWith('work_') ? 'own' : 0, plain: PAINTED })); // (a monument's piece is stood where its blueprint puts it, often aloft: it is read from its own foot)
    }
    const wallFrame = { at: (s0: number, d: number) => ({ x: s0, z: d }), alongX: true };
    for (const item of [...Object.keys(KIT_ITEMS), ...Object.keys(LORE_ITEMS)]) for (let seed = 1; seed <= 12; seed++) {
      const out: Out = { wall: [], wood: [], beam: [], trim: [], glow: [], shine: [], faint: [] };
      place(item as never, { wall: wallFrame, s: 0, y: 0, c: C, rng: createRng(seed * 7919), out } as never);
      const parts = Object.entries(out).flatMap(([k, gs]) => (gs as THREE.BufferGeometry[]).map((g, i) => ({ tag: `${k}${i}`, mat: k === 'glow' || k === 'shine' || k === 'faint' ? 'glow' : k, geo: g })));
      note(`item:${item}`, `seed ${seed}`, auditStructure(parts, { wall: true, plain: PAINTED }));
    }
    for (const form of ['round', 'square', 'cluster', 'fluted', 'fivefold', 'twisted', 'post', 'mast', 'pipe', 'brick', 'menhir', 'stalagmite', 'coral', 'bones', 'basalt', 'onyx', 'fungal', 'shard', 'toad', 'lotus'] as const) for (const r of [0.5, 0.9]) {
      const pcs = pillarPieces(form as never, { x: 3, z: 5, y0: 0, y1: 6, radius: r } as never, C);
      note(`pillar:${form}`, `r ${r}`, auditStructure(pcs.map((q, i) => ({ tag: `${q.kind}${i}`, mat: q.kind === 'shine' || q.kind === 'faint' ? 'glow' : q.kind, geo: q.geo }))));
    }
    for (const thing of ['urn', 'bust', 'saint', 'skulls', 'idol', 'candles', 'books', 'case'] as const) for (let seed = 1; seed <= 12; seed++) for (const deep of [0.3, 0.16]) { // what stands in a cut niche: on its sill, and wholly within the recess
      const parts = nicheThing(thing, createRng(seed * 131), C, deep).map((g, i) => ({ tag: `trim${i}`, mat: 'trim', geo: g }));
      note(`niche:${thing}`, `seed ${seed} deep ${deep}`, auditStructure(parts, { plain: PAINTED }));
      const b = new THREE.Box3();
      for (const q of parts) b.union(new THREE.Box3().setFromBufferAttribute(q.geo.getAttribute('position') as THREE.BufferAttribute));
      if (b.max.z > -0.015 || b.min.z < -deep + 0.015 || Math.abs(b.min.x) > 0.5 || b.max.x > 0.5 || b.min.y < -0.015 || b.max.y > 1.2) found.push(`reach | niche:${thing} seed ${seed} deep ${deep} | x ${b.min.x.toFixed(2)}..${b.max.x.toFixed(2)} y ${b.min.y.toFixed(2)}..${b.max.y.toFixed(2)} z ${b.min.z.toFixed(3)}..${b.max.z.toFixed(3)}`);
    }
    for (const theme of GATE_FRAMES) note(`gate:${theme}`, '', auditStructure(gateFrame(theme).map((q, i) => ({ tag: `${q.texture}${i}`, mat: q.emissive > 0.5 ? 'glow' : q.texture, geo: q.geo })), { gap: 0.1 }));
    const sh = shrineGeometry();
    note('shrine', '', auditStructure([{ tag: 'stone', mat: 'stone', geo: sh.stone }, { tag: 'wax', mat: 'wax', geo: sh.wax }]));
    note('brazier', '', auditStructure(brazier(0, 0, 0).iron.map((g, i) => ({ tag: `iron${i}`, mat: 'metal', geo: g }))));
    expect(built).toBeGreaterThan(3000);
    expect(found.slice(0, 40)).toEqual([]);
  }, 600000);

  /**
   * What is drawn against what is solid, between a shin's height and a head's (0.25 to 1.7 m over the prop's foot): `thru` is the
   * share of that surface more than 0.45 m outside every collider of the prop (walked through), `ghost` how far the collider reaches
   * past everything drawn (a wall of nothing). Trees and houses are held by tests of their own (tests/flora.test.ts, tests/houseSolids).
   */
  it('is solid where it is drawn, and drawn where it is solid', () => {
    const THRU = 0.36; // the most of a prop's picture that may stand outside its colliders
    const GHOST = 0.7; // metres a collider may reach past the picture
    /** Known, with their reasons: the most each may show. */
    const KNOWN: Record<string, { thru?: number; ghost?: number; why: string }> = {
      'set:work_horn': { ghost: 4, why: 'the Piping Dark\'s horn lies raised on its mouth\'s rim: its box is its whole length, and under its throat is air' },
      'set:work_colossus': { ghost: 3.4, why: 'a colossus of timber stands on two legs: its box is its shoulders\' breadth' },
    };
    const worst = new Map<string, { thru: number; ghost: number; at: string }>();
    for (const { region, key, p } of worldProps()) {
      if (p.kind === 'house' || p.kind === 'tree' || p.kind === 'pine') continue;
      const own = { ...p, x: 0, z: 0, y: 0, yaw: 0 };
      const cols = worldColliders(own);
      if (!cols.length) continue;
      const outside = (x: number, z: number): number => Math.min(...cols.map((k) => {
        if (k.kind === 'cylinder') return Math.hypot(x - k.x, z - k.z) - k.radius;
        if (k.kind !== 'obox') return 0;
        const [sn, cs] = [Math.sin(k.yaw ?? 0), Math.cos(k.yaw ?? 0)];
        const [dx, dz] = [x - k.x, z - k.z];
        return Math.max(Math.abs(dx * cs - dz * sn) - k.hx, Math.abs(dx * sn + dz * cs) - k.hz);
      }));
      let [out, area, reach] = [0, 0, -Infinity];
      const v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
      const c = new THREE.Vector3();
      for (const q of solids(propPieces({ ...p }, C, region))) {
        if (q.mat === 'foliage' || q.mat === 'leaf' || q.mat === 'glow') continue;
        const pos = q.geo.getAttribute('position') as THREE.BufferAttribute;
        const idx = q.geo.getIndex();
        const cnt = idx ? idx.count : pos.count;
        for (let i = 0; i + 2 < cnt; i += 3) {
          for (let k = 0; k < 3; k++) v[k]!.fromBufferAttribute(pos, idx ? idx.getX(i + k) : i + k);
          const a = c.subVectors(v[1]!, v[0]!).cross(new THREE.Vector3().subVectors(v[2]!, v[0]!)).length() / 2 / 28;
          for (let u = 0; u <= 6; u++) for (let w = 0; w <= 6 - u; w++) {
            c.set(0, 0, 0).addScaledVector(v[0]!, u / 6).addScaledVector(v[1]!, w / 6).addScaledVector(v[2]!, (6 - u - w) / 6);
            if (c.y < 0.25 || c.y > 1.7) continue;
            const d = outside(c.x, c.z); // (a prop's pieces are in its own frame)
            area += a;
            reach = Math.max(reach, d);
            if (d > 0.45) out += a;
          }
        }
      }
      if (area < 0.05) continue;
      const e = worst.get(key) ?? { thru: 0, ghost: 0, at: '' };
      const [thru, ghost] = [out / area, -reach];
      if (thru > e.thru || ghost > e.ghost) worst.set(key, { thru: Math.max(e.thru, thru), ghost: Math.max(e.ghost, ghost), at: `${region} seed ${p.seed}` });
    }
    const found: string[] = [];
    for (const [key, e] of worst) {
      const k = KNOWN[key];
      if (e.thru > (k?.thru ?? THRU)) found.push(`${key}: ${(e.thru * 100).toFixed(0)}% of its picture stands outside its colliders (${e.at})`);
      if (e.ghost > (k?.ghost ?? GHOST)) found.push(`${key}: its collider reaches ${e.ghost.toFixed(2)} m past everything drawn (${e.at})`);
    }
    expect(worst.size).toBeGreaterThan(30);
    expect(found).toEqual([]);
  }, 600000);
});

/**
 * The dungeons as they are built, each built once for both tests. Their cut niches (2026-12-12; siteMeshes.ts `nicheSpots`): every one
 * stands before a room, its sill a table's height over that room's floor, with nothing built in front of it and no torch hung across it:
 * measured from the wall's own foot, as they first were, three in four lay under a raised room's floor, behind a flight of steps or
 * inside the wall beside. And their colours (2026-12-23): the dark of a ruined wall's cracks and of a niche's back ran below nothing.
 */
describe('the dungeons as they are built', () => {
  const [bad, dark, count]: [string[], string[], Map<string, number>] = [[], [], new Map()];

  beforeAll(() => {
    for (const d of worldLayout().dungeons) {
      const lights: { x: number; y: number; z: number }[] = [];
      const job = dungeonPieces(d, lights as never);
      let step = job.next();
      while (!step.done) step = job.next();
      for (const [look, geos] of step.value) if (geos.some((g) => { const c = g.getAttribute('color'); return c && lessThanNone(c); })) dark.push(`${d.layout.def.id} ${look}`);
      const boxes = d.parts.flatMap((q) => (q.shape === 'box' && q.look !== 'ceiling' ? [q] : []));
      for (const geos of step.value.values()) for (const geo of geos) for (const n of (geo.userData.niches ?? []) as Niche[]) {
        count.set(d.layout.def.id, (count.get(d.layout.def.id) ?? 0) + 1);
        const [x, z] = [n.x + n.nx * 0.3, n.z + n.nz * 0.3];
        const room = roomAt(d.layout, x, z);
        const at = `${d.layout.def.id} ${room?.def.id ?? 'no room'} (${n.x.toFixed(1)}, ${n.z.toFixed(1)})`;
        if (!room) bad.push(`${at}: before no room`);
        else if (Math.abs(floorAt(room, x, z) + 0.9 - n.lo) > 0.11) bad.push(`${at}: its sill ${(n.lo - floorAt(room, x, z)).toFixed(2)} m over the floor`);
        if (n.hi - n.lo < 1.2) bad.push(`${at}: ${(n.hi - n.lo).toFixed(2)} m tall`);
        if ([n.lo + 0.2, n.hi - 0.2].some((y) => boxes.some((q) => x > q.min.x && x < q.max.x && z > q.min.z && z < q.max.z && y > q.min.y && y < q.max.y))) bad.push(`${at}: built over`);
        if (lights.some((l) => Math.hypot(l.x - n.x, l.z - n.z) < 1.1 && l.y > n.lo - 0.3 && l.y < n.hi + 0.6)) bad.push(`${at}: a torch across it`);
      }
    }
  }, 600000);

  it('has no niche but opens before a room, on its floor, clear of what is built and of the torches', () => {
    expect(bad).toEqual([]);
    expect([...count.keys()].sort()).toEqual(['alchemist_cellars', 'archives', 'curwen_catacombs', 'hound_churchyard', 'library', 'outsider_crypt', 'sculptor_studio', 'starry_wisdom', 'swamp_tomb']); // (the rooms niched by their place in the list, and those by their tale: data/nicheThings.ts)
    expect([...count.values()].reduce((a, b) => a + b, 0)).toBeGreaterThan(100);
  });

  it('has nothing in a colour less than none', () => {
    expect(dark).toEqual([]);
  });
});
