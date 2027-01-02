/**
 * How much of the sky each place about the investigator sees, and the shadows of the clouds that drift over the land (2026-12-31; data/moonlight.ts).
 * By night the light that is not the moon's comes from the whole of the sky and of the lit mist; it fell alike on an open square, in an alley a stride
 * wide and under a wood, and the picture had no dark places but what a wall hid from the moon. The land is looked at from straight above: how high
 * what is solid stands in every cell of the map, how high the leaves, and where the ground lies. From that each cell looks along twelve ways for
 * the horizon (Snyder and Nowrouzezahrai, "Fast Soft Self-Shadowing on Dynamic Height Fields", 2008, whose ground this treads more simply), once at the foot of
 * things and once six metres up. It is made again as one walks, not each frame. Beside it, each frame, the clouds: made as the sky's are
 * (shaders/clouds.ts), and asked from every place of the land how much of the moon they let through: the same clouds that one sees go before her (2026-12-31:
 * they were smaller and quicker than those, so that the moon stood hidden over a street full of her shadows). Render only.
 */

import * as THREE from 'three';
import { CLOUD_SHADE, MOON_VEIL, SKY_REACH } from '../data/moonlight';
import { LAND_CASTER } from './landCaster';
import { FOLIAGE_CASTER } from './foliageShadow';
import { mistNoise } from './mistNoise';
import { keepsOf, MOON_OUT } from './moonOut';
import { ROOF_MAP } from './roofMap';
import { BILLOWS_GLSL } from './shaders/clouds';
import { worldUniforms } from './worldMaterial';

const f = (n: number): string => n.toFixed(5);
const CASTER = 1; // (moonShadow.ts's own, which this may not ask for: it asks for the map)

/** The sky's own part of it, as the sky is drawn this frame (render/overcast.ts): the cover of its clouds before the moon, whether it has a moon, how shut a ceiling of cloud is there, and the sky's own time, which the clouds go by. */
export const CLOUDS_NOW = { cover: 0, moon: false, over: 0, time: 0 };

const nothing = new THREE.DataTexture(new Uint8Array([255, 255, 0, 0]), 1, 1);
nothing.needsUpdate = true;

/** What the map is read by (shaders/skyMap.ts): one set of objects for every program that asks. */
export const SKY_MAP = {
  uSkyMap: { value: nothing as THREE.Texture },
  uSkyAt: { value: new THREE.Vector4(0, 0, 1, 0) },
  uCloudAt: { value: new THREE.Vector4(0, 0, 1, 0) },
  uCloudWay: { value: new THREE.Vector4() },
};

const HEIGHT_FRAG = /* glsl */ `
uniform vec3 uWhich; // which of the three heights this is: of what is solid, of leaves, of the ground
varying float vHeight;
void main() {
  gl_FragColor = vec4(uWhich * max(vHeight, 0.0), 1.0);
}
`;

const heightOf = (which: readonly [number, number, number], uFrom: { value: number }): THREE.ShaderMaterial =>
  new THREE.ShaderMaterial({
    uniforms: { uFrom, uWhich: { value: new THREE.Vector3(...which) } },
    vertexShader: /* glsl */ `
uniform float uFrom;
varying float vHeight;
void main() {
  vec4 at = vec4(position, 1.0);
#ifdef USE_INSTANCING
  at = instanceMatrix * at;
#endif
  at = modelMatrix * at;
  vHeight = at.y - uFrom;
  gl_Position = projectionMatrix * viewMatrix * at;
}
`,
    fragmentShader: HEIGHT_FRAG,
    side: THREE.DoubleSide,
    depthTest: false,
    depthWrite: false,
    transparent: true, // (or three draws it with no blending at all)
    blending: THREE.CustomBlending,
    blendEquation: THREE.MaxEquation, // the highest of each, whatever is drawn first
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
  });

const FLAT_VERT = /* glsl */ `
varying vec2 vAt;
void main() {
  vAt = position.xy * 0.5 + 0.5;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

const { cells: N, cell: CELL, lines, looks, leaf, roofed, high } = SKY_REACH;

const OPEN_FRAG = /* glsl */ `
varying vec2 vAt;
uniform highp sampler2D tHeights;
uniform sampler2D tRoofMap; // what is under a dungeon's roof (render/roofMap.ts): its own light is a room's, and the sky's shade is not laid there
uniform vec4 uRoofMap;
uniform vec4 uAt; // where this map begins (x, z), its span in metres, the height it is told from
void main() {
  vec3 own = textureLod(tHeights, vAt, 0.0).rgb;
  float ground = own.b;
  if (ground <= 0.0) { // no ground is drawn there yet, or a hole in it: a room's, or a stair's
    gl_FragColor = vec4(1.0, 1.0, 0.0, own.r);
    return;
  }
  vec2 open = vec2(0.0);
  for (int i = 0; i < ${lines}; i++) {
    float turn = (float(i) + 0.5) * ${f((2 * Math.PI) / lines)};
    vec2 way = vec2(cos(turn), sin(turn));
    vec2 wall = vec2(0.0), crown = vec2(0.0); // the tangent of the horizon over what is solid and over leaves, at the ground and higher up
    float r = ${f(CELL * 1.4)};
    for (int k = 0; k < ${looks}; k++) {
      vec3 there = textureLod(tHeights, vAt + way * r / uAt.z, 0.0).rgb;
      vec2 from = vec2(ground + 0.5, ground + ${f(high[0])});
      float stone = there.r - there.b > ${f(SKY_REACH.tall)} ? there.r : 0.0; // (whoever walks there casts too, and would leave their shade behind them: what is no taller than a rider is left to shaders/grounding.ts)
      wall = max(wall, (vec2(max(stone, there.b)) - from) / r);
      crown = max(crown, (vec2(there.g) - from) / r);
      r *= 1.55;
    }
    vec2 past = 1.0 / (1.0 + wall * wall); // (a level face's share of the light over a horizon as high as that)
    vec2 through = 1.0 / (1.0 + crown * crown);
    open += min(past, mix(vec2(1.0), through, ${f(leaf)}));
  }
  open /= float(${lines});
  vec2 stands = vec2(own.r, own.g) - ground; // what there is overhead
  float eave = smoothstep(${f(SKY_REACH.tall)}, ${f(SKY_REACH.tall + 0.8)}, stands.x), bough = smoothstep(2.0, 3.6, stands.y);
  open *= mix(1.0, ${f(roofed[0])}, eave) * mix(1.0, ${f(roofed[1])}, bough);
  vec2 roof = (vAt * uAt.z + uAt.xy - uRoofMap.xy) * uRoofMap.z;
  if (uRoofMap.z > 0.0 && min(roof.x, roof.y) > 0.0 && max(roof.x, roof.y) < 1.0) open = mix(open, vec2(1.0), textureLod(tRoofMap, roof, 0.0).x);
  gl_FragColor = vec4(open, max(max(stands.x, stands.y), 0.0), ground);
}
`;

const SHADE_FRAG = /* glsl */ `
varying vec2 vAt;
uniform float uTime;
uniform vec3 uToMoon;
uniform vec4 uAt; // where this map begins (x, z), its span in metres
uniform vec2 uCover; // the clouds' cover before the moon, and how shut a ceiling is there
uniform vec3 uHere; // what is left of her light, of the sky's and of the mist's where one stands: the lights themselves are so much less already (render/overcast.ts)
${BILLOWS_GLSL}
void main() {
  vec3 way = normalize(uToMoon);
  float direct = smoothstep(${f(MOON_VEIL.direct[0])}, ${f(MOON_VEIL.direct[1])}, cloudsBefore(way, uCover.x, uCover.y, vAt * uAt.z + uAt.xy));
  vec3 keeps = mix(vec3(${MOON_VEIL.glow.map(f).join(', ')}), vec3(1.0), direct);
  gl_FragColor = vec4(direct, min(keeps / uHere, vec3(${f(MOON_VEIL.most)})));
}
`;

export interface SkyMap {
  /** Makes what of it is to be made this frame about `focus`; `share`: how far the lens is out under the sky (0: it is left as it was, and laid on nothing). Leaves the renderer's target changed. */
  render(renderer: THREE.WebGLRenderer, scene: THREE.Scene, focus: THREE.Vector3, share: number): void;
  /** Each program, to be compiled ahead. */
  readonly scenes: readonly THREE.Scene[];
}

/** `half`: whether this card draws into half floats, without which there is no map: the light is then what it was. */
export function createSkyMap(half: boolean): SkyMap {
  const options = { type: THREE.HalfFloatType, generateMipmaps: false, depthBuffer: false } as const;
  const heights = new THREE.WebGLRenderTarget(N, N, { ...options, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  const map = new THREE.WebGLRenderTarget(2 * Math.max(N, CLOUD_SHADE.cells), Math.max(N, CLOUD_SHADE.cells), { ...options, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  const side = map.height;
  const span = N * CELL;
  const over = 140; // metres over the investigator's feet the eye that looks down stands
  const eye = new THREE.OrthographicCamera(-span / 2, span / 2, -span / 2, span / 2, 1, 1000); // (its top and its bottom changed about: the picture's right is the land's x, and its up the land's z)
  eye.up.set(0, 0, -1);
  const uFrom = { value: 0 };
  const [solid, leaves, land] = [heightOf([1, 0, 0], uFrom), heightOf([0, 1, 0], uFrom), heightOf([0, 0, 1], uFrom)];
  const triangle = new THREE.BufferGeometry();
  triangle.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const pass = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>): THREE.Scene => {
    const mesh = new THREE.Mesh(triangle, new THREE.ShaderMaterial({ uniforms, vertexShader: FLAT_VERT, fragmentShader, depthTest: false, depthWrite: false }));
    mesh.frustumCulled = false;
    return new THREE.Scene().add(mesh);
  };
  const openAt = { value: new THREE.Vector4() };
  const shadeAt = { value: new THREE.Vector4() };
  const [uCover, uHere, uTime] = [{ value: new THREE.Vector2() }, { value: new THREE.Vector3(1, 1, 1) }, { value: 0 }];
  const open = pass(OPEN_FRAG, { tHeights: { value: heights.texture }, tRoofMap: { value: ROOF_MAP.texture }, uRoofMap: ROOF_MAP.window, uAt: openAt });
  const shade = pass(SHADE_FRAG, { tMist: { value: mistNoise() }, uTime, uToMoon: worldUniforms.uLightDir, uAt: shadeAt, uCover, uHere });
  const flat = new THREE.Camera();
  const at = new THREE.Vector3(1e9, 0, 0);
  let [frame, drawn, soon, part] = [0, -1e9, 0, 9]; // (`part`: how far the making of it has come)
  const speck = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(9), 3)).setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(9), 3));
  const tinted = new THREE.InstancedMesh(speck, solid, 1); // (2027-01-02: a crowd whose each has a tint, what was sculpted and the chips of a blow, is drawn here too, by a program of its own)
  tinted.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(3), 3);
  const ahead = new THREE.Scene().add(...[solid, leaves, land].map((m) => new THREE.Mesh(speck, m)), new THREE.InstancedMesh(speck, solid, 1), tinted, new THREE.InstancedMesh(speck, leaves, 1));

  const seen = [[CASTER, solid], [FOLIAGE_CASTER, leaves], [LAND_CASTER, land]] as const;
  /** Sets the eye over a place. */
  const stand = (focus: THREE.Vector3): void => {
    const [x0, z0] = [Math.round(focus.x / CELL) * CELL - span / 2, Math.round(focus.z / CELL) * CELL - span / 2];
    uFrom.value = Math.round(focus.y) - SKY_REACH.under;
    openAt.value.set(x0, z0, span, uFrom.value);
    eye.position.set(x0 + span / 2, focus.y + over, z0 + span / 2);
    eye.lookAt(eye.position.x, focus.y, eye.position.z);
    eye.updateMatrixWorld(true);
  };
  /** Draws the heights of one of the three kinds of thing under it, the first over a clean sheet. */
  const lookDown = (renderer: THREE.WebGLRenderer, scene: THREE.Scene, k: number): void => {
    const [material, clears, alpha] = [scene.overrideMaterial, renderer.autoClear, renderer.getClearAlpha()];
    const colour = renderer.getClearColor(new THREE.Color());
    renderer.setRenderTarget(heights);
    renderer.setClearColor(0x000000, 0);
    if (!k) renderer.clear();
    renderer.autoClear = false;
    eye.layers.set(seen[k]![0]);
    scene.overrideMaterial = seen[k]![1];
    renderer.render(scene, eye);
    scene.overrideMaterial = material;
    renderer.autoClear = clears;
    renderer.setClearColor(colour, alpha);
  };
  const draw = (renderer: THREE.WebGLRenderer, scene: THREE.Scene, half_: 0 | 1): void => {
    const clears = renderer.autoClear;
    renderer.autoClear = false;
    map.viewport.set(half_ * side, 0, side, side);
    map.scissor.set(half_ * side, 0, side, side);
    map.scissorTest = true;
    renderer.setRenderTarget(map);
    renderer.render(scene, flat);
    renderer.autoClear = clears;
  };
  /** Works out of them how much of the sky each place sees, and from here on the light is laid by that. */
  const lookUp = (renderer: THREE.WebGLRenderer): void => {
    draw(renderer, open, 0);
    const { x, y, z, w } = openAt.value;
    SKY_MAP.uSkyAt.value.set(x, y, 1 / z, 0);
    SKY_MAP.uCloudWay.value.w = w;
  };
  return {
    scenes: half ? [ahead, open, shade] : [],
    render(renderer, scene, focus, share) {
      const { uSkyAt, uCloudAt, uCloudWay, uSkyMap } = SKY_MAP;
      if (!half || share <= 0) {
        uSkyAt.value.w = uCloudAt.value.w = 0;
        at.x = 1e9; // (made anew where one comes out)
        return;
      }
      uSkyMap.value = map.texture;
      const gone = at.distanceToSquared(focus);
      if (gone > SKY_REACH.far ** 2) soon = frame + SKY_REACH.every; // (set down somewhere else: the land there may still be on its way)
      const { frame: before } = renderer.info.render;
      if (gone > SKY_REACH.far ** 2 || (part > seen.length && (gone > SKY_REACH.step ** 2 || frame - drawn >= (frame < soon ? 8 : SKY_REACH.every)))) {
        at.copy(focus);
        [drawn, part] = [frame, 0];
        stand(focus);
      }
      do { // a part of it each frame, so that no one of them draws the whole land twice; all at once where there is none to go by yet
        if (part < seen.length) lookDown(renderer, scene, part++);
        else if (part++ === seen.length) lookUp(renderer);
        else break;
      } while (gone > SKY_REACH.far ** 2);
      if (gone > SKY_REACH.far ** 2 && renderer.info.render.frame === before) at.x = 1e9; // (nothing is drawn while a tool makes the world blind: then it is not made either)
      frame++;
      uSkyAt.value.w = at.x < 1e9 ? share : 0;
      const toMoon = worldUniforms.uLightDir.value as THREE.Vector3;
      const lays = CLOUDS_NOW.moon && CLOUDS_NOW.cover > 0.02 ? share : 0;
      uCloudAt.value.w = lays;
      if (lays <= 0) return;
      const { cells, cell } = CLOUD_SHADE;
      const [x0, z0] = [(Math.round(focus.x / cell) - cells / 2) * cell, (Math.round(focus.z / cell) - cells / 2) * cell];
      shadeAt.value.set(x0, z0, cells * cell, 0);
      uCover.value.set(CLOUDS_NOW.cover, CLOUDS_NOW.over);
      uHere.value.set(...keepsOf(MOON_OUT.direct));
      uTime.value = CLOUDS_NOW.time;
      draw(renderer, shade, 1);
      uCloudAt.value.set(x0, z0, 1 / (cells * cell), lays);
      const up = Math.max(toMoon.y, 0.16);
      uCloudWay.value.set(toMoon.x / up, toMoon.z / up, focus.y, uCloudWay.value.w);
    },
  };
}
