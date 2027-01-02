/**
 * What a film's picture goes through once its scene is drawn (2026-12-25; 2026-12-26 in passes, from the scene's own light: shaders/filmFinish.ts): the room's light on itself, the light in
 * its air, the lens, its glare, and the print. One stock for every scene (data/filmStock.ts), and what a set and a shot may ask of it (filmLight.ts, data/film.ts). Render only.
 */

import * as THREE from 'three';
import type { FilmJoin } from '../../data/film';
import { FILM_LIGHTING, FILM_STOCK } from '../../data/filmStock';
import { AIR_CALM_FRAG, AIR_FRAG } from '../shaders/filmAir';
import { GATHER_FRAG, LEVEL_CALM_FRAG, LEVEL_EDGE_FRAG, LEVEL_FRAG, MIRROR_FRAG, PRINT_FRAG, SHOW_FRAG } from '../shaders/filmFinish';
import { GLARE_DOWN_FRAG, GLARE_UP_FRAG } from '../shaders/filmGlare';
import { JOIN_FRAG } from '../shaders/filmJoin';
import { FILL_FRAG, HALVE_FRAG, SPREAD_FRAG, WIDEST_FRAG } from '../shaders/filmLens';
import { BOUNCE_FRAG, CALM_FRAG } from '../shaders/filmShade';
import { LIGHT_GLSL } from '../shaders/filmView';
import { worldUniforms } from '../worldMaterial';
import { GRAIN_SPREAD, grainSheet } from './filmGrain';
import type { FilmGround } from './filmGround';
import { lampAir, type FilmLight } from './filmLight';
import { mapsRead } from './filmMaps';
import { createPass, sheetOf, sized, type Pass, type Uniforms } from './filmPass';
import type { Finish } from './filmPicture';
import { createFilmRebuild } from './filmRebuild';
import { createFilmShades, mapHoods } from './filmShades';

/** What changes from shot to shot: the metres to what is sharp, how open the lens is, and the exposure (each 1 as the stock has it). */
export interface Exposure {
  focus: number;
  open: number;
  light: number;
}

export interface FilmFinish extends Finish {
  /** For the frame about to be drawn, at `time` seconds, in a set lit so; `gamma`: the brightness the player asked for. */
  set(e: Exposure, light: FilmLight, time: number, gamma: number): void;
  /** ...in which a light at `at` (shares of the picture, from its lower left) has swollen `k` of the way to all there is (data/film.ts `FilmSwell`). */
  swell(at: readonly [number, number], k: number): void;
  /** What the next picture has to do with another scene's: it is `kept`, to lie under one that comes in over it; or it comes in over the one kept, `k` of the way; or nothing. */
  lay(how: 'kept' | { join: FilmJoin; k: number } | null): void;
  /** ...and the pane it comes in through, if there is one, said before: where its corners stand in the picture that is kept (0..1, from its lower left, x and y by turns). */
  through(corners?: readonly number[]): void;
  /** Everything it draws with, to be compiled before it is wanted. */
  readonly passes: THREE.Scene;
  dispose(): void;
}

const value = <T>(v: T): { value: T } => ({ value: v });
const none = (): { value: THREE.Texture | null } => value<THREE.Texture | null>(null);
const v2 = (x = 1, y = 1): { value: THREE.Vector2 } => value(new THREE.Vector2(x, y));
/** The sizes the glare is gathered over: a half of the picture, and each next one half of that. */
const GLARES = 7;
const LINES = 720; // the picture they, and the evening of its light, are measured in
const BEYOND = -0.3; // what is seen through a pane is so much farther off at first
const HALF_FRAG = /* glsl */ `
${LIGHT_GLSL}
uniform sampler2D tFrom;
uniform vec2 uRes; // its own
uniform vec2 uTexel;
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec4 c = vec4(0.0); // (and in its alpha what is a flame: over one in the scene's)
  for (int i = 0; i < 4; i++) {
    vec4 s = texture(tFrom, uv + (vec2(float(i & 1), float(i >> 1)) - 0.5) * uTexel);
    c += vec4(min(lightOf(max(s.rgb, 0.0)), vec3(6.0)), step(1.25, s.a));
  }
  gl_FragColor = c / 4.0;
}
`;

export function createFilmFinish(ground: FilmGround): FilmFinish {
  const s = FILM_STOCK;
  const { shade, mirror } = FILM_LIGHTING;
  const w = worldUniforms;
  const target = sheetOf({ type: THREE.UnsignedByteType });
  const shades = createFilmShades(ground);
  const { view, eye: cam } = shades;
  const lens = { uLens: value(new THREE.Vector3(3, s.lens, s.deep)) };
  const scene = none();
  const [rough, bounced, dim, mirrored, airs, airs2, gathered, printed, under, joined] = Array.from({ length: 10 }, () => sheetOf());
  const [half, wide1, wide2, spread, filled] = [sheetOf(), sheetOf(), sheetOf(), sheetOf(), sheetOf()];
  const down = Array.from({ length: GLARES }, () => sheetOf());
  const up = Array.from({ length: GLARES - 1 }, () => sheetOf());
  const [level, level2] = [sheetOf(), sheetOf()];
  const halfRes = v2();
  const halfView = { ...view, uRes: halfRes }; // (what is thrown back and what hangs in the air are found at half the picture's size)
  const tFacing = value(shades.facing);

  const all: Pass<Uniforms>[] = [...shades.passes];
  const pass = <U extends Uniforms>(frag: string, uniforms: U): Pass<U> => {
    const p = createPass(frag, uniforms);
    all.push(p);
    return p;
  };
  const halve = pass(HALF_FRAG, { tFrom: scene, uRes: halfRes, uTexel: v2() });
  const bounce = pass(BOUNCE_FRAG, { ...halfView, ...cam, tFacing, tLight: value(dim.texture), uRoom: value(new THREE.Vector3(...shade.room)) });
  const settle = pass(CALM_FRAG, { ...halfView, tFacing, tFrom: value(rough.texture), uStep: value(1) });
  const wax = pass(MIRROR_FRAG, { ...view, ...cam, tScene: scene, tFacing, tLight: value(dim.texture), uMirror: value(new THREE.Vector3(...mirror)) });
  const air = pass(AIR_FRAG, { ...halfView, ...cam, ...mapsRead, uHood: mapHoods, uTime: w.uTime, uAir: value(new THREE.Vector4()), uAirTone: value(new THREE.Vector3()), uLightDir: w.uLightDir, uLightColor: w.uLightColor,
    uLamps: w.uLamps, uLampColors: w.uLampColors, uLampSlot: w.uLampSlot, uLampAir: lampAir, uLanternDecay: w.uLanternDecay });
  const airCalm = pass(AIR_CALM_FRAG, { ...halfView, tFrom: none(), uWay: v2() });
  const gather = pass(GATHER_FRAG, { ...view, tScene: scene, tRoom: value(bounced.texture), tMirror: value(mirrored.texture), tAir: value(airs.texture), uAirRes: halfRes, uKeep: value(new THREE.Vector2(...shade.back)) });
  const small = pass(HALVE_FRAG, { ...view, ...lens, tFrom: value(gathered.texture) });
  const widest = pass(WIDEST_FRAG, { tFrom: none(), uRes: v2(), uWay: v2(), uFirst: value(0) });
  const points = pass(SPREAD_FRAG, { tFrom: value(half.texture), tWidest: value(wide2.texture), uRes: halfRes });
  const fill = pass(FILL_FRAG, { tFrom: value(spread.texture), uRes: halfRes });
  const glare = pass(GLARE_DOWN_FRAG, { tFrom: none(), uTexel: v2(), uRes: v2(), uFirst: value(0) });
  const lay = pass(GLARE_UP_FRAG, { tFrom: none(), tWide: none(), uTexel: v2(), uRes: v2(), uWide: value(s.glare[1]) });
  const levels = pass(LEVEL_FRAG, { tFrom: value(gathered.texture), uRes: v2(), uTexel: v2() });
  const levelCalm = pass(LEVEL_CALM_FRAG, { tFrom: none(), uRes: v2(), uWay: v2() });
  const edges = pass(LEVEL_EDGE_FRAG, { tFrom: value(level.texture), uRes: v2(), uEdge: value(s.even[2]) });
  const print = pass(PRINT_FRAG, {
    ...view, ...lens,
    tPicture: value(gathered.texture), tSpread: value(filled.texture), tGlare: value(up[0].texture), tNear: value(down[2].texture), tLevel: value(level2.texture),
    uPrint: value(new THREE.Vector4(s.exposure, s.contrast, s.white, s.colour)),
    uPivot: value(s.pivot),
    uGamma: value(1),
    uInks: value(Array.from({ length: 4 }, () => new THREE.Vector3(1, 1, 1))),
    uGraded: value(0),
    uCool: value(new THREE.Vector3(...s.cool)),
    uWarm: value(new THREE.Vector3(...s.warm)),
    uStock: value(new THREE.Vector3(s.halation, s.glare[0], s.density)),
    uEven: value(new THREE.Vector3(s.even[0], s.modelling, s.even[1])),
    uSwell: value(new THREE.Vector3(0.5, 0.5, 0)),
  });
  const joins = pass(JOIN_FRAG, { tFrom: value(under.texture), tTo: value(printed.texture), uRes: view.uRes, uK: value(0), uHow: value(new THREE.Vector4()), uGlow: value(new THREE.Vector3()), uRound: value(new THREE.Vector2()), uAt: value(new THREE.Vector4()), uPane: value([new THREE.Vector4(), new THREE.Vector4()]), uThrough: v2(0, 0) });
  let laid: 'kept' | 'over' | null = null;
  let pane: readonly number[] | undefined;
  const rebuild = createFilmRebuild(); // (where the screen is finer than what was drawn)
  const rebuilt = sheetOf();
  const show = pass(SHOW_FRAG, { tPrint: value(printed.texture), uRes: v2(), uBeat: value(0), uKeen: value(s.keen), uFall: v2(s.falloff, s.fringe), uGrain: v2(s.grain, GRAIN_SPREAD), tGrain: value(grainSheet()) });
  const passes = new THREE.Scene();
  passes.add(...[...all, ...rebuild.passes].map((p) => p.mesh));

  const size = (width: number, height: number): void => {
    for (const t of [gathered, printed, mirrored]) sized(t, width, height);
    for (const t of [rough, bounced, dim, airs, airs2, half, spread, filled]) sized(t, width, height, 0.5);
    for (const t of [wide1, wide2]) sized(t, width, height, 0.125);
    const as = LINES / height; // (what goes wide goes as wide in the picture however finely it is drawn)
    for (const t of [level, level2]) sized(t, width, height, 0.25 * as);
    for (const sheets of [down, up]) sheets.forEach((t, i) => sized(t, width, height, i ? as * 0.5 ** (i + 1) : 0.5));
    halfRes.value.set(airs.width, airs.height);
    halve.uniforms.uTexel.value.set(1 / width, 1 / height);
  };
  /** A sheet laid together with its neighbours, across and then up, by way of another. */
  const across = (renderer: THREE.WebGLRenderer, p: typeof levelCalm, from: THREE.WebGLRenderTarget, by: THREE.WebGLRenderTarget): void => {
    p.uniforms.uRes.value.set(from.width, from.height);
    for (const [a, b, x, y] of [[from, by, 1, 0], [by, from, 0, 1]] as const) {
      p.uniforms.tFrom.value = a.texture;
      p.uniforms.uWay.value.set(x, y);
      p.draw(renderer, b);
    }
  };

  return {
    target,
    passes,
    set(e, light, time, gamma) {
      lens.uLens.value.set(e.focus, s.lens * e.open, s.deep);
      const u = print.uniforms;
      u.uPrint.value.x = s.exposure * e.light;
      show.uniforms.uBeat.value = Math.floor(time * 24) % 997;
      u.uGamma.value = gamma;
      u.uGraded.value = light.graded;
      light.grade.forEach((ink, i) => u.uInks.value[i].set(...ink));
      const [thick, on, uneven, deep = 26] = light.mist;
      air.uniforms.uAir.value.set(thick, on, deep, uneven);
      const { x, y, z } = w.uAmbient.value;
      air.uniforms.uAirTone.value.set(x * x, y * y, z * z).multiplyScalar(0.5);
    },
    swell([x, y], k) {
      print.uniforms.uSwell.value.set(x, y, k);
      show.uniforms.uFall.value.x = s.falloff * (1 - k); // (a white has no corners)
    },
    lay(how) {
      laid = typeof how === 'object' ? how && 'over' : how;
      if (!how || how === 'kept') return;
      const { blur = 0, push = 0, back = 0, glow = [0, 0, 0], at = [0.5, 0.5], to = at, round = 0, first = 'dark' } = how.join;
      const u = joins.uniforms;
      u.uK.value = how.k;
      u.uHow.value.set(blur, push, first === 'dark' ? 1 : -1, 0.7);
      u.uGlow.value.set(...glow);
      u.uRound.value.set(round, pane ? BEYOND : back);
      u.uAt.value.set(...at, ...to);
      u.uThrough.value.set(pane ? 1 : 0, how.join.fades ?? 0);
      if (pane) for (const [i, two] of u.uPane.value.entries()) two.fromArray(pane, i * 4);
    },
    through(corners) {
      pane = corners;
    },
    before: shades.find,
    finish(from, _camera, renderer) {
      const { width, height } = from;
      size(width, height);
      scene.value = from.scene;
      const clear = renderer.autoClear;
      renderer.autoClear = false;
      // the room's light on itself
      halve.draw(renderer, dim);
      bounce.draw(renderer, rough);
      settle.draw(renderer, bounced);
      wax.draw(renderer, mirrored);
      // the light in its air
      air.draw(renderer, airs);
      for (const [a, b, x, y] of [[airs, airs2, 1, 0], [airs2, airs, 0, 1]] as const) {
        airCalm.uniforms.tFrom.value = a.texture;
        airCalm.uniforms.uWay.value.set(x, y);
        airCalm.draw(renderer, b);
      }
      gather.draw(renderer, gathered);
      // the lens
      small.draw(renderer, half);
      widest.uniforms.uRes.value.set(wide1.width, wide1.height);
      for (const [a, b, x, y, first] of [[half, wide1, 1, 0, 1], [wide1, wide2, 0, 1, 0]] as const) {
        widest.uniforms.tFrom.value = a.texture;
        widest.uniforms.uWay.value.set(x, y);
        widest.uniforms.uFirst.value = first;
        widest.draw(renderer, b);
      }
      points.draw(renderer, spread);
      fill.draw(renderer, filled);
      // its glare
      for (let i = 0; i < GLARES; i++) {
        const [a, b] = [i ? down[i - 1] : gathered, down[i]];
        glare.uniforms.tFrom.value = a.texture;
        glare.uniforms.uTexel.value.set(1 / a.width, 1 / a.height);
        glare.uniforms.uRes.value.set(b.width, b.height);
        glare.uniforms.uFirst.value = i ? 0 : 1;
        glare.draw(renderer, b);
      }
      for (let i = GLARES - 2, wider = down[GLARES - 1]; i >= 0; wider = up[i--]) {
        lay.uniforms.tFrom.value = down[i].texture;
        lay.uniforms.tWide.value = wider.texture;
        lay.uniforms.uTexel.value.set(1 / wider.width, 1 / wider.height);
        lay.uniforms.uRes.value.set(up[i].width, up[i].height);
        lay.draw(renderer, up[i]);
      }
      // light and shade, evened
      levels.uniforms.uRes.value.set(level.width, level.height);
      levels.uniforms.uTexel.value.set(1 / width, 1 / height);
      levels.draw(renderer, level);
      across(renderer, levelCalm, level, level2);
      edges.uniforms.uRes.value.set(level.width, level.height);
      edges.draw(renderer, level2);
      across(renderer, levelCalm, level2, level); // (what an edge keeps, laid together too)
      if (laid === 'kept') sized(under, width, height);
      print.draw(renderer, laid === 'kept' ? under : printed);
      if (laid === 'over') {
        sized(joined, width, height);
        joins.draw(renderer, joined);
      }
      if (laid !== 'kept') {
        let picture = laid === 'over' ? joined : printed;
        const screen = renderer.domElement;
        const finer = screen.height > height;
        if (finer) rebuild.draw(renderer, picture, rebuilt);
        if (finer) picture = rebuilt;
        sized(target, finer ? screen.width : width, finer ? screen.height : height);
        show.uniforms.tPrint.value = picture.texture;
        show.uniforms.uRes.value.set(target.width, target.height);
        show.draw(renderer, target);
      }
      renderer.autoClear = clear;
    },
    dispose() {
      shades.dispose();
      show.uniforms.tGrain.value.dispose();
      rebuild.dispose();
      for (const p of all) p.dispose();
      for (const t of [target, rebuilt, rough, bounced, dim, mirrored, airs, airs2, gathered, printed, under, joined, half, wide1, wide2, spread, filled, level, level2, ...down, ...up]) t.dispose();
    },
  };
}
