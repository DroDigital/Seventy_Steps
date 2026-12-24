import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { SURFACE_RELIEF } from '../src/data/surfaceRelief';
import type { DisplaceSource } from '../src/render/displaceMesh';
import { CORNER_TEXELS, HEAD_TEXELS, roomOf } from '../src/render/displaceTess';
import { createNearEngine, type NearEngine, type NearEngineTuning, type NearPicture, type NearTold } from '../src/render/nearEngine';

// 2026-12-21, the surface displaced up close (docs/SURFACE_MAPS.md): a face goes in no further than the room behind it, and what is buried is
// not drawn at all (render/displaceRoom.ts).

const D: NearEngineTuning = SURFACE_RELIEF.displace;
const never = (): boolean => false;
type Vec = [number, number, number];

interface Made { deep?: number; share?: number; ground?: boolean; laid?: boolean; twoSided?: boolean; form?: string; uv?: (p: THREE.Vector3) => [number, number] }

/** A mesh of quads: each a corner and two sides (its front the way they turn), cut into `n` by `m` faces; its uv the metres along them, unless `uv` says it by the place. */
function mesh(key: number, sheets: { at: Vec; u: Vec; v: Vec; n?: number; m?: number }[], { deep = 0.05, share = 1, ground = false, laid = false, twoSided = false, form, uv: by }: Made = {}): NearTold {
  const position: number[] = [], normal: number[] = [], uv: number[] = [], index: number[] = [];
  const box = new THREE.Box3();
  for (const { at, u, v, n = 1, m = 1 } of sheets) {
    const [a, b, c] = [new THREE.Vector3(...at), new THREE.Vector3(...u), new THREE.Vector3(...v)];
    const face = b.clone().cross(c).normalize();
    const first = position.length / 3;
    for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
      const p = a.clone().addScaledVector(b, i / n).addScaledVector(c, j / m);
      box.expandByPoint(p);
      position.push(p.x, p.y, p.z);
      normal.push(face.x, face.y, face.z);
      uv.push(...(by ? by(p) : [(b.length() * i) / n, (c.length() * j) / m]));
    }
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
      const o = first + j * (n + 1) + i;
      index.push(o, o + 1, o + n + 2, o, o + n + 2, o + n + 1);
    }
  }
  return tell(key, box, { position: Float32Array.from(position), normal: Float32Array.from(normal), uv: Float32Array.from(uv), index: Uint32Array.from(index), deep, laid, form, splat: ground ? new Float32Array(position.length / 3) : null }, share, twoSided);
}

function tell(key: number, box: THREE.Box3, src: DisplaceSource, share = 1, twoSided = false): NearTold {
  const ball = box.getBoundingSphere(new THREE.Sphere());
  return { kind: 'mesh', src, mesh: { key, slot: key, material: 0, share, twoSided, ball: [ball.center.x, ball.center.y, ball.center.z, ball.radius] } };
}

/** A limb: a tube of radius `r`, two metres long, about the upright axis at `x`; `within`: and another of its mesh inside it, of that radius and shorter, as where a bough leaves its trunk; `tip`: its radius at its upper end. */
function limb(key: number, r: number, x: number, deep: number, within?: number, tip = r): NearTold {
  const position: number[] = [], normal: number[] = [], uv: number[] = [], index: number[] = [];
  for (const [top, foot, long] of within ? [[tip, r, 2], [within, within, 0.9]] : [[tip, r, 2]]) {
    const g = new THREE.CylinderGeometry(top, foot, long, 12, tip === r ? 1 : 8, true).translate(x, 0, 0), first = position.length / 3;
    position.push(...g.getAttribute('position').array);
    normal.push(...g.getAttribute('normal').array);
    uv.push(...g.getAttribute('uv').array);
    index.push(...Array.from(g.index!.array, (i) => first + i));
  }
  const box = new THREE.Box3().setFromArray(position);
  return tell(key, box, { position: Float32Array.from(position), normal: Float32Array.from(normal), uv: Float32Array.from(uv), index: Uint32Array.from(index), deep });
}

const look = (n: number, eye: Vec): NearTold => ({ kind: 'look', look: { n, eye, reach: SURFACE_RELIEF.displace.radius, coarse: 1, cone: null } });

function rest(e: NearEngine): NearPicture {
  let last: NearPicture | null = null;
  for (let i = 0; i < 10000; i++) {
    const p = e.step(never);
    if (p) last = p;
    else if (e.resting) return last!;
  }
  throw new Error('the engine never came to rest');
}

interface Corner { at: Vec; room: number }

/** The patches a picture draws of a mesh, each by its corners and how far each may go in (shares of its form's depth). */
function patches(e: NearEngine, p: NearPicture, key: number): Corner[][] {
  const { u, f } = e.table;
  const out: Corner[][] = [];
  for (const d of p.draws) for (let i = 0; i < d.cells.length; i += 2) {
    const block = d.cells[i];
    if ((u[block * 4] & 0xffff) !== key) continue;
    out.push([0, 1, 2, 3].map((k) => {
      const o = (block + HEAD_TEXELS + k * CORNER_TEXELS) * 4;
      return { at: [f[o], f[o + 1], f[o + 2]], room: roomOf(u[o + 7]) };
    }));
  }
  return out;
}

const rooms = (list: Corner[][]): number[] => list.flat().map((c) => c.room);
const at = (x: number): string => x.toFixed(4);

/** Every corner at one place may go in alike, whichever patch has it. */
function agree(list: Corner[][]): void {
  const seen = new Map<string, number>();
  for (const c of list.flat()) {
    const place = c.at.map(at).join();
    expect(seen.get(place) ?? c.room, place).toBe(c.room);
    seen.set(place, c.room);
  }
}

const WALL = { at: [-3, -1.5, 0] as Vec, u: [6, 0, 0] as Vec, v: [0, 3, 0] as Vec };
const panel = (z: number, w = 1.2, x = -0.6) => ({ at: [x, -0.6, z] as Vec, u: [w, 0, 0] as Vec, v: [0, 1.2, 0] as Vec });
/** The same with its sides, each from its rim down to `foot` over the wall: a slab standing on it, closed all round but at `open`. */
const slab = (z: number, w = 1.2, x = -0.6, { foot = 0, open = '' } = {}): ReturnType<typeof panel>[] => {
  const h = z - foot;
  const sides: [string, Vec, Vec, Vec][] = [
    ['left', [x, -0.6, foot], [0, 0, h], [0, 1.2, 0]], ['right', [x + w, -0.6, z], [0, 0, -h], [0, 1.2, 0]],
    ['foot', [x, -0.6, foot], [w, 0, 0], [0, 0, h]], ['top', [x, 0.6, z], [w, 0, 0], [0, 0, -h]],
  ];
  return [panel(z, w, x), ...sides.filter(([name]) => name !== open).map(([, at, u, v]) => ({ at, u, v }))];
};
const share = (gap: number, deep: number): number => (D.room.share * gap) / deep;

describe('how far a face may go in', () => {
  it('what goes round, no more than a fifth of its radius: a bough\'s bark is thinner than its trunk\'s', () => {
    const e = createNearEngine(D);
    e.told(look(1, [0, 0, 2]));
    e.told(limb(1, 0.4, -0.6, 0.05));
    e.told(limb(2, 0.1, 0.6, 0.05));
    const p = rest(e);
    expect(new Set(rooms(patches(e, p, 1)))).toEqual(new Set([1]));
    const bough = rooms(patches(e, p, 2));
    expect(bough.length).toBeGreaterThan(0);
    for (const r of bough) expect(Math.abs(r * 0.05 - 0.02)).toBeLessThan(0.002);
  });

  it('and by the radius it has there, where it narrows, all the patches that meet at a point agreeing', () => {
    const e = createNearEngine(D);
    e.told(look(1, [0, 0, 2]));
    e.told(limb(1, 0.3, 0, 0.05, undefined, 0.03));
    const all = patches(e, rest(e), 1);
    agree(all);
    for (const c of all.flat()) {
      const r = 0.165 - 0.135 * c.at[1]; // (0.03 at its tip, a metre up, and 0.3 at its foot)
      expect(c.room * 0.05, `${c.at}`).toBeLessThan(0.2 * r + 0.0005);
      expect(c.room * 0.05, `${c.at}`).toBeGreaterThan(Math.min(0.2 * (r - 0.135 / 4), 0.05) * 0.95 - 0.0005); // (and by no less than its radius a ring further on)
    }
    expect(Math.min(...rooms(all))).toBeLessThan(0.15);
    expect(Math.max(...rooms(all))).toBe(1);
  });

  it('and is drawn whole, whatever of its own mesh lies right behind it: where a bough leaves its trunk', () => {
    const side = (a: Vec, b: Vec, c: Vec): number => new THREE.Triangle(new THREE.Vector3(...a), new THREE.Vector3(...b), new THREE.Vector3(...c)).getArea();
    const area = (within?: number): number => {
      const e = createNearEngine(D);
      e.told(look(1, [0, 0, 2]));
      e.told(limb(1, 0.1, 0, 0.05, within));
      return patches(e, rest(e), 1).reduce((sum, [a, b, c, d]) => sum + side(a.at, b.at, c.at) + side(a.at, c.at, d.at), 0);
    };
    expect(area()).toBeCloseTo(12 * 2 * 0.1 * Math.sin(Math.PI / 12) * 2, 4);
    expect(area(0.07)).toBeCloseTo(area(), 4); // (the one within is buried: it adds nothing)
  });

  it('no further than what lies right behind it, in whatever order the two are told of; what has nothing behind it as deep as its form', () => {
    for (const order of [[1, 2], [2, 1]]) {
      const e = createNearEngine(D);
      e.told(look(1, [0, 0, 2]));
      let p!: NearPicture;
      for (const key of order) {
        e.told(key === 1 ? mesh(1, [WALL], { deep: 0.055 }) : mesh(2, [panel(0.02)]));
        p = rest(e);
      }
      const before = patches(e, p, 2), wall = patches(e, p, 1);
      expect(before.length).toBeGreaterThan(0);
      expect(Math.max(...rooms(before))).toBeLessThanOrEqual(share(0.02, 0.05));
      expect(Math.min(...rooms(before))).toBeGreaterThan(share(0.02, 0.05) - 0.01);
      expect(new Set(rooms(wall))).toEqual(new Set([1]));
    }
  });

  it('goes in whole again once what lay behind it has gone, or as far as what is still there lets it, though the eye stands where it stood', () => {
    const e = createNearEngine(D);
    e.told(look(1, [0, 0, 2]));
    e.told(mesh(1, [WALL], { deep: 0.055 }));
    e.told(mesh(2, [panel(0.03)]));
    e.told(mesh(3, [panel(0.01)], { share: 0 })); // (a rug hung between the two, never drawn itself)
    const most = (p: NearPicture): number => Math.max(...rooms(patches(e, p, 2)));
    const least = (p: NearPicture): number => Math.min(...rooms(patches(e, p, 2)));
    const within = (p: NearPicture, gap: number): void => {
      expect(most(p)).toBeLessThanOrEqual(share(gap, 0.05));
      expect(least(p)).toBeGreaterThan(share(gap, 0.05) - 0.01);
    };
    within(rest(e), 0.02);
    e.told({ kind: 'forget', key: 3 });
    within(rest(e), 0.03);
    e.told({ kind: 'forget', key: 1 });
    const p = rest(e);
    expect([least(p), most(p)]).toEqual([1, 1]);
    e.told(look(2, [0, 0, 2])); // (a picture more, and the rows of the cuts before are given back)
    expect(rest(e).stats.rows).toBe(1);
  });

  it('is held by nothing further off than its form is deep', () => {
    const e = createNearEngine(D);
    e.told(look(1, [0, 0, 2]));
    e.told(mesh(2, [panel(0.09)]));
    e.told(mesh(1, [WALL], { deep: 0.055 }));
    expect(new Set(rooms(patches(e, rest(e), 2)))).toEqual(new Set([1]));
  });

  it('is one share at every corner, whichever of the faces that meet there has it', () => {
    // a wall's end in three faces about two corners, a slab standing 2 cm behind a part of the first
    const e = createNearEngine(D);
    e.told(look(1, [0.5, 0, 2]));
    e.told(mesh(1, [
      { at: [-3, -1.5, 0], u: [3, 0, 0], v: [0, 3, 0], n: 3, m: 2 },
      { at: [0, -1.5, 0], u: [0, 0, -2], v: [0, 3, 0], n: 2, m: 2 },
    ]));
    e.told(mesh(2, [{ at: [-0.9, -1, -0.02], u: [0.7, 0, 0], v: [0, 0.8, 0] }]));
    const list = patches(e, rest(e), 1);
    agree(list);
    const all = rooms(list);
    expect(Math.min(...all)).toBeLessThanOrEqual(share(0.02, 0.05));
    expect(Math.max(...all)).toBe(1);
    // the patches over the slab whole: all four of their corners held to it
    for (const c of list) {
      const [x0, x1] = [Math.min(...c.map((k) => k.at[0])), Math.max(...c.map((k) => k.at[0]))];
      const [y0, y1] = [Math.min(...c.map((k) => k.at[1])), Math.max(...c.map((k) => k.at[1]))];
      if (c[0].at[2] < -0.001 || x1 <= -0.899 || x0 >= -0.201 || y1 <= -0.999 || y0 >= -0.201 || c.some((k) => k.at[2] < -0.001)) continue;
      expect(Math.max(...c.map((k) => k.room))).toBeLessThanOrEqual(share(0.02, 0.05));
    }
  });

  it('follows a surface that draws away behind it', () => {
    const e = createNearEngine(D);
    e.told(look(1, [0, 0, 2]));
    e.told(mesh(1, [WALL]));
    e.told(mesh(2, [{ at: [-3, -1.5, -0.01], u: [6, 0, -0.3], v: [0, 3, 0] }])); // (5 cm a metre)
    for (const c of patches(e, rest(e), 1).flat()) {
      const gap = 0.01 + (c.at[0] + 3) * 0.05;
      expect(c.room).toBeLessThanOrEqual(Math.min(share(gap, 0.05), 1) + 1e-6);
      expect(c.room).toBeGreaterThan(Math.min(share(gap, 0.05), 1) - 0.01);
    }
  });

  it('nor than what has no form of its own and is always flat, a pane, a rug: it is told of, and never cut', () => {
    const e = createNearEngine(D);
    e.told(look(1, [0, 0, 2]));
    e.told(mesh(1, [WALL], { deep: 0, share: 0 }));
    e.told(mesh(2, [panel(0.02)]));
    const p = rest(e);
    expect(p.whole).toBe(true);
    expect(p.meshes.map((m) => m.key)).toEqual([2]);
    expect(patches(e, p, 1)).toEqual([]);
    expect(new Set(rooms(patches(e, p, 2)).map(at))).toEqual(new Set([at(Math.floor(share(0.02, 0.05) * 255) / 255)]));
    e.told(mesh(3, [{ ...WALL, at: [-2, -1.5, 0.01] }], { deep: 0, share: 0 })); // (one that comes nearer behind it)
    e.told(look(2, [0, 0, 2]));
    expect(new Set(rooms(patches(e, rest(e), 2)).map(at))).toEqual(new Set([at(Math.floor(share(0.01, 0.05) * 255) / 255)]));
  });

  it('is not held by what crosses it at an angle', () => {
    const e = createNearEngine(D);
    e.told(look(1, [0, 0, 2]));
    e.told(mesh(1, [WALL]));
    e.told(mesh(2, [{ at: [-1, -1.5, -0.4], u: [2, 0, 0.8], v: [0, 3, 0] }])); // (a slope of 22 degrees through it)
    expect(Math.min(...rooms(patches(e, rest(e), 1)))).toBe(1);
  });

  /** How far a panel before a wall may go in, the wall's uv its places and the panel's those and `off` more. */
  const over = (z: number, off: number, made: Made = {}): number[] => {
    const e = createNearEngine(D);
    e.told(look(1, [0, 0, 2]));
    e.told(mesh(1, [WALL], { form: 'brick', uv: (p) => [p.x, p.y] }));
    e.told(mesh(2, [panel(z)], { form: 'brick', uv: (p) => [p.x + off, p.y], ...made }));
    return [...new Set(rooms(patches(e, rest(e), 2)))];
  };

  it('nor by what goes in step with it, its joints where the other has its own; a form or a uv of its own, and it is', () => {
    expect(over(0.02, 0)).toEqual([1]);
    expect(over(0.02, 3)).toEqual([1]); // (whole tiles off)
    const held = Math.floor(share(0.02, 0.05) * 255) / 255;
    expect(over(0.02, 0.25)).toEqual([held]);
    expect(over(0.02, 0, { form: 'stone' })).toEqual([held]);
    expect(over(0.02, 0, { form: undefined })).toEqual([held]);
    expect(over(0.02, 0, { uv: (p) => [-p.x, p.y] })).toEqual([held]); // (mirrored: alike at some places, and not between them)
  });

  it('a sheet laid on another in its very plane lies flat on it, but where the two go in step; between two that are not, neither is the nearer', () => {
    expect(over(0, 0.25, { laid: true })).toEqual([0]);
    expect(over(0, 0, { laid: true })).toEqual([1]);
    expect(over(0, 0.25)).toEqual([1]);
  });
});

describe('what is buried', () => {
  /** The ground in cells of a metre, out to z = 2, and a deck a centimetre under it that goes on past its end, from z = -1.8 to 6.2. */
  const GROUND = { at: [-6, 0, 2] as Vec, u: [12, 0, 0] as Vec, v: [0, 0, -10] as Vec, n: 12, m: 10 };
  const DECK = { at: [-2, -0.01, 6.2] as Vec, u: [4, 0, 0] as Vec, v: [0, 0, -8] as Vec };

  it('under the ground is not drawn, and the ground is as deep over it as anywhere, but where it comes out', () => {
    for (const order of [[1, 2], [2, 1]]) {
      const e = createNearEngine(D);
      e.told(look(1, [0, 1.6, 0]));
      let p!: NearPicture;
      for (const key of order) {
        e.told(key === 1 ? mesh(1, [GROUND], { ground: true, deep: 0.06 }) : mesh(2, [DECK], { deep: 0.012 }));
        p = rest(e);
      }
      const deck = patches(e, p, 2), ground = patches(e, p, 1);
      expect(deck.length).toBeGreaterThan(0);
      for (const c of deck) expect(Math.max(...c.map((k) => k.at[2]))).toBeGreaterThan(2); // (none wholly under it)
      expect(deck.length).toBe(8 * 9); // (and all of it that is seen: half a metre a patch, from z = 1.7 on)
      agree(ground);
      for (const c of ground.flat()) {
        if (c.at[2] < 0.9 || Math.abs(c.at[0]) > 2.8) expect(c.room, c.at.join()).toBe(1);
        else if (c.at[2] > 1.4 && Math.abs(c.at[0]) < 2.1) expect(c.room, c.at.join()).toBeLessThanOrEqual(share(0.01, 0.06));
      }
    }
  });

  it('is drawn again when the ground over it goes, and what stood over both is held by it', () => {
    const e = createNearEngine(D);
    e.told(look(1, [0, 1.6, 0]));
    e.told(mesh(1, [GROUND], { ground: true, deep: 0.06 }));
    e.told(mesh(2, [DECK], { deep: 0.012 }));
    e.told(mesh(3, [{ at: [-0.5, 0.005, 0.5], u: [1, 0, 0], v: [0, 0, -1] }])); // (half a centimetre over the ground, one and a half over the deck)
    const first = rest(e);
    const held = (p: NearPicture): string[] => [...new Set(rooms(patches(e, p, 3)).map(at))];
    const by = (gap: number): string => at(Math.floor(share(gap, 0.05) * 255) / 255);
    expect(held(first)).toEqual([by(0.005)]);
    const under = patches(e, first, 2).length;
    e.told({ kind: 'forget', key: 1 });
    const then = rest(e);
    expect(patches(e, then, 2).length).toBeGreaterThan(under);
    expect(held(then)).toEqual([by(0.015)]);
  });

  /** Of a wall's patches those wholly under what stands from `x` to `x + w` before it. */
  const beneath = (list: Corner[][], w: number, x: number): Corner[][] => list.filter((c) => c.every((k) => k.at[2] < 0.0005 && k.at[0] >= x - 1e-6 && k.at[0] <= x + w + 1e-6 && Math.abs(k.at[1]) <= 0.6));

  it('but where one sees in behind what lies over it, from the side: it is drawn there, and what is over it goes in no further than it lets it', () => {
    const all = (sheets: ReturnType<typeof slab>, wall = [WALL]): Corner[][] => {
      const e = createNearEngine(D);
      e.told(look(1, [0, 0, 2]));
      e.told(mesh(1, [...wall, ...sheets]));
      return patches(e, rest(e), 1);
    };
    const [w, x] = [2, -1];
    const bare = beneath(all([]), w, x).length;
    expect(bare).toBe(8);
    expect(beneath(all(slab(0.04, w, x)), w, x)).toEqual([]); // (closed all round: hidden)
    for (const open of [[panel(0.04, w, x)], slab(0.04, w, x, { foot: 0.01 })]) { // (four centimetres clear of the wall; one clear of it)
      const list = all(open);
      expect(beneath(list, w, x).length).toBe(bare);
      const front = rooms(list.filter((c) => c.every((k) => k.at[2] > 0.0395)));
      expect(front.length).toBeGreaterThan(0);
      expect(Math.max(...front)).toBeLessThanOrEqual(share(0.04, 0.05));
    }
    // over a curb that stands on the wall under it, half as high as the gap
    expect(beneath(all([panel(0.05, w, x), ...slab(0.02, w, x).slice(1)]), w, x).length).toBe(bare);
    // past the wall's own next face, which turns a little toward the panel
    const bent: typeof WALL[] = [{ ...WALL, u: [3.95, 0, 0] }, { at: [0.95, -1.5, 0], u: [1.5, 0, 0.02], v: [0, 3, 0] }];
    expect(beneath(all(slab(0.05, w, x), bent), w, x)).toEqual([]);
    expect(beneath(all(slab(0.05, w, x, { open: 'right' }), bent), w, x).filter((c) => Math.min(...c.map((k) => k.at[0])) > 0.4).length).toBe(2);
    // open at one end: seen in as far as one looks, and no further
    const end = beneath(all(slab(0.02, 4, -2, { open: 'right' })), 4, -2);
    expect(end.some((c) => Math.max(...c.map((k) => k.at[0])) > 1.9)).toBe(true);
    expect(end.filter((c) => Math.min(...c.map((k) => k.at[0])) < 1)).toEqual([]);
    // through the slit between two that stand side by side
    const pair = beneath(all([...slab(0.04, 0.97, -1, { open: 'right' }), ...slab(0.04, 0.97, 0.03, { open: 'left' })]), 4, -2);
    for (const side of [-1, 1]) expect(pair.some((c) => c.every((k) => k.at[0] * side >= -1e-6 && k.at[0] * side <= 0.5))).toBe(true);
    // and by a hair's breadth, no one does
    expect(beneath(all([panel(0.0015, w, x)]), w, x)).toEqual([]);
  });

  it('in a mesh of its own a face over another hides it; one of another mesh, which may be hidden by itself, never does', () => {
    const e = createNearEngine(D);
    e.told(look(1, [0, 0, 2]));
    e.told(mesh(1, [WALL, ...slab(0.01, 2, -1)]));
    const one = patches(e, rest(e), 1);
    expect(beneath(one, 2, -1)).toEqual([]);
    expect(one.filter((c) => c.every((k) => k.at[2] > 0.0095)).length).toBeGreaterThan(0);
    const f = createNearEngine(D);
    f.told(look(1, [0, 0, 2]));
    f.told(mesh(1, [WALL]));
    const alone = patches(f, rest(f), 1).length;
    f.told(mesh(2, slab(0.01, 2, -1)));
    expect(patches(f, rest(f), 1).length).toBe(alone);
  });

  it('only where nothing of it is seen: not through a gap between two that lie over it, nor what is drawn from both sides', () => {
    const e = createNearEngine(D);
    e.told(look(1, [0, 0, 2]));
    e.told(mesh(1, [WALL, ...slab(0.01, 0.98, -1), ...slab(0.01, 0.98, 0.02)])); // (4 cm between them)
    const back = patches(e, rest(e), 1).filter((c) => c[0].at[2] < 0.005);
    for (const y of [-0.5, 0, 0.5]) expect(back.some((c) => Math.min(...c.map((k) => k.at[0])) <= 0 && Math.max(...c.map((k) => k.at[0])) >= 0 && Math.min(...c.map((k) => k.at[1])) <= y && Math.max(...c.map((k) => k.at[1])) >= y)).toBe(true);
    const f = createNearEngine(D);
    f.told(look(1, [0, 1.6, 0]));
    f.told(mesh(2, [DECK], { deep: 0.012, twoSided: true }));
    const alone = patches(f, rest(f), 2).length;
    f.told(mesh(1, [GROUND], { ground: true, deep: 0.06 }));
    expect(patches(f, rest(f), 2).length).toBe(alone);
  });
});
