/**
 * The small lives in their own bodies (2026-12-31, asked for: Tripo's, in place of the sprites; docs/FAUNA_MODELS.md): the crow on its headstone, the
 * bat about its tree, the rat along its wall, the moths at the lamp, Ulthar's cats. What each does is critterLife.ts's, with what clips it does it
 * lifeActs.ts's, where it looks lifeGaze.ts's; here each is given its body, and set down where it is: turned the way it goes, up with a slope or a
 * climb, into its turns. A bird has two, for one that sits with its wings shut cannot be opened: it springs in the one and beats off in the
 * other, at the height the first left it; a bat has another to sleep in, hung from a vault. Drawn from batches of their own, casting as creatures do (lentBodies.ts). Render only.
 */

import * as THREE from 'three';
import type { V3 } from '../../core/geom';
import { createRng } from '../../core/rng';
import { MODEL_TONE_SHARE } from '../../data/creatureFx';
import { perches } from '../../data/fauna';
import { LIFE_MODELS, LIFE_VIVID, VAULT_SHADE, type LifeModel } from '../../data/lifeModels';
import { getEntity } from '../../data/registry';
import { surface } from '../../world/terrain';
import type { Life } from '../critterLife';
import { createActs, onLegs, onPerch, onWing, type Acts } from './lifeActs';
import { ClipPlay } from './clipPlay';
import { coated } from './lifeCoats';
import { createGaze, follow, gape, lookPose, neckOf, type Gaze, type Neck } from './lifeGaze';
import { lifeModel, lifeShown } from './lifeLoad';
import { createLentKind, leanPose, type LentBody, type LentKind } from './lentBodies';
import { createLifeShine } from './lifeShine';
import type { CreatureModel } from './modelFormat';
import { loadedModel } from './modelLoad';

const MOST = 96; // of a body at once...
const FLOCKS = 340; // ...and of a whippoorwill: a tree of them, and every rail about it
const GRAVITY = 9.8;
const TAU = Math.PI * 2;
const HOP = { most: 1.0, least: 0.16, takes: 0.2, high: 0.05 }; // a bird turns on its perch in hops: radians, seconds, metres
const LOST = 0.4; // seconds undrawn after which it begins afresh
const CRY = 0.7; // seconds a cat's or a rat's mouth is open
const STRIKES = 0.42; // metres before its feet a wader's bill goes in
const EYES = 1.55; // metres up the investigator's own eyes are
const HEEDING: ReadonlySet<string> = new Set(['look', 'stand', 'sit']); // what one that keeps a round does with its head free to go round after somebody

interface Kind {
  readonly lent: LentKind;
  readonly neck: Neck;
  readonly mid: number; // metres up its body's middle is, of the model's own: where the body that flies takes over
}
interface Worn { readonly kind: Kind; readonly lent: LentBody; readonly play: ClipPlay }

interface Body {
  readonly still?: Worn;
  readonly wing?: Worn;
  readonly life: LifeModel;
  readonly acts: Acts;
  readonly gaze: Gaze;
  readonly scale: number;
  readonly seed: number;
  yaw: number;
  turning: number; // radians a second, evened out
  climb: number;
  bank: number;
  slope: number;
  hop: { from: number; by: number; t: number } | undefined;
  cried: number; // when it last cried
  drawn: number; // when it was last drawn
}

const wrap = (a: number): number => a - TAU * Math.round(a / TAU);

/** How high the bone a body hangs from is, in its model. */
function middleOf(model: CreatureModel): number {
  const at = Math.max(0, model.bones.findIndex((b) => b.name === 'body' || b.name === 'chest'));
  let y = 0;
  for (let b = at; b >= 0; b = model.bones[b].parent) y += model.bones[b].at[1];
  return y;
}

export interface LifeBodies {
  /** Whether it is drawn in a body of its own: if not, whoever asks draws its sprite. */
  has(l: Life): boolean;
  begin(eye: THREE.Vector3): void;
  /** Draws one, `me` where the investigator stands. */
  draw(l: Life, dt: number, t: number, me: V3): void;
  /** It has cried: it opens its mouth to it. */
  cried(l: Life): void;
  finish(): void;
}

/** `fog`: the share of the world's fog they take. `rings`: one that stands in water has set a foot down in it, or its bill, at a point, so hard (0..1). */
export function createLifeBodies(scene: THREE.Scene, fog: { value: number }, rings: (x: number, z: number, hard: number) => void = () => {}): LifeBodies {
  const kinds = new Map<string, Kind>();
  const bodies = new WeakMap<Life, Body>();
  const eyes = createLifeShine(scene, FLOCKS + MOST);
  let now = 0;

  const kindOf = (key: string, model: () => CreatureModel, most: number, tone: number, look: { skin?: string; shade?: number; night?: LifeModel['night'] } = {}): Kind => {
    let kind = kinds.get(key);
    if (!kind) {
      const m = model();
      kind = { lent: createLentKind(scene, m, most, { ...look, fog, tone: { key: `life:${key}`, share: tone, vivid: LIFE_VIVID } }), neck: neckOf(m), mid: middleOf(m) };
      kinds.set(key, kind);
    }
    return kind;
  };
  const wear = (kind: Kind, seed: number): Worn => ({ kind, lent: kind.lent.raise(seed), play: new ClipPlay(kind.lent.model) });

  /** Body `asset` in the plumage its own number gives it, where its kind go in several. */
  const plumed = (asset: string, l: Life, life: LifeModel): Kind => {
    const model = lifeModel(asset)!;
    const all = Object.entries(life.plumages ?? {});
    if (!all.length) return kindOf(asset, () => model, l.nest.critter === 'whippoorwill' ? FLOCKS : MOST, life.tone, { night: life.night });
    let n = (l.nest.seed * 0.6180339887 % 1) * all.reduce((sum, [, of]) => sum + of, 0);
    const skin = (all.find(([, of]) => (n -= of) < 0) ?? all[0]!)[0];
    return kindOf(`${asset}:${skin}`, () => model, MOST, life.tone, { skin, night: life.night });
  };

  const stillOf = (l: Life, life: LifeModel): Kind | undefined => {
    const own = l.nest.set?.body;
    const fought = own ? loadedModel(own) : undefined;
    if (own && fought) return kindOf(own, () => fought, MOST, MODEL_TONE_SHARE[own] ?? 1, { skin: getEntity(own)?.model?.skin });
    if (l.nest.set?.pose === 'hang' && life.hung) return kindOf(life.hung, () => lifeModel(life.hung!)!, MOST, life.tone, { shade: VAULT_SHADE });
    if (!life.still) return undefined;
    const model = lifeModel(life.still)!;
    if (!life.coats) return plumed(life.still, l, life);
    const names = Object.keys(life.coats);
    const coat = l.nest.set?.coat ?? names[l.nest.seed % names.length];
    return kindOf(`${life.still}:${coat}`, () => coated(model, life.coats![coat] ?? 'own', coat), MOST, life.tone, { night: life.night });
  };

  const raise = (l: Life): Body => {
    const life = LIFE_MODELS[l.nest.critter]!;
    const rng = createRng(l.nest.seed ^ 0x51ed27);
    const seed = rng();
    const set = l.nest.set;
    const still = stillOf(l, life);
    const own = 1 + life.spread * (rng() * 2 - 1);
    const scale = set?.body && still && set.tall ? set.tall / still.lent.model.height : life.scale * (set?.size ?? own);
    return {
      life, scale, seed, acts: createActs(rng), gaze: createGaze(),
      still: still && wear(still, seed),
      wing: life.wing && set?.pose !== 'hang' ? wear(plumed(life.wing, l, life), seed) : undefined,
      yaw: l.face, turning: 0, climb: 0, bank: 0, slope: l.nest.slope ?? 0, hop: undefined, cried: -Infinity, drawn: -Infinity,
    };
  };
  const bodyOf = (l: Life): Body => {
    let b = bodies.get(l);
    if (!b) bodies.set(l, (b = raise(l)));
    return b;
  };

  const place = { x: 0, y: 0, z: 0, yaw: 0, scale: 1 };

  /** Turned the way it flies, up as it climbs, and over into its turns. */
  const fly = (l: Life, b: Body, w: Worn, dt: number, t: number): void => {
    const pace = Math.hypot(l.vx, l.vz);
    const off = pace > 0.05 ? wrap(Math.atan2(l.vx, l.vz) - b.yaw) : 0;
    const orbits = l.def.habit === 'orbit'; // (a moth jitters as it goes: it looks where it goes on the whole)
    const turn = off * Math.min(1, dt * (orbits ? 9 : 16));
    b.yaw += turn;
    if (dt > 0) b.turning += (turn / dt - b.turning) * Math.min(1, dt * 5);
    b.climb += (Math.atan2(l.vy, Math.max(1.5, pace)) * (orbits ? 0.35 : 0.75) - b.climb) * Math.min(1, dt * 6);
    b.bank += (Math.atan2(-b.turning * pace * (b.life.lean ?? 1), GRAVITY) - b.bank) * Math.min(1, dt * 7);
    const { pose } = w.kind.lent;
    w.play.step(dt, onWing(l, b.acts, w.play, b.life, t) * w.lent.pace, pose);
    leanPose(pose, b.climb, b.bank);
    const rose = l.mode === 'flee' && !l.pass && b.still; // from its perch: the height its middle was at there
    place.y = l.y + (rose ? b.still!.kind.mid * b.scale : l.def.size / 2);
  };

  /** Sat on its perch: it turns in hops, and comes round to its way as it springs. */
  const perch = (l: Life, b: Body, dt: number): number => {
    const off = wrap(l.face - b.yaw);
    if (l.mode === 'flee') {
      b.hop = undefined;
      b.yaw += Math.max(-14 * dt, Math.min(14 * dt, off));
      return 0;
    }
    if (!b.hop && Math.abs(off) > HOP.least) b.hop = { from: b.yaw, by: Math.max(-HOP.most, Math.min(HOP.most, off)), t: 0 };
    if (!b.hop) return 0;
    b.hop.t = Math.min(1, b.hop.t + dt / HOP.takes);
    const { from, by, t } = b.hop;
    b.yaw = from + by * t * t * (3 - 2 * t);
    if (t >= 1) b.hop = undefined;
    return HOP.high * Math.min(1, Math.abs(by) + 0.3) * 4 * t * (1 - t);
  };

  /** How the ground slopes up before it as it goes, or what it sits on. */
  const slopeUnder = (l: Life, b: Body): number => {
    if (l.fall !== undefined && l.mode === 'flee' && l.t < l.fall) return 0;
    if (l.mode === 'rest' && l.nest.slope !== undefined) return l.nest.slope;
    if (l.high && l.mode !== 'flee') return 0;
    const [s, c, r] = [Math.sin(b.yaw), Math.cos(b.yaw), b.life.lies ? b.life.lies[0] * b.scale : l.def.size > 0.7 ? l.def.size * 0.35 : 0.16];
    return Math.atan2(surface(l.x + s * r, l.z + c * r) - surface(l.x - s * r, l.z - c * r), 2 * r);
  };

  /** Where the investigator is from straight ahead of it, if it looks at them now. */
  const lookedAt = (l: Life, b: Body, me: V3, t: number, up: number): { yaw: number; pitch: number } | undefined => {
    const at = l.company?.eyes ?? me; // (something they know of, that nobody sees yet)
    const [dx, dz] = [at.x - l.x, at.z - l.z];
    const d = at === me ? Math.hypot(dx, dz) : Math.min(b.life.watches, Math.hypot(dx, dz));
    if (l.mode !== 'rest' || d > b.life.watches || d < 0.3 || (l.company && l.act !== 'alert') || (l.rover && !HEEDING.has(l.act ?? '')) || (l.drinker && l.act !== 'alert')) return undefined; // (one that feeds has its nose in the grass, till it hears them)
    if (l.nest.critter !== 'whippoorwill' && !l.company && !l.rover && !l.drinker && Math.sin(t * (0.21 + b.seed * 0.12) + l.phase) < -0.25) return undefined; // (it minds its own business a while; those that wait for a soul do not)
    return { yaw: wrap(Math.atan2(dx, dz) - b.yaw), pitch: Math.atan2(at.y + EYES - l.y - up, d) - b.slope };
  };

  const stand = (l: Life, b: Body, w: Worn, dt: number, t: number, me: V3): void => {
    const { pose, model } = w.kind.lent;
    const bird = perches(l.def) && (!l.company || l.mode === 'flee'); // (one that walks, and takes wing in a fright)
    let up = 0;
    if (bird) up = perch(l, b, dt);
    else b.yaw = l.face;
    const rate = bird ? onPerch(l, b.acts, w.play) : onLegs(l, b.acts, w.play, b.scale, t);
    w.play.step(dt, rate * (l.mode === 'rest' && !l.rover && !l.drinker ? w.lent.pace : 1), pose);
    if (w.play.passed('ring')) rings(l.x, l.z, 0.35);
    if (w.play.passed('strike')) rings(l.x + Math.sin(b.yaw) * STRIKES * b.scale, l.z + Math.cos(b.yaw) * STRIKES * b.scale, 1);
    if (l.drinker && w.play.passed('sip')) rings(l.x + Math.sin(b.yaw) * l.drinker.place.rule.lip[0] * b.scale, l.z + Math.cos(b.yaw) * l.drinker.place.rule.lip[0] * b.scale, 0.5);
    follow(b.gaze, lookedAt(l, b, me, t, model.height * b.scale * 0.8), { most: bird ? 1.9 : 1.25, jerks: bird }, dt, t, b.seed);
    lookPose(model, w.kind.neck, pose, b.gaze, w.play.name);
    const cry = (t - b.cried) / CRY;
    if (cry >= 0 && cry < 1) gape(w.kind.neck, pose, Math.sin(Math.PI * Math.sqrt(cry)));
    const slope = bird ? (l.nest.slope ?? 0) : slopeUnder(l, b);
    if (l.tilt) [b.slope, b.bank] = l.tilt; // (on a stone, and as that lies)
    else b.slope += (slope - b.slope) * Math.min(1, dt * 9);
    if (b.life.lies && !bird) { // over to the side the ground falls to, and as high as the whole of what it lies on is
      const [s, c, r] = [Math.cos(b.yaw), -Math.sin(b.yaw), b.life.lies[1] * b.scale];
      const over = Math.atan2(surface(l.x + s * r, l.z + c * r) - surface(l.x - s * r, l.z - c * r), 2 * r);
      b.bank += (over - b.bank) * Math.min(1, dt * 7);
    }
    if (Math.abs(b.slope) > 1e-3 || ((b.life.lies || l.tilt) && Math.abs(b.bank) > 1e-3)) leanPose(pose, b.slope, b.life.lies || l.tilt ? b.bank : 0);
    place.y = l.y + up;
  };

  return {
    has: (l) => lifeShown(l.nest.critter),
    begin(eye) {
      for (const k of kinds.values()) k.lent.begin(eye);
      eyes.begin(eye);
    },
    draw(l, dt, t, me) {
      now = t;
      const b = bodyOf(l);
      if (t - b.drawn > LOST) { // new, or long out of sight
        for (const w of [b.still, b.wing]) w?.play.clear();
        const goes = !b.still || l.mode === 'flee';
        b.yaw = goes && Math.hypot(l.vx, l.vz) > 0.05 ? Math.atan2(l.vx, l.vz) : l.face;
        [b.turning, b.climb, b.bank, b.slope, b.hop, b.acts.rested] = [0, 0, 0, l.nest.slope ?? 0, undefined, false];
        Object.assign(b.gaze, createGaze());
      }
      b.drawn = t;
      const flies = !!b.wing && (!b.still || (l.mode === 'flee' && l.t >= 0));
      const worn = flies ? b.wing! : b.still;
      if (!worn) return;
      if (flies) fly(l, b, worn, dt, t);
      else stand(l, b, worn, dt, t, me);
      [place.x, place.z, place.yaw, place.scale] = [l.x, l.z, b.yaw, b.scale];
      worn.kind.lent.put(worn.lent, place, l.seen, dt, t);
      if (b.life.shine && l.act !== 'sleep') eyes.put(worn.kind.lent, b.life.shine, b.scale, l.seen, b.seed, t);
    },
    cried(l) {
      const b = bodies.get(l);
      if (b) [b.acts.calls, b.cried] = [true, now];
    },
    finish() {
      for (const k of kinds.values()) k.lent.finish();
      eyes.end();
    },
  };
}
