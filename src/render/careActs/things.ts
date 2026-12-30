/**
 * What the people of a care's scene have in their hands (2026-12-29; render/careActs/), each as a group whose origin is where a hand closes on it. Zadok's bottle, a quart of brown
 * glass: "He carried a bottle in his hand", the tale's quart; and his father's bosun's whistle, a call of silvered brass as the merchant ships had them: the gun, the buoy at its end, the
 * keel under both and the ring. The civil man's bowler. The surveyor's field-book, his pencil, his hat, and the leaf he gives one. Made in code; nothing here casts a light. Render only.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { part, type Figure } from '../figures';
import { handOf } from '../personActs/touch';
import { ease, V, type Side } from '../personActs/limbs';
import { tint } from '../meshKit';
import type { Rgb } from '../palette';

const joined = (all: THREE.BufferGeometry[]): THREE.BufferGeometry => mergeGeometries(all.map((g) => {
  const flat = g.index ? g.toNonIndexed() : g;
  flat.deleteAttribute('uv1');
  return flat;
}));
const lathe = (points: readonly (readonly [r: number, y: number])[], c: Rgb, n = 12): THREE.BufferGeometry => tint(new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), n), c);
const cyl = (r0: number, r1: number, h: number, c: Rgb, n = 8): THREE.BufferGeometry => tint(new THREE.CylinderGeometry(r0, r1, h, n), c);

/** Where the hand is on the bottle: metres over its foot. */
export const BOTTLE = { grip: 0.13, tall: 0.262, r: 0.041 } as const;

/** The bottle, its foot down along -y, held about its shoulder. */
export function bottleIn(f: Figure): THREE.Group {
  const g = new THREE.Group();
  f.root.add(g);
  const glass: Rgb = [0.5, 0.27, 0.11]; // (lighter than the glass is: what is in it, and the lantern through it)
  part(f, g, joined([
    lathe([[0, 0.004], [0.036, 0], [0.041, 0.01], [0.041, 0.13], [0.036, 0.152], [0.017, 0.182], [0.0145, 0.2], [0.0145, 0.24], [0.019, 0.242], [0.019, 0.252], [0.012, 0.254]], glass, 14).translate(0, -BOTTLE.grip, 0),
    lathe([[0.0424, 0.04], [0.0428, 0.042], [0.0428, 0.104], [0.0424, 0.106]], [0.92, 0.8, 0.56], 14).translate(0, -BOTTLE.grip, 0), // what is left of the label
    cyl(0.0125, 0.0115, 0.022, [0.55, 0.42, 0.27]).translate(0, 0.258 - BOTTLE.grip, 0),
  ]), 'stone');
  g.visible = false;
  return g;
}

/** The whistle: its gun along x, the buoy toward +x; the hand's palm is under it. */
export function whistleIn(f: Figure): THREE.Group {
  const g = new THREE.Group();
  f.root.add(g);
  const [brass, worn]: [Rgb, Rgb] = [[0.72, 0.64, 0.44], [0.86, 0.8, 0.62]];
  part(f, g, joined([
    cyl(0.0052, 0.0036, 0.085, brass).rotateZ(Math.PI / 2).translate(-0.01, 0, 0),
    tint(new THREE.SphereGeometry(0.0125, 9, 7).translate(0.041, -0.001, 0), worn),
    tint(new THREE.BoxGeometry(0.06, 0.016, 0.0028).translate(0.002, -0.0105, 0), brass),
    tint(new THREE.TorusGeometry(0.0095, 0.0018, 4, 9).translate(-0.002, -0.024, 0), worn),
  ]), 'stone');
  g.visible = false;
  return g;
}

/* What is held, laid down, put by. */

/** Something that is now in one place and now in another: it goes over from the one to the other in a third of a second, and never jumps. */
export class Kept {
  private where = '';
  private t = 1;
  private readonly from = { p: V(), q: new THREE.Quaternion() };
  private readonly to = { p: V(), q: new THREE.Quaternion(), k: V() };

  constructor(readonly thing: THREE.Object3D, private readonly seconds = 0.33) {
    thing.visible = false;
  }

  /** `at`: where it is to be, in the figure's own frame, while it is `where`; nothing: it is not to be seen. */
  lay(where: string, at: THREE.Matrix4 | null, dt: number): void {
    const { thing, from, to } = this;
    if (!at) {
      thing.visible = false;
      this.where = '';
      return;
    }
    if (where !== this.where) {
      this.t = thing.visible ? 0 : 1;
      from.p.copy(thing.position);
      from.q.copy(thing.quaternion);
      this.where = where;
    }
    this.t = Math.min(1, this.t + dt / this.seconds);
    at.decompose(to.p, to.q, to.k);
    const u = ease(this.t);
    thing.position.lerpVectors(from.p, to.p, u);
    thing.quaternion.copy(from.q).slerp(to.q, u);
    thing.visible = true;
  }
}

const one = V(1, 1, 1);
/** A place in a hand, in the figure's own frame: `off` along the palm's way, the fingers' and the thumb's; its up and its ahead likewise. */
export function inHand(f: Figure, side: Side, off: readonly [number, number, number], up: readonly [number, number, number], ahead: readonly [number, number, number]): THREE.Matrix4 {
  const h = handOf(f, side);
  const along = (v: readonly [number, number, number]): THREE.Vector3 => V().addScaledVector(h.palm, v[0]).addScaledVector(h.fingers, v[1]).addScaledVector(h.thumb, v[2]);
  const y = along(up).normalize();
  const z = along(ahead);
  z.addScaledVector(y, -z.dot(y)).normalize();
  const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V().crossVectors(y, z), y, z));
  return new THREE.Matrix4().compose(h.at.clone().add(along(off)), q, one);
}
/** ...and in the frame of the ribs, or of the head. */
export function onBody(f: Figure, what: 'torso' | 'head', at: readonly [number, number, number], turn: THREE.Quaternion = new THREE.Quaternion()): THREE.Matrix4 {
  const ribs = f.body.quaternion.clone().multiply(f.torso.quaternion);
  const p = V(...at);
  if (what === 'head') p.applyQuaternion(f.head.quaternion).add(f.head.position);
  p.applyQuaternion(ribs).add(f.body.position);
  const q = what === 'head' ? ribs.multiply(f.head.quaternion) : ribs;
  return new THREE.Matrix4().compose(p, q.multiply(turn), one);
}

/** A hat, its origin in the middle of the brim, its crown up: a black bowler, or a felt with a dark band, dented and turned down in front. */
export function hatIn(f: Figure, kind: 'bowler' | 'felt'): THREE.Group {
  const g = new THREE.Group();
  f.root.add(g);
  const bowler = kind === 'bowler';
  const [c, band]: [Rgb, Rgb] = bowler ? [[0.2, 0.2, 0.23], [0.12, 0.12, 0.14]] : [[0.24, 0.23, 0.23], [0.13, 0.12, 0.13]];
  const { brim } = HATS[kind];
  const curl = bowler ? 0.022 : 0.008;
  const body = bowler
    ? lathe([[brim, curl], [brim - 0.018, 0.004], [0.112, 0], [0.114, 0.05], [0.106, 0.09], [0.08, 0.122], [0.042, 0.138], [0, 0.142]], c, 16).scale(1, 1, 1.08)
    : lathe([[brim, curl - 0.012], [brim - 0.03, 0.002], [0.106, 0], [0.108, 0.04], [0.1, 0.1], [0.086, 0.13], [0.05, 0.122], [0, 0.108]], c, 16).scale(0.96, 1, 1.12);
  const inside = lathe([[brim - 0.002, curl - 0.004], [0.108, -0.003], [0.1, 0.03], [0, 0.07]], [c[0] * 0.55, c[1] * 0.55, c[2] * 0.55], 16).scale(1, 1, 1.08);
  part(f, g, joined([body, inside, lathe([[0.1135, 0.002], [0.1155, 0.004], [0.115, 0.032], [0.1125, 0.034]], band, 16).scale(bowler ? 1 : 0.96, 1, bowler ? 1.08 : 1.12), tint(new THREE.BoxGeometry(0.012, 0.03, 0.03).translate(bowler ? 0.115 : 0.112, 0.018, 0), band)]), 'cloth');
  g.traverse((o) => ((o as THREE.Mesh).material as THREE.Material | undefined)?.setValues({ side: THREE.DoubleSide }));
  return g;
}
/** The radius of its brim, and how far over the head's joint it sits. */
export const HATS = { bowler: { brim: 0.15, sits: 0.188 }, felt: { brim: 0.178, sits: 0.245 } } as const;

/** Somebody's hat, on their head or in their hand: the everyday one is put out of sight for as long as this one is had. */
export class Hat {
  private readonly kept: Kept;
  private hidden = false;
  constructor(private readonly f: Figure, private readonly kind: 'bowler' | 'felt') {
    this.kept = new Kept(hatIn(f, kind), 0.16);
  }

  /** `null`: it is on their head, and is their figure's own. `turned`: radians it has been turned round by its brim; `crooked`: pushed on in a hurry. */
  lay(where: 'head' | Side | null, dt: number, o: { turned?: number; crooked?: number } = {}): void {
    const { f } = this;
    const own = f.loose?.hat?.group;
    if (own && this.hidden !== (where !== null)) own.scale.setScalar(where === null ? 1 : 0.001);
    this.hidden = where !== null;
    if (where === null) return this.kept.lay('', null, dt);
    const { brim, sits } = HATS[this.kind];
    if (where === 'head') return this.kept.lay('head', onBody(f, 'head', [0, sits, 0.005], new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.05 - 0.22 * (o.crooked ?? 0), 0.4 * (o.crooked ?? 0), 0.2 * (o.crooked ?? 0), 'YXZ'))), dt);
    const m = inHand(f, where, [brim - 0.004, 0.006, 0.004], [0, 1, 0], [0, 0, where === 'R' ? 1 : 1]);
    this.kept.lay(where, m.multiply(new THREE.Matrix4().makeRotationY(o.turned ?? 0)), dt);
  }
}

/** The field-book: narrow, black oilcloth, an elastic round it. Its origin is the middle of its spine, the spine along y, its boards ahead (+z); `open`, 0 to 1, lays them flat, the pages toward -x. */
export class Book {
  readonly group = new THREE.Group();
  readonly kept: Kept;
  private readonly boards: readonly [THREE.Group, THREE.Group];
  private readonly leaf = new THREE.Group();
  private readonly strap: THREE.Mesh;

  constructor(f: Figure) {
    f.root.add(this.group);
    const [black, page]: [Rgb, Rgb] = [[0.17, 0.17, 0.2], [0.95, 0.9, 0.76]];
    const half = (s: 1 | -1): THREE.Group => {
      const g = new THREE.Group();
      this.group.add(g);
      part(f, g, joined([tint(new THREE.BoxGeometry(0.004, 0.19, 0.115).translate(s * 0.013, 0, 0.0575), black), tint(new THREE.BoxGeometry(0.01, 0.18, 0.106).translate(s * 0.006, 0, 0.055), page), ...[-3, -2, -1, 0, 1, 2, 3].map((i) => tint(new THREE.BoxGeometry(0.0005, 0.0016, 0.08).translate(s * 0.0009 - s * 0.0002, i * 0.02 + 0.006, 0.055), [0.42, 0.42, 0.55]))]), 'cloth');
      return g;
    };
    this.boards = [half(1), half(-1)];
    this.group.add(this.leaf);
    part(f, this.leaf, tint(new THREE.BoxGeometry(0.0012, 0.178, 0.104).translate(0, 0, 0.053), page), 'cloth');
    this.strap = part(f, this.group, tint(new THREE.BoxGeometry(0.0335, 0.196, 0.005).translate(0, 0, 0.09), [0.4, 0.13, 0.1]), 'cloth');
    this.kept = new Kept(this.group);
  }

  /** `open`: 0 shut to 1 flat. `turns`: 0 to 1, a page on its way over. */
  set(open: number, turns = 0): void {
    const a = (open * Math.PI) / 2;
    this.boards[0].rotation.y = a * 0.94;
    this.boards[1].rotation.y = -a * 0.94;
    this.strap.visible = open < 0.02;
    this.leaf.visible = open > 0.5 && turns > 0.01 && turns < 0.99;
    this.leaf.rotation.y = a * (0.9 - 1.8 * turns);
  }
}

/** A yellow pencil; its point down along -y, held a little over it. */
export function pencilIn(f: Figure): THREE.Group {
  const g = new THREE.Group();
  f.root.add(g);
  part(f, g, joined([cyl(0.0042, 0.0042, 0.13, [0.95, 0.72, 0.16], 6).translate(0, 0.045, 0), cyl(0.0042, 0.0008, 0.02, [0.85, 0.68, 0.45], 6).translate(0, -0.03, 0), cyl(0.0046, 0.0046, 0.012, [0.7, 0.35, 0.3], 6).translate(0, 0.114, 0)]), 'cloth');
  g.visible = false;
  return g;
}

/** A leaf of the book, torn along one edge: flat in x and y. */
export function leafIn(f: Figure): THREE.Group {
  const g = new THREE.Group();
  f.root.add(g);
  part(f, g, joined([tint(new THREE.BoxGeometry(0.104, 0.178, 0.0014).translate(0, 0.05, 0), [0.95, 0.9, 0.76]), ...[-3, -2, -1, 0, 1, 2].map((i) => tint(new THREE.BoxGeometry(0.076, 0.0016, 0.0022).translate(0, 0.05 + i * 0.022, 0), [0.42, 0.42, 0.55]))]), 'cloth', 0.12);
  g.visible = false;
  return g;
}
