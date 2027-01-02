/**
 * WebGL fixture for rainWebGL.test.ts (2026-12-31, docs/RAIN.md): the shaders' own answers, read back out of the graphics card. Where water stands, beside what
 * world/puddles.ts says of the same places; and the rain's own picture over a floor half of which lies under a roof.
 */
import * as THREE from 'three';
import { CASTER } from '../src/render/moonShadow';
import { createPostPass } from '../src/render/postPass';
import { createRainPass } from '../src/render/rainPass';
import { rainState } from '../src/render/rainState';
import { POST_FRAG } from '../src/render/shaders/post';
import { PUDDLE_LEVEL_GLSL, RAIN_RINGS_GLSL } from '../src/render/shaders/puddle';
import { createWorldMaterial, worldUniforms as u } from '../src/render/worldMaterial';
import { puddleLevel } from '../src/world/puddles';

const SIZE = 64;
const WEATHER = 'uniform float uTime;\nuniform float uWet;\nuniform float uSoak;\nuniform float uDamp;\n';

/** A shader's one number at each of SIZE × SIZE places, as floats. */
function ask(renderer: THREE.WebGLRenderer, declared: string, body: string, like: { uniforms: object; defines?: object } = { uniforms: u }): Float32Array {
  const target = new THREE.WebGLRenderTarget(SIZE, SIZE, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const material = new THREE.ShaderMaterial({
    uniforms: like.uniforms as Record<string, THREE.IUniform>,
    defines: { ...like.defines },
    vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `precision highp float;\n${declared}\nvoid main() { vec2 at = floor(gl_FragCoord.xy);\n${body}\n}`,
  });
  const scene = new THREE.Scene();
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  mesh.frustumCulled = false;
  scene.add(mesh);
  renderer.setRenderTarget(target);
  renderer.render(scene, new THREE.Camera());
  const out = new Float32Array(SIZE * SIZE * 4);
  renderer.readRenderTargetPixels(target, 0, 0, SIZE, SIZE, out);
  renderer.setRenderTarget(null);
  return out.filter((_, i) => i % 4 === 0);
}

export function renderRain() {
  THREE.ColorManagement.enabled = false;
  const renderer = new THREE.WebGLRenderer();
  renderer.getContext().getExtension('EXT_color_buffer_float');

  /** The greatest difference between the shader's level and the TypeScript's, over a field of places, and how much of it is under water. */
  const level = (wet: number, hold: number, up: number, x0: number, z0: number) => {
    u.uWet.value = wet;
    u.uSoak.value = u.uDamp.value = 0;
    const got = ask(renderer, WEATHER + PUDDLE_LEVEL_GLSL, `gl_FragColor = vec4(puddleLevel(at * 1.37 + vec2(${x0.toFixed(2)}, ${z0.toFixed(2)}), ${up.toFixed(5)}, ${hold.toFixed(5)}, 0.0));`);
    let [off, under] = [0, 0];
    for (let i = 0; i < got.length; i++) {
      const said = puddleLevel((i % SIZE) * 1.37 + x0, Math.floor(i / SIZE) * 1.37 + z0, wet, hold, up);
      off = Math.max(off, Math.abs(got[i]! - said));
      under += got[i]! > 0 ? 1 / got.length : 0;
    }
    return { off, under };
  };

  /** How steep the rings are over a square of 3 m, in a rain of this strength; and what is given back as roughness instead. */
  const rings = (falling: number, foot: number) => {
    u.uTime.value = 37.4;
    const src = WEATHER + RAIN_RINGS_GLSL;
    const steep = ask(renderer, src, `float s2 = 0.0; vec2 s = rainRings(at * 0.047 + 211.0, ${foot.toFixed(4)}, ${falling.toFixed(3)}, s2); gl_FragColor = vec4(length(s));`);
    const rough = ask(renderer, src, `float s2 = 0.0; vec2 s = rainRings(at * 0.047 + 211.0, ${foot.toFixed(4)}, ${falling.toFixed(3)}, s2); gl_FragColor = vec4(s2 * 1000.0);`);
    return { most: Math.max(...steep), touched: steep.filter((x) => x > 0.02).length / steep.length, rough: Math.max(...rough) / 1000 };
  };

  /** How much of a mirror (0..1, as the picture's alpha tells the post pass) a floor's stone is in the middle of a pool, by the upright share of the face that is asked: its top, or the worn edge of it. */
  const stone = (stones: boolean, up: number, wet = 1): number => {
    let [x, z] = [200, 200];
    while (Math.min(...[-1, 0, 1].flatMap((a) => [-1, 0, 1].map((b) => puddleLevel(x + a, z + b, 1, 1)))) < 1.15) x += 0.7;
    u.uWet.value = wet;
    const target = new THREE.WebGLRenderTarget(8, 8);
    const floor = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    floor.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 2, 3].flatMap(() => [Math.sqrt(1 - up * up), up, 0]), 3));
    const mesh = new THREE.Mesh(floor, createWorldMaterial({ texture: 'hewn', stones }));
    mesh.position.set(x, 0, z);
    const camera = new THREE.OrthographicCamera(-0.4, 0.4, 0.4, -0.4, 0.1, 10);
    camera.position.set(x, 3, z);
    camera.up.set(0, 0, -1);
    camera.lookAt(x, 0, z);
    u.uCamPos.value.copy(camera.position);
    const scene = new THREE.Scene();
    scene.add(mesh);
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    const seen = new Uint8Array(8 * 8 * 4);
    renderer.readRenderTargetPixels(target, 0, 0, 8, 8, seen);
    renderer.setRenderTarget(null);
    return (1 - seen[(8 * 4 + 4) * 4 + 3]! / 255) / 0.08;
  };

  /**
   * The mist a puddle mirrors, beside the mist an eye down at the water would see along the same way (marched, shaders/fog.ts), with a lamp in it: how far apart the two are,
   * a share of what is seen. Round the compass, and from along the land to half-way up.
   */
  const mist = () => {
    const pass = createPostPass(new THREE.Texture());
    const like = (pass.scene.children[0] as THREE.Mesh).material as THREE.ShaderMaterial;
    const post = pass.uniforms;
    post.uFog!.value.set(0.09, 3, 0, 0);
    post.uFogAir!.value.set(0.012, 20, 0, 0);
    post.uFogStart!.value.set(0, 0.01);
    post.uFogColor!.value.set(0.06, 0.06, 0.045);
    post.uCamPos!.value.set(0, 0.02, 0);
    u.uLanternColor.value.setScalar(0);
    u.uLamps.value[0]!.set(6, 3, 5, 14);
    u.uLampColors.value[0]!.set(1.6, 1.1, 0.5);
    const src = POST_FRAG.slice(0, POST_FRAG.lastIndexOf('void main()'));
    const way = 'float a = at.x * 0.09817; vec3 d = normalize(vec3(cos(a), 0.04 + at.y * 0.014, sin(a)));';
    const read = (what: string) => ask(renderer, src, `${way} vec4 m = ${what}; gl_FragColor = vec4(dot(m.rgb, vec3(0.333)));`, like);
    const [seen, mirrored] = [read('fogAlong(d * 45.0, 0.5)'), read('mistFrom(uCamPos, d, 45.0)')];
    const off = seen.map((s, i) => Math.abs(mirrored[i]! - s) / Math.max(s, 1e-4));
    u.uLamps.value[0]!.set(0, 0, 0, 0);
    return { least: Math.min(...seen), most: Math.max(...seen), off: off.reduce((a, b) => a + b, 0) / off.length, worst: Math.max(...off) };
  };

  /** The rain's picture over a floor at y 0, a roof 3 m over the half of it where x < 0, seen from 6 m off under neither; the share of the pixels it touches either side. */
  const fall = (roofed: boolean, rain: number, storm = false) => {
    const [w, h] = [320, 180];
    const target = new THREE.WebGLRenderTarget(w, h, { depthTexture: new THREE.DepthTexture(w, h) });
    const post = { uFog: { value: new THREE.Vector4(0, 4, 0, 0) }, uFogAir: { value: new THREE.Vector4(0, 20, 0, 0) }, uFogStart: { value: new THREE.Vector2(2, 4) }, uRainLaid: { value: 0 } };
    const pass = createRainPass(target.depthTexture!, post, w, h);
    const world = new THREE.Scene();
    const floor = new THREE.Mesh(new THREE.BoxGeometry(60, 1, 60), new THREE.MeshBasicMaterial());
    floor.position.y = -0.5;
    world.add(floor);
    if (roofed) {
      const roof = new THREE.Mesh(new THREE.BoxGeometry(20, 0.3, 40), new THREE.MeshBasicMaterial());
      roof.position.set(-10, 6, 0);
      roof.layers.set(CASTER); // (what the rain meets, and the camera does not see)
      world.add(roof);
    }
    const camera = new THREE.PerspectiveCamera(50, w / h, 0.1, 200);
    camera.position.set(0, 1.6, 8);
    camera.lookAt(0, 1.4, -2);
    camera.updateMatrixWorld();
    Object.assign(rainState, { fall: storm ? 1.7 : rain, wet: rain > 0 ? 1 : 0, slant: { x: 0, z: 0 }, speed: 15, land: () => ({ y: 0, hold: 1, up: 1, hard: 1 }) });
    u.uRain.value = rainState.fall;
    u.uWet.value = 0;
    u.uAmbient.value.setScalar(1);
    pass.shelter(renderer, world, camera);
    renderer.setRenderTarget(target);
    renderer.render(world, camera);
    for (let i = 0; i < 24; i++) { // (the ground is told to the landings a few cells at a time)
      u.uTime.value += 1 / 60;
      pass.draw(renderer, camera);
    }
    const seen = new Float32Array(w * h * 4);
    const copy = new THREE.WebGLRenderTarget(w, h, { type: THREE.FloatType });
    const scene = new THREE.Scene();
    scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { t: { value: pass.texture } }, vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'uniform sampler2D t; varying vec2 v; void main() { gl_FragColor = texture2D(t, v); }' })));
    renderer.setRenderTarget(copy);
    renderer.render(scene, new THREE.Camera());
    renderer.readRenderTargetPixels(copy, 0, 0, w, h, seen);
    renderer.setRenderTarget(null);
    let [left, right, most, low] = [0, 0, 0, 0];
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const g = seen[(y * w + x) * 4 + 1]!;
        most = Math.max(most, g);
        if (g < 0.01) continue;
        if (x < w / 2 - 12) left++;
        if (x > w / 2 + 12) right++;
        if (y < h * 0.35 && x > w / 2 + 12) low++;
      }
    }
    const half = (w / 2 - 12) * h;
    return { left: left / half, right: right / half, most, low: low / half, laid: post.uRainLaid.value };
  };

  return {
    level: [level(1, 1, 1, 310, -420), level(0.6, 0.35, 0.995, -900, 130), level(0.25, 0.9, 1, 40, 40)],
    slope: level(1, 1, 0.984, 310, -420).under,
    drunk: level(1, 0, 1, 310, -420).under,
    dry: level(0, 1, 1, 310, -420).under,
    rings: { none: rings(0, 0.005), rain: rings(1, 0.005), far: rings(1, 0.2) },
    stones: { top: stone(true, 1), edge: stone(true, 0.6), dry: stone(true, 0.6, 0), wall: stone(false, 0.6) },
    mist: mist(),
    open: fall(false, 1),
    roofed: fall(true, 1),
    storm: fall(false, 1, true),
    dryAir: fall(false, 0),
    error: renderer.getContext().getError(),
  };
}
