/**
 * What the light table (tools/act_sheet.mjs) measures of an act while it is played, sixty times a second (ten, for what touches what), and the limit beside
 * each. A limit is what a body or an eye allows, not a taste: what is over it is to be looked at, and may be meant (a blow is quick, one who leans is not over his
 * feet). What no number says, whether it is beautiful and whether it is he, is for whoever looks at the pictures. Development only.
 */

import * as THREE from 'three';
import { SIM } from '../../src/data/tuning';
import type { Figure } from '../../src/render/figures';
import { knucklesOf } from '../../src/render/personActs/limbs';
import type { Stage } from './stage';
import { PART, type Piece, type Surface } from './surface';

const HZ = SIM.hz;
const DEG = 180 / Math.PI;
const JOINTS = ['body', 'torso', 'head', 'armR', 'elbowR', 'handR', 'armL', 'elbowL', 'handL', 'legR', 'kneeR', 'legL', 'kneeL'] as const;
type JointName = (typeof JOINTS)[number];
const SAID: Record<JointName, string> = {
  body: 'hips', torso: 'chest', head: 'head', armR: 'right shoulder', elbowR: 'right elbow', handR: 'right wrist', armL: 'left shoulder', elbowL: 'left elbow', handL: 'left wrist', legR: 'right hip', kneeR: 'right knee', legL: 'left hip', kneeL: 'left knee',
};
const UPPER: readonly JointName[] = ['body', 'torso', 'head', 'armR', 'elbowR', 'handR', 'armL', 'elbowL', 'handL'];
const SIDES = ['R', 'L'] as const;
type Side = (typeof SIDES)[number];

/** One line of the table. `over`: past its limit. */
export interface Row {
  what: string;
  value: string;
  limit: string;
  over: boolean;
  where?: string;
}

/** The greatest of something, and when. */
class Most {
  value = -Infinity;
  t = 0;
  who = '';
  constructor(private readonly sign: 1 | -1 = 1) {}
  see(v: number, t: number, who = ''): void {
    if (v * this.sign > this.value * (this.value === -Infinity ? 1 : this.sign) || this.value === -Infinity) [this.value, this.t, this.who] = [v, t, who];
  }
  get at(): string {
    return this.value === -Infinity ? '' : `${this.who ? `${this.who}, ` : ''}${this.t.toFixed(1)} s`;
  }
}

const v = (): THREE.Vector3 => new THREE.Vector3();
const DOWN = new THREE.Vector3(0, -1, 0);

/** The distance from a point to a triangle of `at`. */
function toTriangle(p: THREE.Vector3, tri: THREE.Triangle, out: THREE.Vector3): number {
  return tri.closestPointToPoint(p, out).distanceTo(p);
}

/** Something that is held or lies about: how far a point is from it, asked in its own frame and remembered by the half centimetre (what is held is asked the same again and again). */
class Thing {
  private readonly tris: THREE.Triangle[] = [];
  private readonly box = new THREE.Box3();
  private readonly kept = new Map<number, number>();
  readonly some: THREE.Vector3[] = []; // points of its own, spread over it
  readonly middle = v();
  constructor(readonly mesh: THREE.Mesh) {
    const pos = mesh.geometry.getAttribute('position');
    const index = mesh.geometry.index;
    const n = index ? index.count : pos.count;
    const p = (i: number): THREE.Vector3 => new THREE.Vector3().fromBufferAttribute(pos, index ? index.getX(i) : i);
    for (let i = 0; i < n; i += 3) this.tris.push(new THREE.Triangle(p(i), p(i + 1), p(i + 2)));
    this.box.setFromBufferAttribute(pos as THREE.BufferAttribute);
    this.box.getCenter(this.middle);
    const every = Math.max(1, Math.floor(pos.count / 60));
    for (let i = 0; i < pos.count; i += every) this.some.push(new THREE.Vector3().fromBufferAttribute(pos, i));
  }
  /** Metres from `p` (its own frame) to its face; 1 for anything farther than a hand's length. */
  off(p: THREE.Vector3): number {
    if (this.box.distanceToPoint(p) > 0.12) return 1;
    const [i, j, k] = [Math.round(p.x * 200), Math.round(p.y * 200), Math.round(p.z * 200)];
    const key = ((i + 1024) * 2048 + (j + 1024)) * 2048 + (k + 1024);
    const before = this.kept.get(key);
    if (before !== undefined) return before;
    const q = new THREE.Vector3(i / 200, j / 200, k / 200);
    const near = v();
    let d = 1;
    for (const t of this.tris) d = Math.min(d, toTriangle(q, t, near));
    this.kept.set(key, d);
    return d;
  }
}

interface ThingTrack {
  name: string;
  hand: Side | null; // hung on that hand
  touched: number; // samples in which a hand was on it...
  seen: number; // ...of so many in which it was there
  gap: Most; // how far off the hand that carries it was
  loose: number; // seconds together that it has been moving with nothing at it
  loosest: Most;
  was: THREE.Vector3 | null;
  hands: Record<Side, THREE.Vector3> | null; // where the hands were then
}

/** A body's trunk and head seen from before, behind and both sides, by the centimetre: whether a point is in it, and how deep. */
class Trunk {
  private static readonly N = 90; // cells across (x or z), 1.2 cm each
  private static readonly M = 150; // and up
  private static readonly CELL = 0.0125;
  private readonly front = new Float32Array(Trunk.N * Trunk.M);
  private readonly back = new Float32Array(Trunk.N * Trunk.M);
  private readonly left = new Float32Array(Trunk.N * Trunk.M);
  private readonly right = new Float32Array(Trunk.N * Trunk.M);
  private tris: number[] = [];

  constructor(p: Piece) {
    const own = (i: number): boolean => p.parts![i] === PART.trunk || p.parts![i] === PART.head;
    for (let t = 0; t < p.index.length; t += 3) if (own(p.index[t]!) && own(p.index[t + 1]!) && own(p.index[t + 2]!)) this.tris.push(p.index[t]!, p.index[t + 1]!, p.index[t + 2]!);
  }

  /** Taken anew: `at`, the points in the figure's frame. */
  take(at: Float32Array): void {
    const { N, M, CELL } = Trunk;
    this.front.fill(-9);
    this.left.fill(-9);
    this.back.fill(9);
    this.right.fill(9);
    const lay = (a: number, b: number, c: number, k: number, hi: Float32Array, lo: Float32Array): void => { // k: 0, across is x and deep z; 2, the other way
      const [d, o] = [2 - k, k];
      const xa = at[a * 3 + o]! / CELL + N / 2, ya = at[a * 3 + 1]! / CELL, za = at[a * 3 + d]!;
      const xb = at[b * 3 + o]! / CELL + N / 2, yb = at[b * 3 + 1]! / CELL, zb = at[b * 3 + d]!;
      const xc = at[c * 3 + o]! / CELL + N / 2, yc = at[c * 3 + 1]! / CELL, zc = at[c * 3 + d]!;
      const area = (xb - xa) * (yc - ya) - (yb - ya) * (xc - xa);
      const [x0, x1] = [Math.max(0, Math.floor(Math.min(xa, xb, xc))), Math.min(N - 1, Math.ceil(Math.max(xa, xb, xc)))];
      const [y0, y1] = [Math.max(0, Math.floor(Math.min(ya, yb, yc))), Math.min(M - 1, Math.ceil(Math.max(ya, yb, yc)))];
      for (let y = y0; y <= y1; y++)
        for (let x = x0; x <= x1; x++) {
          let z = za;
          if (Math.abs(area) > 1e-6) {
            const kb = ((x - xa) * (yc - ya) - (y - ya) * (xc - xa)) / area;
            const kc = ((xb - xa) * (y - ya) - (yb - ya) * (x - xa)) / area;
            if (kb < -0.02 || kc < -0.02 || kb + kc > 1.02) continue;
            z = za + kb * (zb - za) + kc * (zc - za);
          }
          const i = y * N + x;
          if (z > hi[i]!) hi[i] = z;
          if (z < lo[i]!) lo[i] = z;
        }
    };
    for (let t = 0; t < this.tris.length; t += 3) {
      const [a, b, c] = [this.tris[t]!, this.tris[t + 1]!, this.tris[t + 2]!];
      lay(a, b, c, 0, this.front, this.back);
      lay(a, b, c, 2, this.left, this.right);
    }
  }

  /** Metres a point is in it, the shortest way out; 0 outside. */
  depth(x: number, y: number, z: number): number {
    const { N, M, CELL } = Trunk;
    const j = Math.round(y / CELL);
    const [i, k] = [Math.round(x / CELL + N / 2), Math.round(z / CELL + N / 2)];
    if (j < 0 || j >= M || i < 0 || i >= N || k < 0 || k >= N) return 0;
    const [f, b, l, r] = [this.front[j * N + i]!, this.back[j * N + i]!, this.left[j * N + k]!, this.right[j * N + k]!];
    return Math.max(0, Math.min(f - z, z - b, l - x, x - r));
  }

  /** Whether it covers a point, looked at from before. */
  covers(x: number, y: number): boolean {
    const { N, M, CELL } = Trunk;
    const [i, j] = [Math.round(x / CELL + N / 2), Math.round(y / CELL)];
    return j >= 0 && j < M && i >= 0 && i < N && this.front[j * N + i]! > -9;
  }
}

/** What is noted of every step. */
interface Step {
  t: number;
  turn: THREE.Quaternion[]; // each joint's own
  hips: THREE.Vector3;
  hand: Record<Side, THREE.Vector3>; // knuckles, in the figure's frame
  head: THREE.Vector3;
  world: Record<'handR' | 'handL' | 'head' | 'hips', THREE.Vector3>; // the same in the world, from where they stand
}

export class Measures {
  readonly steps: Step[] = [];
  private readonly things = new Map<THREE.Mesh, Thing>();
  private readonly tracks = new Map<THREE.Mesh, ThingTrack>();
  private trunk: Trunk | null = null;
  private hands: Record<Side, [number, number, number, number, number][]> | null = null;
  private readonly slide = new Most();
  private readonly sink = new Most();
  private readonly float = new Most();
  private readonly out = new Most();
  private readonly stand: Record<Side, { heel: THREE.Vector3; ball: THREE.Vector3; h: number; b: number } | null> = { R: null, L: null };
  private readonly bend = { elbow: new Most(), stretch: new Most(), aside: new Most(), wrist: new Most(), roll: new Most(), back: new Most(), across: new Most(), yaw: new Most(), down: new Most(), up: new Most(), tilt: new Most(), twist: new Most(), knee: new Most(), kneeBack: new Most() };
  private readonly inBody: Record<'hand' | 'fore', Most> = { hand: new Most(), fore: new Most() };
  private deep = 0;
  private looked = 0;
  private readonly clear: Record<Side, number> = { R: 0, L: 0 };
  private seated = 0;
  private on = '';
  private borne = 0;

  constructor(private readonly stage: Stage, private readonly surface: Surface, private readonly begins: number) {}

  /** One step of it, after it is posed. `touching`: also what touches what (dearer: ten times a second). */
  see(t: number, touching: boolean): void {
    const f = this.stage.figure;
    f.root.updateMatrixWorld(true);
    const from = this.stage.at;
    const world = (o: THREE.Object3D, p = v()): THREE.Vector3 => o.localToWorld(p).sub(from as THREE.Vector3);
    const head = v().set(0, 0.15, 0);
    this.steps.push({
      t,
      turn: JOINTS.map((j) => f[j].quaternion.clone()),
      hips: f.body.position.clone(),
      hand: { R: knucklesOf(f, 'R'), L: knucklesOf(f, 'L') },
      head: f.head.position.clone().applyQuaternion(f.torso.quaternion).applyQuaternion(f.body.quaternion).add(f.body.position),
      world: { handR: f.root.localToWorld(knucklesOf(f, 'R')).sub(from as THREE.Vector3), handL: f.root.localToWorld(knucklesOf(f, 'L')).sub(from as THREE.Vector3), head: world(f.head, head), hips: world(f.body) },
    });
    if (t < this.begins) return;
    this.feet(f, t);
    this.angles(f, t);
    if (touching) this.touches(f, t);
  }

  private feet(f: Figure, t: number): void {
    const { at } = this.stage;
    const level = Math.abs(this.stage.ground(at.x, at.z) - at.y) > 0.05;
    const over = (p: THREE.Vector3): number => p.y - (level ? at.y : this.stage.ground(p.x, p.z));
    const soles: { mid: THREE.Vector3; up: number }[] = [];
    for (const side of SIDES) {
      const foot = side === 'R' ? f.footR : f.footL;
      const heel = foot.localToWorld(new THREE.Vector3(0, -f.ankle, -0.06));
      const ball = foot.localToWorld(new THREE.Vector3(0, -f.ankle, 0.13));
      const up = Math.min(over(heel), over(ball));
      soles.push({ mid: heel.clone().add(ball).multiplyScalar(0.5), up });
      this.sink.see(-Math.min(over(heel), over(ball)) * 100, t, side === 'R' ? 'right' : 'left');
      if (up > 0.004) {
        this.stand[side] = null;
        continue;
      }
      const s = (this.stand[side] ??= { heel, ball, h: 0, b: 0 }); // (one who turns on the heel or on the ball keeps that where it is)
      s.h = Math.max(s.h, Math.hypot(heel.x - s.heel.x, heel.z - s.heel.z));
      s.b = Math.max(s.b, Math.hypot(ball.x - s.ball.x, ball.z - s.ball.z));
      this.slide.see(Math.min(s.h, s.b) * 100, t, side === 'R' ? 'right' : 'left');
    }
    const low = f.body.position.y < f.hip * 0.77; // (on a chair, on a step, on their knees)
    if (low) this.seated++;
    else this.float.see(Math.min(soles[0]!.up, soles[1]!.up) * 100, t);
    if (low) return;
    // What they weigh, and what carries it.
    const p = (o: THREE.Object3D, y = 0): THREE.Vector3 => o.localToWorld(new THREE.Vector3(0, y, 0));
    const mass: [THREE.Vector3, number][] = [
      [p(f.head, 0.12), 0.08], [p(f.torso, 0.3), 0.5],
      ...([[f.armR, 0.028], [f.armL, 0.028], [f.elbowR, 0.022], [f.elbowL, 0.022], [f.legR, 0.1], [f.legL, 0.1], [f.kneeR, 0.06], [f.kneeL, 0.06]] as const).map(([o, m]): [THREE.Vector3, number] => [p(o, -0.16), m]),
    ];
    const all = mass.reduce((s, [, m]) => s + m, 0);
    const c = v();
    for (const [q, m] of mass) c.addScaledVector(q, m / all);
    const [a, b] = [soles[0]!, soles[1]!];
    const on = a.up > 0.02 && a.up > b.up ? 'L' : b.up > 0.02 ? 'R' : 'both';
    this.borne = on === this.on ? this.borne + 1 / HZ : 0;
    this.on = on;
    if (this.borne < 0.4) return; // (one who steps falls from foot to foot: it is he who stands that is asked)
    const carries = a.up > 0.02 && a.up > b.up ? [b.mid, b.mid] : b.up > 0.02 ? [a.mid, a.mid] : [a.mid, b.mid];
    const [ex, ez] = [carries[1]!.x - carries[0]!.x, carries[1]!.z - carries[0]!.z];
    const k = Math.min(1, Math.max(0, ((c.x - carries[0]!.x) * ex + (c.z - carries[0]!.z) * ez) / Math.max(1e-9, ex * ex + ez * ez)));
    this.out.see((Math.hypot(c.x - carries[0]!.x - ex * k, c.z - carries[0]!.z - ez * k) - 0.1) * 100, t);
  }

  private angles(f: Figure, t: number): void {
    const b = this.bend;
    const e = new THREE.Euler();
    for (const side of SIDES) {
      const [arm, elbow, wrist, knee] = side === 'R' ? [f.armR, f.elbowR, f.handR, f.kneeR] : [f.armL, f.elbowL, f.handL, f.kneeL];
      const who = side === 'R' ? 'right' : 'left';
      const fore = DOWN.clone().applyQuaternion(elbow.quaternion);
      const flex = Math.atan2(fore.z, -fore.y) * DEG;
      b.elbow.see(flex < -90 ? flex + 360 : flex, t, who);
      if (flex > -90) b.stretch.see(-flex, t, who);
      b.aside.see(Math.abs(Math.asin(Math.min(1, Math.max(-1, fore.x)))) * DEG, t, who);
      const hand = DOWN.clone().applyQuaternion(wrist.quaternion);
      b.wrist.see(hand.angleTo(DOWN) * DEG, t, who);
      const twist = (q: THREE.Quaternion): number => 2 * Math.atan2(q.w < 0 ? -q.y : q.y, Math.abs(q.w));
      b.roll.see(Math.abs(twist(elbow.quaternion) + twist(wrist.quaternion)) * DEG, t, who);
      const upper = DOWN.clone().applyQuaternion(arm.quaternion);
      b.back.see(Math.asin(Math.min(1, Math.max(-1, -upper.z))) * DEG, t, who);
      b.across.see(Math.asin(Math.min(1, Math.max(-1, side === 'R' ? upper.x : -upper.x))) * DEG, t, who);
      const shin = DOWN.clone().applyQuaternion(knee.quaternion);
      const bent = Math.atan2(-shin.z, -shin.y) * DEG;
      b.knee.see(bent, t, who);
      b.kneeBack.see(-bent, t, who);
    }
    e.setFromQuaternion(f.head.quaternion, 'YXZ');
    b.yaw.see(Math.abs(e.y) * DEG, t);
    b.down.see(e.x * DEG, t);
    b.up.see(-e.x * DEG, t);
    b.tilt.see(Math.abs(e.z) * DEG, t);
    e.setFromQuaternion(f.torso.quaternion, 'YXZ');
    b.twist.see(Math.abs(e.y) * DEG, t);
  }

  private touches(f: Figure, t: number): void {
    const pieces = this.surface.place(this.stage.at);
    const body = pieces.find((p) => p.body);
    if (!body) return;
    // Hands and forearms against the trunk, in the figure's own frame.
    const inverse = f.root.matrixWorld.clone().invert();
    const own = new Float32Array(body.at.length);
    const e = inverse.elements;
    const { at } = this.stage;
    for (let i = 0; i < body.n; i++) {
      const [x, y, z] = [body.at[i * 3]! + at.x, body.at[i * 3 + 1]! + at.y, body.at[i * 3 + 2]! + at.z];
      for (let k = 0; k < 3; k++) own[i * 3 + k] = e[k]! * x + e[4 + k]! * y + e[8 + k]! * z + e[12 + k]!;
    }
    this.trunk ??= new Trunk(body);
    this.trunk.take(own);
    this.looked++;
    let deepest = 0;
    const hands: Record<Side, number[]> = { R: [], L: [] };
    const free: Record<Side, [number, number]> = { R: [0, 0], L: [0, 0] };
    for (let i = 0; i < body.n; i++) {
      const part = body.parts![i]!;
      const hand = part === PART.handR || part === PART.handL;
      if (!hand && part !== PART.foreR && part !== PART.foreL) continue;
      const side: Side = part === PART.handR || part === PART.foreR ? 'R' : 'L';
      const d = this.trunk.depth(own[i * 3]!, own[i * 3 + 1]!, own[i * 3 + 2]!);
      this.inBody[hand ? 'hand' : 'fore'].see(d * 100, t, side === 'R' ? 'right' : 'left');
      if (!hand) continue;
      deepest = Math.max(deepest, d);
      hands[side].push(i);
      free[side][0]++;
      if (!this.trunk.covers(own[i * 3]!, own[i * 3 + 1]!)) free[side][1]++;
    }
    if (deepest > 0.02) this.deep++;
    for (const side of SIDES) if (free[side][1] > free[side][0] * 0.6) this.clear[side]++;
    // What is held.
    const p = v();
    const carried = new Set<THREE.Mesh>();
    const later: [Piece, ThingTrack, number, number][] = [];
    const things = pieces.filter((q) => !q.body && this.held(f, q.mesh) !== undefined);
    for (const q of things) {
      const hung = this.held(f, q.mesh)!;
      const thing = this.things.get(q.mesh) ?? this.things.set(q.mesh, new Thing(q.mesh)).get(q.mesh)!;
      const track = this.tracks.get(q.mesh) ?? this.tracks.set(q.mesh, { name: q.name, hand: hung === '' ? null : hung, touched: 0, seen: 0, gap: new Most(), loose: 0, loosest: new Most(), was: null, hands: null }).get(q.mesh)!;
      const back = q.mesh.matrixWorld.clone().invert();
      const size = q.mesh.getWorldScale(v()).x;
      let near = 1;
      for (const side of SIDES) {
        if (hung && hung !== side) continue;
        for (const [a, b, c, u, w] of this.skinOf(body)[side]) {
          const m = 1 - u - w;
          p.set(0, 0, 0);
          for (const [i, k] of [[a, m], [b, u], [c, w]] as const) p.set(p.x + body.at[i * 3]! * k, p.y + body.at[i * 3 + 1]! * k, p.z + body.at[i * 3 + 2]! * k);
          near = Math.min(near, thing.off(p.add(at as THREE.Vector3).applyMatrix4(back)) * size);
        }
      }
      track.seen++;
      if (near < 0.025) {
        track.touched++;
        carried.add(q.mesh);
      }
      const now = f.root.worldToLocal(q.mesh.localToWorld(thing.middle.clone()));
      const pace = track.was ? now.distanceTo(track.was) * 10 : 0; // metres a second: it is asked ten times in one
      const palms = { R: knucklesOf(f, 'R'), L: knucklesOf(f, 'L') };
      const along = !!track.was && SIDES.some((s) => palms[s].clone().sub(track.hands![s]).distanceTo(now.clone().sub(track.was!)) * 10 < pace * 0.6); // (or it has been let fall)
      track.was = now;
      track.hands = palms;
      later.push([q, track, pace, along ? near : 1]);
      if (hung) track.gap.see(near * 100, t);
    }
    // What moves with no hand on it, and nothing else that is held (a sheet on a pencil), moves of itself.
    for (const [q, track, pace, near] of later) {
      let borne = track.hand !== null || pace < 0.06;
      for (const other of carried) {
        if (borne || other === q.mesh) continue;
        const o = this.things.get(other)!;
        const to = other.matrixWorld.clone().invert().multiply(q.mesh.matrixWorld);
        borne = this.things.get(q.mesh)!.some.some((s) => o.off(p.copy(s).applyMatrix4(to)) < 0.03);
      }
      if (!borne && near < 0.08) {
        track.gap.see(near * 100, t);
        borne = carried.has(q.mesh);
      }
      track.loose = borne ? 0 : track.loose + 0.1;
      track.loosest.see(track.loose, t);
    }
  }

  /** Points spread over each hand's skin, a centimetre apart or so: a corner of a face is far from what lies across its middle. */
  private skinOf(body: Piece): Record<Side, [number, number, number, number, number][]> {
    if (this.hands) return this.hands;
    const out: Record<Side, [number, number, number, number, number][]> = { R: [], L: [] };
    const at = (i: number): THREE.Vector3 => new THREE.Vector3().fromArray(body.at, i * 3);
    for (let t = 0; t < body.index.length; t += 3) {
      const [a, b, c] = [body.index[t]!, body.index[t + 1]!, body.index[t + 2]!];
      const part = body.parts![a]!;
      if ((part !== PART.handR && part !== PART.handL) || body.parts![b] !== part || body.parts![c] !== part) continue;
      const long = Math.max(at(a).distanceTo(at(b)), at(b).distanceTo(at(c)), at(c).distanceTo(at(a)));
      const n = Math.min(8, Math.max(1, Math.round(long / 0.012)));
      for (let i = 0; i < n; i++) for (let j = 0; j < n - i; j++) out[part === PART.handR ? 'R' : 'L'].push([a, b, c, (i + 1 / 3) / n, (j + 1 / 3) / n]);
    }
    for (const side of SIDES) { // (a finely made hand has more faces than are needed)
      const every = Math.ceil(out[side].length / 400);
      out[side] = out[side].filter((_, i) => i % every === 0);
    }
    return (this.hands = out);
  }

  /** Whether something is held: the side of the hand it hangs on; '' for what an act moves about itself; undefined for what is worn. */
  private held(f: Figure, mesh: THREE.Mesh): Side | '' | undefined {
    for (let o: THREE.Object3D | null = mesh; o; o = o.parent) {
      if (o === f.handR) return 'R';
      if (o === f.handL) return 'L';
      if (o === f.root) return '';
      if (o === f.torso || o === f.head || o === f.body || o === f.fixture) return undefined;
    }
    return undefined;
  }

  /** The pace of a joint or a hand, step by step: degrees or metres a second, smoothed over five. */
  private pace(of: (s: Step, before: Step) => number): Float32Array {
    const n = this.steps.length;
    const raw = new Float32Array(n);
    for (let i = 1; i < n; i++) raw[i] = of(this.steps[i]!, this.steps[i - 1]!) * HZ;
    return raw.map((_, i) => {
      let [s, m] = [0, 0];
      for (let k = Math.max(1, i - 2); k <= Math.min(n - 1, i + 2); k++) [s, m] = [s + raw[k]!, m + 1];
      return m ? s / m : 0;
    });
  }

  /** `talk`: when somebody began and ended to speak with them. */
  table(talk?: readonly [from: number, to: number]): Row[] {
    const rows: Row[] = [];
    const num = (x: number, by = 1): string => (Number.isFinite(x) ? x.toFixed(by) : '-');
    const row = (what: string, m: Most | number, limit: number, unit: string, by = 1, under = false): void => {
      const value = Math.max(0, typeof m === 'number' ? m : m.value); // (what is less than nothing is none of it)
      rows.push({ what, value: `${num(value, by)} ${unit}`, limit: `${under ? 'at least' : 'at most'} ${limit}`, over: under ? value < limit : value > limit, where: typeof m === 'number' || !(m.value > 0) ? undefined : m.at });
    };
    const steps = this.steps;
    const first = Math.max(1, steps.findIndex((s) => s.t >= this.begins));
    const b = this.bend;
    row('a standing foot slides', this.slide, 1, 'cm');
    row('a sole under the ground', this.sink, 1.5, 'cm');
    row('both soles off the ground', this.float, 1, 'cm');
    row('weight past what carries it', this.out, 4, 'cm');
    row('a hand in the body', this.inBody.hand, 2, 'cm');
    row('...for so much of the time', this.looked ? (this.deep / this.looked) * 100 : 0, 3, '%', 0);
    row('a forearm in the body', this.inBody.fore, 3, 'cm');
    for (const track of this.tracks.values()) {
      const name = track.name.replace(/^own-/, '') || 'what is held';
      if (track.gap.value > -Infinity) row(`the hand off ${name}`, track.gap, 1, 'cm');
      if (track.hand === null && track.loosest.value > 0) row(`${name} moves of itself`, track.loosest, 1, 's'); // (what falls takes half a second)
    }
    row('elbow bent', b.elbow, 150, 'deg', 0);
    row('elbow bent backward', b.stretch, 5, 'deg', 0);
    row('elbow bent aside', b.aside, 60, 'deg', 0); // (no elbow does, but the upper arm turns in its socket, and an act may put that turn here)
    row('wrist bent', b.wrist, 70, 'deg', 0);
    row('hand turned on the forearm', b.roll, 95, 'deg', 0);
    row('upper arm behind the back', b.back, 60, 'deg', 0);
    row('upper arm across the breast', b.across, 50, 'deg', 0);
    row('head turned on the neck', b.yaw, 75, 'deg', 0);
    row('head bent down', b.down, 55, 'deg', 0);
    row('head bent back', b.up, 55, 'deg', 0);
    row('head tilted', b.tilt, 42, 'deg', 0);
    row('chest turned on the hips', b.twist, 45, 'deg', 0);
    row('knee bent backward', b.kneeBack, 3, 'deg', 0);

    // Dead: less than a tenth of a degree in half a second.
    const half = Math.round(HZ / 2);
    const runs = JOINTS.map(() => 0);
    const longest = JOINTS.map(() => new Most());
    let all = 0;
    const allMost = new Most();
    for (let i = Math.max(first, half); i < steps.length; i++) {
      let any = false;
      JOINTS.forEach((j, k) => {
        const still = steps[i]!.turn[k]!.angleTo(steps[i - half]!.turn[k]!) * DEG < 0.1 && (j !== 'body' || steps[i]!.hips.distanceTo(steps[i - half]!.hips) < 0.0006);
        runs[k] = still ? runs[k]! + 1 / HZ : 0;
        longest[k]!.see(runs[k]!, steps[i]!.t, SAID[j]);
        if (!still) any = true;
      });
      all = any ? 0 : all + 1 / HZ;
      allMost.see(all, steps[i]!.t);
    }
    const dead = JOINTS.map((j, k) => ({ j, m: longest[k]! })).filter(({ j }) => UPPER.includes(j)).sort((p, q) => q.m.value - p.m.value);
    row('every joint dead at once', allMost, 0.3, 's');
    row('hips, chest or head dead', dead.find(({ j }) => j === 'body' || j === 'torso' || j === 'head')!.m, 1.5, 's');
    const arm = dead.filter(({ j }) => j !== 'body' && j !== 'torso' && j !== 'head');
    row('a joint of an arm dead', arm[0]!.m, 3, 's');

    // Jumps: a step of a joint, and how much one step differs from the last.
    const windows: [string, number, number][] = [['', this.begins, Infinity]];
    if (talk) windows.push([', as somebody comes', talk[0] - 2.5, talk[0] + 3], [', as they go', talk[1] - 0.2, talk[1] + 4]);
    for (const [name, from, to] of windows) {
      const [step, kick, hand] = [new Most(), new Most(), new Most()];
      const [q, r] = [new THREE.Quaternion(), new THREE.Quaternion()];
      const spin = (k: number, i: number, out: THREE.Vector3): THREE.Vector3 => {
        q.copy(steps[i]!.turn[k]!).multiply(r.copy(steps[i - 1]!.turn[k]!).invert());
        const s = q.w < 0 ? -2 : 2;
        return out.set(q.x * s, q.y * s, q.z * s).multiplyScalar(DEG);
      };
      const [now, was] = [v(), v()];
      for (let i = Math.max(2, first); i < steps.length; i++) {
        const t = steps[i]!.t;
        if (t < from || t > to) continue;
        JOINTS.forEach((j, k) => {
          spin(k, i, now);
          step.see(now.length(), t, SAID[j]);
          kick.see(now.sub(spin(k, i - 1, was)).length(), t, SAID[j]);
        });
        for (const s of SIDES) hand.see(steps[i]!.hand[s].distanceTo(steps[i - 1]!.hand[s]) * 100, t, s === 'R' ? 'right hand' : 'left hand');
      }
      row(`a joint in one step (1/60 s)${name}`, step, 17, 'deg');
      row(`...against the step before it${name}`, kick, 12, 'deg');
      if (!name) row('a hand in one step', hand, 8, 'cm');
    }

    // The parts of a move.
    const speed = Object.fromEntries(UPPER.map((j) => [j, this.pace((s, w) => s.turn[JOINTS.indexOf(j)]!.angleTo(w.turn[JOINTS.indexOf(j)]!) * DEG)])) as Record<JointName, Float32Array>;
    const hands = { R: this.pace((s, w) => s.hand.R.distanceTo(w.hand.R)), L: this.pace((s, w) => s.hand.L.distanceTo(w.hand.L)) };
    const peaks = (a: Float32Array, least: number): number[] => {
      const out: number[] = [];
      for (let i = first + 1; i < a.length - 1; i++) {
        if (a[i]! < least || a[i]! < a[i - 1]! || a[i]! <= a[i + 1]!) continue;
        const near = out[out.length - 1];
        if (near !== undefined && i - near < HZ * 0.35) {
          if (a[i]! > a[near]!) out[out.length - 1] = i;
        } else out.push(i);
      }
      return out;
    };
    const moves = SIDES.flatMap((s) => peaks(hands[s], 0.22).map((i) => ({ s, i })));
    let [together, both] = [0, 0];
    const lead: number[] = [];
    const spreads: number[] = [];
    for (const { s, i } of moves) {
      const [from, to] = [Math.max(first, i - Math.round(HZ * 0.6)), Math.min(steps.length - 1, i + Math.round(HZ * 0.4))];
      const top = (a: Float32Array, least: number): number | null => {
        let best = from;
        for (let k = from; k <= to; k++) if (a[k]! > a[best]!) best = k;
        return a[best]! > least ? best : null;
      };
      const parts = [top(speed.body, 4), top(speed.torso, 4), top(speed.head, 6), top(speed[`arm${s}`], 10), top(speed[`elbow${s}`], 10), top(speed[`hand${s}`], 10)].filter((x): x is number => x !== null);
      if (parts.length < 3) {
        together++; // (an arm by itself)
        continue;
      }
      const sorted = [...parts].sort((x, y) => x - y);
      const spread = ((sorted[sorted.length - 1]! - sorted[0]!) / HZ) * 1000;
      spreads.push(spread);
      if (spread < 40) together++;
      const trunk = [top(speed.body, 4), top(speed.torso, 4)].filter((x): x is number => x !== null);
      if (trunk.length) lead.push(((i - Math.min(...trunk)) / HZ) * 1000);
      const other = peaks(hands[s === 'R' ? 'L' : 'R'], 0.22);
      if (other.some((k) => Math.abs(k - i) <= 1)) both++;
    }
    const middle = (a: number[]): number => (a.length ? [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)]! : NaN);
    const time = steps[steps.length - 1]!.t - this.begins;
    rows.push({ what: 'moves of a hand in a minute', value: num((moves.length / Math.max(1, time)) * 60, 0), limit: '', over: false });
    if (moves.length) {
      rows.push({ what: 'the body before the hand (middle)', value: `${num(middle(lead), 0)} ms`, limit: '', over: false });
      rows.push({ what: 'from first part to last (middle)', value: `${num(middle(spreads), 0)} ms`, limit: 'at least 60', over: !(middle(spreads) >= 60) });
      row('moves of an arm alone, or all at once', (together / moves.length) * 100, 25, '%', 0);
      row('moves with both hands on one step', (both / moves.length) * 100, 25, '%', 0);
    }
    // Whether it comes round again.
    if (time > 30) {
      const every = Math.round(HZ / 10);
      const some = steps.slice(first).filter((_, i) => i % every === 0).map((s) => UPPER.flatMap((_, k) => [s.turn[k]!.x, s.turn[k]!.y, s.turn[k]!.z]));
      const n = some.length;
      const width = some[0]!.length;
      const mean = Array.from({ length: width }, (_, k) => some.reduce((s, p) => s + p[k]!, 0) / n);
      const spread = Math.sqrt((2 * some.reduce((s, p) => s + p.reduce((q, x, k) => q + (x - mean[k]!) ** 2, 0), 0)) / n);
      const best = { value: Infinity, lag: 0 };
      for (let lag = 15; lag < n * 0.6; lag++) {
        let sum = 0;
        let m = 0;
        for (let i = lag; i < n; i += 2) {
          for (let k = 0; k < width; k++) sum += (some[i]![k]! - some[i - lag]![k]!) ** 2;
          m++;
        }
        const d = Math.sqrt(sum / m) / Math.max(1e-6, spread);
        if (d < best.value) [best.value, best.lag] = [d, lag / 10];
      }
      rows.push({ what: 'unlike itself later (0: it repeats)', value: num(best.value, 2), limit: 'at least 0.35', over: best.value < 0.35, where: `after ${best.lag.toFixed(1)} s` });
    }
    if (this.looked) rows.push({ what: 'hand clear of the trunk, from before', value: `right ${num((this.clear.R / this.looked) * 100, 0)} %, left ${num((this.clear.L / this.looked) * 100, 0)} %`, limit: '', over: false });
    if (this.seated) rows.push({ what: 'low or seated', value: `${num((this.seated / Math.max(1, steps.length - first)) * 100, 0)} % of the time`, limit: '', over: false });
    return rows;
  }
}
