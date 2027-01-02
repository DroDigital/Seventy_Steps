/**
 * The canvas the afflictions' gauges are drawn on (docs/AFFLICTION_LOOKS.md §4, "The gauges"; 2027-01-02): one for all of them, as large as those that stand ask, with a context of its own as the HUD's other instrument has (stage.ts);
 * where there is none to be had it gives nothing, while it is lost `ready` says so, and the style sheet's plain runs stand in (ui/hudCss.ts AILS). Its programs are made while the game loads, so that the first wound
 * waits for none. It draws what it is told and knows nothing of the game.
 */

import * as THREE from 'three';
import { PHIAL, PHIAL_MATTERS, type PhialMatter } from '../../data/gaugeTuning';
import { PIECE_VERT } from './glassShaders';
import { phialFrag } from './phialShaders';

/** One gauge as it stands now. */
export interface PhialFrame {
  matter: PhialMatter;
  /** The middle of its well on the canvas's page, and how long its glass is. */
  x: number;
  y: number;
  long: number;
  /** How much of it all is to be seen. */
  seen: number;
  /** 0..1: what has gathered, what is left of what has hold of him, what it was a moment ago; and how far it has hold. */
  fill: number;
  rest: number;
  was: number;
  lit: number;
  /** It rises (1) or runs off (-1); seconds since it took hold; how far a dose has ended it; the heart's strokes so far. */
  flow: number;
  took: number;
  ends: number;
  beat: number;
}

export interface PhialStage {
  readonly canvas: HTMLCanvasElement;
  /** It can draw: its programs are made and its context is there. */
  readonly ready: boolean;
  /** `sharp`: the screen's pixels to one of the HUD's. */
  draw(frames: readonly PhialFrame[], time: number, sharp: number): void;
}

const { rim, from, margin, finest } = PHIAL;
/** What is drawn about a gauge: fire over it, drops and icicles under it, its collar at the end. */
const ABOUT = { left: rim + 7, over: rim + 20, under: rim + 7, past: 16 } as const;

/** How large the page of the canvas is for these: across and down, in the HUD's pixels. */
export function phialPage(frames: readonly PhialFrame[]): { wide: number; tall: number } {
  let [wide, tall] = [0, 0];
  for (const f of frames) {
    wide = Math.max(wide, f.x + from + f.long);
    tall = Math.max(tall, f.y + rim);
  }
  return { wide: Math.ceil(wide + margin) + margin, tall: Math.ceil(tall + margin) + margin };
}

let stage: PhialStage | null | undefined;

/** The one stage of the page. */
export function phialStage(): PhialStage | null {
  if (stage === undefined) stage = createPhialStage();
  return stage;
}

function createPhialStage(): PhialStage | null {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false, premultipliedAlpha: true, stencil: false, depth: false, powerPreference: 'high-performance' });
  } catch {
    return null;
  }
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.setPixelRatio(1);
  renderer.setSize(8, 8, false);
  renderer.setClearColor(0x000000, 0);
  const canvas = renderer.domElement;
  const scene = new THREE.Scene();
  const flat = new THREE.Camera();
  const page = new THREE.Vector4();
  const time = { value: 0 };
  const fine = { value: 1 };
  let [lost, made] = [false, false];

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2));
  geometry.setIndex([0, 2, 1, 0, 3, 2]);
  geometry.boundingSphere = new THREE.Sphere();
  const pieces = new Map(
    PHIAL_MATTERS.map((matter) => {
      const u = { box: new THREE.Vector4(), at: new THREE.Vector4(), has: new THREE.Vector4(), goes: new THREE.Vector4() };
      const material = new THREE.RawShaderMaterial({
        glslVersion: THREE.GLSL3,
        vertexShader: PIECE_VERT,
        fragmentShader: phialFrag(matter),
        uniforms: { uTime: time, uPx: fine, uPage: { value: page }, uBox: { value: u.box }, uAt: { value: u.at }, uHas: { value: u.has }, uGoes: { value: u.goes } },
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
      scene.add(mesh);
      return [matter, { mesh, u }] as const;
    }),
  );
  let turn = 0; // (a context that comes back begins anew)
  /** Draws once with each program, one after another, and waits for it without holding the game up: some cards finish a program only when it first colours something, and that would be at the first wound. */
  const warm = (left: readonly PhialMatter[], mine: number): void => {
    if (mine !== turn || lost) return;
    const matter = left[0];
    if (!matter) {
      made = true;
      return;
    }
    for (const [which, { mesh, u }] of pieces) {
      mesh.visible = which === matter;
      u.box.set(-rim, -rim, rim * 4, rim * 2);
      u.at.set(0, 0, rim, 1);
      u.has.set(0.5, 0.5, 0.5, 1);
      u.goes.set(0, 0.1, 0, 0);
    }
    page.set(-rim, -rim, rim * 4, rim * 2);
    renderer.render(scene, flat);
    const gl = renderer.getContext() as WebGL2RenderingContext;
    const done = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush(); // (what is not sent off before the canvas is next cleared is never drawn)
    const wait = (): void => {
      if (mine !== turn || lost) return;
      if (done && gl.clientWaitSync(done, 0, 0) === gl.TIMEOUT_EXPIRED) return void setTimeout(wait, 16);
      gl.deleteSync(done);
      warm(left.slice(1), mine);
    };
    setTimeout(wait, 16);
  };
  const make = (): void => {
    made = false;
    const mine = ++turn;
    void renderer.compileAsync(scene, flat).then(() => warm(PHIAL_MATTERS, mine), () => undefined);
  };
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    lost = true;
  });
  canvas.addEventListener('webglcontextrestored', () => {
    lost = false;
    make();
  });
  make();

  return {
    canvas,
    get ready() {
      return made && !lost;
    },
    draw(frames, now, screen) {
      const sharp = Math.min(finest, Math.max(0.5, screen));
      const { wide, tall } = phialPage(frames);
      const [cw, ch] = [Math.round(wide * sharp), Math.round(tall * sharp)];
      if (canvas.width !== cw || canvas.height !== ch) {
        renderer.setSize(cw, ch, false);
        canvas.style.width = `${(cw / sharp).toFixed(3)}px`;
        canvas.style.height = `${(ch / sharp).toFixed(3)}px`;
      }
      page.set(-margin, -margin, cw / sharp, ch / sharp);
      time.value = now % 3600;
      fine.value = 1 / sharp;
      for (const { mesh } of pieces.values()) mesh.visible = false;
      for (const f of frames) {
        const { mesh, u } = pieces.get(f.matter)!;
        mesh.visible = f.seen > 0.002;
        mesh.renderOrder = -f.y; // (the fire of one goes up before the one over it)
        u.box.set(f.x - ABOUT.left, f.y - ABOUT.over, ABOUT.left + from + f.long + ABOUT.past, ABOUT.over + ABOUT.under);
        u.at.set(f.x, f.y, f.long, f.seen);
        u.has.set(f.fill, f.rest, f.was, f.lit);
        u.goes.set(f.flow, f.took, f.ends, f.beat);
      }
      renderer.render(scene, flat);
    },
  };
}
