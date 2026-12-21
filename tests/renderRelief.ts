/**
 * WebGL fixture for surfaceReliefWebGL.test.ts (2026-12-20, docs/SURFACE_MAPS.md): the world shader itself, in one context, with the surface
 * relief on and off. A grid of studs, four by four a tile, each with a mark at its crown, shows which way the relief faces a light on a floor,
 * a wall and the ground's turned copies; a cobbled floor shows what the relief does to each light's mean.
 */
import * as THREE from 'three';
import { reliefFinish, reliefLayerFrom, reliefSlot, setRelief } from '../src/render/reliefAtlas';
import { deriveRelief, reliefSet } from '../src/render/reliefMaps';
import { generateTexture, TEXTURE_SIZE } from '../src/render/textures';
import { createWorldMaterial, worldUniforms as u } from '../src/render/worldMaterial';

const N = TEXTURE_SIZE;
const SIZE = 384;

/**
 * Studs four by four a tile (or, `pits`, hollows): their form's set, and a grey colour with a blue mark at each crown (or each hollow's floor).
 * `deep`: the parallax's depth (metres) the layer is given (2026-12-21).
 */
function studs(pits = false, deep = 0): { colour: THREE.DataTexture; layer: readonly [number, number, number] } {
  const h = new Float32Array(N * N);
  const pixels = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const [fx, fy] = [((x + 0.5) / N) * 4, ((y + 0.5) / N) * 4];
      const r = Math.hypot(fx - Math.floor(fx) - 0.5, fy - Math.floor(fy) - 0.5) / 4; // tile units
      const dome = r < 0.09 ? Math.sqrt(1 - (r / 0.09) ** 2) : 0;
      h[y * N + x] = pits ? 1 - dome : dome;
      const mark = r < 0.03;
      pixels.set(mark ? [50, 50, 230, 255] : [128, 128, 128, 255], (y * N + x) * 4);
    }
  }
  const set = deriveRelief(h, N, { strength: 1, depth: 8, range: 1, cavity: 0, floor: 1, bevel: 1, scales: [1, 0, 0], invert: false, deep });
  const colour = new THREE.DataTexture(pixels, N, N);
  colour.magFilter = THREE.NearestFilter;
  colour.minFilter = THREE.NearestMipmapNearestFilter;
  colour.wrapS = colour.wrapT = THREE.RepeatWrapping;
  colour.generateMipmaps = true;
  colour.needsUpdate = true;
  return { colour, layer: reliefLayerFrom(`test:${pits ? 'pits' : 'studs'}:${deep}`, set.data, set.scale, deep) };
}

export function renderRelief() {
  THREE.ColorManagement.enabled = false;
  const renderer = new THREE.WebGLRenderer();
  const target = new THREE.WebGLRenderTarget(SIZE, SIZE);
  renderer.setRenderTarget(target);
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-3, 3, 3, -3, 0.1, 10);
  const plane = new THREE.PlaneGeometry(6, 6);
  const mesh = new THREE.Mesh(plane);
  scene.add(mesh);
  for (const light of u.uLamps.value) light.setScalar(0);
  for (const w of u.uLampWindows.value) w.setScalar(0);
  u.uLampColors.value[0].set(0.9, 0.7, 0.45);
  u.uGlowColor.value.setScalar(0);

  const pixels = (): Uint8Array => {
    reliefFinish(); // what the frames would make over the next few, made now
    renderer.render(scene, camera);
    const data = new Uint8Array(SIZE * SIZE * 4);
    renderer.readRenderTargetPixels(target, 0, 0, SIZE, SIZE, data);
    return data;
  };
  const luma = (d: Uint8Array, i: number): number => d[i * 4] * 0.25 + d[i * 4 + 1] * 0.5 + d[i * 4 + 2] * 0.25;
  const lights = (o: { ambient?: number; moon?: number; lantern?: number; lamp?: number }): void => {
    u.uAmbient.value.setScalar(o.ambient ?? 0);
    u.uFill.value.setScalar(0);
    u.uLightColor.value.setScalar(o.moon ?? 0);
    u.uLanternColor.value.setScalar(o.lantern ?? 0);
    u.uLamps.value[0].w = o.lamp ? 9 : 0;
  };
  /** The floor (y up) or the wall (z toward the eye) about `at`, the eye 3 m out, the lantern and the lamp low on its +x side. */
  const place = (floor: boolean, at: THREE.Vector3): void => {
    mesh.position.copy(at);
    mesh.rotation.set(floor ? -Math.PI / 2 : 0, 0, 0);
    camera.position.copy(at).add(floor ? new THREE.Vector3(0, 3, 0) : new THREE.Vector3(0, 0, 3));
    camera.up.set(0, floor ? 0 : 1, floor ? -1 : 0);
    camera.lookAt(at);
    camera.updateMatrixWorld();
    u.uCamPos.value.copy(camera.position);
    const side = floor ? new THREE.Vector3(3.6, 0.5, 0) : new THREE.Vector3(3.6, 0, 0.5);
    u.uLanternPos.value.copy(at).add(side);
    u.uLamps.value[0].set(at.x + side.x, at.y + side.y, at.z + side.z, u.uLamps.value[0].w);
  };

  const { colour, layer } = studs();
  const studMaterial = (bomb: boolean): THREE.ShaderMaterial => {
    const m = createWorldMaterial({ texture: 'stone', bomb, uvScale: [6, 6] }); // three tiles across the six metres: a texel to a pixel
    m.uniforms.uMap.value = colour;
    m.uniforms.uRelief.value.set(0, 0);
    m.uniforms.uGlossVariation.value.fill(0);
    m.uniforms.uGloss.value.set(0, 1, 0);
    return m;
  };
  const withSlot = (m: THREE.ShaderMaterial, slot: readonly [number, number, number] | null): THREE.ShaderMaterial => {
    const s = new Float32Array([-1, 0, 0, 0, -1, 0, 0, 0, -1, 0, 0, 0, -1, 0, 0, 0, -1, 0, 0, 0]);
    if (slot) s.set(slot, 0);
    m.uniforms.uReliefSlot.value = s;
    return m;
  };

  /** The crowns' marks, each as the middle of its own blot of blue pixels; a blot cut by a turned copy's blend or the frame's edge is left out. */
  const crowns = (marks: Uint8Array, least = 30, most = 70): number[] => {
    const blue = (i: number): boolean => marks[i * 4 + 2] > marks[i * 4] * 2 && marks[i * 4 + 2] > 90;
    const seen = new Uint8Array(SIZE * SIZE);
    const found: number[] = [];
    for (let start = 0; start < SIZE * SIZE; start++) {
      if (seen[start] || !blue(start)) continue;
      const stack = [start];
      seen[start] = 1;
      let [n, sx, sy, edge] = [0, 0, 0, false];
      while (stack.length) {
        const i = stack.pop()!;
        const [x, y] = [i % SIZE, Math.floor(i / SIZE)];
        n++;
        sx += x;
        sy += y;
        if (x < 14 || y < 14 || x >= SIZE - 14 || y >= SIZE - 14) edge = true;
        for (const j of [x > 0 ? i - 1 : -1, x < SIZE - 1 ? i + 1 : -1, i - SIZE, i + SIZE]) {
          if (j < 0 || j >= SIZE * SIZE || seen[j] || !blue(j)) continue;
          seen[j] = 1;
          stack.push(j);
        }
      }
      if (!edge && n >= least && n <= most) found.push(Math.round(sy / n) * SIZE + Math.round(sx / n));
    }
    return found;
  };

  /** Of each stud whose crown is found, whether the relief lit its +x side more than its -x side (against the same stud drawn flat). */
  const facing = (floor: boolean, bomb: boolean, at: THREE.Vector3) => {
    place(floor, at);
    const bumped = withSlot(studMaterial(bomb), layer);
    const flat = withSlot(studMaterial(bomb), null);
    lights({ ambient: 0.8 });
    mesh.material = flat;
    const found = crowns(pixels());
    lights({ lantern: 1.6 });
    mesh.material = bumped;
    const lit = pixels();
    mesh.material = flat;
    const plain = pixels();
    let [right, wrong] = [0, 0];
    for (const i of found) {
      let side = 0;
      for (let d = 5; d <= 9; d++) for (const j of [i + d, i - d]) side += (luma(lit, j) - luma(plain, j)) * (j > i ? 1 : -1);
      if (side > 0) right++;
      else if (side < 0) wrong++;
    }
    return { studs: found.length, right, wrong };
  };

  /**
   * 2026-12-21, the parallax: hollows looked at aslant from +z, 45 degrees down. Each hollow's floor is seen where the eye's ray meets it, so its
   * mark moves on the screen toward the eye by the depth (the slant is 1 to 1): the marks' shift in pixels, along the screen's way toward the eye.
   */
  const aslant = () => {
    const pits = studs(true, 0.1);
    const pitMaterial = (deep: boolean): THREE.ShaderMaterial => {
      const m = withSlot(studMaterial(false), deep ? pits.layer : [pits.layer[0], pits.layer[1], 0]);
      m.uniforms.uMap.value = pits.colour;
      return m;
    };
    const at = new THREE.Vector3(0, 0, 0);
    mesh.position.copy(at);
    mesh.rotation.set(-Math.PI / 2, 0, 0);
    mesh.scale.set(1, 2, 1); // (long enough down the screen to fill it, looked at aslant)
    camera.position.set(0, 6, 6);
    camera.up.set(0, 1, 0);
    camera.lookAt(at);
    camera.updateMatrixWorld();
    u.uCamPos.value.copy(camera.position);
    lights({ ambient: 0.8 });
    mesh.material = pitMaterial(false);
    const flat = crowns(pixels(), 20, 120);
    mesh.material = pitMaterial(true);
    const deep = crowns(pixels(), 20, 120);
    mesh.scale.set(1, 1, 1);
    // the way toward the eye on the screen: a step along +z, projected
    const [a, b] = [new THREE.Vector3(0, 0, 0).project(camera), new THREE.Vector3(0, 0, 0.1).project(camera)];
    const way = new THREE.Vector2((b.x - a.x) * SIZE / 2, (b.y - a.y) * SIZE / 2);
    const expected = way.length(); // 0.1 m of depth at a slant of 1 to 1: 0.1 m along the face
    way.normalize();
    const shifts: number[] = [];
    for (const i of deep) {
      const [x, y] = [i % SIZE, Math.floor(i / SIZE)];
      let best = Infinity;
      let shift = 0;
      for (const j of flat) {
        const [dx, dy] = [x - (j % SIZE), y - Math.floor(j / SIZE)];
        if (dx * dx + dy * dy < best) [best, shift] = [dx * dx + dy * dy, dx * way.x + dy * way.y]; // (y: rows read from the bottom, as the screen's)
      }
      if (best < 16 * 16) shifts.push(shift);
    }
    return { marks: deep.length, matched: shifts.length, expected, shifts };
  };

  /**
   * 2026-12-21, the shadow: studs looked at square on from high above, the moon 35 degrees up on their +x side. With the parallax, the flat floor
   * just past each stud's -x rim lies in the stud's shadow (out to about 3 cm of it, at this height and depth), darker than the same studs' slopes
   * alone leave it; the floor just past its +x rim, toward the moon, is not (the next stud's shadow begins some 9 cm further on). Only the studs
   * within a metre of the eye's foot are read, where the eye looks within 7 degrees of square on and its own parallax moves the floor by a pixel at most.
   */
  const shadowed = () => {
    const deep = studs(false, 0.08);
    const studAt = (withDeep: boolean | null): THREE.ShaderMaterial =>
      withSlot(studMaterial(false), withDeep === null ? null : withDeep ? deep.layer : [deep.layer[0], deep.layer[1], 0]);
    place(true, new THREE.Vector3(0, 0, 0));
    camera.position.set(0, 9, 0);
    camera.updateMatrixWorld();
    u.uCamPos.value.copy(camera.position);
    lights({ ambient: 0.8 });
    mesh.material = studAt(null);
    const found = crowns(pixels()).filter((i) => Math.hypot((i % SIZE) - SIZE / 2, Math.floor(i / SIZE) - SIZE / 2) < 64);
    const sun = u.uLightDir.value.clone();
    u.uLightDir.value.set(1, Math.tan((35 * Math.PI) / 180), 0).normalize();
    lights({ moon: 1.5 });
    mesh.material = studAt(true);
    const lit = pixels();
    mesh.material = studAt(false);
    const plain = pixels();
    u.uLightDir.value.copy(sun);
    let [away, toward, count] = [0, 0, 0];
    for (const i of found) {
      for (const d of [12, 13]) { // (a stud's rim is 11.5 pixels from its crown)
        away += luma(lit, i - d) - luma(plain, i - d);
        toward += luma(lit, i + d) - luma(plain, i + d);
        count++;
      }
    }
    return { studs: found.length, away: away / count, toward: toward / count, floor: found.reduce((n, i) => n + luma(plain, i + 12) + luma(plain, i - 12), 0) / (2 * found.length) };
  };

  setRelief(true);
  const parallax = aslant();
  const shadow = shadowed();
  const orientation = {
    floor: facing(true, false, new THREE.Vector3(0, 0, 0)),
    wall: facing(false, false, new THREE.Vector3(0, 0, 0)),
    turned: [new THREE.Vector3(0, 0, 0), new THREE.Vector3(61, 0, 23), new THREE.Vector3(-37, 0, 140), new THREE.Vector3(211, 0, -77)].map((at) => facing(true, true, at)),
  };

  // a cobbled floor: what the relief does to each light, the switch, and the sky's light alone
  place(true, new THREE.Vector3(0, 0, 0));
  const cobble = (): THREE.ShaderMaterial => createWorldMaterial({ texture: 'cobble', uvScale: [6, 6] });
  const real = reliefSet('cobble', 1, generateTexture('cobble', 1))!;
  const noHollows = real.data.map((v, i) => (i % 4 === 2 ? 128 : v));
  const slopesOnly = reliefLayerFrom('test:cobble-slopes', noHollows, reliefSlot('cobble', 1, () => generateTexture('cobble', 1))![1]);
  const delta = (on: Uint8Array, off: Uint8Array) => {
    let [sum, most, changed] = [0, 0, 0];
    for (let i = 0; i < SIZE * SIZE; i++) {
      const d = luma(on, i) - luma(off, i);
      sum += d;
      most = Math.max(most, Math.abs(d));
      if (on[i * 4] !== off[i * 4] || on[i * 4 + 1] !== off[i * 4 + 1] || on[i * 4 + 2] !== off[i * 4 + 2]) changed++;
    }
    return { mean: sum / (SIZE * SIZE), most, changed: changed / (SIZE * SIZE) };
  };
  const render = (m: THREE.ShaderMaterial, on: boolean): Uint8Array => {
    setRelief(on);
    mesh.material = m;
    return pixels();
  };
  const same = (a: Uint8Array, b: Uint8Array): number => a.reduce((n, v, i) => n + (v !== b[i] ? 1 : 0), 0);

  lights({ ambient: 0.35, moon: 0.6, lantern: 0.9, lamp: 1 });
  const withRelief = cobble();
  const none = withSlot(cobble(), null);
  const reference = render(withRelief, false);
  const switched = {
    offVsNoLayer: same(reference, render(none, false)),
    noLayerOnVsOff: same(render(none, true), reference),
    on: same(render(withRelief, true), reference) / 4 / (SIZE * SIZE),
  };

  lights({ ambient: 0.6 });
  const level = reliefSlot('cobble', 1, () => generateTexture('cobble', 1))!;
  const cavityOnly = withSlot(cobble(), [level[0], level[1], 0]); // (no parallax: the sky's light is read pixel against pixel)
  const skyOff = render(cavityOnly, false);
  const skyOn = render(cavityOnly, true);
  let [least, most, total] = [Infinity, 0, 0];
  for (let i = 0; i < SIZE * SIZE; i++) {
    const [a, b] = [luma(skyOn, i), luma(skyOff, i)];
    if (b < 24) continue;
    least = Math.min(least, a / b);
    most = Math.max(most, a / b);
  }
  for (let i = 0; i < SIZE * SIZE; i++) total += luma(skyOn, i) - luma(skyOff, i);
  const sky = { least, most, mean: total / (SIZE * SIZE) };

  const perLight = (o: Parameters<typeof lights>[0]) => {
    lights(o);
    const slopes = withSlot(cobble(), slopesOnly);
    return delta(render(slopes, true), render(slopes, false));
  };
  const light = { ambient: perLight({ ambient: 0.6 }), moon: perLight({ moon: 0.9 }), lantern: perLight({ lantern: 1.2 }), lamp: perLight({ lamp: 1 }) };
  setRelief(false);
  return { orientation, switched, sky, light, parallax, shadow };
}
