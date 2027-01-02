/** His collar, and his hair and the back of his neck within it (src/render/collarRig.ts). */
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { COLLAR, COLLAR_BONE, NECK } from '../src/render/collarRig';
import { bonesNow } from '../src/render/figureBones';
import { loadFigureModels } from '../src/render/figureModels';
import { skinPoint, type V3 } from '../src/render/figureSkinMath';
import { buildFigure, type Figure } from '../src/render/figures';
import { parseModel, type CreatureModel } from '../src/render/models/modelFormat';
import { pose } from '../src/render/poses';
import { playerPoses, STILL } from './figureSkinPoses';

let model: CreatureModel;
beforeAll(async () => {
  const file = (): ArrayBuffer => Uint8Array.from(readFileSync('public/people/investigator.s7m')).buffer;
  model = parseModel(file());
  vi.stubGlobal('fetch', async () => new Response(file()));
  try {
    await loadFigureModels(['investigator']);
  } finally {
    vi.unstubAllGlobals();
  }
});

/** The file's parts (tools/player/body/build.py `PIECES`): his head with his neck, and the coat above the belt. */
const HEAD = 0, COAT = 1;
const REACH = 0.07; // metres out from the cloth that are looked through
interface Point { p: V3; index: number[]; weight: number[] }

/**
 * How much of his collar's outside, behind him and beside him, has his hair or his neck standing out through it as he is posed, 0 to 1 of its area: each of its faces is looked at straight on from
 * `REACH` outside. `level`: which of his three levels of detail.
 */
function showing(f: Figure, level = 0): () => number {
  const lod = model.lods[level], skin = f.skin!;
  const { geometry } = f.root.children.find((o): o is THREE.LOD => o instanceof THREE.LOD)!.levels[level].object as THREE.Mesh;
  const { position, aSkinIndex, aSkinWeight } = geometry.attributes as Record<string, THREE.BufferAttribute>;
  const points: Point[] = [], known = new Map<number, number>(), four = [0, 1, 2, 3];
  const point = (v: number): number => {
    if (!known.has(v)) known.set(v, points.push({ p: [position.getX(v), position.getY(v), position.getZ(v)], index: four.map((k) => aSkinIndex.getComponent(v, k)), weight: four.map((k) => aSkinWeight.getComponent(v, k)) }) - 1);
    return known.get(v)!;
  };
  const [a, b, c, middle, out] = Array.from({ length: 5 }, () => new THREE.Vector3());
  const collar: number[] = [], head: number[] = [];
  for (let t = 0; t < lod.index.length; t += 3) {
    const corners = [...lod.index.subarray(t, t + 3)];
    for (const [k, corner] of [a, b, c].entries()) corner.fromArray(lod.pos, 3 * corners[k]);
    middle.copy(a).add(b).add(c).divideScalar(3);
    if (lod.part[corners[0]] === HEAD && middle.y < 1.72) head.push(...corners.map(point));
    if (lod.part[corners[0]] !== COAT || middle.y < 1.6 || middle.z > 0) continue;
    out.subVectors(b, a).cross(c.sub(a));
    if (out.dot(middle.setY(0)) > 0.7 * out.length() * middle.length()) collar.push(...corners.map(point)); // (neither its lining nor its edge)
  }
  expect(collar.length).toBeGreaterThan(60);
  const ray = new THREE.Ray(), hit = new THREE.Vector3();
  const covered = (places: THREE.Vector3[], i: number): number => { // the face's area, if something of his head is before it
    for (const [k, corner] of [a, b, c].entries()) corner.copy(places[collar[i + k]]);
    ray.origin.copy(a).add(b).add(c).divideScalar(3);
    const size = ray.direction.subVectors(b, a).cross(c.sub(a)).length() / 2;
    ray.direction.normalize();
    for (let h = 0; h < head.length; h += 3) if (ray.intersectTriangle(places[head[h]], places[head[h + 1]], places[head[h + 2]], false, hit) && hit.distanceTo(ray.origin) < REACH) return size;
    return 0;
  };
  const bound = points.map((q) => new THREE.Vector3().fromArray(q.p));
  for (let i = collar.length - 3; i >= 0; i -= 3) if (covered(bound, i)) collar.splice(i, 3); // (the lip, where his hair hangs over it as he is bound)
  expect(collar.length).toBeGreaterThan(50);
  return () => {
    const bones = bonesNow(skin), places = points.map((q) => new THREE.Vector3().fromArray(skinPoint(bones, q.index, q.weight, q.p).at));
    let [all, through] = [0, 0];
    for (let i = 0; i < collar.length; i += 3) {
      all += new THREE.Triangle(places[collar[i]], places[collar[i + 1]], places[collar[i + 2]]).getArea();
      through += covered(places, i);
    }
    return through / all;
  };
}

const SPEEDS = [0, 1.4, 4.2, 7];

describe("his collar and the back of his neck", () => {
  it('keeps his hair and his neck inside it as he stands, walks, runs and guards, at every level of detail', () => {
    const f = buildFigure('player');
    for (const level of [0, 1, 2]) {
      const through = showing(f, level);
      for (const weapon of ['cane', 'axe'] as const) for (const speed of SPEEDS) for (const guard of [false, true]) for (let k = 0; k < 16; k += 2) {
        pose(f, { ...STILL, speed, stride: (k / 16) * 2 * Math.PI, guard, time: k * 0.21, weapon });
        expect(through(), `level ${level} ${weapon} ${speed} m/s ${guard ? 'guard ' : ''}@${k}`).toBeLessThan(0.05);
      }
    }
  });

  it('holds in his blows and his falls too, but for what the hardest turns of his head bring round', () => {
    const f = buildFigure('player'), through = showing(f);
    let [all, poses] = [0, 0];
    playerPoses(f, (what) => {
      const share = through();
      expect(share, what).toBeLessThan(0.25);
      all += share;
      poses++;
    }, 12);
    expect(all / poses).toBeLessThan(0.03);
  });

  it('leans with his neck, goes some of the way as he looks aside, and hardly follows as he bows', () => {
    const f = buildFigure('player'), skin = f.skin!, bone = (name: string): THREE.Object3D => skin.bones[skin.names.indexOf(name)];
    const [ribs, neck, collar] = [bone('chest'), bone('head'), bone(COLLAR_BONE)];
    const lies = (x: number, y: number): THREE.Euler => {
      pose(f, STILL);
      neck.rotation.set(x, y, 0);
      bonesNow(skin);
      const at = new THREE.Quaternion().setFromRotationMatrix(ribs.matrixWorld).invert().multiply(new THREE.Quaternion().setFromRotationMatrix(collar.matrixWorld));
      return new THREE.Euler().setFromQuaternion(at, 'YXZ');
    };
    expect(lies(-0.4, 0).x).toBeCloseTo(-0.4, 3);
    expect(lies(0.4, 0).x).toBeCloseTo(0.4 * COLLAR.bowed, 2);
    for (const aside of [0.9, -0.9]) expect(lies(0, aside).y).toBeCloseTo(aside * COLLAR.turned, 3);
  });

  it('leaves his shoulders, his scarf and what he wears over them on his ribs', () => {
    const f = buildFigure('player'), index = f.skin!.names.indexOf(COLLAR_BONE);
    for (const [level, lod] of model.lods.entries()) {
      const { geometry } = f.root.children.find((o): o is THREE.LOD => o instanceof THREE.LOD)!.levels[level].object as THREE.Mesh;
      const { aSkinIndex, aSkinWeight } = geometry.attributes as Record<string, THREE.BufferAttribute>;
      let points = 0;
      for (let v = 0; v < lod.verts; v++) {
        let [share, all] = [0, 0];
        for (let k = 0; k < 4; k++) {
          all += aSkinWeight.getComponent(v, k);
          if (aSkinIndex.getComponent(v, k) === index) share += aSkinWeight.getComponent(v, k);
        }
        expect(all).toBeCloseTo(aSkinWeight.normalized ? 1 : 255, 2);
        if (!share) continue;
        points++;
        const [x, y, z] = lod.pos.subarray(3 * v, 3 * v + 3);
        expect([HEAD, COAT]).toContain(lod.part[v]);
        expect(Math.hypot(x, z)).toBeLessThan(Math.max(COLLAR.round[1], NECK.round[1]));
        if (lod.part[v] === COAT) expect(y > COLLAR.seam[0] && z < COLLAR.front[1]).toBe(true);
      }
      expect(points).toBeGreaterThan(20);
    }
  });
});
