/**
 * The thing in the night sky (docs/OUTSIDENESS.md 4). It is drawn (shaders/claimLook.ts) into a square of the sky about its bearing, a flat
 * patch that touches the sphere there, every second frame and at a size of its own, so that what it costs does not grow with the picture; and the
 * night's shader reads that square by direction (shaders/claimDome.ts), so that the sky, still water and a mirror under the open sky all show
 * the same thing. What it does is a `ClaimState` (data/claimScene.ts): whoever plays its scene hands one over each frame. What stays of it in later
 * nights, a closed bud, is drawn by the night's shader itself and needs no square. Render only.
 *
 * It keeps his last minutes too (render/moments.ts), for its folds: armed early in a journey, stopped when the scene begins, thrown away after it.
 */

import * as THREE from 'three';
import { CLAIM, type ClaimRest, type ClaimState } from '../data/claimScene';
import { createMoments, LAST_MINUTES, MINUTES } from './moments';
import { CLAIM_MARCH_FRAG, CLAIM_MARCH_VERT } from './shaders/claimMarch';

/** How fine its square is drawn at each rung of the picture's quality (autoQuality.ts), and every how many frames. */
export const CLAIM_SQUARE: readonly { texels: number; every: number }[] = [
  { texels: 384, every: 2 },
  { texels: 256, every: 2 },
  { texels: 192, every: 3 },
];

/** Set while a water's or a mirror's picture is drawn (render/reflection.ts, render/mirrorView.ts): it is laid in plain there, since what shows that picture is graded with the rest. */
export const CLAIM_MIRRORED = { value: 0 };

/** 1 while there is any of it in the sky (its own pixels leave the grade): what is blended over the sky then says so of itself (render/skyline.ts). */
export const CLAIM_OPEN = { value: 0 };

/** What the night's shader reads of it. */
export interface ClaimUniforms {
  tClaim: THREE.IUniform<THREE.Texture | null>;
  uClaim: THREE.IUniform<THREE.Vector3>;
  uClaimPlain: THREE.IUniform<number>;
  uClaimTo: THREE.IUniform<THREE.Matrix3>;
  uClaimBud: THREE.IUniform<THREE.Vector4>;
  uClaimBudTo: THREE.IUniform<THREE.Matrix3>;
}

interface Preparer {
  prepare(o: THREE.Object3D, camera: THREE.Camera): Promise<void>;
}

export interface ClaimSky {
  /** What draws the square: handed to `pipeline.prepare` ahead of its hour. */
  readonly mesh: THREE.Mesh;
  /** What the night's shader reads. */
  readonly uniforms: ClaimUniforms;
  /** How much of it is in the sky now, 0 to 1. */
  readonly open: number;
  /** Each frame that it is there: how it stands now (null: it is gone), the seconds since the last, and the rung of the picture's quality. */
  update(state: ClaimState | null, dt: number, quality?: 0 | 1 | 2): void;
  /** What stays of it in the sky (null: nothing), and the seconds its slow breath goes by. */
  rest(bud: ClaimRest | null, time: number): void;
  /** Where the eye looks, from which it takes how it turns; `atOnce`: not a beat late, and the square drawn anew this frame (a photograph). */
  gaze(camera: THREE.Camera, dt: number, atOnce?: boolean): void;
  /** Draws the square if this is a frame for it, and keeps his last minutes of `last`, the picture as the frame before left it. */
  march(renderer: THREE.WebGLRenderer, last?: THREE.Texture): void;
  /** Its programs made ready while the world is quiet, so that nothing stutters when it opens. After the world's own (`warm`), never beside them. */
  warm(pipeline: Preparer, camera: THREE.Camera): Promise<void>;
  /** His last minutes kept from now on, or no longer (what is kept stays), or thrown away. */
  minutes(what: 'keep' | 'stop' | 'drop'): void;
}

/** The way `bearing` and `elevation` point, laid into `out`. */
export const claimWay = (bearing: number, elevation: number, out = new THREE.Vector3()): THREE.Vector3 =>
  out.set(Math.cos(elevation) * Math.sin(bearing), Math.sin(elevation), Math.cos(elevation) * Math.cos(bearing));

/** The turn from the world to the frame of whoever looks that way: x to the right, y up, z along it. */
export function claimFrame(bearing: number, elevation: number, out = new THREE.Matrix3()): THREE.Matrix3 {
  const z = claimWay(bearing, elevation);
  const x = new THREE.Vector3().crossVectors(z, new THREE.Vector3(0, 1, 0)).normalize();
  const y = new THREE.Vector3().crossVectors(x, z);
  return out.set(x.x, x.y, x.z, y.x, y.y, y.z, z.x, z.y, z.z);
}

/** How far to each side of its middle the square reaches, for a thing of `size`: room for the dark about it, never past what a flat patch bears. */
export const claimReach = (size: number): number => Math.min(CLAIM.reach, size * 1.5 + 0.14);

let live: ClaimSky | null = null;
/** Before a frame is drawn (render/pipeline.ts): `last` is the picture as the frame before left it. */
export const marchClaim = (renderer: THREE.WebGLRenderer, last?: THREE.Texture): void => live?.march(renderer, last);

export function createClaimSky(): ClaimSky {
  const u = {
    uClaimSpan: { value: 1 },
    uClaimTime: { value: 0 },
    uClaimSize: { value: 0.1 },
    uClaimDark: { value: 0 },
    uClaimDust: { value: 0 },
    uClaimOpen: { value: 0 },
    uClaimTurn: { value: 0 },
    uClaimBlend: { value: 0 },
    uClaimNear: { value: 0 },
    uClaimRoll: { value: 0 },
    uClaimGaze: { value: new THREE.Vector2() },
    uClaimPetal: { value: new Array<number>(CLAIM.petals).fill(0) },
    uClaimMinutes: { value: 0 },
    uClaimFigure: { value: 0 },
    uClaimHead: { value: 0 },
    uClaimShaft: { value: 0 },
    uClaimTiles: MINUTES.shown.uMoments,
    uClaimTilesAt: { value: new THREE.Vector4(-1, 8, 0.25, 0.5) },
  };
  const material = new THREE.ShaderMaterial({ uniforms: u, vertexShader: CLAIM_MARCH_VERT, fragmentShader: CLAIM_MARCH_FRAG, depthTest: false, depthWrite: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  mesh.frustumCulled = false;
  const stage = new THREE.Scene();
  stage.add(mesh);
  const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const uniforms: ClaimUniforms = {
    tClaim: { value: null },
    uClaim: { value: new THREE.Vector3(0, 1, 0) },
    uClaimPlain: CLAIM_MIRRORED,
    uClaimTo: { value: new THREE.Matrix3() },
    uClaimBud: { value: new THREE.Vector4() },
    uClaimBudTo: { value: new THREE.Matrix3() },
  };
  const past = createMoments(LAST_MINUTES);
  let target: THREE.WebGLRenderTarget | null = null;
  let now: ClaimState | null = null;
  let rung = CLAIM_SQUARE[0]!;
  let since = Infinity; // frames since the square was drawn
  let bud: ClaimRest | null = null;
  const [forward, toward, eye] = [new THREE.Vector3(), new THREE.Matrix3(), new THREE.Vector2()];
  const drawn = (): boolean => !!now && now.shown > 0.001;
  const self: ClaimSky = {
    mesh,
    uniforms,
    get open() {
      return drawn() ? now!.shown : 0;
    },
    update(state, _dt, quality = 0) {
      if (state && !drawn()) since = Infinity; // (what the square still holds is another hour's)
      now = state;
      const next = CLAIM_SQUARE[quality]!;
      if (next !== rung) [rung, since] = [next, Infinity];
      if (state) {
        for (const [name, value] of [['Time', state.clock], ['Size', state.size], ['Dark', state.dark], ['Dust', state.dust], ['Open', state.open], ['Turn', state.turn], ['Blend', state.blend], ['Near', state.near], ['Roll', state.roll], ['Minutes', state.past], ['Figure', state.figure], ['Head', state.head], ['Shaft', state.shaft]] as const) u[`uClaim${name}`].value = value;
        state.petals.forEach((shut, i) => void (u.uClaimPetal.value[i] = shut));
        if (state.look) eye.set(state.look.x, state.look.y);
      }
      uniforms.uClaim.value.x = self.open;
      uniforms.uClaim.value.z = state ? state.hush : 0;
      uniforms.uClaimBud.value.y = (bud?.shown ?? 0) * (state ? state.bud : 1);
      CLAIM_OPEN.value = self.open > 0 || uniforms.uClaimBud.value.y > 0.001 ? 1 : 0;
    },
    rest(at, time) {
      bud = at && at.shown > 0.001 && at.size > 0 ? at : null;
      uniforms.uClaimBud.value.set(bud?.size ?? 0, bud?.shown ?? 0, bud?.turn ?? 0, time);
      if (bud) claimFrame(bud.bearing, bud.elevation, uniforms.uClaimBudTo.value);
    },
    gaze(camera, dt, atOnce = false) {
      if (atOnce) since = Infinity;
      if (!now || now.look) return;
      camera.getWorldDirection(forward).applyMatrix3(claimFrame(now.bearing, now.elevation, toward));
      const k = atOnce || since === Infinity ? 1 : 1 - Math.exp(-dt / CLAIM.lag);
      eye.x += (Math.atan2(forward.x, Math.max(forward.z, 0.05)) - eye.x) * k;
      eye.y += (Math.atan2(forward.y, Math.max(forward.z, 0.05)) - eye.y) * k;
    },
    march(renderer, last) {
      if (last) past.take(renderer, last);
      if (!drawn() || !now) return;
      if (++since < rung.every) return;
      since = 0;
      target ??= new THREE.WebGLRenderTarget(rung.texels, rung.texels, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, depthBuffer: false });
      if (target.width !== rung.texels) target.setSize(rung.texels, rung.texels);
      const span = Math.tan(claimReach(now.size));
      u.uClaimSpan.value = span;
      u.uClaimGaze.value.copy(eye);
      const tiles = MINUTES.shown;
      if (tiles.uMoments.value) u.uClaimTilesAt.value.copy(tiles.uMomentAt.value);
      else u.uClaimTilesAt.value.x = -1;
      const was = renderer.getRenderTarget();
      renderer.setRenderTarget(target);
      renderer.render(stage, flat);
      renderer.setRenderTarget(was);
      uniforms.tClaim.value = target.texture; // (what the sky reads it by is what it was drawn by, not what a frame since has moved to)
      uniforms.uClaim.value.y = span;
      claimFrame(now.bearing, now.elevation, uniforms.uClaimTo.value);
    },
    warm: (pipeline) => pipeline.prepare(stage, flat),
    minutes(what) {
      MINUTES.kept = what === 'keep';
      if (what === 'drop') past.drop();
    },
  };
  live = self;
  return self;
}
