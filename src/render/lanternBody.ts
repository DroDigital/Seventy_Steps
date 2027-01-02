/**
 * The investigator's lantern put together (2026-12-28; docs/LANTERN.md "The body"): its brass, its chain and the shutter in its chimney, the globe and the font of glass, the
 * oil and the flame, each drawn by a program of its own over one set of numbers (`LanternBody.now`), which render/lanternView.ts sets by how it hangs and burns. It hangs from
 * his lantern's joint in place of the one baked with the rest of his kit: that one stays where this cannot be read.
 *
 * The order it is drawn in is what makes glass of it: the brass; then the far wall of the globe, with the flame's image in its hollow; the oil; the flame, which hides what is
 * behind it as every fire does (render/flames.ts); and last the globe's near wall, before the halos. Under all that is clear lies the picture's mark of a person's things, or the
 * light in the glass would be shown in the realm's colours beside brass that keeps its own.
 */
import * as THREE from 'three';
import { LANTERN_FIRE } from '../data/lanternFire';
import { LANTERN_FONT, LANTERN_LIGHTS, LANTERN_PAGE, LANTERN_TURN } from '../data/lanternLook';
import type { Figure } from './figures';
import { takesStone } from './figureStone';
import { flameRampValues } from './flameRamp';
import { FLAME_MARK } from './flames';
import { lanternModel, type LanternModel } from './lanternModel';
import { lanternCaster } from './lanternShape';
import { LANTERN_FLAME_BODY, LANTERN_FLAME_LIGHT, LANTERN_FLAME_SHADE, LANTERN_FLAME_VERT, LANTERN_HAZE_FRAG, LANTERN_HAZE_VERT } from './shaders/lanternFlame';
import { LANTERN_FONT_FRAG } from './shaders/lanternFont';
import { LANTERN_CLEAR_VERT, LANTERN_GLOBE_FRAG, LANTERN_MARK_FRAG } from './shaders/lanternGlass';
import { LANTERN_METAL_FRAG, LANTERN_METAL_VERT } from './shaders/lanternMetal';
import { blankMoonMap, worldUniforms } from './worldMaterial';

const v3 = (x = 0, y = 0, z = 0): THREE.Vector3 => new THREE.Vector3(x, y, z);

/** The numbers a lantern is drawn by now, one set for all of it. */
export function lanternNumbers(model: LanternModel) {
  const { wick, font, shutter, parts, glass } = model;
  parts.chain.computeBoundingBox();
  glass.globe.computeBoundingBox();
  const globe = glass.globe.boundingBox!;
  const plain = LANTERN_LIGHTS.plain;
  return {
    uWick: { value: wick.clone() },
    uTip: { value: wick.clone().setY(wick.y + LANTERN_FIRE.tall) },
    uFire: { value: v3(...plain.near) }, // its light, by its colour, as strong as it burns; none past a shutter that is down
    uTurned: { value: LANTERN_TURN.rest as number },
    uLong: { value: -parts.chain.boundingBox!.min.y },
    uDrum: { value: shutter.high },
    uHim: { value: new THREE.Vector4(-1, 0, 0, 0) },
    uHigh: { value: 0.7 },
    uGlobe: { value: new THREE.Vector2(globe.min.y, globe.max.y) },
    uSooty: { value: 0 },
    uBowl: { value: new THREE.Vector4(font.foot, font.head, font.radius + font.swell * 0.5, font.foot + (font.head - font.foot) * LANTERN_FONT.level) },
    uSlop: { value: new THREE.Vector2() },
    uOil: { value: new THREE.Vector4(...plain.oil, plain.shines) },
    uMurk: { value: new THREE.Vector2(plain.flecks, plain.thick) },
    uChain: { value: Array.from({ length: LANTERN_FIRE.nodes }, () => v3(0, 0, 1)) },
    uShape: { value: new THREE.Vector4(LANTERN_FIRE.tall, 1, 0, 1) },
    uSeed: { value: 0 },
    uHue: { value: 0 },
    uEmberGlow: { value: v3() }, // the wick's
    uStarGlow: { value: v3() }, // what comes through the shutter's stars
    uMark: { value: 0.75 },
    uOpen: { value: 0 }, // how far the cap of its tank is up (render/lanternPour.ts)
    uHaze: { value: LANTERN_PAGE.haze[0] as number },
  };
}
export type LanternNumbers = ReturnType<typeof lanternNumbers>;

export interface LanternBody {
  readonly model: LanternModel;
  /** Hangs from his lantern's joint: the chain, and in `turned` all that turns on it. */
  readonly group: THREE.Group;
  readonly turned: THREE.Group;
  readonly now: LanternNumbers;
  /** The passes the flame is drawn in: hidden when it is out. */
  readonly flames: readonly THREE.Mesh[];
  /** What stands for it in the shadow maps; none on a page of the menus. */
  readonly cast?: THREE.Mesh;
  /** The time its programs go by, seconds: the world's; on a page of the menus its own, which that page keeps. */
  readonly clock: THREE.IUniform<number>;
  /** Takes in a program made elsewhere that is this lantern's alone (lanternPour.ts): it is let go with the lantern's own. */
  adopt(m: THREE.Material): void;
  dispose(): void;
}

/** The light a page of the menus shows him in (render/showcase.ts), for a lantern shown there: none of the night's. */
function pageLight(share: number): Record<string, THREE.IUniform> {
  const w = worldUniforms;
  const none4 = (n: number): THREE.Vector4[] => Array.from({ length: n }, () => new THREE.Vector4());
  const lamps = w.uLamps.value.length;
  return {
    uRes: { value: new THREE.Vector2(1280, 1280) }, uSnap: { value: 0 }, uDisplace: { value: 0 }, uClipY: { value: -1e9 }, uGradeShare: { value: 0 }, uWet: { value: 0 },
    uAmbient: { value: v3(0.36, 0.36, 0.46).multiplyScalar(share) }, uHemi: { value: new THREE.Vector2(0.7, 1.3) }, uFill: { value: v3(0, 0, 0) },
    uLightDir: { value: v3(-0.62, 0.78, 0.66).normalize() }, uLightColor: { value: v3(1.62, 1.44, 1.18).multiplyScalar(share) }, uMoonRound: { value: 1 },
    uFogColor: { value: v3(0.44, 0.38, 0.62).multiplyScalar(share) }, uFogAmount: { value: 0 }, uFogNear: { value: 1e5 }, uFogFar: { value: 2e5 },
    uLanternPos: { value: v3() }, uLanternColor: { value: v3(1.2, 0.72, 0.34) },
    uLamps: { value: none4(lamps) }, uLampColors: { value: Array.from({ length: lamps }, () => v3()) }, uLampWindows: { value: none4(lamps) }, uLampPlane: { value: none4(lamps) }, uLampSlot: { value: Array.from({ length: lamps }, () => -1) },
    uLSAtlas: { value: null }, uShadow: { value: new THREE.Vector4() }, uShadowMap: { value: blankMoonMap }, uShadowFar: { value: new THREE.Vector4() }, uShadowFarMap: { value: blankMoonMap },
    uLShadow: { value: new THREE.Vector4() }, uLShadowMap: { value: null }, uLSlab: { value: new THREE.Vector4() }, uCage: { value: new THREE.Vector4() },
  };
}

/** What glass and oil are laid over the picture as: what they add is added, what they hide is hidden, and the picture's mark is left. */
const GLASS = {
  blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  transparent: true, depthWrite: false,
} as const;
const MARK = { ...GLASS, blendSrc: THREE.ZeroFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.ZeroFactor } as const;
const CARD = { side: THREE.DoubleSide, forceSinglePass: true } as const;
const CLASP = 0.0023; // metres the last link of a length of its chain reaches into what it holds (tools/lantern/shapes.py `chain`)

/** One lantern of this model. `shown`: on a page of the menus, in the page's light; `alone`: hung there by itself, in so much of that light and by so many more lengths of chain. */
export function buildLantern(model: LanternModel, shown = false, alone = { light: LANTERN_PAGE.worn, links: 0 }): LanternBody {
  const now = lanternNumbers(model);
  if (shown) now.uMark.value = 1; // (a page's picture says by it what is there)
  const page = shown ? pageLight(alone.light) : {};
  const pages = { uPageColour: { value: model.pages.colour }, uPageForm: { value: model.pages.form }, uPageLight: { value: model.pages.light }, uPageSize: { value: (model.pages.colour.image as { width: number }).width } };
  const clock: THREE.IUniform<number> = shown ? { value: 0 } : worldUniforms.uTime;
  const world = { ...worldUniforms, ...page, ...now, uTime: clock };
  const materials: THREE.Material[] = [];
  const made = (o: THREE.ShaderMaterialParameters): THREE.ShaderMaterial => {
    const m = new THREE.ShaderMaterial(o);
    materials.push(m);
    return m;
  };

  // The brass. One stone (figureStone.ts) lies on all of it.
  const stone = { value: new THREE.Vector4() };
  const metal = (defines: Record<string, string>, glow: THREE.IUniform): THREE.ShaderMaterial => {
    const m = made({
      uniforms: { ...world, ...pages, uGlow: glow, uGlowMark: { value: shown ? 1 : FLAME_MARK }, uEmissive: { value: 0 }, uCharacter: { value: 1 } },
      vertexShader: LANTERN_METAL_VERT, fragmentShader: LANTERN_METAL_FRAG, defines,
    });
    m.userData.emissive = 0;
    if (!shown) takesStone(m);
    if (m.uniforms.uStoneBody) m.uniforms.uStoneBody = stone;
    return m;
  };
  const group = new THREE.Group(), turned = new THREE.Group();
  group.name = 'lantern-body';
  group.add(turned);
  const add = (to: THREE.Object3D, name: string, geo: THREE.BufferGeometry, material: THREE.Material, order = 0): THREE.Mesh => {
    const mesh = new THREE.Mesh(geo, material);
    mesh.name = name;
    mesh.renderOrder = order;
    mesh.userData.lantern = true; // (what paints a figure's parts over leaves these: companionFigure.ts, finaleMan.ts, showcase.ts)
    to.add(mesh);
    return mesh;
  };
  add(turned, 'lantern', model.parts.metal, metal({}, now.uEmberGlow));
  add(group, 'chain', model.parts.chain, metal({ CHAIN: '' }, now.uEmberGlow));
  if (alone.links) {
    const still = metal({ CHAIN: '' }, now.uEmberGlow), long = now.uLong.value - CLASP;
    still.uniforms.uTurned = { value: 0 }; // (it turns by its last links alone)
    for (let k = 1; k <= alone.links; k++) {
      const more = add(group, 'chain', model.parts.chain, still);
      more.position.y = k * long;
      more.rotation.y = (k * Math.PI) / 2; // (three links to a length, each a quarter round from the last)
    }
  }
  add(turned, 'shutter', model.parts.shutter, metal({ SHUTTER: '' }, now.uStarGlow)).frustumCulled = false; // (it slides in its program)

  // The glass and the oil.
  const clear = (fragmentShader: string, o: Partial<THREE.ShaderMaterialParameters> = {}): THREE.ShaderMaterial => made({ uniforms: world, vertexShader: LANTERN_CLEAR_VERT, fragmentShader, ...GLASS, ...o });
  if (!shown) {
    const mark = clear(LANTERN_MARK_FRAG, MARK);
    add(turned, 'lantern-mark', model.glass.globe, mark, 1.4);
    add(turned, 'lantern-mark', model.glass.font, mark, 1.4);
  }
  add(turned, 'lantern-far', model.glass.globe, clear(LANTERN_GLOBE_FRAG, { side: THREE.BackSide, defines: { FAR_WALL: '' } }), 1.5);
  add(turned, 'lantern-font', model.glass.font, clear(LANTERN_FONT_FRAG), 1.6);
  add(turned, 'lantern-near', model.glass.globe, clear(LANTERN_GLOBE_FRAG), 3.5);

  // The flame, on a card its program stands before the eye: as render/flames.ts lays every fire.
  const card = new THREE.PlaneGeometry(1, 1);
  const fire = { ...world, uFlameRamp: { value: flameRampValues() } };
  const burns = (fragmentShader: string, o: Partial<THREE.ShaderMaterialParameters>): THREE.ShaderMaterial => made({ uniforms: fire, vertexShader: LANTERN_FLAME_VERT, fragmentShader, ...GLASS, ...CARD, ...o });
  const flames = [
    add(turned, 'lantern-flame-shade', card, burns(LANTERN_FLAME_SHADE, { blendSrc: THREE.ZeroFactor }), 1.9),
    add(turned, 'lantern-flame', card, burns(LANTERN_FLAME_LIGHT, {}), 2),
    add(turned, 'lantern-flame-body', card, burns(LANTERN_FLAME_BODY(shown ? 1 : FLAME_MARK), { ...MARK, depthWrite: true }), 3),
  ];
  if (shown) { // (over all of him: the eye's own dazzle, which the hand before it does not cut)
    const haze = made({
      uniforms: now, vertexShader: LANTERN_HAZE_VERT, fragmentShader: LANTERN_HAZE_FRAG, side: THREE.DoubleSide, transparent: true, depthWrite: false, depthTest: false,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    });
    flames.push(add(turned, 'lantern-haze', card, haze, 6));
  }
  for (const f of flames) f.frustumCulled = false; // (where it stands is its program's to say)

  const cast = shown ? undefined : lanternCaster();
  if (cast) turned.add(cast);
  return {
    model, group, turned, now, flames, cast, clock,
    adopt: (m) => void materials.push(m),
    dispose() {
      card.dispose();
      for (const m of materials) m.dispose();
    },
  };
}

/** Hangs the lantern from his belt, where it could be read: the one baked with his kit is taken off, but for the flame's own place, which stays where it is burning. Nothing where there is none. */
export function wearLantern(f: Figure, shown = false): void {
  const model = lanternModel();
  if (!model || !f.lantern || f.lamp) return;
  for (const name of ['lantern', 'chain']) f.lantern.getObjectByName(name)?.removeFromParent();
  const body = buildLantern(model, shown);
  f.lamp = body;
  f.lantern.add(body.group);
  if (f.flameMesh) f.flameMesh.visible = false;
  if (f.flame) {
    body.turned.add(f.flame);
    f.flame.position.copy(model.wick).y += LANTERN_FIRE.tall * 0.42;
    f.flame.quaternion.identity();
  }
  if (shown) return;
  for (const o of [...body.turned.children, ...body.group.children]) { // the gaze that turns him to stone has it too, and what is done to all his parts at once
    const m = o instanceof THREE.Mesh && (o.material as THREE.ShaderMaterial);
    if (m && m.uniforms?.uStoneBody) f.materials.push(m);
  }
}
