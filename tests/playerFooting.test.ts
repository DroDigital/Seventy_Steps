import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { SIM } from '../src/data/tuning';
import { armedMoves } from '../src/data/weapons';
import { createActorViews } from '../src/render/actorViews';
import type { FigureSkin } from '../src/render/figureSkin';
import { BALL, HEEL } from '../src/render/playerRig';
import type { Game } from '../src/systems/components';
import { GATE_WALK } from '../src/systems/gateWalk';
import { place, scriptedGame } from './helpers';

/** How the simulation has him go at a time: metres a second over the ground, and the way he faces. */
interface Way { vx: number; vz: number; yaw: number }
interface Seen { t: number; ball: THREE.Vector3[]; heel: THREE.Vector3[]; hips: THREE.Vector3; root: THREE.Vector3; yaw: number }

/** The investigator drawn at `hz` frames a second as the simulation takes him by `way`, a jump of his root (`jump`) at a time if asked; `as`: what else is so of him. */
function drive(seconds: number, way: (t: number) => Way, hz = 60, jump = Infinity, as?: (g: Game, t: number) => void): Seen[] {
  const { g, player } = scriptedGame();
  for (const id of g.ecs.c.model.keys()) if (id !== player) g.ecs.c.model.delete(id);
  place(g, player, 0, 0, 0);
  const [a, tr] = [g.ecs.c.actor.get(player)!, g.ecs.c.transform.get(player)!];
  a.moves = armedMoves('cane');
  const scene = new THREE.Scene();
  const views = createActorViews(scene, g);
  let [step, x, z, gone] = [0, 0, 0, false];
  const seen: Seen[] = [];
  for (let i = 0; i <= seconds * hz; i++) {
    const t = i / hz;
    while (step <= Math.floor(t * SIM.hz + 1e-6)) {
      const w = way(step / SIM.hz);
      as?.(g, step / SIM.hz);
      if (!gone && step / SIM.hz >= jump) [z, gone] = [z + 30, true];
      Object.assign(tr.prev, { x, z, y: 0 });
      tr.prevYaw = step ? tr.yaw : w.yaw;
      [x, z] = [x + w.vx / SIM.hz, z + w.vz / SIM.hz];
      Object.assign(tr.pos, { x, z, y: 0 });
      tr.yaw = w.yaw;
      step++;
    }
    const alpha = t * SIM.hz + 1e-6 - Math.floor(t * SIM.hz + 1e-6);
    views.update(alpha, t + 1);
    scene.updateMatrixWorld(true);
    const { skin } = scene.getObjectByName('skin') as THREE.Mesh & { skin: FigureSkin };
    const at = (name: string, p = new THREE.Vector3()): THREE.Vector3 => skin.bones[skin.names.indexOf(name)].localToWorld(p.clone());
    seen.push({
      t, yaw: tr.yaw, ball: [at('footR', BALL), at('footL', BALL)], heel: [at('footR', HEEL), at('footL', HEEL)], hips: at('body'),
      root: new THREE.Vector3(tr.prev.x + (tr.pos.x - tr.prev.x) * alpha, 0, tr.prev.z + (tr.pos.z - tr.prev.z) * alpha),
    });
  }
  return seen;
}

const DOWN = 0.0125; // the ball of a boot that stands is a centimetre over the ground
const flat = (a: THREE.Vector3, b: THREE.Vector3): number => Math.hypot(a.x - b.x, a.z - b.z);

/** The furthest either boot goes over the ground in one standing of it. */
function slid(seen: readonly Seen[]): number {
  let most = 0;
  for (const s of [0, 1]) {
    let from: THREE.Vector3 | null = null;
    for (const f of seen) {
      if (f.ball[s].y < DOWN) most = Math.max(most, flat(f.ball[s], (from ??= f.ball[s])));
      else from = null;
    }
  }
  return most;
}
const lowest = (seen: readonly Seen[]): number => Math.min(...seen.flatMap((f) => [...f.ball, ...f.heel].map((p) => p.y)));
/** The most the speed of his hips changes from one frame to the next, m/s. */
function jolt(seen: readonly Seen[]): number {
  const dt = seen[1].t - seen[0].t;
  const v = seen.slice(1).map((f, i) => f.hips.clone().sub(seen[i].hips).divideScalar(dt));
  return Math.max(...v.slice(1).map((w, i) => w.distanceTo(v[i])));
}

describe('where his boots stand (render/playerFooting.ts, data/gaitTuning.ts FOOTING)', () => {
  it('keeps each boot where it was set down as he goes, straight on, round, aside or about', () => {
    const ways: Record<string, (t: number) => Way> = {
      on: (t) => ({ vx: 0, vz: t < 0.3 ? 0 : 4.2, yaw: 0 }),
      sprinting: (t) => ({ vx: 0, vz: t < 0.3 ? 0 : 6.4, yaw: 0 }),
      round: (t) => ({ vx: 4.2 * Math.sin(2 * t), vz: 4.2 * Math.cos(2 * t), yaw: 2 * t }),
      aside: (t) => ({ vx: 4.2 * Math.cos(t), vz: -4.2 * Math.sin(t), yaw: t }),
      about: (t) => { const yaw = 12 * THREE.MathUtils.clamp(t - 1, 0, Math.PI / 12); return { vx: 4.2 * Math.sin(yaw), vz: 4.2 * Math.cos(yaw), yaw }; },
    };
    for (const [name, way] of Object.entries(ways)) {
      const seen = drive(2.4, way);
      expect(slid(seen), `${name}: slid`).toBeLessThan(0.01);
      expect(lowest(seen), `${name}: under the ground`).toBeGreaterThan(-0.012);
      expect(jolt(seen), `${name}: his hips`).toBeLessThan(name === 'sprinting' ? 4 : 2.5);
    }
  });

  it('steps backward, and does not run on the spot, as a gate that a fight has shut draws him back out of it (2026-12-30)', () => {
    const [turns, out] = [0.8, 1.7];
    const eased = (t: number): number => (6 * (t - turns) * (out - t)) / (out - turns) ** 2; // (as gateWalk.ts takes him: slowly at first and at the last)
    const seen = drive(2.2, (t) => ({ vx: 0, vz: t < turns ? 2.2 : t < out ? -GATE_WALK.back * eased(t) : 0, yaw: 0 }), 60, Infinity, (g, t) => {
      const here = { x: 0, z: 0 };
      g.player.gatePass = t < out ? { gate: 'hub_australia', from: here, to: here, frame: 1, frames: 102, back: t < turns ? undefined : { from: here, to: here, frame: 1, frames: 54 } } : null;
    });
    /** Which way the lifted boot swings under him, by how high it is (m/s: ahead of him more than nothing). */
    const swing = (from: number, to: number): number => {
      let [sum, lifted] = [0, 0];
      for (let i = 1; i < seen.length; i++) {
        if (seen[i].t < from || seen[i].t > to) continue;
        for (const s of [0, 1]) {
          const high = Math.max(0, seen[i].ball[s].y - 2 * DOWN);
          sum += high * (seen[i].ball[s].z - seen[i].root.z - (seen[i - 1].ball[s].z - seen[i - 1].root.z)) * 60;
          lifted += high;
        }
      }
      return sum / lifted;
    };
    expect(swing(0.2, turns)).toBeGreaterThan(1);
    expect(swing(turns + 0.25, out)).toBeLessThan(-1);
    expect(slid(seen)).toBeLessThan(0.01);
    expect(lowest(seen)).toBeGreaterThan(-0.012);
  });

  it('steps round as he turns where he stands, and does not turn on his boots', () => {
    const seen = drive(3, (t) => ({ vx: 0, vz: 0, yaw: 1.2 * THREE.MathUtils.clamp(t - 0.4, 0, 1.8) }));
    expect(slid(seen)).toBeLessThan(0.01);
    const end = seen[seen.length - 1];
    for (const s of [0, 1]) {
      const [from, to] = [seen[0].ball[s].clone().sub(seen[0].root), end.ball[s].clone().sub(end.root).applyAxisAngle(new THREE.Vector3(0, 1, 0), -end.yaw)];
      expect(flat(seen[0].ball[s], end.ball[s]), 'it went with him').toBeGreaterThan(0.1);
      expect(flat(from, to), 'and stands near its place').toBeLessThan(0.18);
    }
    expect(Math.max(...seen.flatMap((f) => f.ball.map((p) => p.y))), 'lifted to do it').toBeGreaterThan(0.03);
  });

  it('is stopped by a boot set down before him wherever in his stride he stops, and stands at his ease again within the second', () => {
    for (const [pace, hz] of [[4.2, 60], [4.2, 144], [2.2, 60], [6.4, 60]]) {
      for (let k = 0; k < 6; k++) {
        const stop = 1.5 + k * 0.055;
        const seen = drive(stop + 1, (t) => ({ vx: 0, vz: t >= 0.3 && t < stop ? pace : 0, yaw: 0 }), hz);
        const name = `${pace} m/s, stopped at ${stop.toFixed(3)} s, ${hz} Hz`;
        const after = seen.filter((f) => f.t > stop - 0.05);
        expect(slid(after), `${name}: slid`).toBeLessThan(0.02);
        expect(lowest(after), `${name}: under the ground`).toBeGreaterThan(-0.012);
        expect(jolt(after), `${name}: his hips`).toBeLessThan(hz > 60 ? 8 : 5.5);
        const [first, end] = [seen[0], seen[seen.length - 1]];
        for (const s of [0, 1]) expect(flat(first.ball[s].clone().sub(first.root), end.ball[s].clone().sub(end.root)), `${name}: a boot off its place`).toBeLessThan(0.11);
        expect(flat(end.hips, end.root), `${name}: his hips over them`).toBeLessThan(0.08);
        const rest = seen.filter((f) => f.t > stop + 0.8);
        expect(Math.max(...rest.map((f) => f.hips.distanceTo(end.hips))), `${name}: still`).toBeLessThan(0.02);
      }
    }
  });

  it('does not go down on his knees as he slows from a run to a walk, wherever in his stride (2026-12-30: up to half a metre, after a boot left standing behind him)', () => {
    for (const [pace, over] of [[4.2, 0.4], [5, 0.4], [5, 0.8], [6.4, 0.4]]) {
      for (let k = 0; k < 8; k++) {
        const slows = 1.5 + k * 0.09;
        const at = (t: number): number => (t < 0.3 ? 0 : pace + (1.6 - pace) * THREE.MathUtils.clamp((t - slows) / over, 0, 1));
        const seen = drive(slows + 1.1, (t) => ({ vx: 0, vz: at(t), yaw: 0 }));
        const low = (part: readonly Seen[]): number => Math.min(...part.map((f) => f.hips.y));
        const name = `${pace} m/s, slowed in ${over} s from ${slows.toFixed(2)} s`;
        const after = seen.filter((f) => f.t > slows - 0.05);
        expect(low(after), `${name}: his hips`).toBeGreaterThan(low(seen.filter((f) => f.t > 1 && f.t < slows)) - 0.02);
        expect(jolt(after), `${name}: and no jolt`).toBeLessThan(2.5);
        expect(lowest(after), `${name}: under the ground`).toBeGreaterThan(-0.012);
      }
    }
  });

  it('stands in his own places when he is set down elsewhere', () => {
    const seen = drive(1.2, () => ({ vx: 0, vz: 0, yaw: 0 }), 60, 0.5);
    const [first, end] = [seen[0], seen[seen.length - 1]];
    expect(end.root.z).toBeGreaterThan(20);
    const there = seen.find((f) => f.root.z > 20)!;
    for (const f of [there, end]) for (const s of [0, 1]) expect(flat(first.ball[s].clone().sub(first.root), f.ball[s].clone().sub(f.root))).toBeLessThan(0.02);
  });
});
