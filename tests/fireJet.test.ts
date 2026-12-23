import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { FIRE_JET } from '../src/data/fxTuning';
import { FIRE_BOOK } from '../src/data/fireIndex';
import { fireJet, jetFlames, type JetFlame } from '../src/render/fireJet';
import { FORM_ORDER } from '../src/render/flames';
import { createLooseFires, putOutLooseFires } from '../src/render/looseFires';

/** A trap's nozzle and a sorcerer's beam of flame (2026-12-22; 2026-12-23: of the jet that was simulated, no longer a row of torches with their feet cut off; render/fireJet.ts). */
describe('a jet of fire', () => {
  afterEach(putOutLooseFires);
  const LENGTHS = [1.2, 2.4, 4.4, 9, 14] as const;
  const stream = (f: JetFlame): boolean => f.form === 'jet' || f.form === 'stream';

  it('is seen over the whole of what it hurts from the first frame, and holds no gap', () => {
    for (const length of LENGTHS) {
      const lies = jetFlames(length, { width: 1.3 }).filter(stream).map((f) => [f.along + (f.form === 'stream' ? FIRE_JET.fades * f.height : 0), f.along + FIRE_JET.burns * f.height] as const).sort((a, b) => a[0] - b[0]);
      expect(lies[0]![0], 'from the mouth itself').toBe(0);
      let end = 0;
      for (const [from, to] of lies) {
        expect(from, `a gap ${end.toFixed(2)} m along ${length} m`).toBeLessThanOrEqual(end + 1e-6);
        end = Math.max(end, to);
      }
      expect(end, `${length} m`).toBeGreaterThan(length * 0.92);
      expect(end, `${length} m`).toBeLessThan(length * 1.15); // it does not say that it hurts where it does not
    }
  });

  it('leaves the mouth once; what is begun along its way has no foot of its own to see', () => {
    for (const length of LENGTHS) for (const f of jetFlames(length)) {
      if (f.along === 0) expect(f.form).toBe('jet');
      else expect(['stream', 'front'], `${f.along.toFixed(2)} m along ${length} m`).toContain(f.form);
    }
  });

  it('is a ball of fire for whoever stands in its way: one after another along the whole of it, greater the farther they have come', () => {
    for (const length of LENGTHS) {
      const balls = jetFlames(length, { width: 1.3 }).filter((f) => f.form === 'front');
      expect(balls.length).toBeGreaterThanOrEqual(3);
      expect(balls.at(-1)!.along).toBeGreaterThan(length * 0.75);
      balls.slice(1).forEach((b, i) => {
        expect(b.along).toBeGreaterThan(balls[i]!.along);
        expect(b.height).toBeGreaterThanOrEqual(balls[i]!.height);
      });
      expect(balls.at(-1)!.height * FIRE_JET.balls.fills).toBeGreaterThan(length < 2 ? 0.8 : 1.2); // as broad as the jet is said to be
    }
  });

  it('is as broad as it is said to be, whatever its length', () => {
    for (const length of [2.4, 4.4, 14]) for (const width of [0.9, 1.4, 2.2]) {
      const across = Math.max(...jetFlames(length, { width }).filter(stream).map((f) => f.height * FIRE_BOOK.fires.jet.aspect * f.wide * FIRE_JET.body));
      expect(across, `${width} m across, ${length} m long`).toBeGreaterThan(0.8 * width);
      expect(across, `${width} m across, ${length} m long`).toBeLessThan(1.2 * width);
    }
  });

  it("bends upward, all of it along one curve, in a nozzle's, and says exactly where it hurts in a beam", () => {
    const length = 9;
    const tip = (f: JetFlame): [number, number] => { // where the picture's end stands: along, and over the line
      const l = Math.hypot(1, f.lean);
      return [f.along + f.height / l, f.rise + (f.height * f.lean) / l + f.height * f.bend * (1 - f.lean / l)];
    };
    const curve = (s: number): number => (FIRE_JET.rise * s * s) / length;
    for (const f of jetFlames(length, { lift: 1 })) {
      expect(f.rise).toBeCloseTo(curve(f.along), 6);
      if (!stream(f)) continue;
      const [s, y] = tip(f);
      expect(Math.abs(y - curve(s)), `begun ${f.along.toFixed(1)} m along`).toBeLessThan(0.3);
    }
    for (const f of jetFlames(length, { lift: 0 })) expect([f.rise, f.lean, f.bend]).toEqual([0, 0, 0]);
  });

  it('is laid along its line, whichever way that runs', () => {
    const scene = new THREE.Scene();
    const fires = createLooseFires(scene);
    const geo = (scene.children[0] as THREE.Mesh).geometry as THREE.InstancedBufferGeometry;
    const [from, to] = [{ x: 3, y: 1, z: -2 }, { x: -1, y: 2, z: 4 }];
    const line = new THREE.Line3(new THREE.Vector3(from.x, from.y, from.z), new THREE.Vector3(to.x, to.y, to.z));
    fireJet(from, to, { width: 1, lift: 0 });
    fires.update({ x: 0, y: 1.6, z: 0 }, 3);
    expect(geo.instanceCount).toBeGreaterThan(2);
    const [at, axis, form] = [geo.getAttribute('aFlame'), geo.getAttribute('aAxis'), geo.getAttribute('aForm')];
    const way = line.delta(new THREE.Vector3()).normalize();
    for (let i = 0; i < geo.instanceCount; i++) {
      const p = new THREE.Vector3(at.getX(i), at.getY(i), at.getZ(i));
      expect(line.closestPointToPoint(p, true, new THREE.Vector3()).distanceTo(p)).toBeLessThan(1e-4);
      expect(new THREE.Vector3(axis.getX(i), axis.getY(i), axis.getZ(i)).dot(way)).toBeCloseTo(1, 4);
      expect(['jet', 'stream', 'front']).toContain(FORM_ORDER[form.getX(i)]);
      expect(form.getW(i), 'and nothing lifts or blows it off that').toBe(0);
    }
  });
});
