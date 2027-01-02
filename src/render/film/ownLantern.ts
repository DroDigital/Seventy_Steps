/**
 * The investigator's own lantern in a film (2027-01-01): the one he carries in the game (render/lanternModel.ts), drawn by the very programs the game draws it with (render/lanternBody.ts) and burning by
 * the same worked fire (render/lanternFire.ts), so that what Armitage puts into his hand is what he has at his belt when he wakes. What is a film's own about it: it stands on its foot, which is
 * its nought here (the game's is the ring at his belt); it is carried by its bail, which the game hangs from a chain with no room under it for a hand, and which is drawn up for that, its wire as thick
 * as it was; its bail and the wheel of its wick move; its brass and its glass mirror the room of the set (filmAround.ts) and not the land by night; and the set's lamps light it, but for the one
 * that stands for its own flame, which its own programs tell better from so near.
 *
 * Its fire goes by the scene's seconds: it is worked from before the scene begins, in steps of its own, so that the same moment is the same fire whoever asks for it. Render only.
 */

import * as THREE from 'three';
import { LANTERN_METAL } from '../../data/lanternLook';
import { LANTERN_FIRE } from '../../data/lanternFire';
import { FLAME_MARK } from '../flames';
import { flameRampValues } from '../flameRamp';
import { lanternNumbers, type LanternNumbers } from '../lanternBody';
import { newLanternFire, stepFire, type FireWeather, type LanternFire } from '../lanternFire';
import { lanternModel, type LanternModel } from '../lanternModel';
import { FILM_LOOK_GLSL } from '../shaders/filmLook';
import { LANTERN_FLAME_BODY, LANTERN_FLAME_LIGHT, LANTERN_FLAME_SHADE, LANTERN_FLAME_VERT } from '../shaders/lanternFlame';
import { LANTERN_FONT_FRAG } from '../shaders/lanternFont';
import { LANTERN_CLEAR_VERT, LANTERN_GLOBE_FRAG } from '../shaders/lanternGlass';
import { LANTERN_ABOUT_GLSL, LANTERN_METAL_FRAG, LANTERN_METAL_VERT } from '../shaders/lanternMetal';
import { worldUniforms } from '../worldMaterial';
import type { Moment } from './filmSet';
import { casts } from './setKit';

/** The measures the sets go by, metres over its foot: the flame, the top of its bail, what the bail turns in and hangs from; where the wheel of its wick is, and the way of its shaft. */
export const LAMP = { flame: 0.1141, top: 0.344, ears: 0.1992, wheel: [0.0474, 0.0703, 0.0278], shaft: [0.826, 0, 0.564] } as const;
/** Metres its foot hangs under the ring at his belt (tools/lantern/shapes.py PIVOT); and half as thick as the bail's wire is. */
const [FOOT, WIRE] = [0.347, 0.0022];
/** The middle of the oil in its tank, over its foot. */
const OIL = 0.033;

// --- its parts ----------------------------------------------------------------------------------------------------------------------------------------------------------

/** Which loose piece each of its points is of: those that share a place, or a face, are of one. */
function piecesOf(g: THREE.BufferGeometry): Int32Array {
  const [at, index] = [g.getAttribute('position'), g.index!];
  const first = new Map<string, number>();
  const of = Int32Array.from({ length: at.count }, (_, v) => {
    const key = [at.getX(v), at.getY(v), at.getZ(v)].map((x) => Math.round(x * 1e5)).join();
    if (!first.has(key)) first.set(key, v);
    return first.get(key)!;
  });
  const root = (v: number): number => {
    while (of[v] !== v) v = of[v] = of[of[v]];
    return v;
  };
  for (let i = 0; i < index.count; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => root(index.getX(i + k)));
    of[b] = a;
    of[root(c)] = a;
  }
  return of.map((_, v) => root(v));
}

/** The line the bail's wire goes by in the game's lantern, over its foot: across and up, at `t` from one of its feet (0) to the other (pi) (tools/lantern/shapes.py `bail`). */
function lineAt(t: number): [number, number] {
  const [c, s] = [Math.cos(t), Math.abs(Math.sin(t))];
  const x = (0.0532 + 0.0046 * s ** 0.8 * Math.abs(c) ** 0.6) * Math.sign(c) * Math.abs(c) ** 0.8;
  return [1.2 * x, 1.2 * (0.166 + (0.2478 - 0.0062 - 0.166) * s ** 0.8 + 0.0062 * Math.exp(-((Math.abs(x) / 0.0085) ** 1.5)))];
}

/** The bail drawn up so that a hand goes under it: its line from its feet up to `LAMP.top`, and the wire about that line as it was. Turns the points `mine` of these in their places. */
function drawnUp(at: THREE.BufferAttribute, looks: THREE.BufferAttribute, mine: readonly number[]): void {
  const line = Array.from({ length: 2001 }, (_, i) => lineAt((i / 2000) * Math.PI));
  const top = line.reduce((most, [, y]) => Math.max(most, y), 0);
  const high = line.map(([x, y]): [number, number] => [x, LAMP.ears + ((y - LAMP.ears) * (LAMP.top - WIRE - LAMP.ears)) / (top - LAMP.ears)]);
  const way = (l: readonly [number, number][], i: number): number => {
    const [a, b] = [l[Math.max(0, i - 1)], l[Math.min(l.length - 1, i + 1)]];
    return Math.atan2(b[1] - a[1], b[0] - a[0]);
  };
  for (const v of mine) {
    const [x, y] = [at.getX(v), at.getY(v) + FOOT];
    let [near, least] = [0, Infinity];
    line.forEach(([lx, ly], i) => {
      const d = (lx - x) ** 2 + (ly - y) ** 2;
      if (d < least) [near, least] = [i, d];
    });
    const turn = way(high, near) - way(line, near);
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
    const [ox, oy] = [x - line[near][0], y - line[near][1]];
    at.setXY(v, high[near][0] + cos * ox - sin * oy, high[near][1] + sin * ox + cos * oy - FOOT);
    const [nx, ny] = [looks.getX(v), looks.getY(v)];
    looks.setXY(v, cos * nx - sin * ny, sin * nx + cos * ny);
  }
}

export type LanternPieces = Readonly<Record<'whole' | 'bail' | 'wheel', THREE.BufferGeometry>>;
/** Its brass in the three parts of it that move apart: they share what the points carry with the game's own, but for the bail's places. */
export function lanternPieces(metal: THREE.BufferGeometry): LanternPieces {
  const [at, wire, index] = [metal.getAttribute('position'), metal.getAttribute('aWire'), metal.index!];
  const of = piecesOf(metal);
  const sums = new Map<number, { n: number; sum: THREE.Vector3; seen: boolean }>();
  of.forEach((piece, v) => {
    const p = sums.get(piece) ?? { n: 0, sum: new THREE.Vector3(), seen: false };
    sums.set(piece, p);
    p.n++;
    p.sum.add(new THREE.Vector3(at.getX(v), at.getY(v) + FOOT, at.getZ(v)));
    p.seen ||= wire.getX(v) > 0; // (the one wire that is kept a pixel wide however far off it is: its handle)
  });
  const knob = new THREE.Vector3(...LAMP.wheel);
  const is = new Map([...sums].map(([piece, { n, sum, seen }]) => [piece, seen ? 'bail' : sum.divideScalar(n).distanceTo(knob) < 0.0045 ? 'wheel' : 'whole'] as const));
  const faces = { whole: [] as number[], bail: [] as number[], wheel: [] as number[] };
  for (let i = 0; i < index.count; i += 3) for (let k = 0; k < 3; k++) faces[is.get(of[index.getX(i)])!].push(index.getX(i + k));
  const part = (name: keyof LanternPieces): THREE.BufferGeometry => {
    const g = new THREE.BufferGeometry();
    for (const [key, a] of Object.entries(metal.attributes)) g.setAttribute(key, a);
    g.setIndex(faces[name]);
    return g;
  };
  const [whole, bail, wheel] = [part('whole'), part('bail'), part('wheel')];
  const [places, looks] = [at.clone() as THREE.BufferAttribute, metal.getAttribute('normal').clone() as THREE.BufferAttribute];
  drawnUp(places, looks, [...new Set(faces.bail)]);
  bail.setAttribute('position', places);
  bail.setAttribute('normal', looks);
  return { whole, bail, wheel };
}

// --- its programs -------------------------------------------------------------------------------------------------------------------------------------------------------

/** What stands about it: the room, as it is seen from there, the more blurred the rougher what it is seen in. */
const ROOM_ABOUT = /* glsl */ `
uniform samplerCube uAround;
vec3 aboutIt(vec3 d, float rough) {
  return textureLod(uAround, d, 6.5 * rough).rgb;
}
`;
/** No light on it is brighter than its flame, which it mirrors. (Half a pixel of a wire beside the flame came out five hundred times as bright, and the passes over the picture made a black dot of it.) */
const BRIGHTEST = 6;
/** One of the game's programs as a film draws it (shaders/filmLook.ts): what is solid is drawn for its depth alone first; what is not, and what burns, not at all then. */
function filmed(frag: string, as: 'solid' | 'clear' | 'fire'): string {
  const begins = as === 'solid' ? 'if (uDepthOnly > 0.5) {\n    gl_FragColor = vec4(0.0);\n    return;\n  }\n  filmLook();' : as === 'clear' ? 'if (uDepthOnly != 0.0) discard;' : 'if (uDepthOnly > 0.5) discard;';
  const whole = frag.replace(LANTERN_ABOUT_GLSL, ROOM_ABOUT).replace('void main() {', `void main() {\n  ${begins}`);
  const end = whole.lastIndexOf('}');
  return `${FILM_LOOK_GLSL}${whole.slice(0, end)}  gl_FragColor.rgb = clamp(gl_FragColor.rgb, 0.0, ${BRIGHTEST.toFixed(1)});\n${whole.slice(end)}`;
}

const GLASS = {
  blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  transparent: true, depthWrite: false,
} as const;
const MARK = { ...GLASS, blendSrc: THREE.ZeroFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.ZeroFactor } as const;
const CARD = { side: THREE.DoubleSide, forceSinglePass: true } as const;

/** What is drawn of one of its parts: its shape, and each program it is drawn by with its place in the order. */
interface Drawn { name: string; geo: THREE.BufferGeometry; material: THREE.ShaderMaterial; order: number; clear?: boolean }
/** The flame as a part sees it, in that part's own frame: the wick, and its tip. */
type Seen = Pick<LanternNumbers, 'uWick' | 'uTip'>;
const PARTS = ['whole', 'shutter', 'bail', 'wheel'] as const;

interface Made {
  model: LanternModel;
  now: LanternNumbers;
  /** The set's lamps without the one that stands for its flame. */
  others: THREE.Vector3[];
  res: THREE.Vector2;
  seen: Readonly<Record<(typeof PARTS)[number], Seen>>;
  drawn: Readonly<Record<(typeof PARTS)[number], readonly Drawn[]>>;
}
let made: Made | null = null;

/** Its programs and its parts, kept from film to film: they share the game's own pages and points. */
function lanternParts(model: LanternModel): Made {
  if (made?.model === model) return made;
  const now = lanternNumbers(model);
  now.uTurned.value = 0;
  now.uMark.value = 1; // (a thing of the room, and not waxed: shaders/filmFinish.ts)
  const others = worldUniforms.uLampColors.value.map(() => new THREE.Vector3());
  const res = new THREE.Vector2(1, 1);
  const shared = {
    ...worldUniforms, ...now, uLampColors: { value: others }, uRes: { value: res },
    uSnap: { value: 0 }, uDisplace: { value: 0 }, uClipY: { value: -1e9 }, uGone: { value: new THREE.Vector4(0, 0, 0, 1) }, uWet: { value: 0 }, // (nothing of the world's own is done to it)
  };
  const program = (vertexShader: string, fragmentShader: string, uniforms: Record<string, THREE.IUniform>, o: Partial<THREE.ShaderMaterialParameters> = {}): THREE.ShaderMaterial => {
    const m = new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader, ...o, defines: { FILM: '', ...o.defines } });
    m.userData.kept = true; // (setKit.ts `letGo`)
    return m;
  };
  const pages = { uPageColour: { value: model.pages.colour }, uPageForm: { value: model.pages.form }, uPageLight: { value: model.pages.light }, uPageSize: { value: (model.pages.colour.image as { width: number }).width } };
  const seen = Object.fromEntries(PARTS.map((name) => [name, { uWick: { value: new THREE.Vector3() }, uTip: { value: new THREE.Vector3() } }])) as Record<(typeof PARTS)[number], Seen>;
  const brass = (name: (typeof PARTS)[number], geo: THREE.BufferGeometry, defines: Record<string, string> = {}): Drawn => ({
    name, geo, order: 0,
    material: program(LANTERN_METAL_VERT, filmed(LANTERN_METAL_FRAG, 'solid'), { ...shared, ...pages, ...seen[name], uGlow: now.uEmberGlow, uGlowMark: { value: FLAME_MARK } }, { defines }),
  });
  const clear = (name: string, geo: THREE.BufferGeometry, frag: string, order: number, o: Partial<THREE.ShaderMaterialParameters> = {}): Drawn => ({
    name, geo, order, clear: name === 'glass', material: program(LANTERN_CLEAR_VERT, filmed(frag, 'clear'), shared, { ...GLASS, ...o }), // (a tank of oil is not clear: it throws a shadow)
  });
  const card = new THREE.PlaneGeometry(1, 1);
  const fire = { ...shared, uFlameRamp: { value: flameRampValues() } };
  const burns = (frag: string, order: number, o: Partial<THREE.ShaderMaterialParameters>): Drawn => ({
    name: 'flame', geo: card, order, clear: true, material: program(LANTERN_FLAME_VERT, filmed(frag, 'fire'), fire, { ...GLASS, ...CARD, ...o }),
  });
  const { whole, bail, wheel } = lanternPieces(model.parts.metal);
  made = {
    model, now, others, res, seen,
    drawn: {
      whole: [ // (the order that makes glass of it: render/lanternBody.ts)
        brass('whole', whole),
        clear('glass', model.glass.globe, LANTERN_GLOBE_FRAG, 1.5, { side: THREE.BackSide, defines: { FAR_WALL: '' } }),
        clear('font', model.glass.font, LANTERN_FONT_FRAG, 1.6),
        burns(LANTERN_FLAME_SHADE, 1.9, { blendSrc: THREE.ZeroFactor }),
        burns(LANTERN_FLAME_LIGHT, 2, {}),
        burns(LANTERN_FLAME_BODY(FLAME_MARK), 3, { ...MARK, depthWrite: true }),
        clear('glass', model.glass.globe, LANTERN_GLOBE_FRAG, 3.5),
      ],
      shutter: [brass('shutter', model.parts.shutter)],
      bail: [brass('bail', bail, { CHAIN: '' })], // (a wire drawn up looks as its points say, and not as its page does)
      wheel: [brass('wheel', wheel)],
    },
  };
  return made;
}

// --- one that stands in a set -------------------------------------------------------------------------------------------------------------------------------------------

/** What is done to its fire at a second of its scene: how far its wick is up (0: it is out), and, if it is carried, how it is hurried along (in its own frame). */
export type Tended = Partial<FireWeather> & { gain: number };
/** How its fire is now: how strong its light is on what stands about it (1: it burns quietly), and where that comes from, in the world; and the middle of its oil, which glows with it. */
export interface Burning { light: number; at: THREE.Vector3; oil: THREE.Vector3 }

export interface HandLamp {
  root: THREE.Group;
  /** Its bail: 0 upright over it; let go of, it falls to a side by its turn about x. */
  bail: THREE.Object3D;
  /** The little wheel its wick is turned up by. */
  wheel: THREE.Object3D;
  /** Works its fire to this moment, once it hangs or stands as it does, and shows it in its glass, its oil and on its brass. `tone`: the colour of its light. */
  burn(m: Moment, tone: readonly [number, number, number], tended: (t: number) => Tended): Burning;
}

const [STEP, BEFORE] = [1 / 60, 8]; // seconds: how finely its fire is worked, and how long it has burnt when a scene begins (or been out: its wick is cold)
const STEADY = 0.35; // the share of the flame's own wander its light has: a room's shadows are not to run about with it
const [up, back, mid] = [new THREE.Vector3(), new THREE.Quaternion(), new THREE.Vector3()];

/** The lamp the investigator is given, standing on its foot at its own nought. */
export function handLamp(parent: THREE.Object3D): HandLamp {
  const root = new THREE.Group();
  root.name = 'lantern';
  const model = lanternModel(); // (filmStage.ts `bringFilm` has asked for it: a film goes on without, and has its light)
  const its = model && lanternParts(model);
  const wick = model?.wick ?? new THREE.Vector3(0, LAMP.flame - FOOT, 0);
  const own = new THREE.Group(); // the model's own frame, whose nought is the ring at his belt
  own.position.y = FOOT;
  root.add(own);
  /** What a part turns about, over the foot: its points keep the places they have in the model. */
  const pivots: Record<(typeof PARTS)[number], THREE.Vector3> = { whole: new THREE.Vector3(0, FOOT, 0), shutter: new THREE.Vector3(0, FOOT, 0), bail: new THREE.Vector3(0, LAMP.ears, 0), wheel: new THREE.Vector3(...LAMP.wheel) };
  const inner = {} as Record<(typeof PARTS)[number], THREE.Object3D>;
  const turns = {} as Record<(typeof PARTS)[number], THREE.Object3D>;
  const flames: THREE.Object3D[] = [];
  for (const name of PARTS) {
    const turn = (turns[name] = new THREE.Group());
    turn.name = name;
    turn.position.copy(pivots[name]).sub(own.position);
    const held = (inner[name] = new THREE.Group());
    held.position.copy(turn.position).negate();
    if (name === 'shutter') held.position.y += model?.shutter.high ?? 0; // (it waits up in the chimney)
    turn.add(held);
    own.add(turn);
    for (const { name: what, geo, material, order, clear } of its?.drawn[name] ?? []) {
      const mesh = new THREE.Mesh(geo, material);
      mesh.name = what;
      mesh.renderOrder = order;
      mesh.userData.clear = clear; // (setKit.ts `casts`)
      if (what === 'flame') {
        mesh.frustumCulled = false; // (where it stands is its program's to say)
        flames.push(mesh);
      }
      mesh.onBeforeRender = (renderer) => {
        const target = renderer.getRenderTarget();
        if (target) its!.res.set(target.width, target.height);
        const [lamps, colours] = [worldUniforms.uLamps.value, worldUniforms.uLampColors.value];
        const ownLight = ({ x, y, z }: THREE.Vector4): boolean => [burning.at, burning.oil].some((p) => Math.hypot(x - p.x, y - p.y, z - p.z) < 0.03);
        its!.others.forEach((c, i) => (ownLight(lamps[i]) ? c.set(0, 0, 0) : c.copy(colours[i])));
      };
      held.add(mesh);
    }
  }
  parent.add(casts(root));

  let fire: LanternFire = newLanternFire();
  let [scene, steps] = ['', 0];
  const burning: Burning = { light: 0, at: new THREE.Vector3(), oil: new THREE.Vector3() };
  return {
    root,
    bail: turns.bail,
    wheel: turns.wheel,
    burn(m, tone, tended) {
      const till = Math.round(m.t / STEP);
      if (scene !== m.scene.id || till < steps) {
        fire = newLanternFire();
        [scene, steps] = [m.scene.id, -Math.round(BEFORE / STEP)];
      }
      for (; steps < till; steps++) stepFire(fire, { ax: 0, az: 0, jolt: 0, air: 0, rain: 0, ...tended(steps * STEP) }, STEP);
      const burns = fire.heat > 0.04;
      root.updateWorldMatrix(true, true);
      burning.light = burns ? fire.cast : 0;
      burning.at.copy(own.localToWorld(mid.set(wick.x + STEADY * fire.middle[0], wick.y + Math.max(fire.middle[1], 0.008), wick.z + STEADY * fire.middle[2])));
      root.localToWorld(burning.oil.set(0, OIL, 0));
      if (!its) return burning;

      const { now, seen } = its;
      for (const f of flames) f.visible = burns;
      now.uTip.value.set(wick.x + fire.tip[0], wick.y + Math.max(fire.tall, 0.006), wick.z + fire.tip[2]);
      for (let k = 0; k < LANTERN_FIRE.nodes; k++) now.uChain.value[k].set(fire.lean[k * 2], fire.lean[k * 2 + 1], fire.swell[k]);
      now.uShape.value.set(Math.max(fire.tall, 0.006), fire.wide, fire.stir, Math.min(1.25, 0.25 + 0.75 * fire.heat));
      now.uFire.value.set(...tone).multiplyScalar(fire.light);
      now.uEmberGlow.value.set(...LANTERN_METAL.ember).multiplyScalar(fire.ember * (burns ? 0.75 : 1));
      for (const name of PARTS) { // the flame as each part sees it, turned as that is
        const into = inner[name].matrixWorld.clone().invert().multiply(own.matrixWorld);
        seen[name].uWick.value.copy(wick).applyMatrix4(into);
        seen[name].uTip.value.copy(now.uTip.value).applyMatrix4(into);
      }
      up.set(0, 1, 0).applyQuaternion(root.getWorldQuaternion(back).invert());
      now.uSlop.value.set(-up.x / up.y, -up.z / up.y).multiplyScalar(0.6); // (the oil's face stays all but level as the lantern leans)
      return burning;
    },
  };
}
