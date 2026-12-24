/**
 * The investigator and the people as one skin on their joints (2026-12-06, Phase 6c; render/figureSkin.ts): nothing that is wholly one
 * joint's has moved, in any frame of any clip; the weights are what figureJoints.ts says; no blended joint is ever turned so far that
 * its two turns' signs change places; the figure is one drawn body in the figures' own material.
 * 2026-12-24: the investigator has a body and a skeleton of his own since 2026-12-22 (render/playerBody.ts; tests/player*.test.ts). What is read here
 * of him is what stands in for him where that cannot be read: its coarsest level cut at the joints, sewn into one skin as the people are.
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { NPCS } from '../src/data/npcs';
import { bonesNow } from '../src/render/figureBones';
import { HUMAN_BLENDS, MOST_TURN, weightsAt } from '../src/render/figureJoints';
import type { FigureSkin } from '../src/render/figureSkin';
import { BONE_FLOATS, skinPoint, turn, turnBetween, type Q } from '../src/render/figureSkinMath';
import { buildFigure, type Figure } from '../src/render/figures';
import { SKIN_HEADER } from '../src/render/shaders/skin';
import { personPoses, playerPoses, STILL } from './figureSkinPoses';
import { pose } from '../src/render/poses';

const PEOPLE = [...new Set(NPCS.filter((n) => !n.creature).map((n) => n.id))];
const attr = (s: FigureSkin, name: string): THREE.BufferAttribute => s.mesh.geometry.getAttribute(name) as THREE.BufferAttribute;
const drawn = (o: THREE.Object3D | null): boolean => (o ? o.visible && drawn(o.parent) : true);

/** Where the rigid part a point came from has it now, in the figure's frame: the joint's place from the root, times its rest pose inverted (matrices, in doubles). */
function rigidAt(s: FigureSkin, i: number, out: THREE.Vector3): THREE.Vector3 {
  const b = s.own[i];
  const m = new THREE.Matrix4().copy(s.root.matrixWorld).invert().multiply(s.bones[b].matrixWorld).multiply(s.inverseBind[b]);
  return out.fromBufferAttribute(attr(s, 'position'), i).applyMatrix4(m);
}

function skinnedAt(s: FigureSkin, bones: Float32Array, i: number): [number, number, number] {
  const [p, ix, w] = [attr(s, 'position'), attr(s, 'aSkinIndex'), attr(s, 'aSkinWeight')];
  return skinPoint(bones, [ix.getX(i), ix.getY(i), ix.getZ(i), ix.getW(i)], [w.getX(i), w.getY(i), w.getZ(i), w.getW(i)], [p.getX(i), p.getY(i), p.getZ(i)]).at;
}

/** The points that are wholly their own joint's. */
const whole = (s: FigureSkin): number[] => Array.from({ length: s.own.length }, (_, i) => i).filter((i) => attr(s, 'aSkinWeight').getX(i) === 1 && attr(s, 'aSkinIndex').getX(i) === s.own[i]);

function holdsRigid(f: Figure, points: number[], what: string, worst: { d: number; what: string }): void {
  const s = f.skin!;
  const bones = bonesNow(s);
  const v = new THREE.Vector3();
  for (const i of points) {
    const at = skinnedAt(s, bones, i);
    rigidAt(s, i, v);
    const d = Math.hypot(at[0] - v.x, at[1] - v.y, at[2] - v.z);
    if (d > worst.d) [worst.d, worst.what] = [d, `${what} point ${i} of ${s.names[s.own[i]]}`];
  }
}

describe('a figure’s skin (render/figureSkin.ts)', () => {
  it('at rest every part’s points are in the skin where the part had them', () => {
    for (const id of ['player', 'companion', 'npc:peaslee', 'npc:kuranes']) {
      const f = buildFigure(id);
      const s = f.skin!;
      f.root.updateMatrixWorld(true);
      const have = new Set<string>();
      const p = attr(s, 'position');
      const scale = f.root.scale;
      const cells = (x: number): number[] => [Math.floor(x * 1e5), Math.ceil(x * 1e5)]; // (either side: a point on the line between two hundredths of a millimetre is not lost by the last bit of a float)
      for (let i = 0; i < p.count; i++) for (const x of cells(p.getX(i))) for (const y of cells(p.getY(i))) for (const z of cells(p.getZ(i))) have.add(`${x},${y},${z}`);
      const v = new THREE.Vector3();
      let missing = 0;
      for (const part of s.parts) {
        const q = part.geometry.getAttribute('position');
        for (let i = 0; i < q.count; i++) {
          part.localToWorld(v.fromBufferAttribute(q, i)).divide(scale); // (the root stands at the origin, unturned: a person's build is all it adds)
          if (!have.has(`${Math.round(v.x * 1e5)},${Math.round(v.y * 1e5)},${Math.round(v.z * 1e5)}`)) missing++;
        }
      }
      expect(missing, id).toBe(0);
    }
  });

  it('the investigator: a point wholly one joint’s is where its rigid part was, within a hundredth of a millimetre, in every frame of every clip', () => {
    const f = buildFigure('player');
    const points = whole(f.skin!);
    expect(points.length).toBeGreaterThan(f.skin!.own.length * 0.6);
    const some = points.filter((_, k) => k % 29 === 0);
    const worst = { d: 0, what: '' };
    let n = 0;
    playerPoses(f, (what) => holdsRigid(f, n++ % 40 === 0 ? points : some, what, worst));
    expect(n).toBeGreaterThan(3000);
    expect(worst.d, worst.what).toBeLessThan(1e-5);
  }, 120_000);

  it('the people: the same, in their strides, their acts and their falls, whatever their build', () => {
    for (const id of PEOPLE) {
      const f = buildFigure(`npc:${id}`);
      const points = whole(f.skin!).filter((_, k) => k % 17 === 0);
      const worst = { d: 0, what: '' };
      personPoses(f, id, (what) => holdsRigid(f, points, what, worst), 3);
      expect(worst.d, worst.what).toBeLessThan(1e-5);
    }
  }, 120_000);

  it('every point of a hand, the lantern, a hat, a skirt, a scarf’s end and a shawl is wholly its own joint’s', () => {
    for (const id of ['player', ...PEOPLE.map((p) => `npc:${p}`)]) {
      const s = buildFigure(id).skin!;
      const rigid = new Set(['handR', 'handL', 'lantern', 'hat', 'scarf', 'shawl', 'skirt0', 'skirt1', 'body', 'footR', 'footL'].map((n) => s.names.indexOf(n)));
      const [ix, w] = [attr(s, 'aSkinIndex'), attr(s, 'aSkinWeight')];
      let hands = 0;
      for (let i = 0; i < s.own.length; i++) {
        if (!rigid.has(s.own[i])) continue;
        if (s.names[s.own[i]].startsWith('hand')) hands++;
        expect(w.getX(i) === 1 && w.getY(i) === 0 && ix.getX(i) === s.own[i], `${id} ${s.names[s.own[i]]}`).toBe(true);
      }
      expect(hands, id).toBeGreaterThan(300);
    }
  });

  it('a point’s weights sum to 1 and name only its own joint and, where a joint blends, the joint across it', () => {
    for (const id of ['player', ...PEOPLE.map((p) => `npc:${p}`)]) {
      const s = buildFigure(id).skin!;
      const across = new Map<number, Set<number>>();
      for (const j of s.blends) {
        if (j.sides !== 'parent') (across.get(j.childIndex) ?? across.set(j.childIndex, new Set()).get(j.childIndex)!).add(j.parentIndex);
        if (j.sides !== 'child') for (const o of j.made ?? [j.childIndex]) (across.get(j.parentIndex) ?? across.set(j.parentIndex, new Set()).get(j.parentIndex)!).add(o); // (a shoulder: the chest's joints made there)
      }
      const [ix, w] = [attr(s, 'aSkinIndex'), attr(s, 'aSkinWeight')];
      let blended = 0;
      for (let i = 0; i < s.own.length; i++) {
        expect(w.getX(i) + w.getY(i), id).toBeCloseTo(1, 6);
        expect(w.getZ(i) + w.getW(i), id).toBe(0);
        const mine = [0, 1].filter((k) => (k ? w.getY(i) : w.getX(i)) > 0).map((k) => (k ? ix.getY(i) : ix.getX(i)));
        for (const o of mine) expect(o === s.own[i] || across.get(s.own[i])?.has(o), `${id} ${s.names[s.own[i]]} with ${s.names[o]}`).toBe(true);
        if (mine.length === 2) blended++;
      }
      expect(blended, id).toBeGreaterThan(200);
    }
  });

  it('two points in one place take the same shares, whichever of a joint’s two shells they are of', () => {
    const s = buildFigure('player').skin!;
    const share = (w: { index: number[]; weight: number[] }): string => [0, 1].filter((k) => w.weight[k] > 0).map((k) => `${w.index[k]}:${w.weight[k]}`).sort().join(' ');
    type Shares = Map<number, number>;
    const apart = (a: Shares, b: Shares): number => Math.max(...[...new Set([...a.keys(), ...b.keys()])].map((k) => Math.abs((a.get(k) ?? 0) - (b.get(k) ?? 0))));
    for (const j of s.blends.filter((b) => b.sides === 'both')) {
      for (let k = 0; k < 400; k++) {
        const r = (n: number): number => ((Math.sin(k * 12.9898 + n * 78.233) * 43758.5453) % 1) * 0.1;
        const p: [number, number, number] = [j.pivot[0] + r(1), j.pivot[1] + r(2), j.pivot[2] + r(3)];
        expect(share(weightsAt(j.childIndex, p, s.blends)), `${j.child} ${p}`).toBe(share(weightsAt(j.parentIndex, p, s.blends)));
      }
    }
    // ...and of the skin's own points: any two of a blending pair's parts in one place
    const [p, ix, w] = [attr(s, 'position'), attr(s, 'aSkinIndex'), attr(s, 'aSkinWeight')];
    const pairs = new Set(s.blends.filter((b) => b.sides === 'both').flatMap((b) => [b.childIndex, b.parentIndex]));
    const at = new Map<string, Shares>();
    let met = 0;
    for (let i = 0; i < p.count; i++) {
      if (!pairs.has(s.own[i])) continue;
      const key = `${Math.round(p.getX(i) * 1e6)},${Math.round(p.getY(i) * 1e6)},${Math.round(p.getZ(i) * 1e6)}`;
      const mine: Shares = new Map();
      for (const [joint, much] of [[ix.getX(i), w.getX(i)], [ix.getY(i), w.getY(i)]]) mine.set(joint, (mine.get(joint) ?? 0) + much);
      const was = at.get(key);
      if (was !== undefined) (met++, expect(apart(mine, was), key).toBeLessThan(1e-4)); // (points a micron apart: their shares by as little)
      else at.set(key, mine);
    }
    expect(met).toBeGreaterThan(1000); // (a flat-shaded soup: every corner is met again by its faces' neighbours)
  });

  it('no two joints that share a point are turned past 165 degrees from each other, nor a shoulder swung so far: not in a frame of a clip, not in a pose made by hand', () => {
    expect(HUMAN_BLENDS.filter((j) => j.swing).map((j) => j.child)).toEqual(['armR', 'armL']); // (an arm overhead in the chant is 180 degrees from the chest: the chest gives at the armhole through the swing, in three steps)
    const [most, swung, half] = [{ a: 0, what: '' }, { a: 0, what: '' }, { a: 0, what: '' }];
    const watch = (f: Figure) => (what: string): void => {
      const bones = bonesNow(f.skin!);
      const see = (to: { a: number; what: string }, a: number, j: { child: string }): void => void (a > to.a && ([to.a, to.what] = [a, `${j.child} ${what}`]));
      for (const j of f.skin!.blends) {
        if (f === player && (j.child === 'chest' || j.child === 'head')) continue; // (his stand-in's waist and neck: in two frames of one blow of the cane his own body's ribs go half round on his hips)
        if (!j.made) see(most, turnBetween(bones, j.childIndex, j.parentIndex), j);
        else {
          const along = (b: number): THREE.Vector3 => new THREE.Vector3(...turn(Array.from(bones.subarray(b * BONE_FLOATS, b * BONE_FLOATS + 4)) as unknown as Q, j.line));
          see(swung, along(j.parentIndex).angleTo(along(j.childIndex)), j); // (the swing: how far the arm's length lies from where the chest has it at rest)
          expect(along(j.made[j.made.length - 1]).angleTo(along(j.childIndex))).toBeLessThan(1e-3); // (the last made joint has the chest's cloth along the arm)
          for (const [k, o] of j.made.entries()) see(half, turnBetween(bones, o, k ? j.made[k - 1] : j.parentIndex), j); // (the pairs a point is shared between)
        }
      }
    };
    const player = buildFigure('player');
    playerPoses(player, watch(player));
    for (const id of PEOPLE) {
      const f = buildFigure(`npc:${id}`);
      personPoses(f, id, watch(f));
    }
    const deg = (a: number): string => `${((a * 180) / Math.PI).toFixed(0)} degrees`;
    expect(most.a, `${most.what}: ${deg(most.a)}`).toBeLessThan(MOST_TURN);
    expect(most.a).toBeGreaterThan(2); // (and the poses were truly laid: a knee folds well past a right angle)
    expect(swung.a, `${swung.what}: ${deg(swung.a)}`).toBeLessThan(MOST_TURN); // (the swing has one answer short of right about: 156 degrees in the chant)
    expect(swung.a).toBeGreaterThan(2.5);
    expect(half.a, `${half.what}: ${deg(half.a)}`).toBeLessThan((53 * Math.PI) / 180);
  }, 120_000);

  it('is one drawn body, in the figures’ own material with its vertex stage alone changed', () => {
    for (const id of ['player', 'companion', ...PEOPLE.map((p) => `npc:${p}`)]) {
      const f = buildFigure(id);
      const s = f.skin!;
      const skins: THREE.Mesh[] = [];
      let shown = 0;
      f.root.traverse((o) => {
        if (!(o instanceof THREE.Mesh) || !drawn(o)) return;
        shown++;
        if ((o.material as THREE.ShaderMaterial).defines?.FIGURE_SKIN !== undefined) skins.push(o);
      });
      expect(skins, id).toEqual([s.mesh]);
      expect(s.parts.every((m) => !m.visible && m.parent !== null), id).toBe(true);
      expect(shown, `${id} draws`).toBeLessThanOrEqual(id.startsWith('npc') ? 8 : 6); // (his: the cane, the lantern, its chain and flame, the grip in its holster)
      const m = s.mesh.material as THREE.ShaderMaterial;
      expect(m).toBeInstanceOf(THREE.ShaderMaterial);
      expect(m.defines.CREATURE_MODEL).toBeUndefined();
      expect(m.vertexColors).toBe(true);
      expect(f.materials).toContain(m);
      const was = s.parts[0].material as THREE.ShaderMaterial;
      for (const u of ['uMap', 'uUvScale', 'uEmissive', 'uCharacter', 'uCoatOn', 'uOpacity']) expect(m.uniforms[u].value, `${id} ${u}`).toEqual(was.uniforms[u].value);
      expect(m.fragmentShader).toBe(was.fragmentShader);
    }
  });

  it('a figure built again has the points made for the first, and colours of its own', () => {
    for (const id of ['player', 'npc:peaslee']) {
      const [a, b] = [buildFigure(id).skin!, buildFigure(id).skin!];
      for (const n of ['position', 'normal', 'uv', 'aSkinIndex', 'aSkinWeight']) {
        expect(attr(a, n).array, `${id} ${n}`).toBe(attr(b, n).array); // (the same numbers: neither is written to)
        expect(attr(a, n), `${id} ${n}`).not.toBe(attr(b, n)); // (each mesh its own attribute: a figure let go frees its own)
      }
      expect(attr(a, 'color').array).not.toBe(attr(b, 'color').array);
      expect(Array.from(attr(a, 'color').array)).toEqual(Array.from(attr(b, 'color').array));
    }
    const [man, other] = [buildFigure('player').skin!, buildFigure('npc:peaslee').skin!];
    expect(attr(man, 'position').array).not.toBe(attr(other, 'position').array);
    const was = Array.from(attr(man, 'color').array);
    const friend = buildFigure('companion'); // (tinted: the investigator's colours stay his)
    expect(friend.skin).toBeDefined();
    expect(Array.from(attr(buildFigure('player').skin!, 'color').array)).toEqual(was);
    expect(Array.from(attr(man, 'color').array)).toEqual(was);
  });

  it('writes its joints into its own texture as it is about to be drawn, and only marks it when they have moved', () => {
    const f = buildFigure('player');
    const s = f.skin!;
    const texture = (s.mesh.material as THREE.ShaderMaterial).uniforms.uBones.value as THREE.DataTexture;
    const data = texture.image.data as Float32Array;
    expect(data.length).toBe((SKIN_HEADER + s.names.length * 2) * 4);
    const draw = (): void => (f.root.updateMatrixWorld(true), (s.mesh.onBeforeRender as () => void)());
    draw();
    const still = texture.version;
    draw();
    expect(texture.version).toBe(still);
    pose(f, { ...STILL, speed: 4, stride: 1.2, time: 2 });
    draw();
    expect(texture.version).toBeGreaterThan(still);
    expect(Array.from(data.subarray(SKIN_HEADER * 4))).toEqual(Array.from(bonesNow(s)));
    const elbow = s.names.indexOf('elbowR') * BONE_FLOATS + SKIN_HEADER * 4;
    expect(Math.hypot(data[elbow], data[elbow + 1], data[elbow + 2], data[elbow + 3])).toBeCloseTo(1, 5);
    expect(data[elbow + 7]).toBe(1);
  });
});
