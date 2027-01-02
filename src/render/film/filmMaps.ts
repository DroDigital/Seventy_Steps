/**
 * The maps of a film's shadows (2026-12-25; a module of its own since 2026-12-31, when the world's lamps came to throw theirs into one atlas, six faces about each, and its moon got a land to fall
 * on: a room that is looked at from a metre off wants neither). Three lamps, each looked through its own way, and the sun, in a fine map of what is looked at and a broader one of the whole
 * room (data/filmStock.ts); all of them drawn anew for every frame, so that nothing walks out of its shadow. Read by shaders/filmLit.ts and filmAir.ts. Render only.
 */

import * as THREE from 'three';
import type { V3 } from '../../data/film';
import { FILM_SHADOWS } from '../../data/filmStock';
import { LANTERN_CASTER } from '../casterScene';
import { moonFrame } from '../moonFrame';
import { CASTER } from '../moonShadow';

/** A lamp whose shadows are drawn. */
export interface FilmCaster {
  readonly at: V3;
  /** The way it is looked through, and how many degrees that takes in (where it is not said, all it can). */
  readonly aim: V3;
  readonly wide?: number;
  /** How far its light reaches, metres. */
  readonly far: number;
  /** It lights nothing beside its map. */
  readonly beam?: boolean;
  /** How broad it is, metres, where it is not as broad as any. */
  readonly broad?: number;
}

const { lamps: LAMPS, sun: SUN } = FILM_SHADOWS;
const each = <T>(make: () => T): T[] => Array.from({ length: LAMPS.count }, make);

/** The maps, as what reads them is told of them (shaders/filmMaps.ts). */
export const mapsRead = {
  uLampMap: { value: each((): THREE.Texture | null => null) },
  uLampView: { value: each(() => new THREE.Matrix4()) },
  uLampProj: { value: each(() => new THREE.Matrix4()) },
  uLampInfo: { value: each(() => new THREE.Vector4()) },
  uLampBroad: { value: new THREE.Vector3(LAMPS.breadth, LAMPS.breadth, LAMPS.breadth) },
  uSunMap: { value: null as THREE.Texture | null },
  uSunFarMap: { value: null as THREE.Texture | null },
  uSunMat: { value: new THREE.Matrix4() },
  uSunFarMat: { value: new THREE.Matrix4() },
  uSunSet: { value: new THREE.Vector3() },
  uSunFarSet: { value: new THREE.Vector3() },
  uLampSky: { value: new THREE.Vector3() }, // (filmLight.ts says which)
};

/** What the still things are drawn into them with (whoever is bent on bones has a stuff of their own: filmShadow.ts). */
const thing = (name: string, side: THREE.Side): THREE.ShaderMaterial => {
  const material = new THREE.ShaderMaterial({
    vertexShader: /* glsl */ `
void main() {
  vec4 p = vec4(position, 1.0);
#ifdef USE_INSTANCING
  p = instanceMatrix * p;
#endif
  gl_Position = projectionMatrix * modelViewMatrix * p;
}
`,
    fragmentShader: 'void main() { gl_FragColor = vec4(1.0); }',
    side,
    colorWrite: false,
  });
  material.name = name;
  return material;
};
const [BY_LAMP, BY_SUN] = [thing('film-lamp-cast', THREE.BackSide), thing('film-sun-cast', THREE.DoubleSide)]; // (a lamp stands close to what it lights: the far side of a thing casts, that its near side is not speckled)

const mapOf = (size: number): THREE.WebGLRenderTarget => {
  const depthTexture = new THREE.DepthTexture(size, size);
  return new THREE.WebGLRenderTarget(size, size, { format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false, depthBuffer: true, depthTexture });
};

/** From what a camera makes of a place to where that is in its map. */
const TO_MAP = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);

export interface FilmMaps {
  /** Bodies that wear what the maps are drawn with, to be compiled before it is wanted. */
  readonly ahead: THREE.Scene;
  /** Draws them: the lamps', in the order the shaders know them by, and those of a sun that lies `toSun` over a place that is looked at (null: there is none). */
  draw(renderer: THREE.WebGLRenderer, scene: THREE.Scene, casters: readonly FilmCaster[], toSun: THREE.Vector3 | null, focus: THREE.Vector3): void;
  dispose(): void;
}

export function createFilmMaps(): FilmMaps {
  const r = mapsRead;
  const lamps = r.uLampInfo.value.map((info, k) => {
    const lens = new THREE.PerspectiveCamera(LAMPS.fov, 1, LAMPS.near, 1);
    lens.layers.set(LANTERN_CASTER);
    const map = mapOf(LAMPS.size);
    r.uLampMap.value[k] = map.depthTexture;
    info.set(LAMPS.near, 1, 1 / LAMPS.size, 0);
    return { map, lens, info };
  });
  const suns = ([[SUN, r.uSunMap, r.uSunMat, r.uSunSet], [SUN.far, r.uSunFarMap, r.uSunFarMat, r.uSunFarSet]] as const).map(([{ size, range, depth, bias, offset }, texture, matrix, set]) => {
    const lens = new THREE.OrthographicCamera(-range, range, range, -range, 1, depth);
    lens.layers.set(CASTER);
    const map = mapOf(size);
    texture.value = map.depthTexture;
    set.value.set(0, bias / (depth - 1), offset);
    return { map, lens, set: set.value, matrix: matrix.value, depth, texel: (2 * range) / size };
  });
  const aim = new THREE.Vector3();

  const speck = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(9), 3));
  const faced = speck.clone().setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(9), 3)); // (three makes a program of its own for what has them)
  const ahead = new THREE.Scene();
  for (const shape of [speck, faced]) for (const material of [BY_LAMP, BY_SUN]) ahead.add(new THREE.Mesh(shape, material), new THREE.InstancedMesh(shape, material, 1));

  return {
    ahead,
    draw(renderer, scene, casters, toSun, focus) {
      const [was, own] = [renderer.getRenderTarget(), scene.overrideMaterial];
      scene.overrideMaterial = BY_LAMP;
      lamps.forEach(({ map, lens, info }, k) => {
        const lamp = casters[k];
        info.w = lamp ? (lamp.beam ? 2 : 1) : 0;
        if (!lamp) return;
        r.uLampBroad.value.setComponent(k, lamp.broad ?? LAMPS.breadth);
        info.y = lens.far = lamp.far;
        r.uLampBroad.value.setComponent(k, lamp.broad ?? LAMPS.breadth);
        lens.fov = lamp.wide ?? (lamp.far > LAMPS.great.past ? LAMPS.great.fov : LAMPS.fov);
        lens.updateProjectionMatrix();
        lens.position.set(...lamp.at);
        lens.lookAt(aim.set(...lamp.aim).add(lens.position));
        lens.updateMatrixWorld(true);
        r.uLampView.value[k].copy(lens.matrixWorldInverse);
        r.uLampProj.value[k].copy(lens.projectionMatrix);
        renderer.setRenderTarget(map);
        renderer.render(scene, lens);
      });
      scene.overrideMaterial = BY_SUN;
      for (const { map, lens, set, matrix, depth, texel } of suns) {
        set.x = toSun ? 1 : 0;
        if (!toSun) continue;
        const { position, up } = moonFrame(toSun, focus, texel, depth);
        lens.position.copy(position);
        lens.up.copy(up);
        lens.lookAt(aim.copy(position).sub(toSun));
        lens.updateMatrixWorld(true);
        matrix.multiplyMatrices(TO_MAP, lens.projectionMatrix).multiply(lens.matrixWorldInverse);
        renderer.setRenderTarget(map);
        renderer.render(scene, lens);
      }
      scene.overrideMaterial = own;
      renderer.setRenderTarget(was);
    },
    dispose() {
      for (const { map } of [...lamps, ...suns]) {
        map.depthTexture?.dispose();
        map.dispose();
      }
      for (const shape of [speck, faced]) shape.dispose();
    },
  };
}
