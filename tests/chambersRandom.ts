/**
 * Random plans of chambers for the fuzz (tests/chambersFuzz.test.ts, 2027-01-02): `randomPlan(seed)` draws the same plan for the same seed, always. Chambers of every outline, breadth and turn are hung one
 * on another at their walls, some of them a storey up or down with a stair, a spiral, a ladder, a lift or a hatch between, and pits, pillars, piers and partitions are put in them. It knows the rules of a
 * plan roughly and keeps to most of them, so that a good share is sound; it does not look at what it has drawn, so that the rest is not.
 */

import type { XZ } from '../src/core/geom';
import { createRng } from '../src/core/rng';
import type { DungeonPlan } from '../src/data/chamberRooms';
import { band, flight, landing, slab, type ChamberDef, type Deck, type Pit, type Roof, type Shape, type UV, type WayDef } from '../src/data/chambers';
import { frameAt, inset, inside, nearestOn, outlineOf, toFrame, toWorld, wayOut, within, type Poly } from '../src/world/chambers/outline';

type Draft = { -readonly [K in keyof ChamberDef]: ChamberDef[K] } & { decks: Deck[]; pits: Pit[] };

/** A place of a chamber's wall where a way may open, and the way out there. */
interface Hook extends XZ {
  out: XZ;
}

interface Made {
  def: Draft;
  outline: Poly;
  hooks: Hook[]; // one for each side broad enough
  floors: number[]; // the heights at which one can stand at all its walls
  used: Hook[];
}

const DEG = 180 / Math.PI;

export function randomPlan(seed: number): DungeonPlan {
  const rng = createRng(seed * 7919 + 13);
  const num = (a: number, b: number): number => Math.round((a + (b - a) * rng()) * 100) / 100;
  const one = <T>(list: readonly T[]): T => list[Math.floor(rng() * list.length)]!;
  const maybe = (share: number): boolean => rng() < share;

  /** An outline about 0, 0 that is seen whole from there. */
  const star = (n: number, r0: number, r1: number): UV[] => Array.from({ length: n }, (_, i): UV => {
    const a = ((i + num(-0.25, 0.25)) / n) * 2 * Math.PI;
    const r = num(r0, r1);
    return [r * Math.sin(a), r * Math.cos(a)];
  });
  const anyShape = (): { shape: Shape; kind: ChamberDef['kind'] } => {
    switch (Math.floor(rng() * 9)) {
      case 0: return { kind: 'hall', shape: { kind: 'rect', wide: num(4, 14), long: num(4, 20), ...(maybe(0.3) && { cut: num(0.5, 1.5) }) } };
      case 1: return { kind: 'hall', shape: { kind: 'round', r: num(2.6, 9) } };
      case 2: return { kind: 'hall', shape: { kind: 'oval', wide: num(6, 14), long: num(6, 14) } };
      case 3: return { kind: 'hall', shape: { kind: 'ngon', n: 3 + Math.floor(rng() * 6), r: num(3.5, 7) } };
      case 4: return { kind: 'hall', shape: { kind: 'apse', wide: num(6, 12), long: num(12, 24), sides: one([3, 5, 11]), at: one(['far', 'both'] as const) } };
      case 5: return { kind: 'hall', shape: { kind: 'poly', points: star(4 + Math.floor(rng() * 5), 4, 9) } };
      case 6: return { kind: 'cave', shape: { kind: 'cave', points: star(6 + Math.floor(rng() * 5), 6, 11), rough: num(0.1, 0.45) } };
      case 7: return { kind: 'passage', shape: { kind: 'rect', wide: num(2, 4), long: num(6, 16) } };
      default: return { kind: 'passage', shape: band([[0, -num(4, 8)], [num(-2.5, 2.5), 0], [num(-4, 4), num(4, 8)]], num(2, 3.4)) };
    }
  };
  const anyRoof = (high: number): Roof => {
    const rise = num(0.5, 2.5);
    return one<Roof>([
      { kind: 'flat' }, { kind: 'beams' }, { kind: 'truss', rise }, { kind: 'barrel', rise, across: maybe(0.5) }, { kind: 'groin', bays: [1 + Math.floor(rng() * 2), 1 + Math.floor(rng() * 3)], rise, pointed: maybe(0.5) },
      { kind: 'dome', rise }, { kind: 'corbel', rise }, { kind: 'slabs' }, { kind: 'cave', rise }, { kind: 'slant', low: Math.max(2, high - num(0, 1.2)), toward: one(['u+', 'u-', 'v+', 'v-'] as const) }, { kind: 'night' },
    ]);
  };

  const made: Made[] = [];
  const ways: WayDef[] = [];

  const hooksOf = (p: Poly): Hook[] => p.flatMap((a, i) => {
    const b = p[(i + 1) % p.length]!;
    const long = Math.hypot(b.x - a.x, b.z - a.z);
    const t = long > 3.4 ? num(1.5 / long, 1 - 1.5 / long) : 0.5;
    return long > 0.5 ? [{ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, out: wayOut(p, i) }] : [];
  });
  const draft = (id: string, kind: ChamberDef['kind'], shape: Shape, at: ChamberDef['at'], turn: number, high: number): Made => {
    const def: Draft = { id, kind, at, turn, shape, high, roof: kind === 'passage' ? one<Roof>([{ kind: 'flat' }, { kind: 'slabs' }, { kind: 'barrel', rise: 0.6 }]) : anyRoof(high), skin: 'castle', decks: [], pits: [] };
    const outline = outlineOf(shape, frameAt(at[0], at[2], turn));
    return { def, outline, hooks: hooksOf(outline), floors: [at[1]], used: [] };
  };
  /** Metres from a chamber's floor to the top of it, roughly, and its lowest place. */
  const span = (m: Made): [number, number] => [m.def.at[1] - 1, m.def.at[1] + m.def.high + 3.6];
  const clear = (m: Made): boolean => made.every((o) => {
    const [[a0, a1], [b0, b1]] = [span(m), span(o)];
    return a0 > b1 || b0 > a1 || within(inset(m.outline, 0.6).map((r) => r.outer), inset(o.outline, 0.35).map((r) => r.outer)).length === 0;
  });

  /** A gallery at a height along all the walls of a chamber, and a ladder to it. */
  const gallery = (m: Made, y: number): boolean => {
    const inner = num(1.5, 2.4);
    const line = inset(m.outline, -inner)[0]?.outer;
    if (!line || !inset(m.outline, -inner - 1).length || m.def.decks.length || m.def.pits.length) return false;
    const i = Math.floor(rng() * line.length);
    const [a, b] = [line[i]!, line[(i + 1) % line.length]!];
    const o = wayOut(line, i);
    const f = frameAt(m.def.at[0], m.def.at[2], m.def.turn);
    const at = toFrame(f, (a.x + b.x) / 2 - o.x * 0.1, (a.z + b.z) / 2 - o.z * 0.1);
    const to = toFrame(f, (a.x + b.x) / 2 + o.x, (a.z + b.z) / 2 + o.z);
    m.def.decks.push({ kind: 'ring', inner, y, rail: maybe(0.6) ? 'iron' : null }, { kind: 'ladder', at: [at[0], at[1]], face: Math.atan2(to[0] - at[0], to[1] - at[1]) * DEG, y0: m.def.at[1], y1: y });
    m.floors.push(y);
    return true;
  };

  /** A chamber hung on another at one of its hooks. `down`: metres that its floor lies under the one it is come from. */
  const hang = (from: Made, k: number): boolean => {
    const hook = one(from.hooks);
    if (from.used.some((u) => Math.hypot(u.x - hook.x, u.z - hook.z) < 4)) return false;
    const y = one(from.floors);
    const how = maybe(0.42) ? 'level' : one(['stair', 'spiral', 'gallery', 'lift', 'up', 'step'] as const);
    const wide = num(1.2, 2.4);
    const high = num(2.1, 2.9);
    let { shape, kind } = anyShape();
    let tall = num(2.6, 6);
    let floor = y;
    let own: Hook | null = null; // where on the new one the way opens, its frame not yet turned
    const still = (s: Shape): Poly => outlineOf(s, frameAt(0, 0));
    const decks: Deck[] = [];
    const floors: number[] = [];
    if (how === 'stair') { // the foot of a flight that goes down from a landing within the door
      const down = num(1.5, 7);
      const run = down / Math.tan(num(28, 36) / DEG);
      const [w, l] = [num(2.2, 7), 1.6 + run + num(1.6, 6)];
      [shape, kind, floor, tall] = [{ kind: 'rect', wide: w, long: l }, 'stair', y - down, down + num(3, 5)];
      const broad = maybe(0.5) ? w : Math.min(w, num(1.4, 2.4));
      const u = broad === w ? 0 : num(-(w - broad) / 2, (w - broad) / 2);
      const rail = maybe(0.5) ? 'timber' as const : null;
      decks.push(slab(-w / 2, -l / 2, w / 2, -l / 2 + 1.6, y, { rail }), flight([u, -l / 2 + 1.6 + run], [u, -l / 2 + 1.6], floor, y, broad, { rail: [rail, rail] }));
      own = { x: 0, z: l / 2, out: { x: 0, z: 1 } };
    } else if (how === 'spiral') {
      const down = num(3, 9);
      const r = num(3.2, 5);
      const r0 = r - num(1.5, 2.1);
      const sweep = Math.min(330, (down / Math.tan(num(26, 34) / DEG) / ((r + r0) / 2)) * DEG);
      const way = one([1, -1]);
      [shape, kind, floor, tall] = [{ kind: 'round', r }, 'stair', y - down, down + num(3, 5)];
      decks.push(landing([0, 0], r0, r, y, 150, 60, { rail: 'iron' }), { kind: 'spiral', at: [0, 0], r0, r1: r, y0: floor, y1: y, from: (way > 0 ? 150 : 210) - way * sweep, sweep: way * sweep, rail: maybe(0.5) ? ['iron', null] : null, core: 'open' });
      own = { x: 0, z: r, out: { x: 0, z: 1 } };
    } else if (how === 'gallery') {
      [floor, tall, kind] = [y - num(2.7, 7), 0, 'hall'];
      shape = one<Shape>([{ kind: 'rect', wide: num(8, 14), long: num(8, 18) }, { kind: 'round', r: num(4.4, 9) }, { kind: 'ngon', n: one([5, 6, 8]), r: num(5, 8) }, { kind: 'apse', wide: num(9, 12), long: num(14, 22) }]);
      tall = y - floor + num(3, 5);
    } else if (how === 'lift') {
      const down = num(3, 12) * one([1, -1]);
      const [w, l] = [num(2.4, 3.4), num(2.4, 3.4)];
      const [lo, hi] = [Math.min(y, y - down), Math.max(y, y - down)];
      [shape, kind, floor, tall] = [{ kind: 'rect', wide: w, long: l }, 'shaft', lo, hi - lo + num(3, 4)];
      decks.push({ kind: 'lift', id: `lift${seed}_${k}`, at: [0, 0], shape: { kind: 'rect', wide: w - 0.16, long: l - 0.16 }, stops: [y, y - down], look: 'cage_iron', call: true });
      floors.push(y - down);
      own = { x: 0, z: l / 2, out: { x: 0, z: 1 } };
    } else if (how === 'step') floor = y + num(-0.4, 0.4);
    else if (how === 'up') {
      const up = num(2.7, 6); // (from a gallery made for it in the one it is come from)
      if (from.floors.length > 1 || from.def.decks.length || !gallery(from, y + up)) return false;
      from.def.high = Math.max(from.def.high, up + 3.2);
      floor = y + up;
    }
    const face = still(shape);
    own ??= one(hooksOf(face));
    const turn = (Math.atan2(-hook.out.z, -hook.out.x) - Math.atan2(own.out.z, own.out.x)) * DEG + (maybe(0.3) ? num(-18, 18) : 0);
    const gap = num(0.95, 2.6);
    const turned = toWorld(frameAt(0, 0, turn), own.x, -own.z);
    const at: ChamberDef['at'] = [hook.x + hook.out.x * gap - turned.x, floor, hook.z + hook.out.z * gap - turned.z];
    const m = draft(`c${k}`, kind, shape, at, turn, tall);
    m.def.decks.push(...decks);
    if (floors.length) m.floors = floors;
    if (how === 'gallery' && !gallery(m, y)) return false;
    if (!clear(m) && !maybe(0.04)) return false;
    made.push(m);
    const mid = { x: hook.x + (hook.out.x * gap) / 2, z: hook.z + (hook.out.z * gap) / 2 };
    from.used.push(hook);
    m.used.push({ x: mid.x, z: mid.z, out: hook.out });
    const sill = how === 'up' ? floor : Math.max(y, how === 'step' ? floor : y);
    ways.push({ a: from.def.id, b: m.def.id, at: [mid.x, mid.z], y: sill, wide, high, head: one(['flat', 'round', 'pointed', 'segment', 'trapezoid', 'broken', 'slab'] as const), ...(maybe(0.08) && { kind: 'shortcut' as const }), ...(maybe(0.05) && { hidden: { minInsight: 1 } }) });
    return true;
  };

  /** A chamber beneath another, come to by a hatch in its floor and a ladder. */
  const beneath = (over: Made, k: number): boolean => {
    if (over.def.decks.length || over.def.pits.length || over.def.kind === 'passage') return false;
    const { shape, kind } = anyShape();
    const high = num(2.4, 4);
    const at: ChamberDef['at'] = [over.def.at[0] + num(-3, 3), over.def.at[1] - high - num(3.8, 5), over.def.at[2] + num(-3, 3)];
    if (over.def.at[1] - at[1] > 11.5) return false;
    const m = draft(`c${k}`, kind, shape, at, num(0, 360), high);
    const face = num(0, 360);
    const [lu, lv] = [num(-1, 1), num(-1, 1)];
    const f = frameAt(at[0], at[2], m.def.turn);
    const on: UV = [Math.sin(face / DEG), Math.cos(face / DEG)];
    const hole = toWorld(f, lu - on[0] * 0.55, lv - on[1] * 0.55);
    for (const p of [over.outline, m.outline]) if (!inside(p, hole.x, hole.z) || nearestOn(p, hole.x, hole.z).d < 2) return false;
    if (!clear(m)) return false;
    m.def.decks.push({ kind: 'ladder', at: [lu, lv], face, y0: at[1], y1: over.def.at[1] });
    made.push(m);
    const wide = num(1.5, 1.9);
    over.def.pits = [];
    ways.push({ a: over.def.id, b: m.def.id, at: [hole.x, hole.z], wide, long: wide, kind: 'hatch' });
    over.floors = [...over.floors];
    return true;
  };

  /** What stands or is sunk in a hall that has room for it. */
  const fill = (m: Made): void => {
    const { def } = m;
    if (def.shape.kind !== 'rect' || def.shape.wide < 7 || def.shape.long < 9 || def.decks.length || def.kind !== 'hall' || ways.some((w) => w.kind === 'hatch' && (w.a === def.id || w.b === def.id))) return;
    const { wide: w, long: l } = def.shape;
    const y = def.at[1];
    const what = one(['basin', 'pool', 'chasm', 'dais', 'pillars', 'pier', 'partition', 'nothing'] as const);
    if (what === 'basin') {
      const deep = num(0.6, 1.6);
      def.pits.push({ kind: 'basin', at: [0, 0], shape: { kind: 'rect', wide: w - 3.4, long: l - 4 }, y: y - deep, rail: maybe(0.5) ? 'iron' : null });
      def.decks.push(flight([0, l / 2 - 2 - deep * 1.7], [0, l / 2 - 2], y - deep, y, 1.6, { under: 'solid' }));
    } else if (what === 'pool') def.pits.push({ kind: 'pool', at: [num(-1, 1), num(-1, 1)], shape: { kind: 'round', r: num(1, 2.2) }, y: y - num(0.3, 0.45), water: y - 0.2 });
    else if (what === 'chasm') {
      def.pits.push({ kind: 'chasm', at: [0, 0], shape: { kind: 'rect', wide: w + 2, long: num(2, 4) } });
      def.decks.push(slab(-1, -2.2, 1, 2.2, y, { under: 'open', rail: ['rope', null, 'rope', null] }));
    } else if (what === 'dais') def.decks.push({ kind: 'floor', at: [num(-1, 1), num(-2, 2)], turn: num(0, 90), shape: one<Shape>([{ kind: 'round', r: num(1.4, 2.6) }, { kind: 'rect', wide: num(2, 4), long: num(2, 4) }]), y: y + num(0.15, 0.44) });
    else if (what === 'pillars') def.columns = [{ from: [-w / 2 + 2, -l / 2 + 2], to: [-w / 2 + 2, l / 2 - 2], n: 2 + Math.floor(rng() * 4), r: num(0.25, 0.5), both: true }];
    else if (what === 'pier') def.masses = [{ kind: 'block', at: [num(-1, 1), num(-2, 2)], turn: num(0, 90), shape: one<Shape>([{ kind: 'rect', wide: num(0.8, 2), long: num(0.8, 2) }, { kind: 'ngon', n: 5, r: num(0.5, 1.2) }]) }];
    else if (what === 'partition') def.masses = [{ kind: 'partition', from: [-w / 2, 0], to: [w / 2, 0], doors: [{ s: w / 2 + num(-1, 1) }] }];
  };

  const first = draft('porch', 'hall', { kind: 'rect', wide: num(5, 12), long: num(6, 12) }, [0, 0, 0], 0, num(3, 5));
  const depth = (first.def.shape as { long: number }).long / 2;
  first.def.at = [0, 0, -depth - 0.3];
  first.outline = outlineOf(first.def.shape, frameAt(0, -depth - 0.3));
  first.hooks = hooksOf(first.outline).filter((h) => h.out.z < 0.5);
  made.push(first);
  ways.push({ a: 'porch', b: null, at: [0, 0], wide: 2, high: 2.4 });
  const many = 2 + Math.floor(rng() * 5);
  for (let k = 1, tries = 0; k < many && tries < 60; tries++) {
    const from = one(made);
    if (from.floors.length && (maybe(0.14) ? beneath(from, k) : hang(from, k))) k++;
  }
  for (const m of made) fill(m);
  const chambers = made.map(({ def }): ChamberDef => ({ ...def, decks: def.decks.length ? def.decks : undefined, pits: def.pits.length ? def.pits : undefined }));
  return { id: 'fuzz', name: 'Fuzz', region: 'arkham', chambers, ways };
}
