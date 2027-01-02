/**
 * What a film's set is built with (2026-12-25; data/film.ts): its materials, each made once for all the sets, and a kit that gathers a
 * set's still pieces by what they are made of and stands them as a few meshes, casting in the sun's map and in the lamps'. A piece
 * that moves is a mesh of its own (`thing`). Metres, y up, the floor at 0. Render only.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { LANTERN_CASTER } from '../casterScene';
import { box, tint, worldUv } from '../meshKit';
import { modelPiecesOf } from '../modelKit';
import { CASTER } from '../moonShadow';
import type { Rgb } from '../palette';
import type { PropMat } from '../propShapes';
import type { FineLook, FineName } from '../../data/filmMatter';
import { CLEAR_GLASS, createWorldMaterial, type WorldMaterialOptions } from '../worldMaterial';
import { filmed, fineMaterial, smoothMaterial } from './fine';

/** The fine ones (fine.ts), by what a set calls them. */
const FINE_OF = {
  plaster: ['distemper'],
  paint: ['distemper', { gloss: [0.3, 16, 0], polish: 0 }], // wood painted over and over
  lacquer: ['distemper', { gloss: [0.3, 18, 0], polish: 0, slope: 0.3, near: ['rubbed', 0.25, 0.2] }], // the same, rubbed down between its coats, as a hospital has it (2027-01-02: in a long lens its cabinets were of stone)
  wood: ['joinery', { gloss: [0.2, 14, 0.1], polish: 0 }],
  polish: ['joinery'],
  boards: ['planks'],
  parquet: ['herringbone'],
  runner: ['carpet'],
  tile: ['quarry'],
  glazed: ['glazed'],
  dado: ['glazed', { gloss: [0.1, 22, 0], slope: 0.35 }], // the same, the glaze worn dull by fifty years of washing (2027-01-02, the review of the ward: every joint of it was a bright dash across the picture)
  stone: ['ashlar'],
  slab: ['flags'],
  marble: ['marble'],
  brick: ['bricks'],
  shingle: ['tiles'],
  crag: ['crag'],
  trodden: ['crag', { gloss: [0.36, 24, 0], polish: 0.5 }], // the same, worn smooth by feet
  basalt: ['basalt'],
  onyx: ['basalt', { gloss: [0.8, 70, 0], polish: 1 }], // the same, polished until it is a mirror
  cloth: ['sheeting'],
  wool: ['blanket'],
  baize: ['baize'],
  plush: ['plush'],
  leather: ['hide'],
  felt: ['baize', { metres: 0.27, gloss: [0.03, 3, 0.4] }],
  hair: ['strands'], // along v (hair.ts lays it)
  flesh: ['distemper', { gloss: [0.14, 12, 0], near: ['skin', 0.32, 0.42] }], // what of somebody is made for a set, and not theirs (nightshirt.ts)
  metal: ['brass'],
  iron: ['brass', { gloss: [0.5, 20, 0.35] }],
  paper: ['laid'],
  spines: ['spines'],
  slate: ['slate'],
} as const satisfies Record<string, readonly [FineName, Partial<FineLook>?]>;
const still = { vertexColors: true, vertexSnap: false, coat: false } as const;
/** And what shines or is seen through: the world's own. */
const PLAIN = {
  wax: { texture: 'cloth', surface: 'wax', emissive: 0.12, ...still },
  glow: { texture: 'cloth', emissive: 1, ...still },
  faint: { texture: 'cloth', emissive: 0.4, ...still },
  glass: { ...CLEAR_GLASS, ...still },
} as const satisfies Record<string, WorldMaterialOptions>;
/** What is smooth and has no picture (fine.ts `smoothMaterial`): its gloss, how clear a mirror it is, how much of its own light. */
const SMOOTH = {
  shade: [[0.9, 90, 0], 0.95, 0.62], // glass about a light
  enamel: [[0.5, 40, 0], 0.72, 0],
} as const satisfies Record<string, Parameters<typeof smoothMaterial>>;
export type Matter = keyof typeof FINE_OF | keyof typeof PLAIN | keyof typeof SMOOTH;

const made = new Map<Matter, THREE.ShaderMaterial>();
export function matter(m: Matter): THREE.ShaderMaterial {
  let mat = made.get(m);
  if (!mat) made.set(m, (mat = ownMatter(m)));
  return mat;
}

/** The same, and nobody else's: for what is drawn in a way of its own (filmCloth.ts). */
export function ownMatter(m: Matter): THREE.ShaderMaterial {
  if (m in PLAIN) return filmed(createWorldMaterial(PLAIN[m as keyof typeof PLAIN]));
  if (m in SMOOTH) return smoothMaterial(...(SMOOTH[m as keyof typeof SMOOTH] as Parameters<typeof smoothMaterial>));
  const [name, more] = FINE_OF[m as keyof typeof FINE_OF] as readonly [FineName, Partial<FineLook>?];
  return fineMaterial(name, OWN_UV.has(m) ? { ...more, metres: 1 } : more);
}

/** Those whose pieces say themselves what of the picture they wear (a book its spine, a runner its breadth). */
const OWN_UV: ReadonlySet<Matter> = new Set(['spines', 'runner']);
/** Those with a grain, laid along each piece. */
const SAWN: ReadonlySet<Matter> = new Set(['wood', 'polish', 'boards']);
const BOARD = 0.4; // metres across one board of the joinery's picture: a piece narrower than one shows no joint
const CASTS_NOT: ReadonlySet<Matter> = new Set(['glow', 'faint', 'glass', 'shade']);
const OF_MODEL: Readonly<Partial<Record<PropMat, Matter>>> = { stone: 'stone', wood: 'polish', metal: 'metal', cloth: 'cloth', glow: 'glow', glass: 'glass', wax: 'wax', slab: 'slab', brick: 'brick' };

/** Puts `o` among what casts a shadow, in the sun's map and in the lamps'. */
export function casts<T extends THREE.Object3D>(o: T): T {
  o.traverse((c) => {
    if (c.userData.clear) return; // (clear glass: the light goes through it)
    c.layers.enable(CASTER);
    c.layers.enable(LANTERN_CASTER);
  });
  return o;
}

/** A geometry with the four things every still piece has and nothing else, its faces apart, so that any two can be joined. */
function plainOf(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const flat = g.index ? g.toNonIndexed() : g;
  const out = new THREE.BufferGeometry();
  const n = flat.getAttribute('position').count;
  out.setAttribute('position', flat.getAttribute('position'));
  out.setAttribute('normal', flat.getAttribute('normal'));
  out.setAttribute('uv', flat.getAttribute('uv') ?? new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  out.setAttribute('color', flat.getAttribute('color') ?? new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3));
  return out;
}

/** UVs in metres, by the plane each face lies nearest. */
const metric = (g: THREE.BufferGeometry): THREE.BufferGeometry => worldUv(plainOf(g), { x: 0, z: 0 }, 1);

/** UVs in metres with v along the piece's length, as a joiner cuts it, and each piece from a place of its own in the wood. */
function sawn(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const out = plainOf(g);
  out.computeBoundingBox();
  const { min, max } = out.boundingBox!;
  const size = max.clone().sub(min).toArray();
  const mid = max.clone().add(min).multiplyScalar(0.5).toArray();
  const order = [0, 1, 2].sort((a, b) => size[b] - size[a]);
  const [pos, normal, uv] = [out.getAttribute('position'), out.getAttribute('normal'), out.getAttribute('uv')];
  const chance = Math.abs(Math.sin(mid[0] * 12.9 + mid[1] * 78.2 + mid[2] * 37.7) * 43758.5) % 1;
  for (let i = 0; i < pos.count; i += 3) {
    const way = [0, 1, 2].map((k) => Math.abs(normal.getComponent(i, k) + normal.getComponent(i + 1, k) + normal.getComponent(i + 2, k)));
    const off = way.indexOf(Math.max(...way));
    const [along, across] = order.filter((k) => k !== off);
    const start = size[across] < BOARD ? (Math.floor(chance * 3) + 0.5) * BOARD - mid[across] : chance * 3;
    for (let v = i; v < i + 3; v++) uv.setXY(v, pos.getComponent(v, across) + start, pos.getComponent(v, along) + chance * 7.3);
  }
  return out;
}
const fitted = (m: Matter, g: THREE.BufferGeometry): THREE.BufferGeometry => (OWN_UV.has(m) ? plainOf(g) : SAWN.has(m) ? sawn(g) : metric(g));

export interface Place {
  x?: number;
  y?: number;
  z?: number;
  yaw?: number;
  scale?: number | readonly [number, number, number];
}

export function placed(g: THREE.BufferGeometry, p: Place): THREE.BufferGeometry {
  const s = p.scale ?? 1;
  if (typeof s === 'number') g.scale(s, s, s);
  else g.scale(...s);
  return g.rotateY(p.yaw ?? 0).translate(p.x ?? 0, p.y ?? 0, p.z ?? 0);
}

export interface Kit {
  readonly root: THREE.Group;
  /** Lays still pieces of one matter. */
  lay(m: Matter, ...geos: THREE.BufferGeometry[]): void;
  /** The same, each put somewhere. */
  put(m: Matter, p: Place, ...geos: THREE.BufferGeometry[]): void;
  /** A baked model of the world's, put somewhere. */
  model(id: string, p: Place, tone?: Rgb): void;
  /** A piece that moves (or comes and goes): a mesh of its own, in `parent` (the set by default). */
  thing(m: Matter, geo: THREE.BufferGeometry | THREE.BufferGeometry[], parent?: THREE.Object3D): THREE.Mesh;
  /** Stands everything laid. */
  build(): void;
  dispose(): void;
}

/** Lets go of every material under `root` that is one thing's own, and with it what hangs on it (a person's page and joints, a drawn sheet): what all the sets share is kept for the next film. */
export function letGo(root: THREE.Object3D): void {
  const shared = new Set<THREE.Material>(made.values());
  const own = new Set<THREE.Material>(); // (a body's finer and coarser cuts wear one)
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    for (const m of [o.material].flat() as THREE.Material[]) if (!shared.has(m) && !m.userData.kept) own.add(m);
  });
  for (const m of own) m.dispose();
}

export function createKit(): Kit {
  const root = new THREE.Group();
  const laid = new Map<Matter, THREE.BufferGeometry[]>();
  const own: THREE.BufferGeometry[] = [];
  const mesh = (m: Matter, geo: THREE.BufferGeometry): THREE.Mesh => {
    own.push(geo);
    const o = new THREE.Mesh(geo, matter(m));
    o.name = m; // (by which a check says what it found: tools/film_clips.mjs)
    if (m === 'glass') o.renderOrder = 2;
    return CASTS_NOT.has(m) ? o : casts(o);
  };
  const kit: Kit = {
    root,
    lay(m, ...geos) {
      const list = laid.get(m) ?? [];
      laid.set(m, list);
      list.push(...geos.map((g) => fitted(m, g)));
    },
    put(m, p, ...geos) {
      kit.lay(m, ...geos.map((g) => placed(g, p)));
    },
    model(id, p, tone = [0.5, 0.47, 0.44]) {
      for (const piece of modelPiecesOf({ id, scale: 1 }, tone)) kit.put(OF_MODEL[piece.mat] ?? 'stone', p, piece.geo);
    },
    thing(m, geo, parent = root) {
      const all = [geo].flat().map((g) => fitted(m, g));
      const o = mesh(m, all.length > 1 ? mergeGeometries(all) : all[0]);
      parent.add(o);
      return o;
    },
    build() {
      for (const [m, geos] of laid) root.add(mesh(m, mergeGeometries(geos)));
      laid.clear();
    },
    dispose() {
      for (const g of own) g.dispose();
      root.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
    },
  };
  return kit;
}

/**
 * A board from corner to corner: `x0..x1`, `y0..y1`, `z0..z1`, its edges eased (nothing made by hand has a sharp one, and an eased edge is what
 * catches the light). `ease`: how much, metres; by default a little, and none on what is as large as a wall.
 */
export function slab(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, c: Rgb, ease?: number): THREE.BufferGeometry {
  const [w, h, d] = [Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)];
  const at = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2] as const;
  const least = Math.min(w, h, d);
  const e = ease ?? (Math.max(w, h, d) > 6 ? 0 : Math.min(0.007, least * 0.22));
  if (e <= 0) return box(w, h, d, ...at, c);
  const half = [w / 2, h / 2, d / 2];
  const [pos, nor]: [number[], number[]] = [[], []];
  /** The corner toward (sx, sy, sz), on the face whose axis is `k`. */
  const corner = (s: readonly number[], k: number): readonly [number[], number[]] => [
    [0, 1, 2].map((a) => at[a] + s[a] * (half[a] - (a === k ? 0 : e))),
    [0, 1, 2].map((a) => (a === k ? s[a] : 0)),
  ];
  const face = (...points: (readonly [number[], number[]])[]): void => {
    const [a, b, q] = points.map(([p]) => new THREE.Vector3(...p));
    const out = new THREE.Vector3(...points.reduce((sum, [, n]) => sum.map((x, i) => x + n[i]), [0, 0, 0]));
    const turned = b.clone().sub(a).cross(q.clone().sub(a)).dot(out) < 0;
    const list = turned ? [...points].reverse() : points;
    for (let i = 1; i < list.length - 1; i++) for (const p of [list[0], list[i], list[i + 1]]) (pos.push(...p[0]), nor.push(...p[1]));
  };
  for (let k = 0; k < 3; k++) {
    const [i, j] = [(k + 1) % 3, (k + 2) % 3];
    const sign = (si: number, sj: number, sk: number): number[] => Object.assign([0, 0, 0], { [i]: si, [j]: sj, [k]: sk });
    for (const s of [-1, 1]) {
      face(corner(sign(-1, -1, s), k), corner(sign(1, -1, s), k), corner(sign(1, 1, s), k), corner(sign(-1, 1, s), k));
      for (const t of [-1, 1]) face(corner(sign(s, t, -1), i), corner(sign(s, t, 1), i), corner(sign(s, t, 1), j), corner(sign(s, t, -1), j)); // the edge along k
    }
  }
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) face(corner([sx, sy, sz], 0), corner([sx, sy, sz], 1), corner([sx, sy, sz], 2));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  return tint(g, c);
}

export interface Opening {
  x: number;
  wide: number;
  sill: number;
  head: number; // the springing of its arch, or its flat head
  arch?: boolean;
}

/** A wall `w` wide (about x 0), `h` high and `t` thick, standing on y 0 with its near face at z 0, cut through by its openings. */
export function pierced(w: number, h: number, t: number, openings: readonly Opening[], c: Rgb): THREE.BufferGeometry {
  const shape = new THREE.Shape([[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]].map(([x, y]) => new THREE.Vector2(x, y)));
  for (const o of openings) {
    const [l, r] = [o.x - o.wide / 2, o.x + o.wide / 2];
    const hole = new THREE.Path();
    hole.moveTo(l, o.sill);
    hole.lineTo(l, o.head);
    if (o.arch) hole.absarc(o.x, o.head, o.wide / 2, Math.PI, 0, true);
    else hole.lineTo(r, o.head);
    hole.lineTo(r, o.sill);
    hole.closePath();
    shape.holes.push(hole);
  }
  return tint(new THREE.ExtrudeGeometry(shape, { depth: t, bevelEnabled: false, curveSegments: 12 }).translate(0, 0, -t), c);
}

/** The bars and the frame of a window in such a wall, `deep` metres into it: `cols` by `rows` panes, and a fan in its arch. */
export function sash(o: Opening, deep: number, cols: number, rows: number, c: Rgb, bar = 0.045): THREE.BufferGeometry[] {
  const [l, r, z] = [o.x - o.wide / 2, o.x + o.wide / 2, -deep];
  const out: THREE.BufferGeometry[] = [];
  const f = 0.09;
  out.push(slab(l, l + f, o.sill, o.head, z - 0.05, z + 0.05, c), slab(r - f, r, o.sill, o.head, z - 0.05, z + 0.05, c), slab(l, r, o.sill, o.sill + f, z - 0.05, z + 0.05, c), slab(l, r, o.head - f / 2, o.head + f / 2, z - 0.05, z + 0.05, c));
  for (let i = 1; i < cols; i++) {
    const x = l + (o.wide * i) / cols;
    out.push(slab(x - bar / 2, x + bar / 2, o.sill, o.head, z - 0.03, z + 0.03, c));
  }
  for (let j = 1; j < rows; j++) {
    const y = o.sill + ((o.head - o.sill) * j) / rows;
    out.push(slab(l, r, y - bar / 2, y + bar / 2, z - 0.03, z + 0.03, c));
  }
  if (o.arch) {
    const R = o.wide / 2;
    out.push(tint(new THREE.TorusGeometry(R - f / 2, f / 2, 12, 36, Math.PI).translate(o.x, o.head, z), c));
    out.push(tint(new THREE.TorusGeometry(R * 0.45, bar / 2, 12, 36, Math.PI).translate(o.x, o.head, z), c));
    for (const a of [0.25, 0.5, 0.75]) out.push(box(bar, R * 0.55, bar, 0, R * 0.725, 0, c).rotateZ((a - 0.5) * Math.PI).translate(o.x, o.head, z));
  }
  return out;
}

/** A smooth sheet over a grid: `at(u, v)` for u and v from 0 to 1, both faces up its normals. */
export function sheet(nu: number, nv: number, at: (u: number, v: number) => readonly [number, number, number], c: Rgb | ((u: number, v: number) => Rgb)): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(1, 1, nu, nv);
  const [pos, uv] = [g.getAttribute('position'), g.getAttribute('uv')];
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const [u, v] = [uv.getX(i), uv.getY(i)];
    pos.setXYZ(i, ...at(u, v));
    col.set(typeof c === 'function' ? c(u, v) : c, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}
