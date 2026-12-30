/**
 * The world coming apart between two places, and together again (2026-12-28; docs/VEIL.md, shaders/passage.ts): drawn over the picture as it is
 * shown, before it is spread over the screen (render/pipeline.ts), and only while a journey is on. Where nothing stands the picture is clear, and
 * the page shows what lies under the game's canvas: the deep (ui/deep.ts).
 */

import * as THREE from 'three';
import type { PassageLook } from '../data/passage';
import { GRAINS_FRAG, GRAINS_VERT, PASSAGE_VERT, STANDS_FRAG, WHEN_FRAG } from './shaders/passage';

/** A moment of it. */
export interface Stand {
  readonly look: PassageLook;
  /** 1: it comes apart; -1: it comes together. */
  readonly go: 1 | -1;
  /** Seconds since it began, and how long it takes. */
  readonly at: number;
  readonly long: number;
  /** What it closes on (and opens about), in the world. */
  readonly heart: { readonly x: number; readonly y: number; readonly z: number };
  /** Where the sky opens and what has let go is drawn: a share of the picture, from its bottom left. */
  readonly eye: readonly [number, number];
  /** The light of it (0..1 a channel); none: the game's violet. */
  readonly light?: readonly [number, number, number];
  /** Who goes last, and is there first: the investigator (nobody: whoever is there goes with the rest). */
  readonly who?: Body | null;
  /** Seconds in at which they are there, all of them at once and with no fire: they were seen to come to that very place in the water behind (render/deep/walker.ts). None said: they come as all else does. */
  readonly lands?: number;
  /** Which way the gate looks that is walked into, whose middle is the heart: its window lets the water's light through, where all else flies. */
  readonly pane?: { readonly x: number; readonly z: number };
  readonly seed: number;
  /** Nothing flies or trembles (Settings: Reduced motion). */
  readonly calm?: boolean;
}

/** Where one stands (the soles), and how far about there, and how high, is theirs (m). */
export interface Body {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly around: number;
  readonly tall: number;
  /** ...and how far on from there, and which way (m): what carries them is before them. */
  readonly ahead?: { readonly x: number; readonly z: number };
}

export interface Passage {
  /** What stands of the world; null: all of it, and nothing is drawn here. */
  stand: Stand | null;
  readonly scenes: readonly THREE.Scene[];
  setSize(w: number, h: number): void;
  /** Draws the moment into a picture of its own, and gives that. */
  render(renderer: THREE.WebGLRenderer): THREE.Texture;
}

/** Rows of pixels that fly: a picture of the screen's own size sends off every so many. */
const ROWS = 400;
/** Seconds of its way that a pixel in flight is drawn out over. */
const STREAK = 0.022;

/** Where the camera was as the picture was drawn: the post pass's own uniforms (render/postPass.ts). */
export interface Seen {
  readonly uProjInv: { value: THREE.Matrix4 };
  readonly uCamWorld: { value: THREE.Matrix4 };
}

export function createPassage(picture: THREE.Texture, depth: THREE.Texture | null, seen: Seen, width: number, height: number): Passage {
  const plain = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false } as const;
  const when = new THREE.WebGLRenderTarget(width, height, { ...plain, depthBuffer: false });
  const out = new THREE.WebGLRenderTarget(width, height, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, depthBuffer: true });
  const shared = {
    tPicture: { value: picture },
    tDepth: { value: depth },
    uSize: { value: new THREE.Vector2(width, height) },
    uEye: { value: new THREE.Vector2() },
    uAt: { value: 0 },
    uLong: { value: 1 },
    uGo: { value: 1 },
    uCalm: { value: 0 },
    tWhen: { value: when.texture },
    uLight: { value: new THREE.Vector3() },
    uHeat: { value: 0 },
  };
  const order = { ...shared, uProjInv: seen.uProjInv, uCamWorld: seen.uCamWorld, uHeart: { value: new THREE.Vector3() }, uOrder: { value: new THREE.Vector4() }, uHold: { value: new THREE.Vector2() }, uSeed: { value: 0 }, uWho: { value: new THREE.Vector4() }, uTall: { value: 1 }, uAhead: { value: new THREE.Vector2() }, uLands: { value: -1 }, uPane: { value: new THREE.Vector2() } };
  const grains = { ...shared, uMove: { value: new THREE.Vector4() }, uPull: { value: 0 }, uStep: { value: STREAK }, uGrid: { value: new THREE.Vector3(1, 1, 1) } };
  const camera = new THREE.Camera();
  const triangle = new THREE.BufferGeometry();
  triangle.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const over = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>, depthWrite: boolean): THREE.Scene => {
    const mesh = new THREE.Mesh(triangle, new THREE.ShaderMaterial({ uniforms, vertexShader: PASSAGE_VERT, fragmentShader, depthTest: depthWrite, depthFunc: THREE.AlwaysDepth, depthWrite }));
    mesh.frustumCulled = false;
    const scene = new THREE.Scene();
    scene.add(mesh);
    return scene;
  };
  const whenScene = over(WHEN_FRAG, order, false);
  const standScene = over(STANDS_FRAG, shared, true);
  const lines = new THREE.BufferGeometry(); // (no corners of its own: each is reckoned from its number)
  const flying = new THREE.LineSegments(lines, new THREE.ShaderMaterial({ uniforms: grains, vertexShader: GRAINS_VERT, fragmentShader: GRAINS_FRAG }));
  flying.frustumCulled = false;
  const grainScene = new THREE.Scene();
  grainScene.add(flying);

  const fit = (w: number, h: number): void => {
    const apart = Math.max(1, Math.round(h / ROWS));
    const [across, down] = [Math.floor(w / apart), Math.floor(h / apart)];
    grains.uGrid.value.set(across, down, apart);
    lines.setDrawRange(0, across * down * 2);
    shared.uSize.value.set(w, h);
  };
  fit(width, height);
  const passage: Passage = {
    stand: null,
    scenes: [whenScene, standScene, grainScene],
    setSize(w, h) {
      when.setSize(w, h);
      out.setSize(w, h);
      fit(w, h);
    },
    render(renderer) {
      const s = passage.stand;
      if (!s) return picture;
      const { look } = s;
      const size = shared.uSize.value;
      shared.uAt.value = s.at;
      shared.uGo.value = s.go;
      shared.uLong.value = s.long;
      shared.uCalm.value = s.calm ? 1 : 0;
      shared.uEye.value.set(s.eye[0] * size.x, s.eye[1] * size.y);
      shared.uLight.value.set(...(s.light ?? [0, 0, 0]));
      order.uHeart.value.set(s.heart.x, s.heart.y, s.heart.z);
      order.uOrder.value.set(look.near, look.sky, look.land, look.ink);
      order.uHold.value.set(look.lights, look.pull);
      order.uSeed.value = s.seed;
      order.uWho.value.set(s.who?.x ?? 0, s.who?.y ?? 0, s.who?.z ?? 0, s.who?.around ?? 0);
      order.uTall.value = s.who?.tall ?? 1;
      order.uAhead.value.set(s.who?.ahead?.x ?? 0, s.who?.ahead?.z ?? 0);
      order.uLands.value = s.lands ?? -1;
      order.uPane.value.set(s.pane?.x ?? 0, s.pane?.z ?? 0);
      shared.uHeat.value = look.heat;
      grains.uMove.value.set(look.life, look.flight, look.twist, look.threads);
      grains.uPull.value = look.pull;
      const [was, auto] = [renderer.getRenderTarget(), renderer.autoClear];
      renderer.autoClear = false;
      renderer.setRenderTarget(when);
      renderer.render(whenScene, camera);
      renderer.setRenderTarget(out);
      renderer.clearDepth();
      renderer.render(standScene, camera);
      if (!s.calm) renderer.render(grainScene, camera);
      renderer.setRenderTarget(was);
      renderer.autoClear = auto;
      return out.texture;
    },
  };
  return passage;
}
