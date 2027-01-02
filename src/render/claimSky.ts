/**
 * The thing in the night sky (docs/OUTSIDENESS.md 4), drawn. Its body is some two thousand lines posed anew each frame (render/claimBody.ts). Whatever lens draws the sky, the eye's, a still
 * water's, a mirror's, has the body drawn first, for itself and as large as its own picture, into two textures: its light with what it hides, and of what kind it is there
 * (shaders/claimLines.ts). The night's shader lays those between its stars and its clouds (shaders/claimAir.ts): so it is a part of the sky wherever that is seen, and clouds, far
 * land and mist go before it as before a star. How it stands is a `ClaimNow` (data/claimCourse.ts, claimNights.ts), handed over each frame by whoever plays it: its scene, or
 * its later nights (render/claimNight.ts); what else in the picture answers it reads the same (render/claimLook.ts `CLAIM_NOW`). Render only.
 */

import * as THREE from 'three';
import type { ClaimNow } from '../data/claimCourse';
import { RENDER } from '../data/tuning';
import { claimBody, NODE, POINT_AT, pose, TIP } from './claimBody';
import { CLAIM_NOW } from './claimLook';
import { CLAIM_LINES_FRAG, CLAIM_LINES_VERT, CLAIM_POINT_FRAG, CLAIM_TIPS_FRAG, CLAIM_TIPS_VERT, CLAIM_VEIL_FRAG } from './shaders/claimLines';

export interface Preparer {
  prepare(o: THREE.Object3D, camera: THREE.Camera): Promise<void>;
}

export interface ClaimSky {
  /** What the night's shader reads of it (shaders/claimAir.ts). */
  readonly uniforms: Record<string, THREE.IUniform>;
  /** How much of it is in the sky now, 0 to 1. */
  readonly open: number;
  /** From here on whatever lens draws `sky` has the thing drawn first, for itself. */
  hang(sky: THREE.Mesh): void;
  /** Each frame: how it stands now, or null when it is not there. Before the frame's look is laid, if it can be: what answers it is a frame late otherwise. */
  update(state: ClaimNow | null): void;
  /** How far all the stars of the sky twinkle together (0: each as it likes), and how bright they are in that now, -1 to 1 (data/claimNights.ts `STARS_KEEP`). */
  keeps(share: number, measure: number): void;
  /** Its programs made ready while the world is quiet, so that nothing stutters when it comes. After the world's own (`warm`), never beside them. */
  warm(pipeline: Preparer, camera: THREE.Camera): Promise<void>;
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

/** The finest level of its lines of which anything is to be seen: a picture that shows no hairs need not lay them. */
export const finestOf = (now: Pick<ClaimNow, 'fine' | 'tips' | 'few'>): number => (now.tips > 0 && now.few > 0 ? 3 : Math.min(3, Math.max(0, Math.ceil(now.fine + 1.175) - 1)));

/** Whether it is its lines alone among the stars, and nothing else in the sky answers it (most of every later night): the night's shader has little to do then. */
export const bareOf = (now: ClaimNow): boolean => now.hush === 0 && now.clears === 0 && now.other === 0 && [...now.air, ...now.wider, ...now.cloud, now.low].every((c) => c[0] + c[1] + c[2] === 0);

const STEPS = 4; // pieces to a strip between two nodes
const KEPT = 3; // pictures it is drawn to are kept of so many sizes: the eye's, the water's, a mirror's

const rgb = (): { value: THREE.Vector3 } => ({ value: new THREE.Vector3() });
const pair = (): { value: [THREE.Vector3, THREE.Vector3] } => ({ value: [new THREE.Vector3(), new THREE.Vector3()] });

export function createClaimSky(): ClaimSky {
  const body = claimBody();
  CLAIM_NOW.state = null;

  // What its own programs are told (shaders/claimLines.ts): one set for all four.
  const told = {
    uBody: { value: new THREE.Matrix4() }, uLens: { value: new THREE.Vector2(1, 0.6) }, uHalf: { value: new THREE.Vector2(1, 1) }, uPixel: { value: 1 },
    uFarHue: rgb(), uOutHue: rgb(), uZone: { value: new THREE.Vector2(0, 40) }, uRimHue: rgb(), uVeinHue: rgb(), uVeilHue: rgb(), uStarHue: rgb(), uSparkHue: rgb(),
    uHow: { value: new THREE.Vector4() }, uRoot: rgb(), uHides: { value: 0 }, uNear: { value: new THREE.Vector2(58, 40) }, uSolid: { value: 0 }, uFront: rgb(), uBeat: rgb(),
    uSung: { value: Array.from({ length: 5 }, () => new THREE.Vector4()) }, uFew: { value: new THREE.Vector4() }, uPoint: { value: new THREE.Vector4() }, uAbout: { value: 1 },
  };
  // What the night's shader is told (shaders/claimAir.ts).
  const uniforms = {
    tClaim: { value: null as THREE.Texture | null }, tClaimKind: { value: null as THREE.Texture | null },
    uClaim: { value: new THREE.Vector4() }, uClaimBare: { value: 0 }, uClaimTo: { value: new THREE.Matrix3() }, uClaimLight: pair(), uClaimSky: rgb(), uClaimAir: pair(), uClaimOut: pair(), uClaimLow: rgb(),
    uClaimChange: { value: 0 }, uClaimHow: { value: new THREE.Vector4() }, uClaimNight: rgb(), uClaimRiver: rgb(), uClaimTurn: { value: new THREE.Vector4() }, uClaimKeeps: { value: new THREE.Vector2() }, uClaimAt: rgb(),
  };

  const nodes = new THREE.InstancedInterleavedBuffer(body.drawn, NODE, 1).setUsage(THREE.DynamicDrawUsage) as THREE.InstancedInterleavedBuffer;
  const ends = new THREE.InstancedInterleavedBuffer(body.tips, TIP, 1).setUsage(THREE.DynamicDrawUsage) as THREE.InstancedInterleavedBuffer;
  const shape = (corners: number[], index: number[]): THREE.InstancedBufferGeometry => {
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('corner', new THREE.Float32BufferAttribute(corners, 2));
    g.setIndex(index);
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), Infinity);
    return g;
  };
  const strip = shape(Array.from({ length: STEPS + 1 }, (_, i) => [i / STEPS, -1, i / STEPS, 1]).flat(), Array.from({ length: STEPS }, (_, i) => [0, 1, 2, 2, 1, 3].map((k) => k + 2 * i)).flat());
  for (const [name, at] of [['aPlace', 0], ['aWay', 4], ['aKind', 8], ['bPlace', NODE], ['bWay', NODE + 4], ['bKind', NODE + 8]] as const) strip.setAttribute(name, new THREE.InterleavedBufferAttribute(nodes, 4, at)); // (b: the node after it)
  const square = [[-1, -1, 1, -1, -1, 1, 1, 1], [0, 1, 2, 2, 1, 3]] as const;
  const stars = shape([...square[0]], [...square[1]]);
  stars.setAttribute('aTip', new THREE.InterleavedBufferAttribute(ends, 4, 0));
  stars.setAttribute('aOwn', new THREE.InterleavedBufferAttribute(ends, 4, 4));
  const root = new THREE.InstancedBufferAttribute(new Float32Array(4), 4).setUsage(THREE.DynamicDrawUsage) as THREE.InstancedBufferAttribute;
  const one = shape([...square[0]], [...square[1]]);
  one.setAttribute('aTip', root);
  one.setAttribute('aOwn', new THREE.InstancedBufferAttribute(new Float32Array(4), 4));
  one.instanceCount = 1;

  const stage = new THREE.Scene();
  const part = (geometry: THREE.BufferGeometry, vertexShader: string, fragmentShader: string, own: Record<string, THREE.IUniform>): THREE.Mesh => {
    const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
      uniforms: { ...told, ...own }, vertexShader, fragmentShader, glslVersion: THREE.GLSL3, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, // light over light, and a body before both
    }));
    mesh.frustumCulled = false;
    mesh.renderOrder = stage.children.length;
    stage.add(mesh);
    return mesh;
  };
  const veil = part(strip, CLAIM_LINES_VERT, CLAIM_VEIL_FRAG, { uWide: { value: 9 } });
  const lines = part(strip, CLAIM_LINES_VERT, CLAIM_LINES_FRAG, { uWide: { value: 0 } });
  const tips = part(stars, CLAIM_TIPS_VERT, CLAIM_TIPS_FRAG, { uSpan: { value: 4 } });
  const point = part(one, CLAIM_TIPS_VERT, CLAIM_POINT_FRAG, { uSpan: { value: 120 } });

  let now: ClaimNow | null = null;
  const pictures: { target: THREE.WebGLRenderTarget; used: number }[] = [];
  let draws = 0;
  /** What it is drawn to for a picture of this size and kind. */
  const pictureFor = (width: number, height: number, type: THREE.TextureDataType): THREE.WebGLRenderTarget => {
    let p = pictures.find(({ target: t }) => t.width === width && t.height === height && t.texture.type === type);
    if (!p) {
      if (pictures.length >= KEPT) pictures.splice(pictures.indexOf(pictures.reduce((a, b) => (b.used < a.used ? b : a))), 1)[0]!.target.dispose();
      p = { used: 0, target: new THREE.WebGLRenderTarget(width, height, { count: 2, type, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, depthBuffer: false }) };
      pictures.push(p);
    }
    p.used = ++draws;
    return p.target;
  };

  const lens = new THREE.Camera();
  lens.matrixAutoUpdate = lens.matrixWorldAutoUpdate = false;
  const [world, turn, view] = [new THREE.Matrix3(), new THREE.Matrix3(), new THREE.Matrix4()];
  const [size, was, at] = [new THREE.Vector2(), new THREE.Color(), new THREE.Vector3()];
  const clip = new THREE.Vector4();
  const draw = (renderer: THREE.WebGLRenderer, camera: THREE.Camera): void => {
    if (!now) return;
    const picture = renderer.getRenderTarget();
    const { x: width, y: height } = picture ? size.set(picture.width, picture.height) : renderer.getDrawingBufferSize(size);
    // from the body's axes to the lens: it stands about whoever looks, so the place of the lens does not count
    view.setFromMatrix3(world.copy(uniforms.uClaimTo.value).transpose());
    told.uBody.value.copy(camera.matrixWorldInverse).setPosition(0, 0, 0).multiply(view);
    at.set(0, 0, POINT_AT * (1 - now.near)).applyMatrix4(told.uBody.value);
    const ahead = -at.z / at.length(); // 1: the lens looks straight at the point; below 0, it lies behind
    clip.set(at.x, at.y, at.z, 1).applyMatrix4(camera.projectionMatrix);
    const lies = uniforms.uClaimAt.value.set((clip.x / clip.w) * 0.5 + 0.5, (clip.y / clip.w) * 0.5 + 0.5, now.shafts * Math.min(1, Math.max(0, (ahead - 0.1) / 0.3)));
    const seen = !uniforms.uClaimBare.value || (ahead > 0 && Math.abs(lies.x - 0.5) < 0.8 && Math.abs(lies.y - 0.5) < 0.8); // (small, and outside this picture)
    uniforms.uClaim.value.set(seen ? now.shown : 0, now.hush, 1 / width, 1 / height);
    if (!seen) return;
    const target = pictureFor(width, height, picture?.texture.type ?? THREE.UnsignedByteType);
    uniforms.tClaim.value = target.textures[0]!;
    uniforms.tClaimKind.value = target.textures[1]!;
    told.uLens.value.x = (height / 2) * camera.projectionMatrix.elements[5]!;
    told.uHalf.value.set(width / 2, height / 2);
    told.uPixel.value = Math.max(height / RENDER.height, 0.5);
    lens.projectionMatrix.copy(camera.projectionMatrix);
    const [alpha, clears, side, level] = [renderer.getClearAlpha(), renderer.autoClear, renderer.getActiveCubeFace(), renderer.getActiveMipmapLevel()];
    renderer.getClearColor(was);
    renderer.setRenderTarget(target);
    renderer.setClearColor(0x000000, 0);
    renderer.clear(true, false, false);
    renderer.autoClear = false;
    renderer.render(stage, lens);
    renderer.autoClear = clears;
    renderer.setClearColor(was, alpha);
    renderer.setRenderTarget(picture, side, level);
  };

  const set = (to: { value: THREE.Vector3 }, c: readonly [number, number, number]): void => void to.value.set(c[0], c[1], c[2]);
  const both = (to: { value: [THREE.Vector3, THREE.Vector3] }, c: readonly [readonly [number, number, number], readonly [number, number, number]]): void => c.forEach((x, i) => to.value[i]!.set(x[0], x[1], x[2]));
  /** Lays the body, and tells its programs and the night's how it stands. */
  const tell = (s: ClaimNow): void => {
    const laid = pose(body, { time: s.clock, open: s.open, near: s.near, close: s.close, swell: s.swell, taut: s.taut, drag: s.drag, finest: finestOf(s) });
    strip.instanceCount = laid.nodes;
    stars.instanceCount = laid.tips;
    for (const [buffer, floats] of [[nodes, (laid.nodes + 1) * NODE], [ends, laid.tips * TIP]] as const) {
      buffer.clearUpdateRanges();
      buffer.addUpdateRange(0, floats);
      buffer.needsUpdate = true;
    }
    const far = POINT_AT * (1 - s.near);
    root.setXYZ(0, 0, 0, far);
    root.needsUpdate = true;
    veil.visible = s.veil > 0;
    lines.visible = s.lines > 0;
    tips.visible = s.tips > 0 && s.few > 0;
    point.visible = s.point[0] + s.point[1] + s.point[2] > 0;
    for (const [to, c] of [[told.uFarHue, s.far], [told.uOutHue, s.out], [told.uRimHue, s.rim], [told.uVeinHue, s.vein], [told.uVeilHue, s.glow], [told.uStarHue, s.star], [told.uSparkHue, s.star], [uniforms.uClaimSky, s.behind], [uniforms.uClaimLow, s.low], [uniforms.uClaimNight, s.night], [uniforms.uClaimRiver, s.river]] as const) set(to, c);
    told.uZone.value.x = s.zone;
    told.uHow.value.set(s.lines, s.hides, s.veil, s.tips);
    told.uRoot.value.set(0, 0, far);
    told.uHides.value = s.thread;
    told.uSolid.value = s.solid;
    told.uFront.value.set(s.front, s.spark, s.fine);
    told.uBeat.value.set(s.drift, s.heart, s.beating);
    s.sung.forEach((n, i) => void told.uSung.value[i]?.set(...n));
    told.uFew.value.set(s.few, s.clock, 1 - s.still, s.front > POINT_AT ? s.other : 1); // (when it has gone back into its stars, those come again one after another)
    told.uPoint.value.set(...s.point, s.wide);
    told.uAbout.value = s.about;
    turn.set(Math.cos(s.roll), Math.sin(s.roll), 0, -Math.sin(s.roll), Math.cos(s.roll), 0, 0, 0, 1); // (its roll, taken back)
    uniforms.uClaimTo.value.multiplyMatrices(turn, claimFrame(s.bearing, s.elevation, world));
    uniforms.uClaimBare.value = bareOf(s) ? 1 : 0;
    both(uniforms.uClaimLight, s.cloud);
    both(uniforms.uClaimAir, s.air);
    both(uniforms.uClaimOut, s.wider);
    uniforms.uClaimChange.value = s.change;
    uniforms.uClaimHow.value.set(s.fails, s.torn, s.clock * 0.02, s.still);
    uniforms.uClaimTurn.value.set(s.clears, s.other, s.few, s.gaze);
  };

  return {
    uniforms,
    get open() {
      return now?.shown ?? 0;
    },
    hang(sky) {
      sky.onBeforeRender = (renderer, _scene, camera) => draw(renderer, camera);
    },
    update(state) {
      now = CLAIM_NOW.state = state && state.shown > 0.001 ? state : null;
      if (now) tell(now);
      else uniforms.uClaim.value.set(0, 0, 1, 1);
    },
    keeps: (share, measure) => void uniforms.uClaimKeeps.value.set(share, measure),
    warm: (pipeline, camera) => pipeline.prepare(stage, camera),
  };
}
