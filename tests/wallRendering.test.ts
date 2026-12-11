import { Matrix4, Vector3, type Mesh, type ShaderMaterial } from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import type { House } from '../src/data/arenaHouses';
import { REGIONS } from '../src/data/regions';
import { DUNGEON } from '../src/data/tuning';
import { loadModels } from '../src/render/modelKit';
import { propJob } from '../src/render/propMeshes';
import { propPieces } from '../src/render/propShapes';
import { planHouse } from '../src/world/arenaHouse';
import { runner } from '../src/world/houseRuns';
import { makeCourt } from '../src/world/placeKit';
import { worldLayout } from '../src/world/placements';
import type { Prop } from '../src/world/props';
import { DIRS } from '../src/world/worldMap';
import { faces } from './depthAudit';
import { dungeonFaces, FaceGrid } from './rayAudit';

const house: House = {
  name: '', line: '', wall: 'ashlar', height: 6, thick: 2,
  tower: { kind: 'square', every: 20, height: 12 },
  gate: { width: 4, height: 6, flank: 12 },
};
beforeAll(loadModels);

const wallCourt = () => makeCourt({ x: 0, z: 0, y: 0, radius: 12, front: { x: 0, z: 1 } });

function wallFaces(p: Prop) {
  const matrix = new Matrix4().makeRotationY(p.yaw).setPosition(p.x, p.y, p.z);
  return propPieces(p, [1, 1, 1]).flatMap((piece) => piece.geo ? faces(piece.geo, String(p.seed), piece.mat, matrix) : []);
}

describe('visible wall geometry', () => {
  it('keeps earth outside the stone jambs of mounded entrances', () => {
    const dungeon = worldLayout().dungeons.find((d) => d.layout.def.id === 'alchemist_cellars')!;
    const door = dungeon.layout.doors.find((door) => door.a.def.id === 'gate' && !door.b)!;
    const { x, z } = DIRS[door.side];
    const grid = new FaceGrid(dungeonFaces(dungeon));
    const eye = new Vector3(door.x - 2 * x, door.level + 0.7, door.z - 2 * z);
    for (const side of [-1, 1]) {
      const jamb = new Vector3(door.x + x * 0.25 - z * side * DUNGEON.door / 2, eye.y, door.z + z * 0.25 + x * side * DUNGEON.door / 2);
      const distance = eye.distanceTo(jamb);
      const hits = grid.cast(eye, jamb.sub(eye).normalize(), distance + 0.01)
        .filter((hit) => hit.front && Math.abs(hit.t - distance) < 0.01);
      expect(hits.map(({ face }) => face.tex)).toEqual(['stone']);
    }
  });

  it.each([
    { eye: [-1792, 12, 2255.5], target: [-1784.1, 15.4, 2252.5], join: 'between rooms' },
    { eye: [-1792, 11.9, 2248.5], target: [-1798.2, 11.9, 2251.5], join: 'at a ruin section' },
  ])('draws one wall face $join', ({ eye: at, target: hit }) => {
    const dungeon = worldLayout().dungeons.find((d) => d.layout.def.id === 'elder_city')!;
    const grid = new FaceGrid(dungeonFaces(dungeon));
    const eye = new Vector3().fromArray(at);
    const target = new Vector3().fromArray(hit);
    const distance = eye.distanceTo(target);
    const hits = grid.cast(eye, target.sub(eye).normalize(), distance + 0.01)
      .filter((hit) => hit.front && hit.face.tex === 'slab' && hit.face.tag.includes(':wall') && Math.abs(hit.t - distance) < 0.01);
    expect(hits).toHaveLength(1);
  });

  it("keeps the farmhouse wainscot's skirting in front of the wall plinth", () => {
    const dungeon = worldLayout().dungeons.find((d) => d.layout.def.id === 'akeley')!;
    const grid = new FaceGrid(dungeonFaces(dungeon));
    const eye = new Vector3(315.5, 15.6, 696);
    const target = new Vector3(317.2, 12.5, 703.42);
    const hits = grid.cast(eye, target.sub(eye).normalize(), 10).filter((hit) => hit.front && hit.face.tex === 'wood+');
    expect(hits.length).toBeGreaterThanOrEqual(2);
    expect(hits[1].t - hits[0].t).toBeGreaterThan(0.02);
  });

  it('joins straight enclosure walls without overlapping their visible faces', () => {
    const walls = runner(house, 0);
    walls.run({ x: 0, z: 0 }, { x: 8, z: 0 }, { x: 0, z: 1 });
    const grid = new FaceGrid(walls.props.flatMap(wallFaces));
    for (const x of [3.7, 4.3]) {
      const hits = grid.cast(new Vector3(x, 2, 4), new Vector3(0, 0, -1), 3.01);
      expect(hits.filter((hit) => hit.front)).toHaveLength(1);
    }
  });

  it('joins curved enclosure walls without doubling the top of their plinth', () => {
    const court = planHouse(house, 'test', { x: 0, z: 0, y: 0, radius: 12, front: { x: 1, z: 0 } });
    const [a, b] = court.props;
    const grid = new FaceGrid([a, b].flatMap(wallFaces));
    const mid = new Vector3((a.x + b.x) / 2, 0, (a.z + b.z) / 2);
    const radius = Math.hypot(a.x, a.z);
    // Both pieces' plinths extend 1.1 m inward. The body above reaches 1 m.
    mid.setLength((radius - 1.05) * radius / mid.length()).setY(1.1);
    for (const along of [-0.15, 0.15]) {
      const eye = mid.clone().addScaledVector(new Vector3(b.x - a.x, 0, b.z - a.z).normalize(), along);
      const hits = grid.cast(eye, new Vector3(0, -1, 0), 0.5).filter((hit) => hit.front);
      expect(hits).toHaveLength(1);
    }
  });

  it('joins baked wall models without overlapping their visible faces', () => {
    const walls = wallCourt().run('tp_wall_mid', [0, 0], [0, -4.8]);
    const grid = new FaceGrid(walls.flatMap(wallFaces));
    for (const x of [2.37, 2.43]) {
      const hits = grid.cast(new Vector3(x, 1, 3), new Vector3(0, 0, -1), 2.8);
      expect(hits.filter((hit) => hit.front)).toHaveLength(1);
    }
  });

  it('draws baked architecture opaque up close', () => {
    const wall = wallCourt().add('tp_wall_mid', 0, 0);
    let meshes: Mesh[] = [];
    for (const _ of propJob([wall], REGIONS[0], (batch) => { meshes = batch; })) { /* finish the job */ }
    const opaque = meshes.map((mesh) => mesh.material as ShaderMaterial).filter((material) => material.uniforms?.uNearOn);
    expect(opaque.length).toBeGreaterThan(0);
    expect(opaque.every((material) => material.uniforms.uNearOn.value === 0)).toBe(true);
  });
});
