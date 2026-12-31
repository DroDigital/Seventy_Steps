/**
 * A thing somebody has sent one to fetch, as it lies in the world (2026-12-27; data/errands.ts): the thing itself (errandCurios.ts), a small one
 * set up on a flat stone, a large one on the ground, and about it a ring of chalk with the same sign in it as is on the doors of those who ask:
 * whoever marked their doors has been here too, and has left three stubs of candle burning on the ring. A pale flame stands over it with motes
 * turning about it, and all of it glows softly, so it is seen from as far as a lamp is, over grass and through mist, and is taken for neither a
 * casket nor a keepsake; and over that, for one who is still some way off, the sign itself, written in light (`SIGN_OVER`). It lies as the
 * ground does (`layErrand`), its sign's foot toward whoever comes, as a letter is laid down for its reader. What a pose moves: `cache-light`,
 * `cache-orbit`, `errand-alive`. Render only.
 */

import * as THREE from 'three';
import { hash2 } from '../core/rng';
import { block, carve, cut, egg, melt, noting, type Cutting } from './carve';
import { CHALK, chalkSign } from './chalkSign';
import type { CurioPart } from './curioKit';
import { errandForm, livingParts, stillParts, type Alive } from './errandCurios';
import type { Figure } from './figures';
import { createHalos, type Halos } from './halos';
import { gem, lathe, lootSkeleton, merge, motes, named, put, type LootMat } from './lootKit';
import { mixRgb, scaleRgb, type Rgb } from './palette';
import type { Matter } from './showcase';

const FLAME: Rgb = [1, 0.93, 0.76];
const SIGN_LIGHT: Rgb = [1, 0.96, 0.86]; // chalk with that flame behind it
/** The sign's strokes as chalkSign.ts draws them, from and to, in shares of its height, x to the right and the stem's foot at 0. */
const SIGN_STROKES = [[0, 0, 0, 1], [0, 0.65, -0.24, 0.93], [0, 0.65, 0.24, 0.93], [0, 0.34, -0.3, 0.56], [0, 0.34, 0.3, 0.56]] as const;

const MATTER: Readonly<Record<Matter, readonly [LootMat, number]>> = { // each matter in the world's own light, and how much of its own it is given, so it is read at night
  metal: ['metal', 0.12], wood: ['wood', 0.1], stone: ['stone', 0.16], cloth: ['cloth', 0.2], leather: ['cloth', 0.12], bone: ['smooth', 0.26], glass: ['glass', 0.12], liquid: ['liquid', 0.4], glow: ['glow', 1],
};

const addParts = (f: Figure, to: THREE.Object3D, parts: readonly CurioPart[]): void => {
  for (const p of parts) {
    const [mat, light] = MATTER[p.matter];
    put(f, to, p.geo, mat, p.matter === 'glow' ? p.glow ?? light : Math.max(light, (p.glow ?? 0) * 0.6));
  }
};

const SLAB = 0.1; // metres: how high the flat stone stands
let slab: THREE.BufferGeometry | undefined;
/** The flat stone a small thing is set on: a field stone, its top worn level, lichen on it. */
function stone(): THREE.BufferGeometry {
  slab ??= carve(melt(0.03, cut(egg([0, 0.02, 0], 0.27, 0.115, 0.215), block([0, 0.2, 0], 0.5, SLAB, 0.5), 0.02), egg([-0.13, 0.015, 0.06], 0.13, 0.055, 0.12), egg([0.15, 0.012, -0.04], 0.11, 0.05, 0.13)), [[-0.32, -0.02, -0.26], [0.32, 0.14, 0.26]], 0.021, (at) => {
    const spot = Math.sin(at.x * 31 + 1) * Math.sin(at.z * 37 + at.x * 12);
    return spot > 0.5 ? [0.56, 0.57, 0.44] : mixRgb([0.46, 0.46, 0.47], [0.34, 0.34, 0.36], 0.5 + 0.5 * Math.sin(at.x * 80 + at.z * 63));
  });
  return slab.clone();
}

/** The flat stone, which is one and the same for all of them, made beforehand (errandCarveAhead.ts): whether it is there, what has to be cut for it, and the making of it. */
export const flatStone = {
  ready: (): boolean => !!slab,
  cuttings(): Cutting[] {
    const { cuttings } = noting(stone);
    slab = undefined; // (what was made of nothing is not kept)
    return cuttings;
  },
  make: (): void => void stone(),
};

const RING = { across: 0.034, back: 0.13, points: 84 }; // how broad the chalk's stroke is and how far before the thing the ring's middle lies, metres: there is room for the sign in it
const SIGN = { tall: 0.29, across: 0.031 };
const CHALK_OVER = 0.028; // metres the chalk is drawn over the ground, for the joints and the faces of its stones

/** The ring as a hand draws one, bent double and going round: two goings-over that waver and thin out, lift off the ground here and there, and do not quite meet where they began. */
function chalkRing(wide: number): THREE.BufferGeometry {
  const [pos, normal, uv, colour, index]: number[][] = [[], [], [], [], []];
  for (const pass of [{ share: 1, off: 0, tone: 0.84, from: 0.9, seed: 3 }, { share: 0.5, off: 0.012, tone: 1.08, from: 2.3, seed: 41 }]) {
    let joined = false;
    for (let i = 0; i <= RING.points; i++) {
      const shake = (salt: number): number => hash2(i + salt * 17, pass.seed + salt, 1928) - 0.5;
      const a = pass.from + (i / RING.points) * Math.PI * 2.05;
      const lifted = Math.sin(a * 2.7 + pass.seed) > 0.93 || (i > 60 && i < 63 && pass.share === 1);
      const r = wide * (0.985 + 0.03 * (i / RING.points)) + pass.off + 0.006 * Math.sin(a * 5 + pass.seed) + 0.005 * shake(1);
      const half = (RING.across / 2) * pass.share * (i === 0 || i === RING.points ? 0.4 : 0.9 + 0.7 * shake(2));
      const c = scaleRgb(CHALK, pass.tone * (1 + 0.3 * shake(3)));
      for (const side of [-1, 1]) {
        pos.push(Math.sin(a) * (r + side * half), 0, Math.cos(a) * (r + side * half));
        normal.push(0, 1, 0);
        uv.push(Math.sin(a) * r * 2, Math.cos(a) * r * 2);
        colour.push(...c);
      }
      const v = pos.length / 3 - 4;
      if (joined && !lifted) index.push(v, v + 1, v + 2, v + 1, v + 3, v + 2);
      joined = !lifted;
    }
  }
  const g = new THREE.BufferGeometry();
  for (const [name, list, size] of [['position', pos, 3], ['normal', normal, 3], ['uv', uv, 2], ['color', colour, 3]] as const) g.setAttribute(name, new THREE.Float32BufferAttribute(list, size));
  g.setIndex(index);
  return g;
}

const WAX: Rgb = [0.78, 0.62, 0.36]; // tallow, yellower than the chalk it stands on
const WICKS = [{ a: 0.95, h: 0.13 }, { a: -1.25, h: 0.09 }, { a: 2.45, h: 0.17 }] as const; // where on the ring each stub stands (from the front, radians) and how much of it is left

/** A stub of candle in the pool it has made. */
const stub = (h: number): THREE.BufferGeometry =>
  lathe([[0.045, 0], [0.04, 0.007], [0.024, 0.012], [0.021, h * 0.5], [0.0225, h * 0.86], [0.019, h], [0.012, h - 0.006], [0, h - 0.008]], WAX, 9);

/** How the ground lies where a thing was put down, in the figure's own frame: how far it is turned, the ground's slope to its left and its front, and its height at a point. */
interface Lay {
  turn: number;
  slope: readonly [number, number];
  height(x: number, z: number): number;
}
const lays = new Map<string, Lay>(); // each lies in one place only: the picture of it that is drawn into the investigator's chest (lootTake.ts) is built anew, and lies as this one did
const STEEP = 0.8; // radians: no thing leans more than this, whatever it was put down on

interface Laid { id: string; set: THREE.Group; chalk: THREE.Mesh; stubs: readonly THREE.Group[]; flat: Float32Array; middle: THREE.Vector3; flame: THREE.Object3D; sign: THREE.Object3D; wide: number }
const laidOf = (f: Figure): Laid | undefined => f.root.userData.errand as Laid | undefined;

function settle(f: Figure, lay: Lay): void {
  const e = laidOf(f)!;
  const [sin, cos] = [Math.sin(lay.turn), Math.cos(lay.turn)];
  const at = (x: number, z: number): readonly [number, number] => [x * cos + z * sin, z * cos - x * sin];
  const up = new THREE.Vector3(-lay.slope[0], 1, -lay.slope[1]).normalize();
  const lean = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), up);
  if (Math.acos(Math.min(1, up.y)) > STEEP) lean.slerp(new THREE.Quaternion(), 1 - STEEP / Math.acos(up.y));
  e.set.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), lay.turn).premultiply(lean);
  const p = e.chalk.geometry.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const [x, z] = at(e.flat[i * 2]!, e.flat[i * 2 + 1]!);
    p.setXYZ(i, x, lay.height(x, z), z);
  }
  p.needsUpdate = true;
  e.chalk.geometry.computeBoundingSphere();
  for (const s of e.stubs) {
    const [x, z] = at(s.userData.x as number, s.userData.z as number);
    s.position.set(x, lay.height(x, z), z);
  }
}

/** Lays a thing as the ground lies about it, where it was put down (`at`, turned by `yaw`), its front toward `comer`. */
export function layErrand(f: Figure, at: { x: number; y: number; z: number }, yaw: number, comer: { x: number; z: number }, ground: (x: number, z: number, y?: number) => number): void {
  const e = laidOf(f);
  if (!e) return;
  const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
  const height = (x: number, z: number): number => ground(at.x + x * cos + z * sin, at.z + z * cos - x * sin, at.y) - at.y;
  const R = 0.24; // about as far as a thing's foot reaches
  const lay: Lay = { turn: Math.atan2(comer.x - at.x, comer.z - at.z) - yaw, slope: [(height(R, 0) - height(-R, 0)) / (2 * R), (height(0, R) - height(0, -R)) / (2 * R)], height };
  lays.set(e.id, lay);
  settle(f, lay);
}

export function errandFigure(id: string): Figure {
  const form = errandForm(id, false);
  const f = lootSkeleton();
  const set = named(f.body, 'errand-set'); // the thing, and the stone under it: what leans with the ground
  const raised = form.on === 'stone';
  if (raised) put(f, set, stone(), 'stone', 0.14);
  // The thing, as large as it is, turned as it lies.
  const thing = named(set, 'errand-thing', raised ? SLAB : 0.004);
  const turned = new THREE.Group();
  turned.scale.setScalar(form.size);
  if (form.lies) turned.rotation.set(form.lies[0], form.lies[1], form.lies[2], 'YXZ');
  turned.position.y = (form.lift ?? 0) * form.size;
  thing.add(turned);
  addParts(f, turned, stillParts(form));
  if (form.alive) {
    const { way, about } = form.alive;
    const moving = named(turned, 'errand-alive', about[1], about[0], about[2]);
    moving.userData.way = way satisfies Alive;
    addParts(f, moving, livingParts(form).map((p) => ({ ...p, geo: p.geo.translate(-about[0], -about[1], -about[2]) })));
  }
  thing.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(turned);
  if (!raised && b.min.y < 0.002) turned.position.y += 0.002 - b.min.y; // (what is lain down rests on its lowest side)
  const top = Math.max(b.max.y + Math.max(0, 0.002 - b.min.y), SLAB);
  // The chalk: a ring about it, and the sign before it, its foot toward whoever comes.
  const front = Math.max(b.max.z, raised ? 0.21 : 0);
  const wide = Math.max(0.46, Math.min(0.6, 0.1 + Math.max(b.max.x, -b.min.x, -b.min.z - RING.back, (front + SIGN.tall) / 2)));
  const foot = RING.back + wide - 0.05;
  const drawn = merge([chalkRing(wide).translate(0, 0, RING.back), chalkSign(SIGN.tall, SIGN.across, (x, y) => [x, 0, foot - y], [0, 1, 0])]);
  const p = drawn.getAttribute('position');
  const chalk = put(f, named(f.root, 'errand-chalk', CHALK_OVER), drawn, 'glow', 0.62);
  // Three stubs of candle on it, burning.
  const stubs = WICKS.map(({ a, h }) => {
    const s = named(f.root, 'errand-stub');
    Object.assign(s.userData, { x: Math.sin(a) * wide, z: RING.back + Math.cos(a) * wide, h });
    s.position.set(s.userData.x as number, 0, s.userData.z as number);
    put(f, s, stub(h), 'smooth', 0.34);
    put(f, s, merge([gem(0.017, 2.4, FLAME).translate(0, h + 0.036, 0)]), 'glow');
    return s;
  });
  // The light over it, a flame with nothing under it, and the motes about that.
  const light = named(f.root, 'cache-light', top + 0.14);
  put(f, light, merge([gem(0.05, 3.5, FLAME).translate(0, 0.17, 0), gem(0.024, 2.6, [1, 1, 0.94]).translate(0, 0.15, 0), gem(0.015, 2, CHALK).translate(0, 0.39, 0)]), 'glow');
  const orbit = named(f.root, 'cache-orbit', top + 0.08);
  put(f, orbit, motes(9, 0.22, 0.09, 0.13, 0.017, CHALK, FLAME), 'glow');
  // And the sign over that, for one who is still some way off: stood up and turned to them by `writeSign`, and by nobody else.
  const sign = named(f.root, 'errand-sign');
  put(f, sign, chalkSign(1, SIGN_OVER.across, (x, y) => [x, y, 0], [0, 0, 1]), 'glow');
  sign.visible = false;
  f.root.userData.errand = { id, set, chalk, stubs, flat: Float32Array.from({ length: p.count * 2 }, (_, i) => (i % 2 ? p.getZ(i >> 1) : p.getX(i >> 1))), middle: new THREE.Vector3(), flame: light, sign, wide } satisfies Laid;
  const lay = lays.get(id);
  if (lay) settle(f, lay);
  return f;
}

/** The glow of the things that lie about: what a flame gives the mist, and by which one is seen across a field. */
export interface ErrandGlow {
  /** `eye`: where it is looked at from. */
  update(figures: Iterable<Figure>, time: number, eye: { x: number; z: number } | undefined): void;
}

const GLOW = { over: [1.05, 0.5], core: [0.3, 0.95], low: [0.85, 0.2], wick: [0.13, 0.7] } as const; // radius, metres, and strength: about the flame, at its heart, over the ground, and about each candle
const AFAR = { from: 4, to: 14, over: [1.5, 1.2], core: [1.6, 1.1] } as const; // how much wider and stronger the first two are, for one who stands `to` metres off: a flame no broader than two of the picture's points is not seen there (and no more than that: a white ball in the grass is anybody's soul, and what is read from afar is the sign over it)

/**
 * The sign over a thing (2026-12-28: from fifteen metres most of the twelve were not to be found, the flame lying in the grass and the ground's
 * mist): the chalk's own sign, standing in light where a lintel would be, over what grows and over the mist. One bright point goes over it stroke
 * by stroke, as the stranger's hand drew it on the doors, and leaves it brighter; so it stands a while, pales, and is gone over again: what moves
 * is what the eye finds. It faces whoever looks, is larger the farther off they are, and sinks into the flame as they come up to the thing, which
 * is then seen for itself. Sparks rise to it from the flame, so that it leads down to what lies under it. No lamp is drawn, no soul keeps still,
 * and an anomaly is never this pale. Its strokes are drawn as a solid thing is, with a glow about them: a glow alone has no place of its own in the
 * picture's depth, and the post pass lays over it all the mist there is between the lens and whatever stands behind it, so that a sign before the
 * open sky or a far hill was put out by mist that lies beyond it.
 */
export const SIGN_OVER = {
  foot: 1.8, // metres over the ground its stem begins
  tall: [0.95, 2], // metres tall, for one who stands `grows[0]` metres off and `grows[1]`
  grows: [8, 26],
  near: [4.5, 8.5], // metres off: sunk into the flame at the first, in its place at the second
  far: [70, 100], // and paling between these, where the figure itself is let go
  across: 0.1, // of its height, how broad its strokes are
  every: 0.05, // of its height, between the points of light along a stroke
  point: 0.1, // of its height, such a point's radius...
  bright: 0.9, // ...and its strength: a glow about the strokes and no more, or from thirty metres the twigs run into one white clot
  hand: 0.2, // and the radius of the point that goes over them, which is half as bright again
  write: 2.2, // seconds it takes over all five strokes
  stand: 3.4, // seconds it stands
  pale: 1.6, // seconds it takes to pale...
  rest: 0.6, // ...to this share of that glow: the strokes themselves never pale, and are there to be seen whenever one looks
  sparks: 5, // on their way up from the flame
} as const;

/** The points of light along it in the order they are gone over, shares of its height (x to the reader's right, y up): what chalkSign.ts draws, twig by twig from the stem. */
export const SIGN_POINTS: readonly (readonly [x: number, y: number])[] = SIGN_STROKES.flatMap(([x0, y0, x1, y1], k) => {
  const n = Math.round(Math.hypot(x1 - x0, y1 - y0) / SIGN_OVER.every);
  return Array.from({ length: k ? n : n + 1 }, (_, i) => {
    const u = (k ? i + 1 : i) / n; // (a twig's first point is the stem's)
    return [x0 + (x1 - x0) * u, y0 + (y1 - y0) * u] as const;
  });
});

/** How bright each of the sign's points of light stands at a time, and how far the hand that goes over it has come (0 to 1; 1: it has done). */
export function signWriting(time: number): { hand: number; at(share: number): number } {
  const S = SIGN_OVER;
  const t = ((time % (S.write + S.stand + S.pale)) + S.write + S.stand + S.pale) % (S.write + S.stand + S.pale);
  const hand = Math.min(1, t / S.write);
  const pale = 1 - (1 - S.rest) * THREE.MathUtils.smoothstep(t, S.write + S.stand, S.write + S.stand + S.pale);
  return { hand, at: (share) => (share <= hand ? pale : S.rest) };
}

/** Stands the sign over a thing, whose flame burns at the height `y`, for an eye at `eye`. */
function writeSign(halos: Halos, f: Figure, y: number, time: number, eye: { x: number; z: number }): void {
  const S = SIGN_OVER;
  const { smoothstep, lerp } = THREE.MathUtils;
  const { x, y: ground, z } = f.root.position;
  const [dx, dz] = [eye.x - x, eye.z - z];
  const d = Math.hypot(dx, dz);
  const risen = smoothstep(d, S.near[0], S.near[1]);
  const seen = risen * (1 - smoothstep(d, S.far[0], S.far[1]));
  const { sign } = laidOf(f)!;
  sign.visible = seen > 0.02;
  if (!sign.visible) return;
  const tall = lerp(S.tall[0], S.tall[1], smoothstep(d, S.grows[0], S.grows[1])) * seen;
  const bright = S.bright * seen;
  const [ax, az] = [dz / d, -dx / d]; // to the reader's right
  const foot = lerp(y, ground + S.foot + 0.05 * Math.sin(time * 0.9 + x), risen);
  sign.position.y = foot - ground;
  sign.rotation.y = Math.atan2(dx, dz) - f.root.rotation.y;
  sign.scale.setScalar(tall);
  const { hand, at } = signWriting(time + x * 0.7 + z * 0.3);
  const n = SIGN_POINTS.length;
  for (const [i, [px, py]] of SIGN_POINTS.entries()) {
    const flicker = 1 + 0.12 * Math.sin(time * 5.3 + i * 1.9);
    halos.put(x + ax * px * tall, foot + py * tall, z + az * px * tall, S.point * tall, SIGN_LIGHT, bright * at(i / n) * flicker);
  }
  if (hand < 1) {
    const [px, py] = SIGN_POINTS[Math.min(n - 1, Math.floor(hand * n))]!;
    halos.put(x + ax * px * tall, foot + py * tall, z + az * px * tall, S.hand * tall, FLAME, bright * 1.5);
  }
  for (let i = 0; i < S.sparks; i++) {
    const u = (time * 0.22 + i / S.sparks) % 1;
    const sway = 0.07 * Math.sin(u * 7 + i * 2.4);
    halos.put(x + ax * sway, lerp(y + 0.1, foot, u), z + az * sway, 0.05 * tall, FLAME, 0.8 * Math.sin(Math.PI * u) * seen);
  }
}

export function createErrandGlow(scene: THREE.Scene): ErrandGlow {
  const halos = createHalos(320, 0.2, true); // (four of them in sight at once, each with its sign)
  return {
    update(figures, time, eye) {
      halos.begin();
      for (const f of figures) {
        const e = laidOf(f);
        if (!e || !f.root.visible) continue;
        if (!halos.mesh.parent) scene.add(halos.mesh); // (with the first that lies in sight: before it there is nothing to draw)
        const { x, y, z } = f.root.position;
        const breath = 1 + 0.1 * Math.sin(time * 1.3 + x) + 0.04 * Math.sin(time * 7.1 + z);
        const over = y + e.flame.position.y + 0.17;
        const far = eye ? THREE.MathUtils.smoothstep(Math.hypot(eye.x - x, eye.z - z), AFAR.from, AFAR.to) : 0;
        for (const part of ['over', 'core'] as const) {
          halos.put(x, over, z, GLOW[part][0] * (1 + (AFAR[part][0] - 1) * far), FLAME, GLOW[part][1] * (1 + (AFAR[part][1] - 1) * far) * breath);
        }
        halos.put(x, y + 0.12, z, GLOW.low[0], FLAME, GLOW.low[1] * breath);
        if (eye) writeSign(halos, f, over, time, eye);
        else e.sign.visible = false;
        f.root.updateMatrixWorld();
        for (const [i, s] of e.stubs.entries()) {
          e.middle.set(0, (s.userData.h as number) + 0.036, 0).applyMatrix4(s.matrixWorld);
          halos.put(e.middle.x, e.middle.y, e.middle.z, GLOW.wick[0], FLAME, GLOW.wick[1] * (1 + 0.12 * Math.sin(time * 9.3 + i * 2.1 + x) + 0.08 * Math.sin(time * 15.7 + i)));
        }
      }
      halos.end();
    },
  };
}
