/**
 * The shadows of the lamps (round 35: only the lantern and the moon threw any, so a torch lit a pillar's far side as it lit its near). Three
 * lamps shared as many maps, each drawn toward the investigator: a brazier's light went through every pillar on its other side, and in a hall
 * lit by its own great lights all but one of them went through everything. Now (2026-12-27, asked: the light and the shadows are to be better by
 * far) the nearest eight lights, a stage's great ones first among them, each throw shadows all round: six faces about each, as a die has, in
 * one atlas (shaders/lampShadow.ts reads it), of the things' own shapes (render/casterScene.ts) and the foes'. A lamp keeps its place in it
 * while it is among them, its shadow comes in over a third of a second and goes as slowly, so none pops. Only the faces the eye can see into are drawn, a lamp's all
 * at once and from where its flame then stands, which is kept with them, so that the light and its shadows sway as one.
 *
 * A face a few frames old is still true of the ground, but not of who walks on it (2026-12-30, asked: "the investigator exhibits anomalous shadow
 * artifacts"): a body stepped into the shadow it had thrown some frames before, and flickered between lit and dark as it ran. So there are two
 * atlases: one keeps what stands, a few frames old, and the one the shaders read has that laid in it and whatever moves (render/casterMotion.ts,
 * render/silhouetteCasters.ts) drawn over it in every frame, in the faces it is before. Render only.
 */

import * as THREE from 'three';
import type { V3 } from '../core/geom';
import { LAMP_SHADOWS } from '../data/fxTuning';
import type { Ball, SortedCasters } from './casterMotion';
import { LAMP_CASTER, LANTERN_CASTER, SOLID } from './casterScene';
import { createPaneCopy } from './lampPanes';
import { LAMP_BLOCKS } from './shaders/lampShadow';
import { castSilhouettes } from './silhouetteCasters';
import { worldUniforms } from './worldMaterial';

/** A lamp that may cast: the slot it has among the shader's lamps, where it burns, and a key that is the same from frame to frame. */
export interface Caster {
  slot: number;
  x: number;
  y: number;
  z: number;
  key: string;
  /** The way its light goes out, a unit vector, if it has one (a window's, a great light's beam): no face looks where none of it falls. */
  aim?: V3;
  /** The cosine at the edge of what it lights about `aim` (0, unsaid: all that is before it). */
  open?: number;
  /** How far its light reaches, metres, where that is not a lamp's (a stage's great light: keyLights.ts). */
  far?: number;
  /** The half of its flame's breadth, metres (a torch's, unsaid): how soon the edge of a shadow goes soft. */
  broad?: number;
  /** The thing it burns through, which throws no shadow of its light (a pyre: propMeshes.ts gives it its number). */
  own?: number;
}

export interface LampShadows {
  enabled: boolean;
  /** How many lamps throw any, and how many faces of their maps are drawn afresh in a frame: fewer on a slow machine (render/autoQuality.ts `LAMP_RUNGS`). */
  most: number;
  budget: number;
  /** The lamps that may cast this frame, the first to be served first (worldLights.ts). */
  update(casters: readonly Caster[], dt: number): void;
  /** Draws what is due of them, of the casters told apart, for what `camera` sees. */
  render(renderer: THREE.WebGLRenderer, casters: SortedCasters, camera: THREE.Camera): void;
  /** What it draws besides the casters, to be compiled ahead. */
  readonly scene: THREE.Scene;
}

interface Held {
  key: string;
  rank: number; // its place in the line
  fade: number;
  at: THREE.Vector3;
  aim?: V3;
  open: number; // the cosine at the edge of what it lights about its aim
  far: number;
  broad: number;
  own: number;
  stood: THREE.Vector3; // where its flame was when they were
  drawn: number; // the frame its faces were last drawn on (before any: it is new)
  have: number; // which of its faces have been drawn since it was given its place, a bit to each
  fresh: number; // which were drawn in this frame, and are to be laid in the atlas that is read
  crossed: number; // which have a body that moves laid over them there
  sees: number; // which the eye sees into
  turn: number; // whose turn it is of those it does not
}

/** The six ways a lamp's faces look, in the order the shader has them: along, right and up. */
export const FACES = ([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]] as const).map((way) => {
  const along = new THREE.Vector3(...way);
  const up = way[1] ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0);
  const right = along.clone().cross(up);
  return { along, right, up, turned: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, up, along.clone().negate())) };
});
const ALL = (1 << FACES.length) - 1;
/** The ways looked at over a face, from its one side to the other, to tell whether any of a beam falls in it. */
const ACROSS = [-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1];
/** Whether any of what is lit about `aim`, out to the cosine `open`, falls within a lamp's face. */
export function fallsIn(f: (typeof FACES)[number], aim: V3, open: number): boolean {
  const { along: a, right: r, up: u } = f;
  for (const x of ACROSS) for (const y of ACROSS) {
    const c = (a.x + r.x * x + u.x * y) * aim.x + (a.y + r.y * x + u.y * y) * aim.y + (a.z + r.z * x + u.z * y) * aim.z;
    if (c / Math.hypot(1, x, y) + 0.01 >= open) return true; // (a hair more: it is looked at here and there)
  }
  return false;
}
const EDGE = Math.tan((LAMP_SHADOWS.fov * Math.PI) / 360); // how far to a side a face looks, a metre before it
const SLANT = Math.hypot(1, EDGE);
/** Whether any of a ball is before face `f` of a lamp at `from`, nearer than `far`. */
export function before(f: (typeof FACES)[number], from: V3, far: number, b: Ball): boolean {
  if (b.r === Infinity) return true;
  const [x, y, z] = [b.x - from.x, b.y - from.y, b.z - from.z];
  if (Math.hypot(x, y, z) > far + b.r) return false;
  const reach = EDGE * (x * f.along.x + y * f.along.y + z * f.along.z) + b.r * SLANT;
  return Math.abs(x * f.right.x + y * f.right.y + z * f.right.z) < reach && Math.abs(x * f.up.x + y * f.up.y + z * f.up.z) < reach;
}
/** How much wider than the picture the eye is taken to see, so that a face is drawn before it is turned to. */
const WIDER = 1.2;

/** What the lamps' maps are drawn to. */
export const lampMap = (width: number, height: number): THREE.WebGLRenderTarget =>
  new THREE.WebGLRenderTarget(width, height, { format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false, depthBuffer: true, depthTexture: new THREE.DepthTexture(width, height) });

export function createLampShadows(): LampShadows {
  const { count, size, fov, near, reach, strength, bias, offset, fade, broad, every } = LAMP_SHADOWS;
  const FAR = 12 + reach; // (a stage's great light looks farther)
  const [across, down] = [LAMP_BLOCKS[0] * 3 * size, LAMP_BLOCKS[1] * 2 * size];
  const [kept, atlas] = [lampMap(across, down), lampMap(across, down)]; // what stands; and all, which the shaders read
  kept.scissorTest = atlas.scissorTest = true;
  const panes = createPaneCopy(kept.depthTexture!, LAMP_BLOCKS[0] * 3, LAMP_BLOCKS[1] * 2);
  const lens = new THREE.PerspectiveCamera(fov, 1, near, FAR);
  lens.layers.set(LANTERN_CASTER);
  lens.layers.enable(LAMP_CASTER);
  const u = worldUniforms;
  u.uLSAtlas.value = atlas.depthTexture;
  u.uLSInfo.value.forEach((v) => v.set(near, FAR, broad.torch, 0));
  u.uLSBias.value.set(strength, bias, offset, 0);
  const held: (Held | null)[] = Array.from({ length: count }, () => null);
  const [clip, sees, corner] = [new THREE.Matrix4(), new THREE.Frustum(), new THREE.Vector3()];
  let frame = 0;

  /** Whether any of the ground lamp `h` lights through a face is before the eye. */
  const seen = (h: Held, f: (typeof FACES)[number]): boolean => sees.planes.every((plane) => {
    if (plane.distanceToPoint(h.at) >= 0) return true;
    for (const [r, v] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) {
      corner.copy(f.along).addScaledVector(f.right, r).addScaledVector(f.up, v).multiplyScalar(h.far).add(h.at);
      if (plane.distanceToPoint(corner) >= 0) return true;
    }
    return false;
  });

  const lay = (renderer: THREE.WebGLRenderer, into: THREE.WebGLRenderTarget, x: number, y: number, w: number, h: number): void => {
    into.viewport.set(x, y, w, h);
    into.scissor.set(x, y, w, h);
    renderer.setRenderTarget(into);
  };
  /** The place of face `i` of the lamp that holds block `k`, counted in faces from the lower left. */
  const paneOf = (k: number, i: number): [number, number] => [(k % LAMP_BLOCKS[0]) * 3 + (i % 3), Math.floor(k / LAMP_BLOCKS[0]) * 2 + Math.floor(i / 3)];
  /** The lens looks out of lamp `h` by its face `i`, from where its maps are drawn from, into that face's place. */
  const look = (renderer: THREE.WebGLRenderer, into: THREE.WebGLRenderTarget, h: Held, k: number, i: number): void => {
    lens.position.copy(h.stood);
    if (lens.far !== h.far) {
      lens.far = h.far;
      lens.updateProjectionMatrix();
    }
    lens.quaternion.copy(FACES[i]!.turned);
    lens.updateMatrixWorld(true);
    SOLID.uniforms.uOwn!.value = h.own;
    const [x, y] = paneOf(k, i);
    lay(renderer, into, x * size, y * size, size, size);
  };

  /** What stands, drawn into the maps that are kept. */
  const draw = (renderer: THREE.WebGLRenderer, still: THREE.Scene, h: Held, k: number, faces: readonly number[]): void => {
    if (!h.have) { // what the lamp before it left there is not its own: all lit, till it is drawn
      const [x, y] = paneOf(k, 0);
      lay(renderer, kept, x * size, y * size, 3 * size, 2 * size);
      renderer.clear();
      h.fresh = ALL;
    }
    h.stood.copy(h.at);
    for (const i of faces) {
      look(renderer, kept, h, k, i);
      renderer.render(still, lens);
      h.have |= 1 << i;
      h.fresh |= 1 << i;
    }
    h.drawn = frame;
    (u.uLSAt.value[k] as THREE.Vector4).set(h.at.x, h.at.y, h.at.z, h.fade);
    (u.uLSInfo.value[k] as THREE.Vector4).set(near, h.far, h.broad, 0);
  };

  /**
   * The maps the shaders read: what stands laid in each face where it has been drawn anew, or where a body that moves is, or was; and those bodies over
   * it. A face the eye does not see waits till it is drawn anew in its turn, or is seen.
   */
  const lap = (renderer: THREE.WebGLRenderer, casters: SortedCasters): void => {
    const over: { h: Held; k: number; i: number; solids: boolean; bodies: boolean }[] = [];
    held.forEach((h, k) => {
      if (!h?.have) return;
      FACES.forEach((f, i) => {
        const bit = 1 << i;
        if (!((h.fresh | h.sees) & bit)) return;
        const touches = (b: Ball): boolean => before(f, h.stood, h.far, b);
        const drawn = !!(h.have & bit);
        const [solids, bodies] = [drawn && casters.balls.some(touches), drawn && castSilhouettes.within(touches)];
        if (solids || bodies) over.push({ h, k, i, solids, bodies });
        if (solids || bodies || (h.fresh | h.crossed) & bit) panes.ask(...paneOf(k, i));
        h.crossed = solids || bodies ? h.crossed | bit : h.crossed & ~bit;
      });
      h.fresh = 0;
    });
    const clears = renderer.autoClear;
    renderer.autoClear = false;
    try {
      lay(renderer, atlas, 0, 0, across, down);
      panes.draw(renderer);
      for (const { h, k, i, solids, bodies } of over) {
        look(renderer, atlas, h, k, i);
        if (solids) renderer.render(casters.moving, lens);
        if (bodies) castSilhouettes.draw(renderer, lens, { x: h.stood.x, y: h.stood.y, z: h.stood.z, point: true }); // (round 94: the foes' own shapes, across the lamp)
      }
    } finally {
      renderer.autoClear = clears;
    }
  };

  const self: LampShadows = {
    scene: panes.scene,
    enabled: false,
    most: count,
    budget: LAMP_SHADOWS.budget,
    update(casters, dt) {
      const { most } = self;
      const slots = u.uLampSlot.value as number[];
      slots.fill(-1);
      if (!self.enabled) {
        held.fill(null);
        for (const v of u.uLSAt.value) v.w = 0;
        return;
      }
      const inLine = new Map(casters.map((c, i) => [c.key, i]));
      held.forEach((h, k) => {
        if (h && !inLine.has(h.key)) held[k] = null; // it is lit no more
        else if (h) h.rank = inLine.get(h.key)!;
      });
      let waiting = 0;
      for (const [rank, c] of casters.slice(0, most).entries()) {
        if (held.some((h) => h?.key === c.key)) continue;
        const free = held.indexOf(null);
        if (free < 0 || free >= most) waiting++;
        else held[free] = { key: c.key, rank, fade: 0, at: new THREE.Vector3(), open: 0, far: FAR, broad: broad.torch, own: 0, stood: new THREE.Vector3(), drawn: -Infinity, have: 0, fresh: 0, crossed: 0, sees: 0, turn: 0 };
      }
      const last = held.slice(0, most).filter((h) => h && h.rank >= most).sort((a, b) => b!.rank - a!.rank).slice(0, waiting).concat(held.slice(most)); // the farthest give theirs up to those that wait, and so do all there are too many of
      held.forEach((h, k) => {
        if (!h) {
          u.uLSAt.value[k].w = 0;
          return;
        }
        const c = casters[h.rank]!;
        h.fade = Math.min(1, Math.max(0, h.fade + (last.includes(h) ? -dt : dt) / fade));
        if (h.fade <= 0 && last.includes(h)) {
          held[k] = null;
          u.uLSAt.value[k].w = 0;
          return;
        }
        h.at.set(c.x, c.y, c.z);
        h.aim = c.aim;
        h.open = c.open ?? 0;
        h.far = c.far ?? FAR;
        h.broad = c.broad ?? broad.torch;
        h.own = c.own ?? 0;
        slots[c.slot] = k;
        u.uLSAt.value[k].w = h.have ? h.fade : 0; // (till a face of it is drawn, what stands there is the lamp's before it)
      });
    },
    render(renderer, casters, camera) {
      if (!self.enabled) return;
      frame++;
      clip.copy(camera.projectionMatrix);
      for (const i of [0, 4, 8, 12]) clip.elements[i]! /= WIDER;
      for (const i of [1, 5, 9, 13]) clip.elements[i]! /= WIDER;
      sees.setFromProjectionMatrix(clip.multiply(camera.matrixWorldInverse));
      const due = held
        .flatMap((h, k) => {
          if (!h) return [];
          const lit = FACES.flatMap((f, i) => (h.aim && !fallsIn(f, h.aim, h.open) ? [] : [i]));
          const faces = lit.filter((i) => seen(h, FACES[i]!));
          h.sees = faces.reduce((all, i) => all | (1 << i), 0);
          FACES.forEach((f, i) => { // what stood there has begun to move: it is taken out at once
            if (casters.left.some((b) => before(f, h.stood, h.far, b))) h.have &= ~(1 << i);
          });
          const age = faces.some((i) => !(h.have & (1 << i))) ? Infinity : (frame - h.drawn) / every[h.rank < 2 ? 0 : 1]!; // (a face the eye comes to for the first time is drawn at once)
          return faces.length && age >= 1 ? [{ h, k, faces, rest: lit.filter((i) => !faces.includes(i)), age }] : [];
        })
        .sort((a, b) => b.age - a.age);
      const { still, moving } = casters;
      const was = renderer.getRenderTarget();
      still.overrideMaterial = moving.overrideMaterial = SOLID;
      let left = self.budget;
      for (const { h, k, faces, rest, age } of due) {
        if (age < Infinity && faces.length > left && left < self.budget) continue;
        const one = rest.find((i) => i >= h.turn); // and one the eye does not see, for a mirror to show, and for when it turns there
        h.turn = one === undefined ? 0 : one + 1;
        draw(renderer, still, h, k, age < Infinity && one !== undefined ? [...faces, one] : faces);
        left -= faces.length + 1;
      }
      lap(renderer, casters);
      SOLID.uniforms.uOwn!.value = 0;
      still.overrideMaterial = moving.overrideMaterial = null;
      renderer.setRenderTarget(was);
    },
  };
  return self;
}
