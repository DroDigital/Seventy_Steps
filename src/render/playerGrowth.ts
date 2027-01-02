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
import { createFlesh } from './growthFlesh';
import { limbsOf } from './growthLimbs';
import { createFrame, createLimb, stepLimb, wayTo } from './growthMotion';
import { lead, neckAt, type Living } from './growthOpenings';
import type { CreatureModel } from './models/modelFormat';
import { loadCreatureModels, loadedModel } from './models/modelLoad';
import type { createScratch } from './models/modelPose';
import { MODELS } from './models/modelSwitch';

/** The layer of what is only seen in a mirror and in still water (reflection.ts, mirrorView.ts). */
export const GLASS = 7;

/** What one limb is asked for: whoever leads it (a blow of theirs, the lantern) writes it here, and takes it back. */
export interface LimbAsk {
  aim: THREE.Vector3; // where its end is to be, in the world...
  hold: number; // ...and how much it is held to that, 0 (as it likes) to 1
  by: THREE.Vector3; // the side it comes to it by
  round: number; // metres across the thing its end lies round, 0 for none
  still: number; // 0 to 1: it keeps still, and close, as before a blow
  reach: number; // how long it may draw itself for it, of its length
  sudden: number; // how hard it goes there, 1 as it takes hold of a thing (growthMotion.ts), and so many times as quickly it draws itself out
  girth: number; // how thick it is, of its own: it swells for a blow, or it would be drawn out to a thread
}

/** One limb's share of the picture this frame. */
export interface LimbShow {
  on: boolean; // on him
  ahead: boolean; // in his shadow and his image
  out: number; // how much of it is out of the cloth, 0 to 1 (a little over as it comes)
  long: number; // its length for what is asked of it, of its own
  hand: number; // how much the hand it hangs by is at work, 0 to 1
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

export { GREY } from './growthFlesh';

/** How quickly its length changes (1/s); of one that comes, the share of its way by which it has its thickness; and of one that has fallen, the seconds after which it shrivels. */
const GROW = { quick: 5, thick: 0.7, slender: 0.34, withers: [0.9, 1.7] } as const;
const FALL = 9.81;
/** The least of its length one that holds something draws itself in to. */
const SHORT = 0.35;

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
  const flesh = createFlesh(scene, model, six.length);
  const { batch, scratch, meshes } = flesh;
  meshes[AHEAD]?.layers.set(GLASS);
  const living = six.map((of, k): Living => ({
    of, cut: cuts[k], state: createLimb(cuts[k].joints, of.nature.hidden), back: new Float32Array(3), lamp: 0, tight: new Float32Array(of.nature.hidden + 1).fill(1),
    frame: createFrame(of.nature.hidden, of.against.length + 1),
  }));
  const shows = six.map((): LimbShow => ({ on: false, ahead: false, out: 0, long: 1, hand: 0, fell: -1 }));
  const asks = six.map((): LimbAsk => ({ aim: new THREE.Vector3(), hold: 0, by: new THREE.Vector3(0, 1, 0), round: 0, still: 0, reach: 1, sudden: 1, girth: 1 }));
  const dropped = six.map((of) => new Float32Array((of.nature.hidden + 1) * 3)); // where one that fell from him left him
  const thick = new Float32Array(six.length).fill(1);
  let clock = 0;
  /** Its joints as they lie into the bones that carry its flesh. */
  const lay = (l: Living, girth: number): void =>
    flesh.lay(l.cut, l.state.p, l.back, clock, l.of.nature.hidden, (i) => girth * neckAt(l.of, i) * (i < l.of.nature.hidden ? l.tight[i] : 1));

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
    q.sudden = sudden;
    q.haste = s.haste;
    q.tense = Math.max(s.tense, still);
    q.quick = 1 - still;
    q.limp = show.fell >= 0 ? 1 : s.limp;
    [q.beat, q.time] = [s.beat * (1 - still), s.time];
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
        l.frame.long = Math.max(0.03, long * show.out);
        stepLimb(l.state, l.of.nature, l.frame, l.cut.step, l.cut.radius, dt);
        l.frame.long = long;
        const [from, to] = GROW.withers;
        thick[k] = (GROW.slender + (1 - GROW.slender) * smooth(show.out / GROW.thick)) * smooth(show.out / 0.06) * (show.fell < 0 ? 1 : 1 - smooth((show.fell - from) / (to - from)));
        lay(l, thick[k] * asks[k].girth);
      });
      if (drawn.some((_, k) => onHim(k))) flesh.row(s.far ? 2 : 0, place, onHim, s.stone);
      if (drawn.some((_, k) => inGlass(k))) flesh.row(AHEAD, place, inGlass, s.stone);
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
