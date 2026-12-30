/**
 * The bodies of a scene in which somebody is in the investigator's care (2026-12-29; docs/IN_YOUR_CARE.md 4.6; src/render/careActs/): what the systems say is so
 * (systems/careBeat.ts) is done by a body that nowhere leaps, whatever is said and whenever; what one has hold of is where the other's hands are; a hand that is held out goes, and is
 * drawn back. The scenes are those of the light table (tools/acts/careScenes.ts), which shows what is measured here: `node tools/care_sheet.mjs <scene> --measure <who>`.
 */
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { Entity } from '../src/core/ecs';
import { CARE_HATS, CARE_HEELS, CARE_TAKES, SURVEYOR_TAKES } from '../src/data/careMotion';
import { SIM } from '../src/data/tuning';
import { createActorViews } from '../src/render/actorViews';
import { CARE_ACTS } from '../src/render/careActs';
import type { HandOut } from '../src/render/careActs/hand';
import { handHeld } from '../src/render/careHand';
import type { Figure } from '../src/render/figures';
import { parseModel, type CreatureModel } from '../src/render/models/modelFormat';
import { boneMatrices, createPose, createScratch, sampleClip } from '../src/render/models/modelPose';
import { surveyorTurn } from '../src/render/personActs/surveyor';
import { ARMS, newBody } from '../src/render/playerRig';
import { beatOf, careBeat, dropHand, endBeat, holdHand } from '../src/systems/careBeat';
import type { Game } from '../src/systems/components';
import { createGame } from '../src/systems/game';
import { SCENES, type CareStage } from '../tools/acts/careScenes';
import { Measures } from '../tools/acts/measure';
import type { Stage } from '../tools/acts/stage';
import type { Surface } from '../tools/acts/surface';

const DT = 1 / SIM.hz;
const JOINTS = ['body', 'torso', 'head', 'armR', 'armL', 'elbowR', 'elbowL', 'handR', 'handL', 'legR', 'legL', 'kneeR', 'kneeL', 'footR', 'footL'] as const;

/** A scene of the light table without its creatures: `each` sees it after every step. */
function played(scene: string, seconds: number, each: (s: CareStage, of: (name: string) => Figure) => void): void {
  const made = SCENES[scene]!();
  const g = createGame({ bare: true });
  const c = g.ecs.c;
  for (const [e] of [...c.transform]) if (e !== g.player.id) g.ecs.despawn(e);
  g.world = { ...g.world, colliders: [], near: () => [], off: new Set(), ground: () => 0 } as unknown as typeof g.world;
  const ids: Record<string, Entity> = { me: g.player.id };
  const place = (e: Entity, [x, z, yaw]: readonly [number, number, number], first = false): void => {
    const tr = c.transform.get(e)!;
    const pos = { x, y: 0, z };
    [tr.prev, tr.prevYaw] = first ? [{ ...pos }, yaw] : [{ ...tr.pos }, tr.yaw];
    [tr.pos, tr.yaw] = [pos, yaw];
  };
  for (const [name, who] of Object.entries(made.cast)) {
    if (name !== 'me') {
      ids[name] = g.ecs.spawn();
      c.transform.set(ids[name]!, { pos: { x: 0, y: 0, z: 0 }, prev: { x: 0, y: 0, z: 0 }, yaw: 0, prevYaw: 0 });
      if (!who.beast) c.body.set(ids[name]!, { radius: 0.35, height: 1.8, aimHeight: 1.5, fixed: true });
      if (!who.beast) c.model.set(ids[name]!, `npc:${who.is}`);
    }
    place(ids[name]!, who.at, true);
  }
  if (!made.cast.me) c.model.delete(g.player.id);
  g.care = inCare(ids[made.care]!, made.care);
  const views = createActorViews(new THREE.Scene(), g);
  const stage: CareStage = { g, ids, t: 0, dt: DT, place: (name, at) => place(ids[name]!, at), of: (name) => c.transform.get(ids[name]!)!, play: () => {} };
  views.update(1, 0);
  const figures = new Map([...views.figures()]);
  const of = (name: string): Figure => figures.get(ids[name]!)!;
  for (let i = 0; i <= seconds * SIM.hz; i++) {
    stage.t = i * DT;
    g.frame++;
    for (const id of Object.values(ids)) {
      const tr = c.transform.get(id)!;
      [tr.prev, tr.prevYaw] = [{ ...tr.pos }, tr.yaw];
    }
    made.script(stage);
    views.update(1, stage.t);
    each(stage, of);
  }
}
const inCare = (e: Entity, id: string): Game['care'] => ({ id, e, halt: 0, doing: 'sits', asleep: false, trouble: 0, minute: null, spent: 0, hand: 0, falls: 0, how: 'near', turned: 0, said: new Set() }) as unknown as Game['care'];

const HYBRID = ((): CreatureModel => {
  const b = readFileSync('public/creatures/models/innsmouth_hybrid.s7m');
  return parseModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
})();
/** Where a point of one of the six is at frame `at` of `clip`, in his own frame. */
function handOfHim(clip: string, at: number, anchor: string): THREE.Vector3 {
  const pose = createPose(HYBRID.bones.length);
  sampleClip(HYBRID.clips.get(clip)!, at, pose);
  const mats = new Float32Array(HYBRID.bones.length * 12);
  boneMatrices(HYBRID, pose, { x: 0, y: 0, z: 0, yaw: 0, scale: 1 }, createScratch(HYBRID.bones.length), mats, 0);
  const a = HYBRID.anchors.find((x) => x.name === anchor)!;
  const m = mats.subarray(a.bone * 12);
  return new THREE.Vector3(...[0, 1, 2].map((r) => m[r * 4]! * a.at[0]! + m[r * 4 + 1]! * a.at[1]! + m[r * 4 + 2]! * a.at[2]! + m[r * 4 + 3]!) as [number, number, number]);
}

describe('what a body is told', () => {
  it('is one word at a time, begins when it is first said, and anew where it is said again on purpose', () => {
    const g = createGame({ bare: true });
    careBeat(g, 7, 'lies'); // (nobody is in care: nothing is kept)
    expect(beatOf(g, 7)).toBe(undefined);
    g.care = inCare(7, 'zadok');
    g.frame = 10;
    careBeat(g, 7, 'lies');
    g.frame = 20;
    careBeat(g, 7, 'lies');
    expect(beatOf(g, 7)).toEqual({ is: 'lies', at: 10 });
    careBeat(g, 7, 'hands', 9, true);
    g.frame = 30;
    careBeat(g, 7, 'hands', 9, true);
    expect(beatOf(g, 7)).toEqual({ is: 'hands', at: 30, with: 9 });
    g.frame = 40;
    careBeat(g, 7, 'comes', { x: 1, z: 2 });
    g.frame = 50;
    careBeat(g, 7, 'comes', { x: 1, z: 2 }); // (the same place is the same, whoever says it)
    expect(beatOf(g, 7)!.at).toBe(40);
    endBeat(g, 7);
    expect(beatOf(g, 7)).toBe(undefined);
    holdHand(g, 1, 'hand');
    g.frame = 60;
    holdHand(g, 1, 'hand');
    expect(g.care!.held).toEqual({ by: 1, kind: 'hand', at: 50 });
    dropHand(g);
    expect(g.care!.held).toBe(undefined);
  });
});

/** What a scene is allowed past the table's limits, and why. Whoever adds to this has looked at the frames of that second first. */
const LEAPS: Record<string, { joint: number; seconds: number; who: string }> = {
  zadok: { who: 'zadok', seconds: 60, joint: 29 }, // the wrist, as the fist with the pipe turns over by his mouth
  taken: { who: 'zadok', seconds: 25, joint: 26 }, // his arm, flung out as he is jerked by the heels; and his legs, as he turns over on his face, and draws them up under him
  civil: { who: 'civil', seconds: 17, joint: 17 },
  walks: { who: 'surveyor', seconds: 14, joint: 21 },
  orchard: { who: 'surveyor', seconds: 14, joint: 17 },
  stays: { who: 'surveyor', seconds: 17, joint: 20 },
  curb: { who: 'surveyor', seconds: 28, joint: 17 },
  home: { who: 'surveyor', seconds: 13, joint: 21 },
  lamp: { who: 'surveyor', seconds: 24, joint: 19 },
  arm: { who: 'surveyor', seconds: 8, joint: 17 },
  hand_stand: { who: 'me', seconds: 8, joint: 17 },
  hand_sit: { who: 'me', seconds: 15, joint: 20 },
  hand_lie: { who: 'me', seconds: 13, joint: 20 },
};

describe('a body in somebody\'s care', () => {
  it.each(Object.entries(LEAPS))('%s: no joint leaps from one step to the next, and nothing of it is nowhere', (scene, { who, seconds, joint }) => {
    let was: THREE.Quaternion[] | null = null;
    let most = { by: 0, what: '' };
    played(scene, seconds, (s, of) => {
      const now = JOINTS.map((j) => (j === 'body' ? of(who).root.quaternion.clone() : new THREE.Quaternion()).multiply(of(who)[j].quaternion)); // (how the hips lie in the world: he is turned round where he is let go)
      if (was && s.t > 0.2) now.forEach((q, i) => {
        const by = (q.angleTo(was![i]!) * 180) / Math.PI;
        if (!(by <= most.by)) most = { by, what: `${JOINTS[i]} at ${s.t.toFixed(2)} s` };
      });
      was = now;
    });
    expect(most.by, `${scene}: ${most.what}`).toBeLessThanOrEqual(joint);
  }, 120_000);

  it('stands on feet that do not slide, whatever the surveyor argues and whatever he is told', () => {
    const over: string[] = [];
    const seen = new Map<string, Measures>();
    for (const scene of ['orchard', 'curb'] as const) {
      played(scene, 14, (s, of) => {
        const m = seen.get(scene) ?? seen.set(scene, new Measures({ figure: of('surveyor'), at: of('surveyor').root.position.clone(), ground: () => 0 } as unknown as Stage, undefined as unknown as Surface, 0.8)).get(scene)!;
        m.see(s.t, false);
      });
      const slides = seen.get(scene)!.table().find((r) => r.what === 'a standing foot slides')!;
      if (parseFloat(slides.value) > 2.5) over.push(`${scene}: ${slides.value} ${slides.where}`);
    }
    expect(over).toEqual([]);
  }, 120_000);

  it('sleeps: the ribs rise and fall, the hand opens, and he is never twice the same', () => {
    const heads: number[] = [];
    const ribs: number[] = [];
    const hand: number[] = [];
    played('zadok', 18, (s, of) => {
      if (s.t < 13.5) return;
      const f = of('zadok');
      ribs.push(f.torso.quaternion.x + f.body.quaternion.x);
      heads.push(f.head.quaternion.y);
      hand.push(f.handR.quaternion.x);
    });
    const spread = (a: number[]): number => Math.max(...a) - Math.min(...a);
    expect(spread(ribs)).toBeGreaterThan(0.01);
    expect(spread(heads)).toBeGreaterThan(0.05);
    expect(spread(hand)).toBeGreaterThan(0.01);
  }, 60_000);
});

describe('where one body has hold of another', () => {
  it('the hands of the six are where his heels are', () => {
    for (const [t, left, up, ahead] of CARE_TAKES.slice(0, -1)) {
      const palm = handOfHim('hybrid_take_hold', 72 + Math.round(t * 60), 'palmR');
      expect(palm.distanceTo(new THREE.Vector3(left, up, ahead)), `the grip ${t} s on: ${palm.toArray().map((n) => n.toFixed(2))}`).toBeLessThan(0.09);
    }
    for (let at = 0; at < 60; at += 10) {
      const [r, l] = ['palmR', 'palmL'].map((a) => handOfHim('hybrid_haul', at, a));
      for (const p of [r!, l!]) expect(Math.hypot(p.y - CARE_HEELS.up, p.z - CARE_HEELS.ahead), `hauling, frame ${at}: ${p.toArray().map((n) => n.toFixed(2))}`).toBeLessThan(0.13);
    }
  });

  it('and one of them picks his cap up from where it lies', () => {
    const palm = handOfHim('hybrid_hat', CARE_HATS.picks, 'palmR');
    expect(palm.distanceTo(new THREE.Vector3(...CARE_HATS.lies)), `${palm.toArray().map((n) => n.toFixed(2))}`).toBeLessThan(0.14);
  });
});

describe('the hand', () => {
  const out = (over: Partial<HandOut> = {}): HandOut => ({
    look: 1, trunk: 1, step: 0, kneel: 0, arm: 1, grip: 0.3, offered: 0, draw: 0, to: new THREE.Vector3(0.12, 1.36, 0.62), palm: new THREE.Vector3(0, -0.9, 0.4).normalize(), fingers: new THREE.Vector3(0, 0.4, 0.9).normalize(),
    eyes: new THREE.Vector3(0, 1.6, 1), time: 1, was: { arm: [], time: 0 }, ...over,
  });
  const arms = (b: ReturnType<typeof newBody>): THREE.Quaternion[] => (['armL', 'elbowL', 'handL'] as const).map((j) => new THREE.Quaternion().fromArray(b.arms, ARMS.indexOf(j) * 4));

  it('is led there: no joint of that arm goes round faster than an arm can, wherever it is wanted from one picture to the next', () => {
    const was = { arm: [], time: 0 };
    let last: THREE.Quaternion[] | null = null;
    for (let i = 1; i < 60; i++) {
      const b = newBody();
      handHeld(b, out({ time: 1 + i / 60, was, to: new THREE.Vector3(i % 20 < 10 ? 0.45 : -0.2, i % 14 < 7 ? 1.4 : 0.6, 0.5) }), 'cane');
      const now = arms(b);
      if (last) now.forEach((q, k) => expect(q.angleTo(last![k]!)).toBeLessThan(0.14));
      last = now;
    }
  });

  it('goes with the whole body: the boot, the hips, the ribs and the head, and not the arm alone', () => {
    const [still, held] = [newBody(), newBody()];
    handHeld(held, out({ step: 1 }), 'cane');
    expect(held.legs[1]!.ankle.distanceTo(still.legs[1]!.ankle)).toBeGreaterThan(0.05);
    expect(held.hips.distanceTo(still.hips)).toBeGreaterThan(0.02);
    expect(held.chest.angleTo(still.chest)).toBeGreaterThan(0.1);
    expect(held.head.angleTo(still.head)).toBeGreaterThan(0.02);
  });

  it('is answered a moment late by whoever it is laid on, whoever they are', () => {
    let first = Infinity;
    const rest: THREE.Quaternion[] = [];
    played('hand_stand', 2.4, (s, of) => {
      const f = of('zadok');
      if (s.t < 1) rest[0] = f.head.quaternion.clone();
      else if (f.head.quaternion.angleTo(rest[0]!) > 0.12) first = Math.min(first, s.t - 1);
    });
    expect(first).toBeGreaterThan(0.15);
    expect(first).toBeLessThan(1.4);
  });
});

describe('who has a body for it', () => {
  it('the two of the first two quests, and the man who asks after one of them', () => {
    expect(Object.keys(CARE_ACTS)).toEqual(expect.arrayContaining(['zadok', 'surveyor', 'civil_man']));
  });

  it('the surveyor at his instrument does one thing after the other, none twice running, and each long enough to be seen', () => {
    for (let n = 0; n < 30; n++) {
      expect(surveyorTurn(n).is).not.toBe(surveyorTurn(n + 1).is);
      expect(surveyorTurn(n).lasts).toBeGreaterThan(10);
    }
    expect(new Set(Array.from({ length: 9 }, (_, n) => surveyorTurn(n).is)).size).toBe(5);
    expect(SURVEYOR_TAKES.stops).toBeLessThan(SURVEYOR_TAKES.leaf);
  });
});
