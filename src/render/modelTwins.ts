/**
 * A baked model's faces that lie over one another in one plane (2026-12-22, found with "weird flickering texture"): a poster on its wall, a
 * plate on its pipe, a pylon's painted course, laid by whoever drew the model on the very plane of what is under them. Two such faces of two
 * colours flicker against each other as the eye moves. `partTwins` lays the lesser of them a few millimetres before the greater, as a
 * thing laid on another is. Pure: numbers in, numbers out. tests/modelTwins.test.ts reads every model of the packs and keeps the list below.
 */

/** The models that have such faces (a list the demo's build prunes: tools/demo/rules/assets.ts). */
const TWINNED_IDS: readonly string[] = [
  'ay_hangar', 'crypt_small', 'cu_curtains', 'eg_pylon', 'flag_pirate', 'gate_alien_l', 'gate_iron_l', 'gate_iron_r', 'gate_timber_frame',
  'gate_timber_l', 'gate_timber_r', 'hc_castle', 'kf_pulley', 'lb_florence', 'lb_reagent', 'lb_round', 'mg_case', 'mg_jar', 'ms_shed_a', 'ms_shed_b',
  'og_gramophone', 'ph_bottle', 'ph_mirror', 'ph_roots', 'px_armillary', 'px_drum', 'px_dune', 'px_fang', 'px_fang_big', 'px_hedge', 'px_hull',
  'px_mast', 'px_prism', 'px_trough', 'px_well', 'rn_cart', 'rocks_sand_a', 'rocks_sand_b', 'rocks_tall', 'shovel_dirt', 'sw_bars', 'sw_grille',
  'sw_pipe_huge', 'tp_col_base', 'tp_doorway', 'uv_hourglass', 'wf_barn', 'wk_crypt', 'wk_crystal', 'wk_keeper', 'wk_statue', 'wk_throne', 'wreck',
];
/** The same: none other is searched as it is read. */
export const TWINNED: ReadonlySet<string> = new Set(TWINNED_IDS);

/** Two faces are in one plane when they look the same way to this cosine and lie this near, as a share of the model's size (metres, for a small one). */
const SAME = { facing: 0.9995, off: 0.0009, least: 0.0045 } as const;
/** How far a face is laid before the one under it: a share of the model's size, never under these metres. */
const LIFT = { share: 0.0012, least: 0.006 } as const;
/** The least of an overlap that counts, as a share of the lesser face. */
const OVERLAP = 0.02;

type P2 = [number, number];

/** The area two triangles of one plane share. */
function shared(a: readonly P2[], b: readonly P2[]): number {
  let poly = [...a];
  const turn = Math.sign((b[1]![0] - b[0]![0]) * (b[2]![1] - b[0]![1]) - (b[1]![1] - b[0]![1]) * (b[2]![0] - b[0]![0]));
  for (let i = 0; i < 3 && poly.length; i++) {
    const [p, q] = [b[i]!, b[(i + 1) % 3]!];
    const side = (v: P2): number => turn * ((q[0] - p[0]) * (v[1] - p[1]) - (q[1] - p[1]) * (v[0] - p[0]));
    const next: P2[] = [];
    for (let k = 0; k < poly.length; k++) {
      const [v, w] = [poly[k]!, poly[(k + 1) % poly.length]!];
      const [sv, sw] = [side(v), side(w)];
      if (sv >= 0) next.push(v);
      if ((sv > 0 && sw < 0) || (sv < 0 && sw > 0)) next.push([v[0] + ((w[0] - v[0]) * sv) / (sv - sw), v[1] + ((w[1] - v[1]) * sv) / (sv - sw)]);
    }
    poly = next;
  }
  let area = 0;
  for (let k = 1; k + 1 < poly.length; k++) area += (poly[k]![0] - poly[0]![0]) * (poly[k + 1]![1] - poly[0]![1]) - (poly[k]![1] - poly[0]![1]) * (poly[k + 1]![0] - poly[0]![0]);
  return Math.abs(area) / 2;
}

/**
 * The model with every face that lay in the plane of another of a different look (`look`: a number for each face) laid before it, the lesser
 * patch before the greater, on the side the greater faces. `both`: 1 for a face drawn on both its sides, which fights one that faces the other way too.
 */
export function partTwins(points: Float32Array, faces: Uint16Array, look: (t: number) => number, both: ArrayLike<number>): { points: Float32Array; faces: Uint16Array } {
  const count = faces.length / 3;
  const at = (i: number): [number, number, number] => [points[i * 3]!, points[i * 3 + 1]!, points[i * 3 + 2]!];
  let size = 0;
  for (let k = 0; k < 3; k++) {
    let [lo, hi] = [Infinity, -Infinity];
    for (let i = k; i < points.length; i += 3) { lo = Math.min(lo, points[i]!); hi = Math.max(hi, points[i]!); }
    size = Math.max(size, hi - lo);
  }
  const near = Math.max(SAME.least, size * SAME.off);
  const normal: ([number, number, number] | null)[] = []; // (turned to one side of its plane: `facing` says which it looks to)
  const [off, area, facing] = [new Float64Array(count), new Float64Array(count), new Float64Array(count)];
  const buckets = new Map<string, number[]>();
  for (let t = 0; t < count; t++) {
    const [a, b, c] = [at(faces[t * 3]!), at(faces[t * 3 + 1]!), at(faces[t * 3 + 2]!)];
    const [e, f] = [[b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]] as const;
    const n: [number, number, number] = [e[1]! * f[2]! - e[2]! * f[1]!, e[2]! * f[0]! - e[0]! * f[2]!, e[0]! * f[1]! - e[1]! * f[0]!];
    const l = Math.hypot(...n);
    area[t] = l / 2;
    if (l < 1e-9) { normal.push(null); continue; }
    facing[t] = (Math.abs(n[0]) > l * 0.01 ? n[0] : Math.abs(n[1]) > l * 0.01 ? n[1] : n[2]) > 0 ? 1 : -1;
    for (let k = 0; k < 3; k++) n[k]! *= facing[t]! / l;
    normal.push(n);
    off[t] = n[0] * a[0] + n[1] * a[1] + n[2] * a[2];
    const key = `${Math.round(n[0] * 20)},${Math.round(n[1] * 20)},${Math.round(n[2] * 20)}`;
    (buckets.get(key) ?? buckets.set(key, []).get(key)!).push(t);
  }
  // pairs of one plane that lie over one another, of two looks; and the patches of one look they belong to
  const patch = Int32Array.from({ length: count }, (_, t) => t);
  const find = (t: number): number => { while (patch[t] !== t) t = patch[t] = patch[patch[t]!]!; return t; };
  const over: [number, number][] = [];
  const reach = (t: number, k: number): [number, number] => { const [a, b, c] = [points[faces[t * 3]! * 3 + k]!, points[faces[t * 3 + 1]! * 3 + k]!, points[faces[t * 3 + 2]! * 3 + k]!]; return [Math.min(a, b, c), Math.max(a, b, c)]; };
  const meet = (s: number, t: number): void => { // two faces whose planes and whose reach along one axis are the same
    const [n, m] = [normal[s]!, normal[t]!];
    if (Math.abs(off[t]! - off[s]!) > near || n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < SAME.facing || (facing[s] !== facing[t] && !both[s] && !both[t])) return;
    if (look(s) === look(t)) {
      if ([0, 1, 2].some((k) => [0, 1, 2].some((q) => Math.hypot(...[0, 1, 2].map((x) => points[faces[s * 3 + k]! * 3 + x]! - points[faces[t * 3 + q]! * 3 + x]!)) < near))) patch[find(s)] = find(t);
      return;
    }
    const most = Math.abs(n[0]) > Math.abs(n[1]) ? (Math.abs(n[0]) > Math.abs(n[2]) ? 0 : 2) : Math.abs(n[1]) > Math.abs(n[2]) ? 1 : 2;
    const [u, v] = [(most + 1) % 3, (most + 2) % 3];
    const flat = (tri: number): P2[] => [0, 1, 2].map((k) => { const p = at(faces[tri * 3 + k]!); return [p[u]!, p[v]!]; });
    if (shared(flat(s), flat(t)) / Math.abs(n[most]!) > OVERLAP * Math.min(area[s]!, area[t]!)) over.push([s, t]);
  };
  for (const list of buckets.values()) {
    list.sort((a, b) => off[a]! - off[b]!);
    for (let i = 0; i < list.length;) { // the faces of one plane together, swept along it
      let j = i + 1;
      while (j < list.length && off[list[j]!]! - off[list[j - 1]!]! <= near) j++;
      const n = normal[list[i]!]!;
      const [long, wide] = [0, 1, 2].sort((p, q) => Math.abs(n[p]!) - Math.abs(n[q]!)) as [number, number, number];
      const plane = list.slice(i, j).map((t) => ({ t, a: reach(t, long), b: reach(t, wide) })).sort((p, q) => p.a[0] - q.a[0]);
      for (let p = 0; p < plane.length; p++) for (let q = p + 1; q < plane.length && plane[q]!.a[0] <= plane[p]!.a[1] + near; q++) if (plane[q]!.b[0] <= plane[p]!.b[1] + near && plane[p]!.b[0] <= plane[q]!.b[1] + near) meet(plane[p]!.t, plane[q]!.t);
      i = j;
    }
  }
  if (!over.length) return { points, faces };
  const whole = new Map<number, number>();
  for (let t = 0; t < count; t++) whole.set(find(t), (whole.get(find(t)) ?? 0) + area[t]!);
  const under = new Map<number, Set<number>>(); // a patch, and the greater ones it lies on
  const side = new Map<number, number>(); // and the side it is laid on: the one the greater faces
  for (const [s, t] of over) {
    const [p, q] = [find(s), find(t)];
    const [less, more] = whole.get(p)! < whole.get(q)! || (whole.get(p) === whole.get(q) && p < q) ? [p, q] : [q, p];
    (under.get(less) ?? under.set(less, new Set()).get(less)!).add(more);
    side.set(less, facing[more === p ? s : t]!);
  }
  const level = new Map<number, number>();
  const levelOf = (p: number): number => {
    const had = level.get(p);
    if (had !== undefined) return had;
    level.set(p, 1); // (no ring of patches can be: each lies on a greater)
    const l = under.has(p) ? 1 + Math.max(...[...under.get(p)!].map((q) => (under.has(q) ? levelOf(q) : 0))) : 0;
    level.set(p, l);
    return l;
  };
  const lift = Math.max(LIFT.least, size * LIFT.share);
  const more: number[] = [];
  const next = faces.slice();
  for (let t = 0; t < count; t++) {
    const l = normal[t] ? levelOf(find(t)) : 0;
    if (!l) continue;
    for (let k = 0; k < 3; k++) {
      const p = at(faces[t * 3 + k]!);
      next[t * 3 + k] = points.length / 3 + more.length / 3;
      more.push(...p.map((x, a) => x + normal[t]![a]! * side.get(find(t))! * lift * l));
    }
  }
  const out = new Float32Array(points.length + more.length);
  out.set(points);
  out.set(more, points.length);
  return { points: out, faces: next };
}
