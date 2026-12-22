import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { REGIONS } from '../src/data/regions';
import { SURFACE_RELIEF } from '../src/data/surfaceRelief';
import { createNearField, gridOf, nearStats, sourceOf, viewOf, type NearField } from '../src/render/displaceField';
import { SHAPES, shapeSides } from '../src/render/displaceTess';
import { nearUniforms } from '../src/render/nearUniforms';
import { propJob, propMaterial } from '../src/render/propMeshes';
import { reliefFinish, setRelief } from '../src/render/reliefAtlas';
import { createTexture, createWorldMaterial } from '../src/render/worldMaterial';
import type { Prop } from '../src/world/props';

// 2026-12-21, the surface displaced up close (docs/SURFACE_MAPS.md): the scene's side of the near field (render/displaceField.ts), with no
// GPU: which meshes it takes, and when their flat faces are cut away for its patches. Its picture is nearReliefWebGL.test.ts's.

const D = SURFACE_RELIEF.displace;
const stone = createWorldMaterial({ texture: 'stone', seed: 1 });

let field: NearField | null = null;
let clock = 100;
function world(...meshes: THREE.Mesh[]): { scene: THREE.Scene; camera: THREE.PerspectiveCamera; draw(): void; tick(dt?: number): void } {
  setRelief(true);
  reliefFinish();
  const scene = new THREE.Scene();
  scene.add(...meshes);
  const camera = new THREE.PerspectiveCamera(62, 16 / 9, 0.1, 200);
  camera.position.set(0, 0, 3);
  field = createNearField(scene, { threaded: false });
  const ready = (): void => (scene.updateMatrixWorld(true), camera.updateMatrixWorld(true)) as unknown as void;
  return {
    scene, camera,
    draw: () => (ready(), void field!.finish(camera.position, camera, (clock += 5))),
    tick: (dt = 0.1) => (ready(), field!.tick(camera.position, camera, (clock += dt))),
  };
}
afterEach(() => {
  field?.dispose();
  field = null;
  setRelief(false);
  vi.unstubAllGlobals();
});

const plane = (material: THREE.Material | THREE.Material[] = stone, geometry: THREE.BufferGeometry = new THREE.PlaneGeometry(4, 3)): THREE.Mesh => new THREE.Mesh(geometry, material);
const isCut = (m: THREE.Mesh): boolean => m.geometry.hasAttribute('aNearCut');
/** How far the first `n` meshes the field has been told of are sunk (1: by their whole form), each by the texel its patches name. */
const sunk = (n: number): number[] => {
  const data = nearUniforms.uNearData.value.image.data as unknown as Uint32Array;
  const texels = new Float32Array(data.buffer);
  return Array.from({ length: n }, (_, i) => texels[(i + 1) * 4]);
};

describe('the near field\'s side of the scene', () => {
  it('takes the meshes about the eye whose material has a form, a large streamed one\'s in a list of one too, and draws them in their own look', () => {
    const wall = plane(), far = plane(), listed = plane([stone]), glow = plane(new THREE.ShaderMaterial());
    far.position.z = -40;
    listed.position.x = 4;
    glow.position.x = -4;
    listed.geometry.addGroup(0, Infinity, 0);
    const w = world(wall, far, listed, glow);
    w.draw();
    expect([wall, far, listed, glow].map(isCut)).toEqual([true, false, true, false]);
    expect(nearStats.meshes).toBe(2);
    expect(nearStats.patches).toBeGreaterThan(0);
    const drawn = field!.patches.children as THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial>[];
    const lit = field!.group.children as THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>[];
    expect(drawn.length).toBe(nearStats.draws);
    expect(lit.length).toBe(1); // (one material: its pixels are lit in one draw, however many its grids)
    for (const m of [...drawn, ...lit]) {
      for (const [name, u] of Object.entries(stone.uniforms)) expect(m.material.uniforms[name]).toBe(u); // (each shared, not copied: whatever eases them eases all)
      expect(m.material.defines).not.toHaveProperty('NEAR_CUT');
      expect(m.layers.mask).toBe(1); // (no shadow map's layer: the flat faces cast theirs)
    }
    for (const m of drawn) expect(m.material.defines).toHaveProperty('NEAR_RELIEF');
    for (const m of lit) expect(m.material.defines).toHaveProperty('NEAR_SHADE');
    expect(stone.defines).toHaveProperty('NEAR_CUT');
  });

  it('leaves to their flat faces what moves of itself, is placed by instance or stands on another layer', () => {
    const moving = plane(createWorldMaterial({ texture: 'stone', seed: 1, move: true }));
    const many = new THREE.InstancedMesh(new THREE.PlaneGeometry(4, 3), stone, 2);
    const caster = plane();
    caster.layers.set(3);
    const w = world(moving, many, caster);
    w.draw();
    expect(nearStats.patches).toBe(0);
    expect([moving, many, caster].map(isCut)).toEqual([false, false, false]);
  });

  it('is told of what stands still and has no form, never of what moves, sways or is a body, and leaves it as it is', () => {
    const says = (o: Partial<Parameters<typeof createWorldMaterial>[0]>): unknown => {
      const { nearRelief, nearHolds } = createWorldMaterial({ texture: 'cloth', seed: 1, ...o }).userData;
      return nearRelief ? 'drawn' : nearHolds ? 'holds' : 'neither';
    };
    expect([{ texture: 'stone' as const }, { emissive: 1 }, { panes: true }, { texture: 'stone' as const, finish: 'metal' as const }, { surface: 'glass' as const }].map(says)).toEqual(['drawn', 'holds', 'holds', 'holds', 'holds']);
    expect([{ emissive: 1, move: true }, { sway: true }, { character: 'player' as const }, { foliage: true }, { instanced: true }].map(says)).toEqual(['neither', 'neither', 'neither', 'neither', 'neither']);

    const pane = plane(createWorldMaterial({ texture: 'cloth', seed: 1, emissive: 1 })), wall = plane();
    wall.position.z = 0.02;
    const w = world(wall, pane);
    w.draw();
    expect([wall, pane].map(isCut)).toEqual([true, false]);
    expect([nearStats.known, nearStats.meshes]).toEqual([2, 1]);
    pane.position.x = 1; // (it moves: dropped, and told of again once it has stood)
    w.tick(0.01);
    expect([nearStats.known, nearStats.meshes, isCut(wall)]).toEqual([1, 1, true]);
    for (let i = 0; i < 12; i++) w.tick();
    expect(nearStats.known).toBe(2);
    expect([wall, pane].map(isCut)).toEqual([true, false]);
  });

  it('draws a mesh flat again at once when it moves, goes or is changed, and takes it again once it has stood still', () => {
    const wall = plane();
    const w = world(wall);
    w.draw();
    expect(isCut(wall)).toBe(true);
    wall.position.x = 0.5;
    w.tick(0.02);
    expect(isCut(wall)).toBe(false);
    expect(sunk(1)).toEqual([0]);
    for (let t = 0; t < D.settle + D.scan + 1; t += 0.05) w.tick(0.05);
    expect(isCut(wall)).toBe(true);
    w.scene.remove(wall);
    w.tick(0.02);
    expect(isCut(wall)).toBe(false);
  });

  it('keeps what is only hidden, drawn by none of its patches until it is shown again', () => {
    const wall = plane();
    const w = world(wall);
    w.draw();
    expect(sunk(1)).toEqual([1]);
    wall.visible = false;
    w.tick(0.02);
    expect([isCut(wall), ...sunk(1)]).toEqual([true, 0]);
    wall.visible = true;
    w.tick(0.02);
    expect([isCut(wall), ...sunk(1)]).toEqual([true, 1]);
  });

  it('draws nothing of a mesh that is hidden when its first picture comes, by none of its patches until it is shown', () => {
    const wall = plane(), slab = plane();
    slab.position.x = -4;
    for (const m of [wall, slab]) m.geometry.computeBoundingSphere(); // (so that both are noted by the first tick, however slow)
    const w = world(wall, slab);
    w.tick();
    slab.visible = false;
    const seen: number[] = [];
    for (let i = 0; i < 100 && seen.length < 10; i++) {
      w.tick();
      if (isCut(slab)) seen.push(sunk(2)[1]);
    }
    expect(seen).toEqual(new Array(10).fill(0));
    expect(sunk(1)).toEqual([1]);
    w.draw(); // (nor when all about the eye is displaced at once)
    expect(sunk(2)).toEqual([1, 0]);
    slab.visible = true;
    w.tick(0.02);
    expect(sunk(2)).toEqual([1, 1]);
  });

  it('cuts a geometry two meshes share for both of them or for neither', () => {
    const shared = new THREE.PlaneGeometry(4, 3);
    const a = plane(stone, shared), b = plane(stone, shared);
    b.position.x = 4;
    const w = world(a, b);
    w.draw();
    expect(isCut(a)).toBe(true);
    expect(sunk(2)).toEqual([1, 1]);
    b.position.x = 5; // one of them moves: both flat for as long as it does, and until both are ready again
    for (let i = 0; i < 30; i++, b.position.x += 0.01) {
      w.tick(0.05);
      expect(isCut(a)).toBe(false);
    }
    for (let i = 0; i < 40; i++) w.tick(0.05);
    expect(isCut(a)).toBe(true);
  });

  it('draws a mesh flat again when another with its geometry comes about the eye, until both are ready; one out of its reach is nothing to it', () => {
    const shared = new THREE.PlaneGeometry(4, 3);
    const a = plane(stone, shared), near = plane(stone, shared), far = plane(stone, shared);
    near.position.x = 4;
    far.position.z = -D.radius - 6; // (near enough to be read ahead of the eye, not to be cut)
    const w = world(a);
    w.draw();
    w.scene.add(far);
    w.tick(D.scan + 0.01);
    expect(isCut(a)).toBe(true);
    w.scene.add(near);
    w.tick(D.scan + 0.01);
    expect(isCut(a)).toBe(false);
    for (let i = 0; i < 40; i++) w.tick(0.05);
    expect(isCut(a)).toBe(true);
  });

  it('keeps one displaced as the eye goes about between it and another with its geometry, the other just past the reach or in it, still or moving', () => {
    const shared = new THREE.PlaneGeometry(1.2, 2.4);
    const near = plane(stone, shared), far = plane(stone, shared);
    far.position.z = 11.3; // (two doors of one look, as a room's two ends have them)
    const w = world(near, far);
    const cut = [1, 1.5, 2, 3, 4, 5, 5.5].map((z) => {
      w.camera.position.z = z;
      w.draw();
      return [z, isCut(near), nearStats.meshes];
    });
    expect(cut).toEqual(cut.map(([z]) => [z, true, 11.3 - (z as number) < D.radius ? 2 : 1]));
    w.camera.position.z = 2;
    w.draw();
    const depths: number[] = [];
    for (let z = 2; z > 0.6; z -= 0.1) { // (walked toward the near one, the far one left behind)
      w.camera.position.z = z;
      w.tick(0.05);
      depths.push(Math.max(...sunk(2)));
    }
    expect([nearStats.meshes, new Set(depths)]).toEqual([1, new Set([1])]);
    for (let i = 0; i < 12; i++) { // (the far one opens)
      far.rotation.y += 0.1;
      w.tick(0.05);
      expect([i, isCut(near)]).toEqual([i, true]);
    }
  });

  it('tells the shader how far apart the points of the patches it draws stand, coarser in a small picture', () => {
    setRelief(true);
    reliefFinish();
    const scene = new THREE.Scene().add(plane());
    const camera = new THREE.PerspectiveCamera(62, 16 / 9, 0.1, 200);
    camera.position.z = 3;
    scene.updateMatrixWorld(true);
    camera.updateMatrixWorld(true);
    let rows = D.picture;
    field = createNearField(scene, { threaded: false, rows: () => rows });
    const steps = [D.picture, D.picture / 2, D.picture * 3, D.picture / 4].map((n) => {
      rows = n;
      void field!.finish(camera.position, camera, (clock += 5));
      return nearUniforms.uNearStep.value.toArray();
    });
    const [face, ridge] = [D.spacing[1], D.ridge];
    expect(steps).toEqual([[face, ridge], [face * 2, ridge * 2], [face, ridge], [face * 4, ridge * 4]]);
  });

  it('cuts one of two that share a geometry where the other stands past what its shallow form is drawn to', () => {
    const wood = createWorldMaterial({ texture: 'wood', seed: 1 });
    const share = wood.uniforms.uNearReach.value as number;
    expect(share).toBeLessThan(0.7);
    const shared = new THREE.PlaneGeometry(4, 3);
    const a = plane(wood, shared), b = plane(wood, shared);
    b.position.z = 3 - D.radius * share - 0.1; // (from the eye at z 3: within the field's reach, past this material's)
    const w = world(a, b);
    w.draw();
    expect(isCut(a)).toBe(true);
  });

  it('does not wait for a worker that has nothing more to say, the relief switched off', async () => {
    vi.stubGlobal('Worker', class { onmessage = null; onerror = null; postMessage(): void {} terminate(): void {} });
    const w = world(plane());
    field!.dispose();
    field = createNearField(w.scene);
    const done = field.finish(w.camera.position, w.camera, (clock += 5));
    setRelief(false);
    w.tick();
    await done;
    expect(nearStats.on).toBe(false);
  }, 2000);

  it('grows a mesh that joins it to its depth, and goes at once with the relief', () => {
    const wall = plane();
    const w = world(wall);
    w.draw();
    const late = plane();
    late.position.set(-4, 0, 0);
    w.scene.add(late);
    const seen: number[] = [];
    for (let i = 0; i < 60 && sunk(2)[1] < 1; i++) {
      w.tick(0.05);
      if (isCut(late)) seen.push(sunk(2)[1]);
    }
    expect(seen.length).toBeGreaterThan(2);
    expect(seen).toEqual([...seen].sort((x, y) => x - y));
    expect(seen.at(-1)).toBe(1);
    setRelief(false);
    w.tick(0.02);
    expect([isCut(wall), isCut(late), nearStats.on, field!.group.children.length]).toEqual([false, false, false, 0]);
  });

  it('gives the GPU the patches the camera sees and no others, each frame anew; none while the scene is drawn for another eye', () => {
    const walls = [0, 1, 2, 3].map((i) => { // a room about the eye
      const m = plane();
      m.position.set([0, 2, 0, -2][i], 0, [1, 3, 5, 3][i]);
      m.rotation.y = (-i * Math.PI) / 2;
      return m;
    });
    const w = world(...walls);
    w.draw();
    const given = (): Set<number> => { // the blocks of the patches given to be drawn
      const out = new Set<number>();
      for (const m of field!.patches.children as THREE.Mesh<THREE.InstancedBufferGeometry>[]) {
        if (!m.visible) continue;
        const a = m.geometry.attributes.nearCell.array;
        for (let i = 0; i < m.geometry.instanceCount; i++) out.add(a[i * 2]);
      }
      return out;
    };
    const table = new Float32Array((nearUniforms.uNearData.value.image.data as unknown as Uint32Array).buffer);
    const all = nearStats.patches;
    for (const turn of [0, 5, 11, -8]) { // (turned less than it takes for the patches to be chosen again)
      w.camera.rotation.y = (turn * Math.PI) / 180;
      w.tick(0.01);
      const n = field!.see(w.camera), blocks = given();
      expect([n, nearStats.seen, nearStats.patches]).toEqual([blocks.size, blocks.size, all]);
      expect(n).toBeLessThan(all * 0.6);
      const clip = new THREE.Matrix4().multiplyMatrices(w.camera.projectionMatrix, w.camera.matrixWorldInverse);
      let whole = 0;
      for (const block of blocks) {
        const corners = [0, 1, 2, 3].map((k) => new THREE.Vector4(...table.subarray((block + 1 + 2 * k) * 4, (block + 1 + 2 * k) * 4 + 3), 1).applyMatrix4(clip));
        if (corners.every((c) => Math.abs(c.x) <= c.w && Math.abs(c.y) <= c.w)) whole++;
        expect(corners.some((c) => Math.abs(c.x) <= c.w * 1.6 + 0.5)).toBe(true); // (none far to one side)
      }
      expect(whole).toBeGreaterThan(20);
      const { x, y, z, w: h } = (field!.group.children[0] as THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>).material.uniforms.uNearRect.value as THREE.Vector4;
      expect([x, y, z, h]).toEqual([-1, -1, 1, 1]); // (a wall fills the picture)
    }
    const reach = nearUniforms.uNearRelief.value.w;
    expect(reach).toBeGreaterThan(0);
    field!.aside(true);
    expect([nearUniforms.uNearRelief.value.w, field!.group.visible]).toEqual([0, false]);
    field!.aside(false);
    expect([nearUniforms.uNearRelief.value.w, field!.group.visible]).toEqual([reach, true]);
    field!.hold(false);
    expect([field!.see(w.camera), given().size]).toEqual([0, 0]);
  });

  it('draws nothing of a mesh that is hidden, nor lights a pixel for it', () => {
    const wall = plane();
    const w = world(wall);
    w.draw();
    expect(field!.see(w.camera)).toBeGreaterThan(0);
    wall.visible = false;
    w.tick(0.02);
    expect(field!.see(w.camera)).toBe(0);
    expect(field!.group.children.map((m) => m.visible)).toEqual([false]);
  });

  it('chooses for a cone that holds the whole picture and all that is near the eye', () => {
    const { camera } = world(plane());
    const v = viewOf(camera)!;
    const corner = new THREE.Vector3(1, 1, 0.5).unproject(camera).sub(camera.position).normalize();
    expect(corner.angleTo(v.axis)).toBeLessThan(v.half - (D.view.margin - 1) * (Math.PI / 180));
    for (const [x, y, z] of [[1, 0, 0], [0, 1, 0], [0, 0, 1], [0.6, 0, 0.8]]) { // the points `near` metres from the eye, seen from the cone's apex
      const p = new THREE.Vector3(x, y, z).multiplyScalar(D.view.near).addScaledVector(v.axis, v.behind);
      expect(p.angleTo(v.axis)).toBeLessThanOrEqual(v.half + 1e-6);
    }
    expect(viewOf(new THREE.OrthographicCamera())).toBe(null);
  });
});

describe('what the near field draws with', () => {
  it('a grid for each shape: every cell of it once, two triangles turned the same way', () => {
    for (let s = 0; s < SHAPES; s++) {
      const [a, b] = shapeSides(s);
      const g = gridOf(s), at = g.attributes.position, index = g.index!.array;
      expect(at.count).toBe((a + 1) * (b + 1));
      expect(index.length).toBe(6 * a * b);
      const cells = new Set<number>();
      for (let t = 0; t < index.length; t += 3) {
        const [p, q, r] = [0, 1, 2].map((k) => [at.getX(index[t + k]), at.getY(index[t + k])]);
        expect((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])).toBe(1);
        cells.add(Math.min(p[0], q[0], r[0]) * 1000 + Math.min(p[1], q[1], r[1]));
      }
      expect(cells.size).toBe(a * b);
    }
  });

  it('arrays read as three reads them: whole numbers normalized, a draw range kept, and a laid sheet said to be one', () => {
    const g = new THREE.PlaneGeometry(1, 1, 2, 1);
    const n = g.attributes.normal;
    g.setAttribute('normal', new THREE.BufferAttribute(Int8Array.from(n.array, (x) => Math.round(x * 127)), 3, true));
    g.setDrawRange(6, 6);
    const src = sourceOf(new THREE.Mesh(g, stone), stone)!;
    expect(Array.from(src.normal).slice(0, 3)).toEqual([0, 0, 1]);
    expect(Array.from(src.index!)).toEqual(Array.from(g.index!.array).slice(6, 12));
    expect(src.deep).toBeCloseTo(SURFACE_RELIEF.kinds.stone!.deep, 6);
    expect(src.laid).toBe(false);
    expect(sourceOf(new THREE.Mesh(g, propMaterial('dressing')), propMaterial('dressing'))!.laid).toBe(true);
    expect(sourceOf(new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', g.attributes.position), stone), stone)).toBe(null);
  });

  it('a form no deeper than its faces stand out of what they are laid on', () => {
    const deep = (m: THREE.ShaderMaterial): number => (m.uniforms.uReliefSlot.value as Float32Array)[2];
    for (const m of ['trim', 'dressing'] as const) {
      expect(deep(propMaterial(m))).toBeGreaterThan(0);
      expect(deep(propMaterial(m))).toBeLessThan({ trim: 0.01, dressing: 0.025 }[m]); // (a casing's least, a course's over another: render/houseDetail.ts)
      expect(deep(propMaterial(m, true))).toBe(deep(propMaterial(m)));
    }
    expect(deep(propMaterial('stone'))).toBeCloseTo(SURFACE_RELIEF.kinds.stone!.deep, 6);
  });

  it('sawn wood that stands still and a tree\'s bark that the wind bends, each displaced; the wind\'s hold on the bark read with it', () => {
    const prop = (kind: Prop['kind'], w: number, d: number, h: number, x: number): Prop => ({ kind, x, y: 0, z: 0, w, d, h, yaw: 0.4, seed: 3 });
    const fence = prop('fence', 3, 0.12, 1.2, 0), tree = prop('tree', 0.4, 0.4, 8, 9), home = prop('house', 8, 7, 6, 24);
    const made = (kind: 'wood' | 'bark', ...props: Prop[]): THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>[] => {
      let meshes: THREE.Mesh[] = [];
      for (const _ of propJob(props, REGIONS[0], (m) => (meshes = m))) { /* finish the job */ }
      return (meshes as THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>[]).filter((m) => m.material.uniforms?.uMap?.value === createTexture(kind, 6));
    };
    const sways = (m: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>): boolean => 'SWAY' in m.material.defines;
    const [rails, trunk] = [made('wood', fence, tree), made('bark', fence, tree)];
    expect(rails.map(sways)).toEqual([false]);
    expect(rails[0].material.userData.nearRelief).toBeTruthy();
    expect(trunk.map(sways)).toEqual([true]);
    expect(trunk[0].material.userData.nearRelief).toBeTruthy();
    const { aSway, aWind } = trunk[0].geometry.attributes;
    expect(Math.max(...aSway.array)).toBeGreaterThan(0.05);
    const [still, bent] = [rails[0], trunk[0]].map((m) => sourceOf(m, m.material)!);
    expect([still.sway, still.wind]).toEqual([null, null]);
    expect(bent.sway).toEqual(aSway.array);
    expect(bent.wind).toEqual(aWind.array); // (its bytes, not the shares the shader has of them)
    const timber = made('wood', home);
    expect(timber.length).toBeGreaterThan(0);
    expect(timber.some(sways)).toBe(false);
    expect(timber.every((m) => m.material.userData.nearRelief)).toBe(true);
    expect(made('bark', home)).toEqual([]);
  });

  it('no leaf, blade or cloth in the wind, which are too thin to have a form', () => {
    for (const m of ['leaf', 'foliage', 'cloth'] as const) {
      const mat = propMaterial(m);
      expect('SWAY' in mat.defines).toBe(true);
      expect((mat.uniforms.uReliefSlot.value as Float32Array)[0]).toBe(-1);
      expect(mat.userData.nearRelief).toBeFalsy();
      expect(mat.userData.nearHolds).toBeFalsy(); // (nor does it hold back what stands before it: it is not where it stood)
    }
  });
});
