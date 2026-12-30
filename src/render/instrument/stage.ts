/**
 * The HUD's instrument on a small canvas of its own (docs/HUD.md "How it is drawn"; 2026-12-29): the eyeball into a picture first (eyeBall.ts), then the two vessels, then the case with that
 * picture in it and the watch glass over it (glassShaders.ts). It has a context beside the game's; where there is none to be had `instrumentStage` gives nothing, and while it is lost `lost` says so
 * (ui/plainInstrument.ts stands in). It draws what a frame says (frames.ts) and knows nothing of the game.
 */

import * as THREE from 'three';
import { INSTRUMENT } from '../../data/instrumentTuning';
import { createEyeBall, type EyeBall } from './eyeBall';
import { eyeModels } from './eyeModels';
import type { InstrumentFrame } from './frames';
import { BLOOD_FRAG, BREATH_FRAG, DIAL_FRAG, PIECE_VERT } from './glassShaders';

export interface InstrumentStage {
  readonly canvas: HTMLCanvasElement;
  /** The context is gone for now. */
  readonly lost: boolean;
  /** `sharp`: the screen's pixels to one of the HUD's. */
  draw(f: InstrumentFrame, sharp: number): void;
}

const { dial, eye, blood, breath, margin, below, finest } = INSTRUMENT;
/** How much of the ball's picture the ball fills, and how much finer that picture is than the canvas: it is seen at half its size, so that its fibres and veins do not swim as it turns. */
const FIT = eye.radius / eye.reach;
const FINER = 2;
/** Half the side of the piece the case is drawn on: its shadow ends within it. */
const FACE = 61;

type Uniforms = Record<string, { value: unknown }>;

/** One flat piece with its own shader. */
function piece(scene: THREE.Scene, order: number, fragment: string, page: THREE.Vector4, shared: Uniforms, own: Uniforms): { box: THREE.Vector4; u: Uniforms; mesh: THREE.Mesh } {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2));
  geometry.setIndex([0, 2, 1, 0, 3, 2]);
  geometry.boundingSphere = new THREE.Sphere(); // (it lies in no space that has one)
  const box = new THREE.Vector4();
  const u: Uniforms = { ...shared, ...own, uBox: { value: box }, uPage: { value: page } };
  const material = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: PIECE_VERT,
    fragmentShader: fragment,
    uniforms: u,
    side: THREE.DoubleSide,
    depthTest: false,
    depthWrite: false,
    transparent: true,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = order;
  scene.add(mesh);
  return { box, u, mesh };
}

const stages = new Map<boolean, InstrumentStage | null>();

/** The stage of the investigator's instrument (`eyed`: its dial holds the eye) or of the companion's (its dial holds a plate): one of each to a page, as a page has only so many contexts to give. */
export function instrumentStage(eyed: boolean): InstrumentStage | null {
  if (!stages.has(eyed)) stages.set(eyed, createInstrumentStage(eyed));
  return stages.get(eyed) ?? null;
}

function createInstrumentStage(eyed: boolean): InstrumentStage | null {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false, premultipliedAlpha: true, stencil: false, depth: false, powerPreference: 'high-performance' });
  } catch {
    return null;
  }
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.setPixelRatio(1);
  renderer.setClearColor(0x000000, 0);
  renderer.autoClear = false;
  const canvas = renderer.domElement;
  let lost = false;
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    lost = true;
  });
  canvas.addEventListener('webglcontextrestored', () => void (lost = false));

  const scene = new THREE.Scene();
  const flat = new THREE.Camera();
  const page = new THREE.Vector4();
  const target = new THREE.WebGLRenderTarget(8, 8, { samples: 4, depthBuffer: true, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false });
  const shared: Uniforms = { uTime: { value: 0 }, uPx: { value: 1 } };
  const vessel = (): Uniforms => ({ uTube: { value: new THREE.Vector4() }, uFull: { value: new THREE.Vector4() } });
  const breathes = piece(scene, 0, BREATH_FRAG, page, shared, { ...vessel(), uBreath: { value: new THREE.Vector4() }, uFlow: { value: new THREE.Vector2() } });
  const bleeds = piece(scene, 1, BLOOD_FRAG, page, shared, { ...vessel(), uMoves: { value: new THREE.Vector4() }, uBody: { value: new THREE.Vector4() }, uBleeds: { value: 0 }, uBalm: { value: 0 } });
  const face = piece(scene, 2, DIAL_FRAG, page, shared, {
    uEye: { value: target.texture },
    uEyed: { value: eyed ? 1 : 0 },
    uMind: { value: new THREE.Vector4() },
    uGas: { value: new THREE.Vector3() },
    uCracks: { value: 0 },
    uBeat: { value: 0 },
    uLoose: { value: 0 },
  });
  face.box.set(dial.x - FACE, dial.y - FACE, FACE * 2, FACE * 2);

  let ball: EyeBall | null = null;
  let [wide, tall, fine] = [0, 0, 0];

  /** The canvas as large as the longest vessel asks. */
  const fit = (f: InstrumentFrame, sharp: number): void => {
    const w = Math.ceil(Math.max(dial.x * 2 + margin, blood.from + f.blood.length, breath.from + f.breath.length) + margin) + margin;
    const [cw, ch] = [Math.round(w * sharp), Math.round((below + margin) * sharp)];
    if (cw === wide && ch === tall) return;
    [wide, tall] = [cw, ch];
    renderer.setSize(cw, ch, false);
    canvas.style.width = `${(cw / sharp).toFixed(3)}px`;
    canvas.style.height = `${(ch / sharp).toFixed(3)}px`;
    page.set(-margin, -margin, cw / sharp, ch / sharp);
    shared.uPx.value = 1 / sharp;
    const side = Math.round(eye.reach * 2 * sharp * FINER);
    if (eyed && side !== fine) target.setSize((fine = side), side);
  };

  return {
    canvas,
    get lost() {
      return lost;
    },
    draw(f, screen) {
      if (lost) return;
      fit(f, Math.min(finest, Math.max(0.5, screen)));
      shared.uTime.value = f.time % 3600;
      const models = eyed && f.eye ? eyeModels() : null;
      if (models && !ball) ball = createEyeBall(models);
      if (ball && f.eye) {
        ball.set(f.eye, FIT);
        renderer.setRenderTarget(target);
        renderer.clear();
        renderer.render(ball.scene, ball.camera);
        renderer.setRenderTarget(null);
      }

      const { mind: m, blood: b, breath: s } = f;
      (face.u.uMind.value as THREE.Vector4).set(m.full, m.ghost, m.unrest, m.lamp);
      (face.u.uGas.value as THREE.Vector3).set(...m.colour);
      face.u.uCracks.value = m.cracks;
      face.u.uBeat.value = m.beat;
      face.u.uLoose.value = ball && f.eye ? f.eye.loose : 0;
      face.u.uEyed.value = eyed ? 1 : 0;

      const place = (p: typeof bleeds, at: { y: number; from: number; glass: number }, v: { out: number; length: number; full: number; was: number; film: number }): void => {
        p.mesh.visible = v.out > 0.001;
        const pad = 9;
        p.box.set(dial.x + 26, at.y - at.glass - pad, at.from - dial.x - 26 + v.length * v.out + pad + 7, (at.glass + pad) * 2);
        (p.u.uTube.value as THREE.Vector4).set(at.y, at.from, v.length, v.out);
        (p.u.uFull.value as THREE.Vector4).set(v.full, v.was, v.film, 0);
      };
      place(bleeds, blood, b);
      (bleeds.u.uMoves.value as THREE.Vector4).set(b.slosh, b.tilt, ...b.swell);
      (bleeds.u.uBody.value as THREE.Vector4).set(b.marks, b.would, b.mends, b.low);
      bleeds.u.uBleeds.value = b.bleeds;
      bleeds.u.uBalm.value = b.balm;
      place(breathes, breath, s);
      (breathes.u.uBreath.value as THREE.Vector4).set(s.winded, s.again, s.debt, s.refused);
      (breathes.u.uFlow.value as THREE.Vector2).set(s.flow, s.tide);
      renderer.clear();
      renderer.render(scene, flat);
    },
  };
}
