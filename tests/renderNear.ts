/**
 * WebGL fixture for nearReliefWebGL.test.ts (2026-12-21, docs/SURFACE_MAPS.md): the near field (render/displaceField.ts) in the world
 * shader itself. A wall's outer corner, two faces of one solid, longer than the field reaches and three metres high, grooved across like a
 * wall's bed joints; seen with the near field and without it.
 *  - `notched`: the corner looked at along one face from just before it, the other face turned away: its edge against the sky, straight
 *    without the field, cut back at each groove with it (the user's house corner, 2026-12-21).
 *  - `coarse`: how far that edge is cut back where the patches' points are said to stand as far apart as they ever do (far off in a small picture).
 *  - `holes`: the corner from five sides, the field's rim among them, and turned after it was cut: nothing seen through where the plain
 *    wall stands.
 *  - `turned`: the patches chosen looking one way and the eye turned past the cone they were chosen for: nothing seen through at its edge.
 *  - `walked`, `twoSided`: chosen from behind a face and walked round before it: one-sided it has no patches and is drawn flat, two-sided it has.
 *  - `warped`: a failing mind's warp at its worst, across the field's rim: nothing seen through, and the patches where the flat wall is.
 *  - `listed`, `mirrored`: a wall whose material sits in a list of one (render/streamCulling.ts), and one mirrored by its matrix: displaced too.
 *  - `behind`: a panel a centimetre and a half before a green pane of no form, and before a green wall of the panel's own but out of step with
 *    it, both smaller than the panel: its grooves are three times as deep, and none of the green is seen through them (render/displaceRoom.ts);
 *    before a green thing the field is not told of, it is.
 *  - `blown`: a trunk that sways, grooved like the wall, in a gale, in a gale with a blast's front on it and a mind failing, and blown into a
 *    picture it stands outside of: its patches where the wind has the flat trunk, notched like it.
 *  - `slivers` (2026-12-29): a stone's face far from the world's middle, cut through by triangles a hundredth of a millimetre wide and a metre and
 *    more long, as the stones' own meshes have them; in a failing mind's warp and, as bark, in a gale: nothing drawn past the flat face's outline.
 *  - `moved`: the wall moved after it was cut: drawn whole and flat at once, to the bit; and the relief switched off: the same.
 */
import * as THREE from 'three';
import { SURFACE_RELIEF } from '../src/data/surfaceRelief';
import { createNearField, nearStats, viewOf } from '../src/render/displaceField';
import { reliefFinish, reliefLayerFrom, setRelief, type ReliefSlot } from '../src/render/reliefAtlas';
import { deriveRelief } from '../src/render/reliefMaps';
import { TEXTURE_SIZE } from '../src/render/textures';
import { createWorldMaterial, worldUniforms as u } from '../src/render/worldMaterial';

const N = TEXTURE_SIZE;
const SIZE = 384;
const FOV = 40;
/** The grooves' depth (metres), ten texels of every 32 across a tile of a metre: four to a metre, 7.8 cm wide. */
export const DEEP = 0.04;
const LONG = 14;
const HIGH = 3;

function grooves(): ReliefSlot {
  const h = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) h[y * N + x] = y % 32 < 10 ? 0 : 1;
  const set = deriveRelief(h, N, { strength: 1, depth: 8, range: 1, cavity: 0, floor: 1, bevel: 1, scales: [1, 0, 0], invert: false, deep: DEEP });
  return reliefLayerFrom('test:grooves', set.data, set.scale, DEEP);
}

/** Face A on z = 0 (x from -LONG to 0, facing +z), face B on x = 0 (z from 0 to -LONG, facing +x): the solid lies at x < 0, z < 0. */
function corner(): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  const [L, H] = [LONG, HIGH];
  g.setAttribute('position', new THREE.Float32BufferAttribute([-L, 0, 0, 0, 0, 0, 0, H, 0, -L, H, 0, 0, 0, 0, 0, 0, -L, 0, H, -L, 0, H, 0], 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, L, 0, L, H, 0, H, L, 0, 2 * L, 0, 2 * L, H, L, H], 2)); // (a metre a uv, on round the corner)
  g.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]);
  return g;
}

export function renderNear() {
  THREE.ColorManagement.enabled = false;
  const renderer = new THREE.WebGLRenderer();
  renderer.setClearColor(0xff00ff, 1);
  const target = new THREE.WebGLRenderTarget(SIZE, SIZE);
  renderer.setRenderTarget(target);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.05, 100);
  for (const light of u.uLamps.value) light.setScalar(0);
  for (const w of u.uLampWindows.value) w.setScalar(0);
  u.uGlowColor.value.setScalar(0);
  u.uAmbient.value.setScalar(0.8);
  u.uFill.value.setScalar(0);
  u.uLightColor.value.setScalar(0);
  u.uLanternColor.value.setScalar(0);
  u.uFogNear.value = 200;
  u.uFogFar.value = 300;

  const pixels = new Uint8Array(N * N * 4).fill(128);
  const colour = new THREE.DataTexture(pixels, N, N);
  colour.magFilter = THREE.NearestFilter;
  colour.minFilter = THREE.NearestMipmapNearestFilter;
  colour.wrapS = colour.wrapT = THREE.RepeatWrapping;
  colour.generateMipmaps = true;
  colour.needsUpdate = true;
  const material = createWorldMaterial({ texture: 'stone', uvScale: [1, 1] });
  material.uniforms.uMap.value = colour;
  material.uniforms.uRelief.value.set(0, 0);
  const slots = new Float32Array([-1, 0, 0, 0, -1, 0, 0, 0, -1, 0, 0, 0, -1, 0, 0, 0, -1, 0, 0, 0]);
  slots.set(grooves(), 0);
  material.uniforms.uReliefSlot.value = slots;
  material.uniforms.uNearReach.value = 1;
  const wall = new THREE.Mesh(corner(), material);
  scene.add(wall);
  const field = createNearField(scene, { threaded: false });
  let clock = 100;

  const look = (eye: [number, number, number], at: [number, number, number]): void => {
    camera.position.set(...eye);
    camera.up.set(0, 1, 0);
    camera.lookAt(...at);
    camera.updateMatrixWorld();
    u.uCamPos.value.copy(camera.position);
  };
  const frame = (near: boolean): Uint8Array => {
    reliefFinish();
    scene.updateMatrixWorld();
    clock += 5;
    if (near) void field.finish(camera.position, camera, clock); // (no worker: done as it returns)
    else field.clear();
    return grab();
  };
  /** The scene as the game's pipeline draws it: the patches first, then the world, which lights them. */
  const draw = (): void => {
    camera.updateMatrixWorld();
    field.draw(renderer, camera, SIZE, SIZE);
    renderer.render(scene, camera);
  };
  const grab = (): Uint8Array => {
    draw();
    const data = new Uint8Array(SIZE * SIZE * 4);
    renderer.readRenderTargetPixels(target, 0, 0, SIZE, SIZE, data);
    return data;
  };
  const sky = (d: Uint8Array, i: number): boolean => d[i * 4] > 250 && d[i * 4 + 1] < 5 && d[i * 4 + 2] > 250;
  const differ = (a: Uint8Array, b: Uint8Array): number => {
    let n = 0;
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) n++;
    return n;
  };

  setRelief(true);
  u.uSnap.value = 1; // (the game's: data/tuning.ts snapPixels)
  u.uRes.value.set(SIZE, SIZE);

  // the corner looked at along face A from just before it, as one walking beside a wall sees its end: face B turned away (screen right is
  // +z, so the sky lies right of the corner)
  look([-2.5, 1.5, 0.3], [0, 1.5, 0]);
  const plain = frame(false);
  const cut = frame(true);
  const stats = { ...nearStats };
  const edge = (d: Uint8Array, row: number): number => {
    for (let x = SIZE - 1; x >= 0; x--) if (!sky(d, row * SIZE + x)) return x;
    return -1;
  };
  const rows: { row: number; plain: number; cut: number }[] = [];
  const project = (y: number): number => (new THREE.Vector3(0, y, 0).project(camera).y * 0.5 + 0.5) * SIZE;
  const [low, high] = [Math.max(Math.ceil(project(0.1)), 2), Math.min(Math.floor(project(HIGH - 0.1)), SIZE - 3)];
  for (let row = low; row <= high; row++) rows.push({ row, plain: edge(plain, row), cut: edge(cut, row) });
  const focal = SIZE / 2 / Math.tan((FOV / 2) * (Math.PI / 180));
  // the same patches told that their points stand as far apart as they ever do (12 cm, over a groove and a half): the form read by that much coarser, its grooves smoothed out
  const step = u.uNearStep.value.clone();
  u.uNearStep.value.multiplyScalar(40);
  const smooth = grab();
  u.uNearStep.value.copy(step);
  const coarse = rows.map((x) => x.plain - edge(smooth, x.row));
  const notched = { rows, expected: (DEEP * focal) / Math.hypot(2.5, 0.3), stats };

  // nothing seen through: from outside the corner, along each face (across the field's rim), from above and from close by
  const views: [string, [number, number, number], [number, number, number]][] = [
    ['outside', [2.2, 1.4, 2.2], [0, 1.4, 0]],
    ['along A', [0.6, 1.2, 1.2], [-6, 1.0, 0]],
    ['along B', [1.2, 1.6, 0.4], [0, 1.2, -6]],
    ['above', [1.5, 2.9, 1.0], [-1, 0.5, -1]],
    ['close', [0.9, 1.3, 0.7], [-0.4, 1.2, -0.3]],
  ];
  /** A pixel of the plain wall that shows the sky with the field, further from the plain wall's own outline than the grooves can draw it back. */
  const through = (off: Uint8Array, on: Uint8Array, reach: number) => {
    const open = new Uint8Array(SIZE * SIZE);
    for (let i = 0; i < SIZE * SIZE; i++) open[i] = sky(off, i) ? 1 : 0;
    let [seen, wall, lost] = [0, 0, 0];
    for (let y = 0; y < SIZE; y++) {
      for (let x = 0; x < SIZE; x++) {
        const i = y * SIZE + x;
        if (open[i]) continue;
        wall++;
        if (!sky(on, i)) continue;
        lost++;
        let rim = false;
        for (let dy = -reach; dy <= reach && !rim; dy++) {
          for (let dx = -reach; dx <= reach; dx++) {
            const [px, py] = [x + dx, y + dy];
            if (px < 0 || py < 0 || px >= SIZE || py >= SIZE || open[py * SIZE + px]) {
              rim = true;
              break;
            }
          }
        }
        if (!rim) seen++;
      }
    }
    return { wall, lost, seen };
  };
  const reachAt = (eye: [number, number, number]): number => Math.ceil((DEEP * focal) / Math.max(Math.hypot(eye[0], eye[2]) - 0.3, 0.3)) + 2;
  const holes = views.map(([name, eye, at]) => {
    look(eye, at);
    const off = frame(false);
    const on = frame(true);
    return { name, ...through(off, on, reachAt(eye)), patches: nearStats.patches, triangles: nearStats.triangles, reach: nearStats.reach };
  });
  // cut looking one way, then turned before it is cut again: where the view now looks past the cone it was cut for, the plain wall, and
  // nothing seen through at the cone's edge
  const turnedEye: [number, number, number] = [1.6, 1.4, 1.2];
  look(turnedEye, [-2, 1.2, 1.0]);
  frame(true);
  const cone = (viewOf(camera)!.half * 180) / Math.PI;
  const turnedViews = [[-0.2, 1.2, -3], [0.5, 1.0, -4], [-1, 0.5, -2.5]].map((at) => {
    look(turnedEye, at as [number, number, number]);
    const on = grab();
    field.clear();
    const off = grab();
    look(turnedEye, [-2, 1.2, 1.0]);
    frame(true);
    return through(off, on, reachAt(turnedEye));
  });
  // cut from behind face A (further than `back` behind its plane), then walked round before it, the field not cut again, as through a doorway
  // onto a room's far side: one-sided, its patches were left out, so its flat face is drawn; two-sided, they were not, and it stays cut away
  const walk = () => {
    look([0.5, 1.4, -2], [-1, 1.4, 3]); // (before face B, so that the mesh is cut, and two metres behind A)
    frame(true);
    const patches = nearStats.patches;
    look([-1.5, 1.4, 1.2], [-1.2, 1.2, -3]);
    const on = grab();
    field.draw(renderer, camera, SIZE, SIZE);
    field.group.visible = false;
    renderer.render(scene, camera);
    const without = new Uint8Array(SIZE * SIZE * 4);
    renderer.readRenderTargetPixels(target, 0, 0, SIZE, SIZE, without);
    field.group.visible = true;
    field.clear();
    const off = grab();
    const reach = reachAt([-1.5, 1.4, 1.2]);
    return { patches, ...through(off, on, reach), underneath: through(off, without, reach).seen };
  };
  const walked = walk();
  const twoFaced = createWorldMaterial({ texture: 'stone', uvScale: [1, 1] });
  twoFaced.side = THREE.DoubleSide;
  twoFaced.uniforms.uMap.value = colour;
  twoFaced.uniforms.uRelief.value.set(0, 0);
  twoFaced.uniforms.uReliefSlot.value = slots;
  twoFaced.uniforms.uNearReach.value = 1;
  wall.material = twoFaced;
  const twoSided = walk();
  wall.material = material;
  // and all about the eye (no cone: a camera with no field of view) the field takes far more
  look([-2.5, 1.5, 0.3], [0, 1.5, 0]);
  frame(true);
  const coned = nearStats.triangles;
  const ortho = new THREE.OrthographicCamera(-2, 2, 2, -2, 0.05, 100);
  ortho.position.copy(camera.position);
  ortho.quaternion.copy(camera.quaternion);
  ortho.updateMatrixWorld();
  void field.finish(ortho.position, ortho, (clock += 5));
  const all = nearStats.triangles;
  const turned = { cone, views: turnedViews, coned, all };

  // a failing mind's warp at its worst (none within seven metres, whole at 32), the wall looked along across the field's rim
  const flatWarp: number[] = [];
  const warped = [2, 5, 9].map((time) => {
    u.uTime.value = time;
    u.uDisplace.value = 1;
    look([0.6, 1.4, 1.6], [-9, 1.2, 0]);
    const off = frame(false);
    const on = frame(true);
    u.uDisplace.value = 0;
    flatWarp.push(differ(off, frame(false)) / 4);
    return through(off, on, reachAt([0.6, 1.4, 1.6]) + 2);
  });
  u.uTime.value = 0;

  // the same corner with its material in a list of one, as the streamed meshes of the open world are, and mirrored by its matrix
  const notches = (): number => {
    const [off, on] = [frame(false), frame(true)];
    let n = 0;
    for (let row = low; row <= high; row++) if (edge(off, row) - edge(on, row) >= notched.expected * 0.5) n++;
    return n / (high - low + 1);
  };
  look([-2.5, 1.5, 0.3], [0, 1.5, 0]);
  (wall as THREE.Mesh<THREE.BufferGeometry, THREE.Material | THREE.Material[]>).material = [material];
  wall.geometry.addGroup(0, Infinity, 0);
  const listed = { patches: 0, notches: notches(), of: 0 };
  listed.patches = nearStats.patches;
  wall.geometry.clearGroups();
  wall.material = material;
  listed.of = notches();
  wall.scale.set(1, 1, -1); // (its two faces turned about: the solid now lies at x < 0, z > 0, and is looked along from the other side)
  look([-2.5, 1.5, -0.3], [0, 1.5, 0]);
  const edgeLeft = (d: Uint8Array, row: number): number => {
    for (let x = 0; x < SIZE; x++) if (!sky(d, row * SIZE + x)) return x;
    return SIZE;
  };
  const mirroredOff = frame(false), mirroredOn = frame(true);
  let mirroredRows = 0;
  for (let row = low; row <= high; row++) if (edgeLeft(mirroredOn, row) - edgeLeft(mirroredOff, row) >= notched.expected * 0.5) mirroredRows++;
  const mirrored = { patches: nearStats.patches, notches: mirroredRows / (high - low + 1) };
  wall.scale.set(1, 1, 1);

  // a panel right before something green
  wall.visible = false;
  const sheet = (size: number, z: number, m: THREE.Material, shift = 0): THREE.Mesh => {
    const g = new THREE.PlaneGeometry(size, size);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * size, uv.getY(i) * size + shift);
    g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: uv.count }, () => [0, 1, 0]).flat(), 3));
    const mesh = new THREE.Mesh(g, m);
    mesh.position.z = z;
    return mesh;
  };
  const green = createWorldMaterial({ texture: 'stone', uvScale: [1, 1], vertexColors: true });
  Object.assign(green.uniforms, { uMap: material.uniforms.uMap, uRelief: material.uniforms.uRelief, uReliefSlot: material.uniforms.uReliefSlot, uNearReach: material.uniforms.uNearReach });
  const panel = sheet(2, 0, material);
  const backs = [new THREE.MeshBasicMaterial({ color: 0x00ff00 }), createWorldMaterial({ texture: 'cloth', vertexColors: true, emissive: 1 }), green].map((m) => sheet(1.6, -0.015, m, 0.25));
  const greens = (d: Uint8Array): number => {
    let n = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i + 1] > 40 && d[i + 1] > 2 * d[i] && d[i + 1] > 2 * d[i + 2]) n++;
    return n;
  };
  const behind = backs.map((back) => {
    scene.add(panel, back);
    look([0.5, 0.35, 1.3], [0, 0, 0]);
    const off = frame(false);
    const on = frame(true);
    const { meshes, patches } = nearStats;
    scene.remove(panel);
    const shown = greens(frame(false));
    scene.remove(back);
    return { meshes, patches, shown, flat: greens(off), seen: greens(on) };
  });
  wall.visible = true;

  // a trunk that sways: half a metre broad, three high in steps of half a metre, its crown leaning 0.3 m at a gust's height, a bough's own sway up its left side
  wall.visible = false;
  const bark = createWorldMaterial({ texture: 'bark', sway: true });
  Object.assign(bark.uniforms, { uMap: material.uniforms.uMap, uRelief: material.uniforms.uRelief, uReliefSlot: material.uniforms.uReliefSlot, uNearReach: material.uniforms.uNearReach });
  const stem = new THREE.BoxGeometry(0.5, HIGH, 0.5, 1, 6, 1).translate(0, HIGH / 2, 0);
  {
    const at = stem.attributes.position, n = stem.attributes.normal;
    for (let i = 0; i < at.count; i++) stem.attributes.uv.setXY(i, Math.abs(n.getX(i)) > 0.5 ? at.getZ(i) : at.getX(i), Math.abs(n.getY(i)) > 0.5 ? at.getZ(i) : at.getY(i));
    const high = (i: number): number => at.getY(i) / HIGH;
    stem.setAttribute('aSway', new THREE.Float32BufferAttribute(Array.from({ length: at.count }, (_, i) => 0.3 * high(i) ** 2), 1));
    stem.setAttribute('aWind', new THREE.BufferAttribute(Uint8Array.from({ length: at.count * 4 }, (_, k) => [90, at.getX(k >> 2) < 0 ? 40 * high(k >> 2) : 0, 0, 170][k % 4]), 4, true));
  }
  const trunk = new THREE.Mesh(stem, bark);
  scene.add(trunk);
  const outline = (d: Uint8Array): [number, number][] => Array.from({ length: SIZE }, (_, row) => [edgeLeft(d, row), edge(d, row)] as [number, number]);
  const blown = ([
    ['a gale', [0.4, 1.5, 4.2], [0, 1.5, 0], 0, 0],
    ['a blast, a failing mind', [0.4, 1.5, 4.2], [0, 1.5, 0], 1, 1],
    ['into the picture', [1.6, 2.4, 3], [1.6, 2.4, 0], 0, 0], // (its left side 0.26 m past the trunk where that stands)
  ] as [string, [number, number, number], [number, number, number], number, number][]).map(([name, eye, at, blast, warp]) => {
    look(eye, at);
    u.uTime.value = 5;
    u.uWind.value = 0;
    const rest = outline(frame(false));
    u.uWind.value = 3;
    u.uWindDir.value.set(1, 0);
    u.uBlastCount.value = blast;
    u.uBlasts.value[0].set(-3, 0, 5 - 3 / 16, 1); // (its front on the trunk: data/groundSkin.ts BLAST.speed)
    u.uDisplace.value = warp;
    const off = outline(frame(false));
    const { patches } = (frame(true), nearStats);
    const on = outline(grab());
    u.uDisplace.value = u.uBlastCount.value = u.uWind.value = u.uTime.value = 0;
    const rows = off.map(([l, r], row) => ({ l, r, row })).filter((x) => x.r >= 0).slice(2, -2); // (not its very tip, a corner a pixel or two wide)
    return {
      name, patches, rows: rows.length,
      blown: Math.max(...rows.map(({ r, row }) => Math.abs(r - rest[row][1]))), // pixels the wind has it over from where it stands
      apart: Math.max(...rows.map(({ l, r, row }) => Math.max(l - on[row][0], on[row][1] - r))), // past the flat trunk's outline
      back: Math.max(...rows.map(({ l, r, row }) => Math.max(on[row][1] < 0 ? 0 : on[row][0] - l, r - on[row][1]))), // and in from it (a row with none of it: just out of the picture)
      deep: (DEEP * focal) / (eye[2] - 0.25),
      notched: rows.filter(({ r, row }) => r - on[row][1] >= (0.5 * DEEP * focal) / eye[2]).length / rows.length,
    };
  });
  scene.remove(trunk);
  wall.visible = true;

  // a face of twelve strips, each cut over its diagonal, where a third point lies on that line but for what 32 bits round off: a sliver between
  // two sound triangles. It stands where the Sentinel altar does, turned and tilted, nine metres from the eye: there the warp has begun
  wall.visible = false;
  const slivered = new THREE.BufferGeometry();
  {
    const at: number[] = [], uv: number[] = [];
    const strips = 12, wide = 3 / strips;
    for (let i = 0; i < strips; i++) {
      const [x0, x1, s] = [i * wide, (i + 1) * wide, 0.2 + 0.05 * i];
      const [a, b, c, d, e] = [[x0, 0], [x0 + wide * s + 4e-5, HIGH * s], [x1, HIGH], [x0, HIGH], [x1, 0]];
      for (const [x, y] of [a, b, c, a, c, d, a, e, b, b, e, c]) {
        at.push(x - 1.5, y, 0);
        uv.push(x, y);
      }
    }
    slivered.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
    slivered.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    slivered.setAttribute('normal', new THREE.Float32BufferAttribute(at.map((_, i) => (i % 3 === 2 ? 1 : 0)), 3));
    slivered.setAttribute('aSway', new THREE.Float32BufferAttribute(uv.filter((_, i) => i % 2 === 1).map((y) => 0.3 * (y / HIGH) ** 2), 1));
    slivered.setAttribute('aWind', new THREE.BufferAttribute(Uint8Array.from({ length: (at.length / 3) * 4 }, (_, k) => [90, 0, 0, 170][k % 4]), 4, true));
    slivered.rotateX(-0.13).rotateY(0.7).translate(-237.4, 13.9, 555.2);
  }
  const widths = Array.from({ length: 12 }, (_, i) => { // millimetres: each a triangle still, once its corners are rounded off (one that is none leaves a gap in the mesh itself)
    const [a, b, c] = [0, 1, 2].map((k) => new THREE.Vector3().fromBufferAttribute(slivered.attributes.position, i * 12 + k));
    return (1000 * b.sub(a).cross(c.clone().sub(a)).length()) / c.distanceTo(a);
  });
  const slivers = ([['a failing mind', material, 1, 0], ['a gale', bark, 0, 3]] as [string, THREE.ShaderMaterial, number, number][]).map(([name, of, warp, wind]) => {
    const stone = new THREE.Mesh(slivered, of);
    scene.add(stone);
    let [stray, seen, patches] = [0, 0, Infinity];
    for (const time of [2, 5, 9]) {
      u.uTime.value = time;
      u.uDisplace.value = warp;
      u.uWind.value = wind;
      look([-237.4 + 8.6 * Math.sin(0.5), 15.6, 555.2 + 8.6 * Math.cos(0.5)], [-237.4, 15.5, 555.2]);
      const off = frame(false), on = frame(true);
      patches = Math.min(patches, nearStats.patches);
      seen += through(off, on, 4).seen;
      stray += through(on, off, 2).seen; // (drawn where the flat face is not, more than a pixel past its outline)
    }
    u.uDisplace.value = u.uWind.value = u.uTime.value = 0;
    scene.remove(stone);
    return { name, patches, stray, seen };
  });
  wall.visible = true;

  // moved after it was cut: whole and flat at once (its patches dropped by their owner's texel, its faces no longer cut)
  look([-2.5, 1.5, 0.3], [0, 1.5, 0]);
  const flatHere = frame(false);
  const cutHere = frame(true);
  // for another eye (the sea's mirror, a hall's: render/pipeline.ts) every face is flat and whole, and the picture after it as before
  const picture = new Uint8Array(SIZE * SIZE * 4);
  field.aside(true);
  renderer.render(scene, camera);
  renderer.readRenderTargetPixels(target, 0, 0, SIZE, SIZE, picture);
  field.aside(false);
  const aside = { vsFlat: differ(picture, flatHere) / 4, after: differ(grab(), cutHere) / 4 };
  wall.position.set(0.3, 0, 0.2);
  wall.updateMatrixWorld();
  field.tick(camera.position, camera, clock + 0.1);
  const after = grab();
  const flatMoved = frame(false);
  wall.position.set(0, 0, 0);
  wall.updateMatrixWorld();
  // and with the relief switched off, gone at the next frame: as a wall never cut, relief off
  frame(true);
  setRelief(false);
  field.tick(camera.position, camera, clock + 0.2);
  const offAfter = grab();
  field.clear();
  const offPlain = grab();
  const moved = { cut: differ(cutHere, flatHere) / 4, movedVsFlat: differ(after, flatMoved) / 4, offVsPlain: differ(offAfter, offPlain) / 4 };
  u.uSnap.value = 0;
  // the textures each program reads: a graphics card need give a fragment shader no more than sixteen, and Apple's give no more
  const gl = renderer.getContext() as WebGL2RenderingContext;
  const samplers = new Set<number>([gl.SAMPLER_2D, gl.SAMPLER_2D_SHADOW, gl.SAMPLER_2D_ARRAY, gl.UNSIGNED_INT_SAMPLER_2D]);
  const textures = renderer.info.programs!.map((p) => {
    const program = (p as unknown as { program: WebGLProgram }).program;
    let count = 0;
    for (let i = 0; i < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); i++) {
      const { type, size } = gl.getActiveUniform(program, i)!;
      if (samplers.has(type)) count += size;
    }
    return { name: p.name, count };
  });
  return { aside, textures, notched, coarse, holes, turned, walked, twoSided, warped, flatWarp, listed, mirrored, behind, blown, slivers, widths, moved, radius: SURFACE_RELIEF.displace.radius };
}
