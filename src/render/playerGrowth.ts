/**
 * What grows out of the investigator as he goes the Tall Man's way (docs/OUTSIDENESS.md 7.1): the limbs of growthSix.ts, taken from Wilbur
 * Whateley's own (public/creatures/models/worn/outsideness.s7m), drawn by the creatures' batch. Nothing of his own body, his skin or his clips is
 * touched by them: each frame, once he is posed and his coat hung, `follow` lays the first joints of each inside the cloth it leaves by
 * (growthOpenings.ts) and lets the rest of it live (growthMotion.ts). A limb is drawn on him, or, before it has come, only in his shadow,
 * in glass and in still water: `GLASS` is the layer that only a mirror's camera looks at, and the shadow maps look at whatever is drawn.
 * What is asked of them, and when: growthViews.ts.
 */

import * as THREE from 'three';
import type { Figure } from './figures';
import { LIMBS_ASSET, SIX, type GrownLimb } from './growthSix';
import { limbsOf } from './growthLimbs';
import { createFrame, createLimb, stepLimb, wayTo } from './growthMotion';
import { lead, neckAt, type Living } from './growthOpenings';
import { createModelBatch, type ModelBatch } from './models/modelBatch';
import type { CreatureModel } from './models/modelFormat';
import { loadCreatureModels, loadedModel } from './models/modelLoad';
import { createScratch, skinTexels } from './models/modelPose';
import { turnFrame } from './models/modelRisen';
import { MODELS } from './models/modelSwitch';
import { SKIN_HEADER } from './shaders/skin';

/** The layer of what is only seen in a mirror and in still water (reflection.ts, mirrorView.ts). */
export const GLASS = 7;

/** What one limb is asked for: whoever leads it (a blow of theirs, the lantern) writes it here, and takes it back. */
export interface LimbAsk {
  aim: THREE.Vector3; // where its end is to be, in the world...
  hold: number; // ...and how much it is held to that, 0 (as it likes) to 1
  by: THREE.Vector3; // the side it comes to it by
  round: number; // metres across the thing its end lies round, 0 for none
  still: number; // 0 to 1: it keeps still, and close, as before a blow
  calm: number; // 0 to 1: what it does of itself has stopped, and it hangs as it happens to
  reach: number; // how long it may draw itself for it, of its length
  sudden: number; // how hard it goes there, 1 as it takes hold of a thing (growthMotion.ts), and so many times as quickly it draws itself out
  bow: number; // metres of a loop it goes there in, at the least (growthMotion.ts)
  girth: number; // how thick it is, of its own: it swells for a blow, or it would be drawn out to a thread
}

/** One limb's share of the picture this frame. */
export interface LimbShow {
  on: boolean; // on him
  ahead: boolean; // in his shadow and his image
  out: number; // how much of it is out of the cloth, 0 to 1 (a little over as it comes)
  long: number; // its length for what is asked of it, of its own
  hand: number; // how much the hand it hangs by is at work, 0 to 1
  up: number; // how far it has drawn itself back into the cloth, that nobody see it, 0 to 1
  fell: number; // seconds since it fell from him, -1 while it is his
}

/** What is asked of them all this frame, beyond where he is. */
export interface GrowthState {
  haste: number; // 0..1, how hard he is going: a run, a dodge
  tense: number; // 0..1, held still and close: in the light
  limp: number; // 0..1, he is dead
  beat: number; // how much of the beat is in them, and where in it they are (growthPlace.ts `keepBeat`)
  time: number;
  stone: number; // 0..1: how far he is stone
  lamp: number; // 0..1: how far one of them has the lantern out on his left
  far: boolean; // he is seen from far off
  shun: THREE.Vector3; // away from a light, by how much they mind it
  floor: number; // the ground's height at him, and how it slopes, metres for each metre along x and z
  slope: readonly [number, number];
  wall: Float32Array; // a wall by him: the way out of it, and how far along that way its face is (all nought: none)
  saddle: Float32Array | null; // the back of what he rides: two ends and a radius at each
}

export const createState = (): GrowthState => ({
  haste: 0, tense: 0, limp: 0, beat: 0, time: 0, stone: 0, lamp: 0, far: false, shun: new THREE.Vector3(), floor: 0, slope: [0, 0], wall: new Float32Array(4), saddle: null,
});

export interface Growth {
  readonly shows: readonly LimbShow[];
  readonly asks: readonly LimbAsk[];
  /** Lays them for `f` as he stands posed, his coat hung: after everything that moves him in the frame, before it is drawn. */
  follow(f: Figure, s: GrowthState, dt: number): void;
  /** He is not drawn this frame. */
  hide(): void;
  /** Where the end of limb `n` is, in the world. */
  tip(n: number, out: THREE.Vector3): THREE.Vector3;
  /** Where the point `u` (0..1) of its free length is. */
  at(n: number, u: number, out: THREE.Vector3): THREE.Vector3;
  /** For the measure of it (tests, tools): each limb's joints, in the world, and which of them stands in the opening. */
  lie(n: number): { joints: Float32Array; hidden: number; radius: readonly number[]; live: boolean };
  /** The model, how each of its bones lies now, and which limbs are there: for whoever draws them elsewhere (growthShown.ts). */
  readonly flesh: { model: CreatureModel; pose: ReturnType<typeof createScratch>; on(k: number): boolean };
  /** What is drawn of them where he is: it goes through a gate with him, and is cut by its pane as he is (stepThrough.ts). */
  readonly meshes: readonly THREE.Object3D[];
  readonly triangles: number;
}

/** The level of detail of what is not on him: drawn in shadow maps, and small, in glass. Nothing else uses it, so its mesh can be the mirrors' alone. */
const AHEAD = 1;
/** (A floor so far under him is none: he is in the air.) */
export const NO_FLOOR = -1e6;

/** How much of the page's own green they keep: the tale's are "greenish-grey". Its lights and darks are left as they are. */
export const GREY = 0.5;
/** Its thickness runs down it in slow swellings, as his own did ("as if from some circulatory cause"). */
const PULSE = { deep: 0.05, hertz: 0.3, waves: 1.3 } as const; // (hertz: a man's breath at rest)
/** How quickly its length changes (1/s); of one that comes, the share of its way by which it has its thickness; and of one that has fallen, the seconds after which it shrivels. */
const GROW = { quick: 5, thick: 0.7, slender: 0.34, withers: [0.9, 1.7] } as const;
/** What is left of its length and of its girth when it has gone up his sleeve: a hand's breadth, as thin as a wrist, and the cuff falls over that. */
const HID = { long: 0.07, thick: 0.5 } as const;
const FALL = 9.81;
/** How much of the hue of his lantern and of the lamps they take. A creature takes a fifth, and is its own colour beside a fire; his coat takes all of it: by that alone they looked laid over him. */
const WARM = 0.7;
/** The least of its length one that holds something draws itself in to. */
const SHORT = 0.35;

type V3 = [number, number, number];
const REST_WAY: V3 = [0, -1, 0];
const REST_BACK: V3 = [0, 0, 1];
const smooth = (x: number): number => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };

/** The limbs, in `scene`; null where the creatures' models are not drawn or the file could not be read. */
export async function createGrowth(scene: THREE.Scene): Promise<Growth | null> {
  if (!MODELS.on) return null;
  if (!loadedModel(LIMBS_ASSET)) await loadCreatureModels([LIMBS_ASSET]);
  const model = loadedModel(LIMBS_ASSET);
  return model ? growthOf(scene, model) : null;
}

/** ...of a model that is at hand. */
export function growthOf(scene: THREE.Scene, model: CreatureModel, six: readonly GrownLimb[] = SIX): Growth {
  const cuts = limbsOf(model);
  const batch: ModelBatch = createModelBatch(scene, model, 'base', 2, MODELS.filter);
  batch.material.uniforms.uSpriteRevealMost = { value: 0 }; // (a creature gets its own colours back in the lantern's light, for it wears its realm's outside it; what these wear is `GREY`, and he always stands in that light)
  batch.material.uniforms.uSpriteWarm = { value: WARM };
  (batch.material.uniforms.uBreath.value as THREE.Vector3).set(2 ** six.length - 1, 0, PULSE.hertz); // (their green deepens as he breathes, as the tale has it: with his breath, not at the pace of Wilbur's, who lay dying)
  const meshes = scene.children.filter((o) => o.name === `creature:${model.id}:base`);
  meshes[AHEAD]?.layers.set(GLASS);
  const scratch = createScratch(model.bones.length);
  for (let i = 3; i < scratch.wq.length; i += 4) scratch.wq[i] = 1;
  const living = six.map((of, k): Living => ({
    of, cut: cuts[k], state: createLimb(cuts[k].joints, of.nature.hidden), back: new Float32Array(3), lamp: 0, tight: new Float32Array(of.nature.hidden + 1).fill(1),
    frame: createFrame(of.nature.hidden, of.against.length + 1),
  }));
  const shows = six.map((): LimbShow => ({ on: false, ahead: false, out: 0, long: 1, hand: 0, up: 0, fell: -1 }));
  const asks = six.map((): LimbAsk => ({ aim: new THREE.Vector3(), hold: 0, by: new THREE.Vector3(0, 1, 0), round: 0, still: 0, calm: 0, reach: 1, sudden: 1, bow: 0, girth: 1 }));
  const dropped = six.map((of) => new Float32Array((of.nature.hidden + 1) * 3)); // where one that fell from him left him
  const thick = new Float32Array(six.length).fill(1);
  let clock = 0;
  const [way, back, at]: [V3, V3, V3] = [[0, -1, 0], [0, 0, 1], [0, 0, 0]];

  /** Its joints as they lie into the bones that carry its flesh: each turned to the next, its back carried down it with the least turn. */
  function lay(l: Living, girth: number): void {
    const { p } = l.state;
    const { first, joints, step } = l.cut;
    const { hidden } = l.of.nature;
    back[0] = l.back[0]; back[1] = l.back[1]; back[2] = l.back[2];
    for (let i = 0; i < joints; i++) {
      const o = i * 3;
      const [x, y, z] = [p[o + 3] - p[o], p[o + 4] - p[o + 1], p[o + 5] - p[o + 2]];
      const long = Math.sqrt(x * x + y * y + z * z) || 1e-6;
      way[0] = x / long; way[1] = y / long; way[2] = z / long;
      const along = back[0] * way[0] + back[1] * way[1] + back[2] * way[2];
      back[0] -= way[0] * along; back[1] -= way[1] * along; back[2] -= way[2] * along;
      const n = Math.sqrt(back[0] * back[0] + back[1] * back[1] + back[2] * back[2]) || 1;
      back[0] /= n; back[1] /= n; back[2] /= n;
      const bone = first + i;
      turnFrame(REST_WAY, REST_BACK, way, back, scratch.wq, bone * 4);
      at[0] = p[o]; at[1] = p[o + 1]; at[2] = p[o + 2];
      scratch.wp.set(at, bone * 3);
      const own = girth * neckAt(l.of, i) * (i < hidden ? l.tight[i] : 1) * (1 + PULSE.deep * Math.sin(2 * Math.PI * (clock * PULSE.hertz - (PULSE.waves * i) / joints)));
      const drawn = long / step;
      scratch.ws[bone * 3] = scratch.ws[bone * 3 + 2] = own * (i > hidden ? Math.min(1.35, 1 / Math.sqrt(Math.max(0.1, drawn))) : 1); // (what it loses in length it has in girth)
      scratch.ws[bone * 3 + 1] = drawn;
    }
  }

  /** One that has fallen from him: what was in the cloth goes down with the rest. */
  function drop(k: number, l: Living, fell: number, floor: number): void {
    const { path } = l.frame;
    if (fell <= 0) dropped[k].set(l.state.p.subarray(0, path.length));
    const down = 0.5 * FALL * fell * fell;
    path.set(dropped[k]);
    for (let i = 1; i < path.length; i += 3) path[i] = Math.max(floor + l.cut.radius[(i / 3) | 0] * 0.7, path[i] - down);
  }

  /** What limb `k` is asked for this frame, into its frame. */
  function ask(k: number, l: Living, s: GrowthState, dt: number): void {
    const { frame: q, of } = l;
    const show = shows[k];
    const { aim, hold, by, round, still, reach, sudden } = asks[k];
    [q.sudden, q.bow] = [sudden, asks[k].bow];
    q.haste = s.haste;
    q.tense = Math.max(s.tense, still);
    const calm = Math.max(still, asks[k].calm);
    q.quick = 1 - calm;
    q.limp = show.fell >= 0 ? 1 : s.limp;
    [q.beat, q.time] = [s.beat * (1 - calm), s.time];
    q.floor = s.floor;
    q.slope[0] = s.slope[0];
    q.slope[1] = s.slope[1];
    q.at[0] = place.x;
    q.at[1] = place.z;
    q.wall.set(s.wall);
    aim.toArray(q.aim);
    by.toArray(q.by);
    [q.hold, q.round] = [q.limp > 0 ? 0 : hold, round];
    q.hang[0] += s.shun.x;
    q.hang[1] += s.shun.y;
    q.hang[2] += s.shun.z;
    if (s.saddle) q.bodies.set(s.saddle, of.against.length * 8);
    else q.bodies.fill(0, of.against.length * 8);
    // its length: what is asked of it takes some of it; and one that holds a thing is as long as the way there, as far as it can draw itself out
    let own = show.long;
    if (q.hold > 0) {
      const free = l.cut.step * (l.cut.joints - of.nature.hidden);
      own += (Math.min(reach, Math.max(SHORT, wayTo(of.nature, q) / free)) - own) * q.hold;
    }
    q.long += (own - q.long) * (dt > 0 ? Math.min(1, GROW.quick * sudden * dt) : 0);
  }

  const place = { x: 0, y: 0, z: 0, yaw: 0, scale: 1 };
  const spots = new THREE.Vector3();

  /** A row of the batch: the limbs `shown`, with their state. */
  function row(lod: number, shown: (k: number) => boolean, s: GrowthState): void {
    const o = batch.put(lod) * batch.stride;
    batch.rows.fill(0, o, o + SKIN_HEADER * 4);
    batch.rows[o + 4] = 1; // (no realm's colour is laid over it, as none is over him...)
    batch.rows[o + 6] = GREY * (1 - s.stone); // (...but "greenish-grey" beside his coat, where a body all of that green is a green one; and of stone it has no colour)
    batch.rows[o + 8] = 1.8;
    batch.rows[o + 9] = batch.rows[o + 13] = place.y;
    batch.rows[o + 12] = place.x;
    batch.rows[o + 14] = place.z;
    for (let k = 0; k < six.length; k++) batch.rows[o + 16 + k] = shown(k) ? 0 : k + 1; // (one that is not there is drawn to a point: shaders/skin.ts SKIN_PARTS)
    skinTexels(model, scratch, place, batch.rows, o + SKIN_HEADER * 4);
  }
  const drawn: boolean[] = six.map(() => false);
  const onHim = (k: number): boolean => drawn[k] && shows[k].on;
  const inGlass = (k: number): boolean => drawn[k] && !shows[k].on;

  return {
    shows,
    asks,
    follow(f, s, dt) {
      batch.begin();
      spots.setFromMatrixPosition(f.root.matrixWorld);
      [place.x, place.y, place.z] = [spots.x, spots.y, spots.z];
      clock += dt;
      living.forEach((l, k) => {
        const show = shows[k];
        const there = show.on || show.ahead;
        l.lamp = s.lamp;
        drawn[k] = there && show.out > 0.004 && lead(f, l);
        if (!drawn[k]) return void (l.state.live = false);
        if (show.fell >= 0) drop(k, l, show.fell, s.floor);
        if (!l.state.live) l.frame.long = show.long;
        ask(k, l, s, dt);
        const { long } = l.frame;
        l.frame.long = Math.max(0.03, long * show.out * (1 - (1 - HID.long) * show.up));
        stepLimb(l.state, l.of.nature, l.frame, l.cut.step, l.cut.radius, dt);
        l.frame.long = long;
        const [from, to] = GROW.withers;
        thick[k] = (GROW.slender + (1 - GROW.slender) * smooth(show.out / GROW.thick)) * smooth(show.out / 0.06) * (show.fell < 0 ? 1 : 1 - smooth((show.fell - from) / (to - from)));
        lay(l, thick[k] * asks[k].girth * (1 - (1 - HID.thick) * show.up));
      });
      if (drawn.some((_, k) => onHim(k))) row(s.far ? 2 : 0, onHim, s);
      if (drawn.some((_, k) => inGlass(k))) row(AHEAD, inGlass, s);
      batch.finish();
    },
    hide() {
      for (const l of living) l.state.live = false;
      batch.begin();
      batch.finish();
    },
    tip: (n, into) => into.fromArray(living[n].state.p, living[n].cut.joints * 3),
    at(n, u, into) {
      const { state, cut, of } = living[n];
      const x = of.nature.hidden + Math.min(1, Math.max(0, u)) * (cut.joints - of.nature.hidden);
      const i = Math.min(cut.joints - 1, Math.floor(x));
      return into.fromArray(state.p, i * 3).lerp(spots.fromArray(state.p, i * 3 + 3), x - i);
    },
    lie: (n) => ({ joints: living[n].state.p, hidden: living[n].of.nature.hidden, radius: living[n].cut.radius, live: living[n].state.live }),
    flesh: { model, pose: scratch, on: onHim },
    meshes: meshes.filter((_, lod) => lod !== AHEAD),
    get triangles() { return batch.triangles; },
  };
}
