/**
 * "laughing winged things that seemed to mock the dreamers of all the worlds" (2027-01-02; data/gulf.ts): now and then a company of them comes up out of the dark, goes round the one who climbs down, throws back its
 * heads and laughs, and is gone. They never come near, never strike and cannot be struck: nothing of them is in the simulation. Where each is follows from when the company set out (`wingAt`, pure), so that the
 * way it goes is always smooth. Render only.
 */

import * as THREE from 'three';
import type { V3 } from '../../core/geom';
import { hash2 } from '../../core/rng';
import { GULF, shownAt } from '../../data/gulf';
import { WING_FRAG, WING_VERT } from '../shaders/gulf';
import { sculptGeometry, sculptOf } from '../wonders/sculpts';
import { rows } from './batch';
import type { GulfFrame, GulfUniforms } from './index';
import { offLine, type GulfPlan } from './places';

/** Lets them be heard: where, and how loud (0..1). */
export type Laugh = (at: V3, loud: number) => void;

/** A company on its way: about what it goes, from which quarter it comes, which way round, and its own chance. */
export interface Company { at: V3; from: number; way: 1 | -1; round: number; seed: number; since: number }

const TAU = Math.PI * 2;
const smooth = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Seconds a company is about, from its first to its last. */
export function wingsLast(c: Company): number {
  const { pace, turns, from } = GULF.wings;
  return (turns * TAU * c.round + 2 * from) / pace;
}

/** Where the `i`th of a company is, `t` seconds after its first set out. */
export function wingAt(c: Company, i: number, t: number, out: V3 = { x: 0, y: 0, z: 0 }): V3 {
  const { pace, turns, from, apart } = GULF.wings;
  const gone = (t - i * apart) * pace; // metres along its way
  const ring = turns * TAU * c.round;
  const u = gone - from; // from where it meets the round
  const own = (k: number): number => hash2(i, k, Math.floor(c.seed * 1e6)) - 0.5;
  const a = c.from + c.way * Math.min(ring, Math.max(0, u)) / c.round;
  const round = c.round + own(1) * 7 + 2.4 * Math.sin(t * 0.7 + i * 2.1);
  const [s, k] = [Math.sin(a), Math.cos(a)];
  // out of the round it goes straight on, and down into the dark; before it, it comes up the same way
  const off = u < 0 ? -u : u > ring ? u - ring : 0;
  const ahead = (u < 0 ? -1 : 1) * off * c.way;
  const bend = Math.min(1, off / from);
  const r = round + bend * bend * 46;
  out.x = c.at.x + s * r + k * ahead;
  out.z = c.at.z + k * r - s * ahead;
  out.y = c.at.y + 3.5 + own(2) * 5 + 2.6 * Math.sin(a * 1.7 + c.seed * 9 + i * 0.4) + 1.1 * Math.sin(t * 0.9 + i * 1.7) - 74 * bend ** 1.5;
  return out;
}

/** How far a laugh of the `i`th has come (0: it does not): they take it up from one another. */
export function laughOf(c: Company, i: number, t: number): number {
  const every = GULF.wings.laughs;
  const u = t - i * 0.28 - hash2(i, 5, Math.floor(c.seed * 1e6)) * 0.5;
  const k = Math.floor(u / every), at = u - k * every;
  if (hash2(k, 3, Math.floor(c.seed * 1e6)) < 0.3) return 0; // (not at every one's turn)
  return smooth(0, 0.35, at) * (1 - smooth(1.3, 1.9, at));
}

export function createWings(group: THREE.Object3D, shared: GulfUniforms, plan: GulfPlan, laugh: Laugh): { update(f: GulfFrame): void; call(): void } {
  const { of, size, every, first, shown, beat } = GULF.wings;
  const material = new THREE.ShaderMaterial({
    uniforms: { ...shared, uSkin: { value: null as THREE.Texture | null }, uFade: { value: 58 } }, vertexShader: WING_VERT, fragmentShader: WING_FRAG, side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), material); // (from the first step, though none of them is about yet and their sculpture may not have come: its program is made in the dark before the veil lifts)
  mesh.frustumCulled = false;
  mesh.visible = false;
  group.add(mesh);
  let drawn: { r: ReturnType<typeof rows>; at: THREE.InstancedBufferAttribute; way: THREE.InstancedBufferAttribute; own: THREE.InstancedBufferAttribute } | null = null;
  let company: Company | null = null;
  let next = -1, count = 0, heard = -1;

  function make(): typeof drawn {
    const sculpt = sculptOf('laughing_wing');
    if (!sculpt) return null;
    const r = rows(sculptGeometry(sculpt.lods[0]!), of);
    material.uniforms.uSkin!.value = sculpt.skin;
    mesh.geometry = r.geo;
    return { r, at: r.row('aAt', 4), way: r.row('aWay', 4), own: r.row('aBeat', 4) };
  }

  /** None of them is about: nothing is drawn, or one that has no size, for the card to have them before they come. */
  function none(wanted: boolean): void {
    mesh.visible = wanted;
    if (!drawn || !wanted) return;
    drawn.at.setXYZW(0, 0, 0, 0, 0);
    drawn.way.setXYZW(0, 1, 0, 0, 0);
    drawn.r.done(1);
  }

  /** They set out for where he will be when they come. */
  function setOut(f: GulfFrame): void {
    const seed = hash2(Math.floor(f.time * 10), ++count, 97);
    const [lo, hi] = GULF.wings.round;
    const at = { x: f.me.x, y: f.me.y - 3, z: f.me.z };
    company = { at, from: seed * TAU, way: hash2(count, 2, 97) > 0.5 ? 1 : -1, round: lo + (hi - lo) * hash2(count, 3, 97), seed, since: f.time };
    heard = -1;
  }

  const [p, q, o] = [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }];
  return {
    call() {
      next = 0;
      company = null;
    },
    update(f) {
      const there = shownAt(shown, f.share);
      if (next < 0) next = f.time + first;
      if (company && f.time < company.since) company = null;
      if (!company && there > 0.5 && f.time >= next) setOut(f);
      drawn ??= make();
      const wanted = !!drawn && f.wants(mesh);
      if (!company || there <= 0) return none(wanted);
      const t = f.time - company.since;
      if (t > wingsLast(company) + of * GULF.wings.apart) {
        company = null;
        next = f.time + every[0] + (every[1] - every[0]) * hash2(count, 7, 97);
        return none(wanted);
      }
      // what they go about comes after the one they mock, no faster than they could fly
      const k = Math.min(1, f.dt * 0.35);
      company.at.x += (f.me.x - company.at.x) * k;
      company.at.y += (f.me.y - 3 - company.at.y) * k;
      company.at.z += (f.me.z - company.at.z) * k;
      if (!drawn) return;
      for (let i = 0; i < of; i++) {
        const own = hash2(i, 9, Math.floor(company.seed * 1e6));
        wingAt(company, i, t, p);
        wingAt(company, i, t + 0.12, q);
        wingAt(company, i, t + 0.5, o);
        const near = offLine(plan.line, p); // (whatever the round, none goes over a step within reach)
        const push = Math.max(0, 11 - near);
        const big = size[0] + (size[1] - size[0]) * own;
        const [dx, dy, dz] = [q.x - p.x, q.y - p.y, q.z - p.z];
        const turn = Math.atan2(o.x - q.x, o.z - q.z) - Math.atan2(dx, dz);
        const lean = Math.max(-1, Math.min(1, Math.atan2(Math.sin(turn), Math.cos(turn)) * 1.9));
        const climb = dy / Math.max(0.01, Math.hypot(dx, dz));
        const glide = Math.min(1, Math.max(0.12, 0.45 + 1.6 * climb + 0.4 * Math.sin(t * 0.55 + i * 1.3)));
        drawn.at.setXYZW(i, p.x, p.y + push * 1.2, p.z, big);
        drawn.way.setXYZW(i, dx, dy, dz, lean);
        drawn.own.setXYZW(i, t * beat * TAU * (0.92 + 0.16 * own) + i * 1.7, glide, laughOf(company, i, t), there);
        const say = Math.floor((t - i * 0.28) / GULF.wings.laughs);
        if (i === 0 && say !== heard && laughOf(company, 0, t) > 0.2) {
          heard = say;
          laugh({ x: p.x, y: p.y, z: p.z }, 0.5 + 0.5 * hash2(say, 1, 97));
        }
      }
      mesh.visible = true;
      drawn.r.done(of);
    },
  };
}
