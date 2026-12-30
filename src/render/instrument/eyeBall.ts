/**
 * The eyeball in the HUD's dial, as it is drawn (docs/HUD.md "The mind"; eyeShaders.ts): the two eyes that are on show at a time, the one the mind has and the next one's skin coming round it, or
 * the one becoming the other. Everything about how it looks this frame comes in an `EyeFrame` (ui/mindEye.ts makes it).
 */
import * as THREE from 'three';
import { EYE_CELLS, EYE_FRAG, EYE_VERT, EYE_WATCHERS } from './eyeShaders';
import { EYE_IDS, type EyeId, type EyeModel } from './eyeModels';

/** How one eye becomes the next: it rolls right over, it breaks, it opens and swallows itself; or, with Reduced motion, it dissolves. */
export type EyeWay = 'roll' | 'break' | 'open' | 'fade';

export interface EyeFrame {
  time: number; // seconds
  /** The two on show: the better mind's eye and the worse's, how far the worse one's skin has come round from behind (0..1), and how far the one has become the other (0..1). */
  better: EyeId;
  worse: EyeId;
  creep: number;
  become: number;
  way: EyeWay;
  /** Radians: where it looks (right, up), how it is turned about that, and a turn right over, about an axis in the picture that lies so far round from the right. */
  yaw: number;
  pitch: number;
  twist: number;
  roll: number;
  over: number;
  /** The pupil: its width in the ball's radii, how far it has divided (0..1), along which line. */
  pupil: number;
  divided: number;
  divides: number;
  /** What is mirrored in it: a window, a flame; and how far the window is broken. */
  window: number;
  flame: number;
  broken: number;
  /** How much the iris burns; how much the gulf in the pit is open; what kindles in it. */
  burn: number;
  deep: number;
  kindle: number;
  /** How wide the pit stands, 1 as it was sculpted. */
  swell: number;
  /** The feelers: how far they are out, how far flung wide; and how far they lie over the case. */
  feel: number;
  splay: number;
  loose: number;
  /** The small eyes, three numbers each: which way it looks (right, up), how far it is open; and how far all of them look where the great one stares. */
  winks: Float32Array;
  stare: number;
  /** The light of the tube about it, and how strong. */
  gas: readonly [number, number, number];
  gasLight: number;
  beat: number;
}

/** The border where an eye's skin has come over the one before it: blood, black rot, the dark of the sea. */
const SEAMS: Readonly<Record<EyeId, readonly [number, number, number]>> = {
  lucid: [0.5, 0.2, 0.18],
  uneasy: [0.46, 0.07, 0.06],
  fractured: [0.13, 0.04, 0.05],
  unmoored: [0.07, 0.03, 0.12],
};

const clamp = (v: number, a = 0, b = 1): number => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, v: number): number => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

export interface EyeBall {
  readonly scene: THREE.Scene;
  readonly camera: THREE.Camera;
  /** `fit`: the ball's radius in halves of the picture it is drawn into. */
  set(f: EyeFrame, fit: number): void;
  dispose(): void;
}

export function createEyeBall(models: ReadonlyMap<EyeId, EyeModel>): EyeBall {
  const scene = new THREE.Scene();
  const camera = new THREE.Camera();
  const shared = {
    uTurn: { value: new THREE.Matrix3() },
    uFit: { value: 0.7 },
    uTime: { value: 0 },
    uPupil: { value: new THREE.Vector3(0.2, 0, 0) },
    uFeel: { value: new THREE.Vector2(1, 0) },
    uSwell: { value: 1 },
    uWink: { value: new Float32Array(EYE_WATCHERS * 3) },
    uStare: { value: 0 },
    uGas: { value: new THREE.Vector4(1, 1, 1, 0) },
    uGlint: { value: new THREE.Vector3(1, 0, 0) },
    uBurn: { value: 0 },
    uDeep: { value: new THREE.Vector2(1, 0) },
    uBeat: { value: 0 },
  };
  const own = (m: EyeModel) => ({
    uSkin: { value: m.skin },
    uDisc: { value: m.disc },
    uCells: { value: Array.from({ length: EYE_CELLS }, (_, i) => m.cells[i] ?? new THREE.Vector3(0, 0, 1)) },
    uWatch: { value: Array.from({ length: EYE_WATCHERS }, (_, i) => m.watchers[i] ?? new THREE.Vector4(0, 0, -1, 0.01)) },
    uScale: { value: 1 },
    uSide: { value: 0 },
    uCreep: { value: 0 },
    uFade: { value: 0 },
    uBreak: { value: 0 },
    uOpen: { value: 0 },
    uBare: { value: 0 },
    uDawn: { value: 1 },
    uSeam: { value: new THREE.Vector3() },
  });
  const made = new Map(EYE_IDS.map((id) => {
    const model = models.get(id)!;
    const mine = own(model);
    const material = new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader: EYE_VERT,
      fragmentShader: EYE_FRAG,
      uniforms: { ...shared, ...mine },
      side: THREE.DoubleSide,
      transparent: true, // (its pieces go as they fall)
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
    });
    const mesh = new THREE.Mesh(model.geometry, material);
    mesh.frustumCulled = false;
    mesh.matrixAutoUpdate = false;
    scene.add(mesh);
    return [id, { mesh, material, u: mine, model }] as const;
  }));

  const [turn, by, axis] = [new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Vector3()];

  return {
    scene,
    camera,
    set(f, fit) {
      turn.makeRotationY(f.yaw).multiply(by.makeRotationX(-f.pitch)).multiply(by.makeRotationZ(f.twist));
      if (f.roll) turn.premultiply(by.makeRotationAxis(axis.set(Math.cos(f.over), Math.sin(f.over), 0), f.roll));
      shared.uTurn.value.setFromMatrix4(turn);
      shared.uFit.value = fit;
      shared.uTime.value = f.time % 3600;
      shared.uPupil.value.set(f.pupil, f.divided, f.divides);
      shared.uFeel.value.set(f.feel, f.splay);
      shared.uSwell.value = f.swell;
      shared.uWink.value.set(f.winks);
      shared.uStare.value = f.stare;
      shared.uGas.value.set(...f.gas, f.gasLight);
      shared.uGlint.value.set(f.window, f.flame, f.broken);
      shared.uBurn.value = f.burn;
      shared.uDeep.value.set(f.deep, f.kindle);
      shared.uBeat.value = f.beat;

      const k = clamp(f.become);
      const rolls = f.way === 'roll';
      for (const [id, { mesh, u, model }] of made) {
        const [better, worse] = [id === f.better, id === f.worse && f.worse !== f.better];
        mesh.visible = better ? (rolls ? k < 0.5 : k < 1) : worse && (f.creep > 0.002 || k > 0);
        if (!mesh.visible) continue;
        mesh.renderOrder = better ? 1 : 0;
        u.uSide.value = worse ? 1 : 0;
        const becoming = k > 0 && k < 1;
        u.uSeam.value.set(...SEAMS[f.worse]);
        u.uScale.value = 1;
        u.uFade.value = u.uBreak.value = u.uOpen.value = 0;
        u.uDawn.value = 1;
        u.uBare.value = f.creep;
        if (better) {
          u.uCreep.value = f.worse === f.better ? 0 : f.creep;
          if (becoming && f.way === 'fade') u.uFade.value = k;
          if (becoming && f.way === 'break') u.uBreak.value = k;
          if (becoming && f.way === 'open') u.uOpen.value = Math.asin(model.disc.x) * 1.04 + (Math.PI - 0.25) * smooth(0.04, 0.8, k) ** 1.15;
        } else {
          const all = k >= 1 || (becoming && (f.way !== 'roll' || k >= 0.5));
          u.uCreep.value = all ? 9 : f.creep;
          if (becoming && (f.way === 'break' || f.way === 'open')) u.uScale.value = 1 - 0.045 * smooth(0, 0.12, k) * (1 - smooth(0.55, 1, k)); // (it lies under the other)
          if (becoming && f.way === 'open') u.uDawn.value = smooth(0.34, 0.97, k) * 0.999;
          if (becoming && f.way === 'break') u.uDawn.value = (0.12 + 0.88 * smooth(0.08, 0.7, k)) * 0.999;
        }
      }
    },
    dispose() {
      for (const { mesh, material } of made.values()) {
        scene.remove(mesh);
        material.dispose();
      }
    },
  };
}
