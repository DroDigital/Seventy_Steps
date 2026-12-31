/**
 * How things come apart (docs/IMPACT.md §5; render/breaks/): the pieces are cut from the very triangles a thing is drawn with, each is closed,
 * and they fall by a man's push and no more.
 */

import { ColliderDesc, RigidBodyDesc } from '@dimforge/rapier3d';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { describe, expect, it } from 'vitest';
import type { BreakForm } from '../src/data/breakables';
import { BREAK_FORMS } from '../src/data/breakables';
import { PUSH } from '../src/data/impact';
import { comeApart, type Part, type Piece, type Shape } from '../src/render/breaks/comeApart';
import { boxOf, eachFace, trisOf, volume, type Tris } from '../src/render/breaks/cut';
import { cornersOf, drawnThing, hideThing, markThings, thingGone, thingStood } from '../src/render/breaks/drawnThings';
import { FALLING, letFall } from '../src/render/breaks/fallingPieces';
import { layPieces } from '../src/render/breaks/pieceMesh';
import { KIT_ITEMS } from '../src/render/kitItems';
import { createFallen, FALLEN, type Fallen } from '../src/render/physics/fallen';
import type { Game } from '../src/systems/components';
import { createRng } from '../src/core/rng';

function field(): Game {
  const none = new Map();
  return { overworld: null, reality: {}, world: { ground: () => 0, colliders: [], off: new Set(), contain: () => undefined }, ecs: { c: { transform: new Map(), body: new Map(), actor: new Map(), dead: none, phantom: none, layer: none } } } as unknown as Game;
}
const STILL = { x: 0, y: 0, z: 0, w: 1 };

/** A dungeon's own cask or crate, as render/kitItems.ts builds it against a wall. */
function kitThings(item: 'crate' | 'barrel', seed: number): { s: Shape; parts: Part[]; at: { x: number; y: number; z: number }; yaw: number }[] {
  const out = { wall: [], wood: [], beam: [], trim: [], glow: [], shine: [], faint: [] } as Record<string, THREE.BufferGeometry[]>;
  const wall = { at: (s: number, d: number) => ({ x: s, z: d }), alongX: true };
  KIT_ITEMS[item]!({ wall, s: 0, y: 0, c: [0.5, 0.5, 0.5], rng: createRng(seed), out } as never);
  const by = new Map<object, Part[]>();
  for (const [k, mat] of ['wood', 'beam', 'trim'].entries()) for (const g of out[mat]) {
    const t = g.userData.thing as { x: number; y: number; z: number; yaw: number };
    if (!t) continue;
    const parts = by.get(t) ?? by.set(t, []).get(t)!;
    parts.push({ of: k, mat: mat === 'trim' ? 'hewn+' : 'wood', tris: trisOf(g, t, t.yaw) });
  }
  return [...by].map(([t, parts]) => {
    const it = t as { form: BreakForm; x: number; y: number; z: number; yaw: number; hx: number; hz: number; h: number };
    return { s: { form: it.form, what: `stock:${it.form}`, hx: it.hx, hz: it.hz, h: it.h, round: it.form === 'cask' && it.hx === it.hz }, parts, at: { x: it.x, y: it.y, z: it.z }, yaw: it.yaw };
  });
}

/** Edges of a piece that one face alone has. */
function openEdges(t: Tris): number {
  const e = new Map<string, number>();
  const q = (k: number): string => [t[k], t[k + 1], t[k + 2]].map((v) => Math.round(v * 1000)).join();
  for (let f = 0; f < t.length; f += 33) for (let i = 0; i < 3; i++) {
    const [a, b] = [q(f + i * 11), q(f + ((i + 1) % 3) * 11)];
    if (a !== b) e.set(a < b ? `${a}|${b}` : `${b}|${a}`, (e.get(a < b ? `${a}|${b}` : `${b}|${a}`) ?? 0) + (a < b ? 1 : -1));
  }
  return [...e.values()].filter((n) => n !== 0).length;
}
const areaOf = (t: Tris): number => {
  let sum = 0;
  eachFace(t, (_, __, ___, a) => (sum += a));
  return sum;
};

const AT = (s: Shape): { at: [number, number, number]; dir: [number, number, number] } => ({ at: [0.05, s.h * 0.6, s.hz], dir: [0, 0, -1] });
/** Every thing of `kitThings`, and models of the shop's own making for the forms the dungeons do not stack. */
const THINGS = [...kitThings('crate', 5), ...kitThings('barrel', 3), ...kitThings('barrel', 9)];
/** A jar turned on the wheel. */
const jar = (): { s: Shape; parts: Part[] } => {
  const g = new THREE.LatheGeometry([[0.001, 0], [0.18, 0], [0.3, 0.3], [0.22, 0.6], [0.14, 0.75], [0.17, 0.8]].map(([x, y]) => new THREE.Vector2(x, y)), 9);
  return { s: { form: 'jar', what: 'urn', hx: 0.3, hz: 0.3, h: 0.8, round: true }, parts: [{ of: 0, mat: 'hewn', tris: trisOf(g, { x: 0, y: 0, z: 0 }, 0) }] };
};
const sumArea = (parts: { tris: Tris }[]): number => parts.reduce((n, p) => n + areaOf(p.tris), 0);

/** Lets a thing fall on level ground for `seconds`, and tells the pieces' speeds each step. */
function falls(s: Shape, parts: Part[], push: number, seconds: number, each?: (t: number, speeds: number[], ys: number[]) => void, g = field()): { pieces: Piece[]; fall: ReturnType<typeof letFall>; f: Fallen } {
  const blow = AT(s);
  const pieces = comeApart(parts, s, blow, 0.4).filter((p) => !p.stays);
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial());
  const laid = layPieces(pieces, [mesh, mesh, mesh], { x: 0, y: 0, z: 0 }, 0);
  const f = createFallen(g);
  const fall = letFall(f, pieces, laid.middles, pieces.map(() => STILL), 0, { x: 0, y: s.h / 2, z: 0 }, { at: { x: blow.at[0], y: blow.at[1], z: blow.at[2] }, dir: { x: 0, y: -0.1, z: -1 }, push }, 'wood', BREAK_FORMS[s.form].kg, () => 0);
  for (let t = 0; t < seconds; t += 1 / 60) {
    f.update(t);
    const b = fall.thing.bodies;
    each?.(t, b.map((x) => (x.isDynamic() ? Math.hypot(x.linvel().x, x.linvel().y, x.linvel().z) : 0)), b.map((x) => x.translation().y));
  }
  return { pieces, fall, f };
}

describe('how a thing comes apart', () => {
  it('a cask into staves, heads and hoops, a crate into its boards, a jar into shards: each a piece of its own', () => {
    for (const { s, parts } of THINGS) {
      const pieces = comeApart(parts, s, AT(s), 0.4);
      const hoops = pieces.filter((p) => p.ring);
      if (s.form === 'cask') {
        expect(hoops.length, 'hoops').toBeGreaterThanOrEqual(2);
        expect(hoops.every((p) => p.matter === 'iron')).toBe(true);
        expect(pieces.length - hoops.length, 'staves and heads').toBeGreaterThanOrEqual(12 + 6);
      } else expect(pieces.length, 'boards').toBeGreaterThanOrEqual(14);
    }
    const { s, parts } = jar();
    expect(comeApart(parts, s, AT(s), 0.4).length).toBeGreaterThanOrEqual(12);
  });

  it('out of the very triangles it was drawn with: all of its outer skin is on some piece, in its own place, with its own texture and tint', () => {
    for (const { s, parts } of [...THINGS.slice(0, 3), jar()]) {
      const pieces = comeApart(parts, s, AT(s), 0.4);
      const [was, is] = [boxOf(parts.flatMap((p) => p.tris)), boxOf(pieces.flatMap((p) => p.parts.flatMap((q) => q.tris)))];
      for (let a = 0; a < 3; a++) {
        expect(Math.abs(was.min[a] - is.min[a]), `${s.what} axis ${a}`).toBeLessThan(0.04);
        expect(Math.abs(was.max[a] - is.max[a]), `${s.what} axis ${a}`).toBeLessThan(0.04);
      }
      expect(sumArea(pieces.flatMap((p) => p.parts)), s.what).toBeGreaterThan(sumArea(parts) * 0.9);
      const tints = new Set(parts.flatMap((p) => p.tris.filter((_, k) => k % 11 === 8).map((v) => v.toFixed(3))));
      let own = 0;
      let all = 0;
      for (const p of pieces) for (const q of p.parts) for (let k = 8; k < q.tris.length; k += 11) {
        all++;
        if (tints.has(q.tris[k].toFixed(3))) own++;
      }
      expect(own / all, `${s.what}: corners in a tint of its own`).toBeGreaterThan(0.25);
    }
  });

  it('its boards and shards are closed: nobody looks through one', () => {
    for (const { s, parts } of [...THINGS, jar()]) {
      const pieces = comeApart(parts, s, AT(s), 0.4);
      const open = pieces.filter((p) => p.parts.some((q) => openEdges(q.tris) > 12));
      expect(open.length / pieces.length, s.what).toBeLessThan(0.12);
      expect(pieces.filter((p) => p.parts.reduce((n, q) => n + volume(q.tris), 0) <= 0).length / pieces.length, `${s.what}: turned inside out`).toBeLessThan(0.05);
    }
  });

  it('always in the same way for the same blow, and otherwise for another', () => {
    const { s, parts } = THINGS[0];
    const cut = (x: number): string => JSON.stringify(comeApart(parts, s, { at: [x, s.h * 0.6, s.hz], dir: [0, 0, -1] }, 0.4).map((p) => p.hulls[0].slice(0, 6)));
    expect(cut(0)).toBe(cut(0));
    expect(cut(0)).not.toBe(cut(0.3));
  });
});

describe('where a thing is drawn', () => {
  const box = (x: number): THREE.BufferGeometry => new THREE.BoxGeometry(1, 1, 1).translate(x, 0, 0);
  const corners = (m: THREE.Mesh, from = 0, count = m.geometry.index!.count): string => Array.from(m.geometry.index!.array.slice(from, from + count), (i) => m.geometry.getAttribute('position').getX(i)).join();

  it('among all else of its material about it: its faces are found there, and they alone are taken out', () => {
    const geos = [box(0), box(5), box(5.5), box(10), box(15)];
    const mesh = new THREE.Mesh(mergeGeometries(geos));
    markThings(mesh, 'wood', geos, (g) => ({ 1: 'crate', 2: 'crate', 4: 'cask' })[geos.indexOf(g)]);
    thingStood(mesh);
    const parts = drawnThing('crate');
    expect(parts.map((p) => [p.mat, p.from, p.count])).toEqual([['wood', 36, 72]]); // (two pieces of one thing that lie side by side are one)
    const [own, before, after] = [trisOf(mesh.geometry, { x: 0, y: 0, z: 0 }, 0, cornersOf(parts[0])), corners(mesh, 0, 36), corners(mesh, 108)];
    expect(Math.min(...own.filter((_, k) => k % 11 === 0))).toBe(4.5);
    expect(Math.max(...own.filter((_, k) => k % 11 === 0))).toBe(6);
    hideThing(parts);
    hideThing(parts); // (asked twice, it is hidden once)
    expect(new Set(mesh.geometry.index!.array.slice(36, 108)).size, 'its faces are points').toBe(1);
    expect(trisOf(mesh.geometry, { x: 0, y: 0, z: 0 }, 0, cornersOf(parts[0])), 'and are still known').toEqual(own);
    expect([corners(mesh, 0, 36), corners(mesh, 108)], 'what stands beside it is as it was').toEqual([before, after]);
    expect(drawnThing('cask')).toHaveLength(1);
    thingGone(mesh);
    expect([drawnThing('crate'), drawnThing('cask')]).toEqual([[], []]);
  });

  it('also where the pieces of a wall carry no index', () => {
    const geos = [box(0).toNonIndexed(), box(5).toNonIndexed()];
    const mesh = new THREE.Mesh(mergeGeometries(geos));
    markThings(mesh, 'hewn', geos, (g) => (g === geos[1] ? 'coffin' : undefined));
    thingStood(mesh);
    hideThing(drawnThing('coffin'));
    expect(new Set(mesh.geometry.index!.array.slice(36)).size).toBe(1);
    expect(corners(mesh, 0, 36)).toBe(Array.from(geos[0].getAttribute('position').array).filter((_, k) => k % 3 === 0).join());
    thingGone(mesh);
  });

  it('its pieces are drawn with its own material, also where that lies in a list for the runs of a long mesh', () => {
    const { s, parts } = THINGS[0];
    const own = new THREE.MeshBasicMaterial();
    const long = new THREE.Mesh(new THREE.BufferGeometry(), [own]); // (render/streamCulling.ts)
    for (const m of layPieces(comeApart(parts, s, AT(s), 0.4), [long, long, long], { x: 0, y: 0, z: 0 }, 0).meshes) expect(m.material).toBe(own); // (a list draws nothing without groups)
  });
});

describe('how its pieces fall', () => {
  /** Seconds in which any heap has come to rest, by the game's own rules (2026-12-31: it was five, and three crates of 7,516 were not done): what still stands is let fall until `stand[1]`, is given `falls` to go over, and all must then have been slow for `still` and `calm`. */
  const DONE = FALLING.stand[1] + FALLING.falls + FALLING.still + FALLEN.calm;

  it('by a man\'s push: they drop and tumble, nothing flies, and all of it lies low in some seconds', () => {
    for (const { s, parts } of [THINGS[0], THINGS.find((t) => t.s.form === 'cask')!]) for (const push of [PUSH.cane[0], PUSH.axe[1]]) {
      let quick = 0;
      let high = 0;
      const { pieces, fall } = falls(s, parts, push, DONE, (t, speeds, ys) => {
        if (t < 0.3) quick = Math.max(quick, ...speeds);
        high = Math.max(high, ...ys);
      });
      expect(quick, `${s.form} at ${push}`).toBeLessThan(6); // (a fall of a third of a second is 3.3 of it)
      expect(high, `${s.form}: nothing goes up`).toBeLessThan(s.h + 0.15);
      const at = pieces.map((_, i) => fall.at(i).p);
      expect(Math.max(...at.map((p) => Math.hypot(p.x, p.z))), `${s.form}: and nothing far`).toBeLessThan(3.5);
      expect(Math.max(...at.map((p) => p.y)), `${s.form}: it lies low`).toBeLessThan(0.45);
      expect(fall.awake(), `${s.form}: and still`).toBe(false);
    }
  });

  it('nothing of it sinks into the floor, however often it is struck where it lies', () => {
    const { s, parts } = THINGS[0];
    let low = 0;
    const { pieces, fall, f } = falls(s, parts, 14, 3.2);
    for (let t = 3.2; t < 9; t += 1 / 60) {
      if (Math.round(t * 60) % 45 === 0) {
        const p = fall.at(Math.round(t * 7) % pieces.length).p;
        fall.strike({ at: { ...p }, dir: { x: Math.sin(t), y: 0, z: Math.cos(t) }, push: PUSH.cane[0] }, 0.4);
      }
      f.update(t);
      low = Math.min(low, ...pieces.map((_, i) => fall.at(i).p.y));
    }
    expect(low).toBeGreaterThan(-0.03);
  });

  it('nor of a low thing whose boards lie on one another, however the dice fall', () => {
    const box = new THREE.BoxGeometry(0.72, 0.4, 1.9).translate(0, 0.2, 0);
    const s: Shape = { form: 'coffin', what: 'a coffin', hx: 0.36, hz: 0.95, h: 0.4, round: false };
    const parts: Part[] = [{ of: 0, mat: 'wood', tris: trisOf(box, { x: 0, y: 0, z: 0 }, 0) }];
    const own = Math.random;
    try {
      for (let k = 0; k < 24; k++) {
        const rng = createRng(k * 7919 + 1);
        Math.random = () => rng();
        const { pieces, fall } = falls(s, parts, 14, 5);
        expect(Math.min(...pieces.map((_, i) => fall.at(i).p.y)), `the ${k}th`).toBeGreaterThan(-0.02);
        expect(fall.awake(), `the ${k}th lies`).toBe(false);
      }
    } finally {
      Math.random = own;
    }
  });

  it('no board is held in the air: one whose prop goes while the rest are being rubbed still falls', () => {
    const [half, thick] = [1.02, 0.03];
    const own = Math.random;
    let leant = 0;
    try {
      for (let k = 0; k < 48; k++) {
        const rng = createRng(k * 7919 + 1);
        Math.random = () => rng();
        const wide = k % 2 ? [0.28, thick] : [thick, 0.28]; // (its flat side to the way it leans, or its edge)
        const geo = new THREE.BoxGeometry(wide[0], half * 2, wide[1]);
        const corners = [-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [-1, 1].flatMap((z) => [(x * wide[0]) / 2, y * half, (z * wide[1]) / 2])));
        const board: Piece = { parts: [{ of: 0, tris: trisOf(geo, { x: 0, y: 0, z: 0 }, 0) }], hulls: [corners], matter: 'wood' };
        const a = ([2, 4, 8, 13][Math.floor(k / 2) % 4] * Math.PI) / 180;
        const f = createFallen(field());
        const middle = { x: 0, y: half * Math.cos(a) + (wide[1] / 2) * Math.sin(a), z: half * Math.sin(a) };
        const fall = letFall(f, [board], [middle], [{ x: Math.sin(a / 2), y: 0, z: 0, w: Math.cos(a / 2) }], 0, { x: 0, y: half, z: 0 }, { at: middle, dir: { x: 0, y: 0, z: 1 }, push: 0 }, 'wood', Infinity, () => 0);
        const post = f.world.createRigidBody(RigidBodyDesc.fixed().setTranslation(0, 1.7, 1.7 * Math.tan(a) + wide[1] / 2 + 0.06));
        f.shape(ColliderDesc.cuboid(0.3, 0.05, 0.05), post);
        let t = 0;
        for (; t < 2 + (k % 5) * 0.3; t += 1 / 60) f.update(t);
        if (fall.at(0).p.y > half * 0.8) leant++;
        f.world.removeRigidBody(post);
        for (; t < 9; t += 1 / 60) f.update(t);
        expect(fall.at(0).p.y, `the ${k}th`).toBeLessThan(0.16);
        expect(fall.awake(), `the ${k}th lies`).toBe(false);
        expect(fall.thing.bodies[0].isFixed(), `the ${k}th is held: asleep by itself it would let go of nothing that leans on it`).toBe(true);
      }
    } finally {
      Math.random = own;
    }
    expect(leant, 'most still leaned there when the prop went').toBeGreaterThan(20);
  });

  it('what lies stays so, until somebody walks into it, something comes down on it, or what it lies on is taken away', () => {
    const { s, parts } = THINGS[0];
    const g = field();
    const { fall, f, pieces } = falls(s, parts, 14, DONE, undefined, g);
    const fast = (l: typeof fall): boolean => f.lies(l.thing) && !l.awake();
    let t = DONE;
    const wait = (sec: number): void => {
      for (const end = t + sec; t < end; t += 1 / 60) f.update(t);
    };
    expect(fast(fall)).toBe(true);
    const man = { pos: { x: 4, y: 0, z: 0 }, prev: { x: 4.1, y: 0, z: 0 } }; // (on the move)
    const c = g.ecs.c as unknown as Record<string, Map<number, unknown>>;
    Object.assign(g, { player: { id: 1 } }); // (the investigator: an ordinary foe steps over what lies, tests/ragdoll.test.ts)
    c.actor.set(1, { move: 'walk' });
    c.transform.set(1, man);
    c.body.set(1, { radius: 0.35 });
    wait(0.5);
    expect(fast(fall), 'he walks past it').toBe(true);
    const p = fall.at(0).p;
    [man.pos, man.prev] = [{ x: p.x + 0.1, y: 0, z: p.z }, { x: p.x + 0.15, y: 0, z: p.z }];
    wait(0.1);
    expect(fall.awake(), 'he walks into it').toBe(true);
    man.pos = { x: 4, y: 0, z: 0 };
    wait(5);
    expect(fast(fall)).toBe(true);
    // Another of its kind comes down on it.
    const mesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial());
    const more = comeApart(parts, s, AT(s), 0.9);
    const over = layPieces(more, [mesh, mesh, mesh], { x: 0, y: 1, z: 0 }, 0);
    const second = letFall(f, more, over.middles, more.map(() => STILL), 0, { x: 0, y: 1 + s.h / 2, z: 0 }, { at: { x: 0, y: 1.3, z: 0 }, dir: { x: 0, y: -1, z: 0 }, push: 0 }, 'wood', Infinity, () => 0);
    let moved = false;
    for (const end = t + 2; t < end; t += 1 / 60) {
      f.update(t);
      moved ||= fall.awake();
    }
    expect(moved, 'it gives under what falls on it').toBe(true);
    wait(6);
    expect(fast(fall) && fast(second), 'and both lie').toBe(true);
    const high = Math.max(...more.map((_, i) => second.at(i).p.y));
    f.remove(fall.thing);
    expect(second.awake(), 'what lay on it falls').toBe(true);
    wait(6);
    expect(Math.max(...more.map((_, i) => second.at(i).p.y))).toBeLessThan(high);
    expect(Math.min(...more.map((_, i) => second.at(i).p.y))).toBeGreaterThan(-0.02);
    expect(pieces.length).toBeGreaterThan(4);
  });

  it('it parts from the blow outward: what was struck goes first', () => {
    const { s, parts } = THINGS[0];
    const blow = AT(s);
    const pieces = comeApart(parts, s, blow, 0.4);
    const mesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial());
    const laid = layPieces(pieces, [mesh, mesh, mesh], { x: 0, y: 0, z: 0 }, 0);
    const f = createFallen(field());
    const fall = letFall(f, pieces, laid.middles, pieces.map(() => STILL), 0, { x: 0, y: s.h / 2, z: 0 }, { at: { x: blow.at[0], y: blow.at[1], z: blow.at[2] }, dir: { x: 0, y: 0, z: -1 }, push: 14 }, 'wood');
    const freed: number[] = pieces.map(() => Infinity);
    for (let t = 0; t < 0.8; t += 1 / 60) {
      f.update(t);
      fall.thing.bodies.forEach((b, i) => {
        if (b.isDynamic()) freed[i] = Math.min(freed[i], t);
      });
    }
    expect(Math.max(...freed), 'all of it has let go').toBeLessThan(0.6);
    const far = laid.middles.map((m) => Math.hypot(m.x - blow.at[0], m.y - blow.at[1], m.z - blow.at[2]));
    const order = far.map((d, i) => ({ d, t: freed[i] })).sort((p, q) => p.d - q.d);
    const mean = (l: { t: number }[]): number => l.reduce((n, x) => n + x.t, 0) / l.length;
    const third = Math.ceil(order.length / 3);
    expect(mean(order.slice(0, third))).toBeLessThan(mean(order.slice(-third)));
  });

  it('it weighs what its kind weighs, however thick it is modelled', () => {
    for (const { s, parts } of THINGS) {
      const { fall } = falls(s, parts, 14, 1 / 60);
      const kg = fall.thing.bodies.reduce((n, b) => n + b.mass(), 0);
      expect(kg, s.what).toBeLessThan(BREAK_FORMS[s.form].kg * 1.05);
      expect(kg, s.what).toBeGreaterThan(8);
    }
  });

  it('a later blow moves what lies there, by no more than a man\'s', () => {
    const { s, parts } = THINGS[0];
    const { fall } = falls(s, parts, 14, DONE);
    expect(fall.awake()).toBe(false);
    const p = fall.at(0).p;
    fall.strike({ at: { ...p }, dir: { x: 1, y: 0, z: 0 }, push: PUSH.axe[1] }, 0.6);
    expect(fall.awake()).toBe(true);
    expect(Math.max(...fall.thing.bodies.map((b) => Math.hypot(b.linvel().x, b.linvel().z)))).toBeLessThan(4);
  });
});
