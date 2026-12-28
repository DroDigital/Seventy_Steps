/**
 * The revolver and its holster (2026-12-24): it stands in its leather until his left hand is on it, comes out of it with his hand and goes home by his hand, whatever else he carries, in a shot and in a
 * reload (tools/player/clips/items.py `holstered`, render/weaponStow.ts `hangGun`). Read off the figure as the game draws it, frame by frame.
 */

import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { COMBAT } from '../src/data/tuning';
import { armedMoves, WEAPON_IDS, type WeaponId } from '../src/data/weapons';
import { bonesNow } from '../src/render/figureBones';
import { loadFigureModels } from '../src/render/figureModels';
import { skinPoint } from '../src/render/figureSkinMath';
import { buildFigure, type Figure } from '../src/render/figures';
import { clipOf } from '../src/render/playerClips';
import { pose } from '../src/render/poses';
import { STILL } from './figureSkinPoses';
import { drawn } from './playerDrawn';

const MOVES = ['shoot', 'reload'] as const;
const CASES = MOVES.flatMap((move) => WEAPON_IDS.flatMap((weapon) => [[move, weapon, false] as const, [move, weapon, true] as const]));
const LOCK = new THREE.Vector3(0, -0.12, 0.02); // the middle of its lock, by its own frame
const [p, q, s] = [new THREE.Vector3(), new THREE.Quaternion(), new THREE.Vector3()];

const inHand = (f: Figure): boolean => f.gun!.visible && f.gun!.parent === f.handL;
/** Where a thing is by the holster that stands on his belt. */
function byHolster(f: Figure, world: THREE.Matrix4): { at: THREE.Vector3; turn: THREE.Quaternion } {
  const m = f.holstered!.matrixWorld.clone().invert().multiply(world);
  m.decompose(p, q, s);
  return { at: LOCK.clone().applyMatrix4(m), turn: q.clone() };
}
const degrees = (a: THREE.Quaternion, b: THREE.Quaternion): number => THREE.MathUtils.radToDeg(a.angleTo(b));

describe('the revolver and its holster', () => {
  it.each(CASES)('%s, the %s carried (fresh from a blow: %s): it leaves its leather with his hand and goes home by it', (move, weapon, fresh) => {
    const { f, step } = drawn(weapon, fresh);
    const { frames } = armedMoves(weapon)[move], { took, props: home } = clipOf(weapon, move)!.marks;
    f.root.updateMatrixWorld(true);
    const leather = byHolster(f, f.gun!.matrixWorld);
    expect(leather.at.length(), 'the grip that stands out of the holster is the gun’s own').toBeLessThan(1e-6);
    const [guns, hands]: { at: THREE.Vector3; turn: THREE.Quaternion }[][] = [[], []];
    let grip: THREE.Matrix4 | null = null; // where it is in his hand
    for (let i = 0; i < frames + 4; i++) {
      step(i < frames ? move : null, i < frames ? i : 0);
      f.root.updateMatrixWorld(true);
      const name = `${weapon} ${move} @${i}`;
      expect(f.gun!.visible, `${name}: seen twice, or not at all`).toBe(!f.holstered!.visible);
      expect(inHand(f), `${name}: in his hand`).toBe(i >= took && i < home);
      if (i < took || i >= home + 5) expect(f.holstered!.visible, `${name}: in its leather`).toBe(true);
      if (i === took + 6) grip = f.gun!.matrix.clone();
      guns.push(byHolster(f, f.gun!.matrixWorld));
      hands.push(byHolster(f, f.handL.matrixWorld));
      if (!i) continue;
      const far = guns[i].at.distanceTo(guns[i - 1].at), round = degrees(guns[i].turn, guns[i - 1].turn);
      expect(far, `${name}: jumps`).toBeLessThan(i >= home ? 0.08 : 0.34); // (he draws to fire in a tenth of a second)
      expect(round, `${name}: spins`).toBeLessThan(i >= home ? 35 : 75);
      if (i === took) expect(far, `${name}: jumps to his hand`).toBeLessThan(0.02);
    }
    // his hand is on it, till it is home: where it would be if it were all in his hand
    for (const at of [took, home, home + 3]) {
      const hand = new THREE.Matrix4();
      const { f: g, step: again } = drawn(weapon, fresh);
      for (let i = 0; i <= at; i++) again(move, i);
      g.root.updateMatrixWorld(true);
      const has = byHolster(g, hand.copy(g.handL.matrixWorld).multiply(grip!));
      expect(has.at.length(), `${weapon} ${move} @${at}: his hand is off it`).toBeLessThan(0.1);
      expect(degrees(has.turn, leather.turn), `${weapon} ${move} @${at}: his hand is wrong on it`).toBeLessThan(85);
    }
  });

  it.each(WEAPON_IDS)('stays in his hand from one shot to the next with the %s, and is put away on the way where a dodge cuts a shot short', (weapon) => {
    const moves = armedMoves(weapon), { frames, cancel, shot } = moves.shoot, { props: home } = clipOf(weapon, 'shoot')!.marks;
    const again = drawn(weapon);
    for (let i = 0; i < cancel!; i++) again.step('shoot', i);
    for (let i = 0; i < frames; i++) {
      again.step('shoot', i);
      if (i < home) expect(inHand(again.f), `the second shot @${i}`).toBe(true);
    }
    for (const dodge of ['backstep', 'roll']) {
      for (const cut of [shot!.frame + 1 + COMBAT.evadeAfter, 18, home - 2]) {
        const { f, step } = drawn(weapon, true);
        for (let i = 0; i < cut; i++) step('shoot', i);
        const where = () => (f.root.updateMatrixWorld(true), byHolster(f, f.gun!.matrixWorld).at);
        let was = where(), held = true;
        for (let i = 0; i < 24; i++) {
          step(dodge, i);
          const now = where(), name = `${dodge} out of a shot @${cut}, ${i} frames on`;
          if (dodge === 'backstep') expect(now.distanceTo(was), `${name}: jumps`).toBeLessThan(0.3);
          if (held && !inHand(f)) { // let go: at the holster, or gone from it as he goes over that hand
            if (f.gun!.visible) expect(now.length(), `${name}: goes home through the air`).toBeLessThan(0.3);
            else expect(dodge, `${name}: simply gone`).toBe('roll');
          }
          held = inHand(f);
          if (i >= 10) expect(held, `${name}: still in his hand`).toBe(false);
          if (i >= 14) expect(f.holstered!.visible, `${name}: not in its leather`).toBe(true);
          expect(f.gun!.visible).toBe(!f.holstered!.visible);
          was = now;
        }
      }
    }
  });

  it('is reached past his coat: neither his hand nor his forearm goes through it', async () => {
    vi.stubGlobal('fetch', async () => new Response(Uint8Array.from(readFileSync('public/people/investigator.s7m')).buffer));
    try {
      await loadFigureModels(['investigator']);
    } finally {
      vi.unstubAllGlobals();
    }
    const f = buildFigure('player'), skin = f.skin!, g = skin.mesh.geometry, count = g.attributes.position.count;
    const four = (key: string, i: number): number[] => [g.attributes[key].getX(i), g.attributes[key].getY(i), g.attributes[key].getZ(i), g.attributes[key].getW(i)];
    const mostly = Array.from({ length: count }, (_, i) => {
      const w = four('aSkinWeight', i);
      return skin.names[four('aSkinIndex', i)[w.indexOf(Math.max(...w))]];
    });
    const arm = mostly.flatMap((n, i) => (/^(palm|thumbBase|forearm|(index|middle|ring|little|thumb))L\d?$/.test(n) ? [i] : [])).filter((_, k) => k % 9 === 0);
    const coat = (i: number): boolean => /^(torso|chest|body|coat[LR]\d\d)$/.test(mostly[i]);
    const index = g.index!.array, faces: number[] = [];
    for (let k = 0; k < index.length; k += 3) if (coat(index[k]) && coat(index[k + 1]) && coat(index[k + 2])) faces.push(k);
    expect(arm.length).toBeGreaterThan(80);
    expect(faces.length).toBeGreaterThan(1000);
    const back = new THREE.Matrix4(), at = new THREE.Vector3();
    for (const [move, weapon] of MOVES.flatMap((m) => WEAPON_IDS.map((w): [string, WeaponId] => [m, w]))) {
      const def = armedMoves(weapon)[move], { took, props: home } = clipOf(weapon, move)!.marks;
      for (const frame of [took - 1, took, took + 1, home - 2, home - 1, home]) {
        pose(f, { ...STILL, weapon, move, def, frame, fight: 1, draw: 1 });
        skin.grip!();
        f.root.updateMatrixWorld(true);
        const bones = bonesNow(skin), points = new Map<number, THREE.Vector3>();
        back.copy(f.torso!.matrixWorld).invert().multiply(skin.mesh.matrixWorld);
        const point = (i: number): THREE.Vector3 => {
          let v = points.get(i);
          if (!v) points.set(i, (v = new THREE.Vector3(...skinPoint(bones, four('aSkinIndex', i), four('aSkinWeight', i), at.fromBufferAttribute(g.attributes.position as THREE.BufferAttribute, i).toArray()).at).applyMatrix4(back)));
          return v;
        };
        // seen from the upright through his waist: how much farther out his coat is than each point of the arm
        const ray = new THREE.Ray(), hit = new THREE.Vector3();
        const near = faces.filter((k) => point(index[k]).distanceTo(point(arm[0])) < 0.45).map((k) => {
          const [a, b, c] = [point(index[k]), point(index[k + 1]), point(index[k + 2])];
          return { a, b, c, low: Math.min(a.y, b.y, c.y), high: Math.max(a.y, b.y, c.y) };
        });
        const sunk = arm.map((i) => {
          const v = point(i), r = Math.hypot(v.x, v.z);
          ray.set(new THREE.Vector3(0, v.y, 0), new THREE.Vector3(v.x / r, 0, v.z / r));
          let out = 0;
          for (const t of near) if (t.low <= v.y && t.high >= v.y && ray.intersectTriangle(t.a, t.b, t.c, false, hit)) out = Math.max(out, Math.hypot(hit.x, hit.z)); // (the ray is level: a face above or below it is never met)
          return out - r;
        });
        const name = `${weapon} ${move} @${frame}`;
        expect(Math.max(...sunk), `${name}: deep in his coat`).toBeLessThan(0.045);
        expect(sunk.filter((d) => d > 0.005).length / sunk.length, `${name}: so much of his arm in his coat`).toBeLessThan(0.1);
      }
    }
  }, 60000);
});
