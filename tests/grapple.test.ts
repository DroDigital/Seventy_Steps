/** Holds (2026-12-29, docs/AFFLICTIONS.md §5; systems/grapple.ts, data/grips.ts, render/models/modelGrip.ts): a grab that lands takes hold of whoever it caught. */

import { describe, expect, it } from 'vitest';
import { emptyInput, type InputFrame } from '../src/core/input';
import { ON_HIM } from '../src/data/afflictions';
import { ATTACKS } from '../src/data/attacks';
import { GRIP_PATHS } from '../src/data/gripPaths';
import { closesOn, GRIPS, HOLD, limbOfHand, type GripRank } from '../src/data/grips';
import type { HoldPoint } from '../src/data/holdStyles';
import type { AttackId } from '../src/data/schema';
import { ENTITIES } from '../src/data/registry';
import { aloftLift } from '../src/render/aloft';
import { bakeGripPaths } from '../src/render/models/gripBake';
import { layGrip, type GripState } from '../src/render/models/modelGrip';
import { parseModel, type CreatureModel } from '../src/render/models/modelFormat';
import { clipFrame } from '../src/render/models/modelPlayer';
import { boneMatrices, createPose, createScratch, pointOn, sampleClip } from '../src/render/models/modelPose';
import { startMove } from '../src/systems/actions';
import { fullOf } from '../src/systems/afflictions';
import { teleport } from '../src/systems/checkpoints';
import { strike } from '../src/systems/combat';
import type { Game } from '../src/systems/components';
import { joinCompanion } from '../src/systems/coop';
import { attacksOf, resolveCreature, spawnCreature, toCombatant } from '../src/systems/creatures';
import { stepGame } from '../src/systems/game';
import { stooped } from '../src/systems/hurt';
import { selectMount, setAutomobileEntitlement } from '../src/systems/mounts';
import { bossGame } from './bossHelpers';
import { press } from './helpers';
import { caught, MAKERS, modelBytes, through, VARIANTS } from './holdHelpers';

const mashing = (every: number) => (t: number): InputFrame => (t % every === 0 ? press('light') : emptyInput());
const LESSER = 'deep_drag';

describe('which blows take hold, and how', () => {
  it('every blow that no guard stops is a grab that takes hold of him', () => {
    const loose: string[] = [];
    for (const base of ENTITIES) {
      if (base.tier === 'ally') continue;
      for (const v of VARIANTS) {
        const def = v ? resolveCreature(base.id, v) : base;
        if (!def) continue;
        const { moves } = toCombatant(def);
        for (const a of attacksOf(def)) if (moves[a]?.hit?.unblockable && !GRIPS[a]) loose.push(`${base.id}: ${a}`);
      }
    }
    expect(loose).toEqual([]);
  });

  it('every grip belongs to a blow somebody strikes, worries after it has landed, and keeps its feet where they are while it does', () => {
    for (const [id, grip] of Object.entries(GRIPS)) {
      expect(ATTACKS[id as AttackId], id).toBeDefined();
      const maker = MAKERS.get(id)!;
      expect(maker, `${id} has a maker`).toBeDefined();
      const m = toCombatant(maker.variant ? resolveCreature(maker.id, maker.variant)! : ENTITIES.find((e) => e.id === maker.id)!).moves[id];
      const [from, to] = grip.worry;
      expect(from, id).toBeGreaterThanOrEqual(m.hit!.window[0]);
      expect(to, id).toBeGreaterThan(from);
      expect(to, id).toBeLessThan(m.frames);
      if (m.motion) expect(from, `${id} worries once its lunge is over`).toBeGreaterThanOrEqual(m.motion.window[1]);
      if (m.then && GRIPS[m.then]) expect(GRIPS[m.then].chained, m.then).toBe(true);
    }
  });

  it('the places its hands are at were read off the models as they are now (node tools/grip_paths.mjs)', () => {
    const { paths, missing } = bakeGripPaths(modelBytes);
    expect(missing).toEqual([]);
    expect(paths).toEqual(GRIP_PATHS);
  }, 120_000);
});

describe('the hold', () => {
  it('draws him to its hands, faces him to it, hurts him three times by its rank, and lets him go at its end', () => {
    for (const [grab, rank] of [[LESSER, 'lesser'], ['migo_seize', 'greater'], ['keziah_throttle', 'horror']] as [string, GripRank][]) {
      const s = caught(grab);
      const { transform, actor } = s.g.ecs.c;
      expect(s.g.player.held!.rank).toBe(rank);
      expect(actor.get(s.me)!.move).toBe('held');
      const far: number[] = [];
      const n = through(s, undefined, () => {
        const [a, b] = [transform.get(s.me)!, transform.get(s.by)!];
        if ((s.g.player.held?.pose.t ?? 0) > HOLD.draw) far.push(Math.abs(Math.cos(a.yaw) * (b.pos.x - a.pos.x) - Math.sin(a.yaw) * (b.pos.z - a.pos.z)));
      });
      expect(n).toBeGreaterThanOrEqual(HOLD.rank[rank].over - 2);
      expect(n).toBeLessThanOrEqual(HOLD.rank[rank].over + 4 * HOLD.hitstop + 6);
      expect(Math.max(...far), `${grab}: he faces what has him`).toBeLessThan(0.12);
      expect(s.hits).toHaveLength(HOLD.rank[rank].hurts.length);
      expect(s.out()).toBe(GRIPS[grab].end);
      expect(actor.get(s.me)!.move).toBe(GRIPS[grab].end);
    }
  });

  it('costs a quarter more than the blow did, held to the end (a horror\'s, two fifths), and little over half of it torn free at once', () => {
    for (const [rank, { hurts }] of Object.entries(HOLD.rank)) {
      expect(hurts.reduce((sum, [, share]) => sum + share, 0), rank).toBeCloseTo(rank === 'horror' ? 1.42 : 1.25, 5);
      expect(hurts[0][1], rank).toBeLessThanOrEqual(rank === 'horror' ? 0.62 : 0.55);
    }
    const whole = caught(LESSER);
    through(whole);
    const torn = caught(LESSER);
    through(torn, mashing(6));
    expect(torn.hits).toHaveLength(1);
    expect(torn.hits[0]).toBeLessThan(0.5 * whole.hits.reduce((a, b) => a + b, 0));
  });

  it('is broken by wrenching at it: a lesser foe reels open, a horror has only to recover', () => {
    const s = caught(LESSER);
    let share = 0;
    s.g.events.on('Wrenched', (e) => void (share = e.share));
    const n = through(s, mashing(6));
    expect(s.out()).toBe('torn');
    expect(n).toBeLessThan(HOLD.rank.lesser.wrenches * 6 + 6);
    expect(share).toBe(1);
    expect(s.g.ecs.c.actor.get(s.me)!.move).toBe('tear');
    expect(s.g.ecs.c.actor.get(s.by)!.move).toBe('stagger');
    const horror = caught('keziah_throttle');
    through(horror, mashing(6));
    expect(horror.out()).toBe('torn');
    expect(horror.g.ecs.c.actor.get(horror.by)!.move).toBe('keziah_throttle');
  });

  it('gives way to the dodge kept down as well, for a hand that cannot hammer a button', () => {
    const s = caught(LESSER);
    const kept = { ...emptyInput(), held: { ...emptyInput().held, dodge: true } };
    const n = through(s, () => kept);
    expect(s.out()).toBe('torn');
    expect(n).toBeLessThan(HOLD.rank.lesser.over);
    expect(n).toBeGreaterThan(HOLD.rank.lesser.wrenches * HOLD.kept - 6);
  });

  it('pinned, he kicks himself free; hung in the air, he drops', () => {
    const pinned = caught('trog_drag');
    through(pinned, mashing(6));
    expect(pinned.g.ecs.c.actor.get(pinned.me)!.move).toBe('kickoff');
    const hung = caught('gaunt_clutch');
    let up = 0;
    through(hung, mashing(9), () => void (up = Math.max(up, hung.g.player.held?.pose.lift ?? 0)));
    expect(up).toBeGreaterThan(0.4);
    expect(hung.g.ecs.c.actor.get(hung.me)!.move).toBe('dropped');
  });

  it('has done with him: he falls clear of it, not into its lap; laid on his back, he gets up from there and is not thrown down again', () => {
    const upright = caught('corpse_seize');
    through(upright);
    const { actor, transform } = upright.g.ecs.c;
    const apart = (): number => {
      const [a, b] = [transform.get(upright.me)!.pos, transform.get(upright.by)!.pos];
      return Math.hypot(a.x - b.x, a.z - b.z);
    };
    expect(upright.out()).toBe('dropped');
    expect(actor.get(upright.me)!.move).toBe('dropped');
    const was = apart();
    for (let i = 0; i < 24; i++) stepGame(upright.g, emptyInput());
    expect(apart() - was).toBeGreaterThan(0.5);
    const laid = caught('trog_drag');
    through(laid);
    const a = laid.g.ecs.c.actor.get(laid.me)!;
    expect([laid.out(), a.move]).toEqual(['dropped', 'flung']);
    expect(a.frame).toBeGreaterThanOrEqual(HOLD.lies);
  });

  it('what flies goes up with him, and comes down when he is gone from its hands', () => {
    const s = caught('gaunt_clutch');
    const { actor } = s.g.ecs.c;
    let up = 0;
    through(s, undefined, () => void (up = Math.max(up, aloftLift(actor.get(s.by), 1))));
    expect(up).toBeCloseTo(GRIPS.gaunt_clutch.rise!, 1);
    for (let i = 0; i < 40; i++) stepGame(s.g, emptyInput());
    expect(actor.get(s.by)!.risen).toBeUndefined();
  });

  it('a chain goes on to its next blow with him still in its hands', () => {
    const s = caught('bhi_take');
    const moves = new Set<string | null>();
    through(s, undefined, () => void moves.add(s.g.ecs.c.actor.get(s.by)!.move));
    expect(moves.has('bhi_take_2')).toBe(true);
    expect(s.hits).toHaveLength(3);
    expect(s.out()).toBe('dropped');
  });

  it('nobody else lands a blow on him while he is held, nor in the first moment after', () => {
    const s = caught(LESSER);
    const other = spawnCreature(s.g, 'ghoul', { x: 3, z: 3, yaw: 0 })!;
    const blow = { damage: 20, poise: 5, guard: 5, hitstop: 2, parryable: false, interrupts: false };
    expect(strike(s.g, other, s.me, blow)).toBe('dodged');
    through(s, mashing(6));
    expect(strike(s.g, other, s.me, blow)).toBe('dodged');
    for (let i = 0; i < 120; i++) {
      Object.assign(s.g.ecs.c.brain.get(s.by)!, { cooldown: 1e6 });
      stepGame(s.g, emptyInput());
    }
    s.g.ecs.c.actor.get(s.me)!.move = null;
    expect(strike(s.g, other, s.me, blow)).not.toBe('dodged');
  });

  it('whoever staggers or kills the grabber frees him', () => {
    for (const end of ['stagger', 'dead'] as const) {
      const s = caught(LESSER);
      for (let i = 0; i < 20; i++) stepGame(s.g, emptyInput());
      const { actor, health } = s.g.ecs.c;
      if (end === 'dead') health.get(s.by)!.hp = 0;
      startMove(actor.get(s.by)!, end === 'dead' ? 'death' : 'stagger');
      stepGame(s.g, emptyInput());
      expect(s.g.player.held).toBeNull();
      expect(s.out()).toBe('freed');
    }
  });

  it('may be the death of him, and he does not wake in it', () => {
    const s = caught(LESSER);
    s.g.ecs.c.health.get(s.me)!.hp = 1;
    through(s);
    expect(s.g.ecs.c.actor.get(s.me)!.move).toBe('death');
    expect(s.g.player.held).toBeNull();
    let woke = false;
    s.g.events.on('Respawned', () => void (woke = true));
    for (let i = 0; i < 900 && !woke; i++) stepGame(s.g, emptyInput());
    expect(woke).toBe(true);
    expect(s.g.player.held).toBeNull();
    expect(s.g.ecs.c.actor.get(s.me)!.move).toBeNull();
  });

  it('does not take hold of whom its first touch has killed by what it carried', () => { // (2027-01-02: the wound it opened was the death of him, and he was seized all the same, tore free and walked on with no health)
    const wounding = Object.keys(GRIPS).filter((grab) => {
      const maker = MAKERS.get(grab)!;
      const carries = toCombatant(maker.variant ? resolveCreature(maker.id, maker.variant)! : ENTITIES.find((e) => e.id === maker.id)!).moves[grab]?.hit?.carries;
      return !GRIPS[grab].chained && !!carries && ON_HIM[carries.kind].atOnce > 0;
    });
    expect(wounding).toContain(LESSER);
    for (const grab of wounding) {
      let [died, woke, last, hold] = [0, false, '', false];
      let game: Game | undefined;
      expect(() => caught(grab, (g) => {
        game = g;
        const { health, ail, actor } = g.ecs.c;
        const me = g.player.id;
        health.get(me)!.hp = health.get(me)!.max * 0.02; // (more than the blow takes, and less than the wound or the cold does)
        ail.set(me, { load: Object.fromEntries((['bleed', 'frost'] as const).map((kind) => [kind, fullOf(g, me, kind) - 1])), touched: { bleed: g.frame + 200, frost: g.frame + 200 }, soaked: {}, held: {}, times: {} });
        g.events.on('HeldFast', () => void (hold = true));
        g.events.on('Respawned', () => void (woke = true));
        g.events.on('Died', (e) => {
          if (e.entity !== me) return;
          died++;
          last = actor.get(me)!.move ?? '';
        });
      }), grab).toThrow('does not take hold');
      for (let i = 0; i < 900 && !woke; i++) stepGame(game!, emptyInput());
      expect({ died, last, hold, woke }, grab).toEqual({ died: 1, last: 'death', hold: false, woke: true });
    }
  });

  it('takes him off his mount', () => {
    const s = caught(LESSER, (g) => {
      setAutomobileEntitlement(g, true);
      selectMount(g, 'automobile');
      g.player.mount.active = 'automobile';
    });
    expect(s.g.player.mount.active).toBeNull();
  });

  it('takes hold of a companion by the same rule, whose own hand tears free', () => {
    const { g, boss } = bossGame('deep_one', undefined, 8);
    joinCompanion(g);
    const seat = g.coop!.seat;
    const { transform, actor, brain } = g.ecs.c;
    Object.assign(brain.get(boss)!, { state: 'engage', target: seat.id, cooldown: 1e6 });
    const [bt, ct] = [transform.get(boss)!, transform.get(seat.id)!];
    bt.yaw = 0;
    ct.pos = { ...bt.pos, z: bt.pos.z + 1.2 };
    startMove(actor.get(boss)!, LESSER);
    for (let i = 0; i < 80 && !seat.held; i++) stepGame(g, emptyInput());
    expect(seat.held?.by).toBe(boss);
    expect(g.player.held ?? null).toBeNull();
    for (let i = 0; i < 80 && seat.held; i++) {
      g.coop!.input = mashing(6)(i);
      stepGame(g, emptyInput());
    }
    expect(actor.get(seat.id)!.move).toBe('tear');
  });

  it('has hands for one: a companion at his side is neither struck nor taken, however it worries at him', () => {
    for (const grab of ['dunwich_suck', 'jenkin_hands', 'martin_rope', 'gaunt_clutch', 'gug_seize', LESSER]) {
      const s = caught(grab, (g) => void joinCompanion(g));
      const { transform } = s.g.ecs.c;
      const mate = s.g.coop!.seat;
      const hurts: string[] = [];
      s.g.events.on('Hit', (e) => void (e.target === mate.id && e.attacker === s.by && hurts.push(`${e.outcome} at step ${now}`)));
      let now = 0;
      const over = (): boolean => s.g.ecs.c.actor.get(s.by)!.move !== grab;
      for (let t = 0; t < 400 && (s.g.player.held || !over()); t++) {
        const at = transform.get(s.me)!.pos;
        const tr = transform.get(mate.id)!;
        tr.pos = { x: at.x + 0.7, y: at.y, z: at.z };
        tr.prev = { ...tr.pos };
        now = t;
        stepGame(s.g, emptyInput());
        expect(mate.held && mate.held.by === s.by && !!s.g.player.held, `${grab}, step ${t}`).toBeFalsy();
      }
      expect(hurts, grab).toEqual([]);
    }
  });

  it('whoever is set down elsewhere is out of it, and is not dragged back', () => {
    const s = caught(LESSER);
    const { transform } = s.g.ecs.c;
    const from = { ...transform.get(s.by)!.pos };
    teleport(s.g, { x: from.x + 12, z: from.z, yaw: 0 });
    stepGame(s.g, emptyInput());
    expect(s.g.player.held).toBeNull();
    for (let i = 0; i < 90; i++) stepGame(s.g, emptyInput());
    expect(transform.get(s.me)!.pos.x - from.x).toBeGreaterThan(11);
    expect(s.g.ecs.c.actor.get(s.me)!.move).toBeNull();
  });

  it('a horror as tall as a house does not bow its head over him while its hands are full, and does once it has let him go', () => {
    for (const grab of ['cthulhu_seize', 'hydra_clasp', 'dunwich_suck', 'colossus_grasp']) {
      const s = caught(grab);
      const open = s.g.ecs.c.actor.get(s.by)!.moves[grab].open!;
      let past = 0;
      through(s, undefined, () => {
        if (!s.g.player.held) return;
        past += +(s.g.ecs.c.actor.get(s.by)!.frame >= open);
        expect(stooped(s.g, s.by), grab).toBe(false);
      });
      expect(past, `${grab}: its blow was past where it would bow`).toBeGreaterThan(30);
      let bowed = false;
      for (let i = 0; i < 20; i++) (stepGame(s.g, emptyInput()), (bowed ||= stooped(s.g, s.by)));
      expect(bowed, grab).toBe(true);
    }
  });

  it('another foe circles while he is held, and does not begin a blow', () => {
    const s = caught(LESSER);
    const { brain, actor, transform } = s.g.ecs.c;
    const at = transform.get(s.me)!.pos;
    const other = spawnCreature(s.g, 'ghoul', { x: at.x + 1.4, z: at.z, yaw: 0 })!;
    Object.assign(brain.get(other)!, { state: 'engage', target: s.me, cooldown: 0, aware: 1 });
    let struck = false;
    through(s, undefined, () => void (struck ||= !!actor.get(other)!.move));
    expect(struck).toBe(false);
  });
});

describe('its hands on him', () => {
  it('each hand that closes is a limb of its model, and none of its bones is another hand\'s', () => {
    const faults: string[] = [];
    for (const [asset, { moves }] of Object.entries(GRIP_PATHS)) {
      const model = parseModel(modelBytes(asset)!);
      for (const id of Object.keys(moves)) {
        const grip = GRIPS[id];
        const used = new Map<number, string>();
        grip.hands.forEach((name, i) => {
          if (!closesOn(grip, i)) return;
          const [from, to] = limbOfHand(grip, i);
          const up: number[] = [];
          for (let b = model.anchors.find((a) => a.name === name)!.bone; b >= 0; b = model.bones[b].parent) up.push(b);
          const bones = up.slice(from, to);
          if (bones.length < to - from) faults.push(`${asset} ${id} ${name}: its limb runs into its root`);
          for (const b of bones) {
            if (used.has(b)) faults.push(`${asset} ${id}: ${model.bones[b].name} is ${used.get(b)}'s and ${name}'s`);
            used.set(b, name);
          }
        });
      }
    }
    expect(faults).toEqual([]);
  });

  it('brings a palm onto him by bending its arm, keeps the hand near the facing its clip gave it, and lets go again', () => {
    const model: CreatureModel = parseModel(modelBytes('black_man')!);
    const n = model.bones.length;
    const [pose, s, mats] = [createPose(n), createScratch(n), new Float32Array(n * 12)];
    const place = { x: 40, y: 2, z: -30, yaw: 0.7, scale: 1 };
    const clip = model.clips.get('blackman_choke')!;
    const lay = (): void => {
      sampleClip(clip, clipFrame(clip, 50, 91, [35, 41]), pose);
      boneMatrices(model, pose, place, s, mats, 0);
    };
    const palm = (name: string): { x: number; y: number; z: number } => {
      const a = model.anchors.find((p) => p.name === name)!;
      const out = { x: 0, y: 0, z: 0 };
      pointOn(mats, 0, a.bone, a.at, out);
      return out;
    };
    lay();
    const [l, r] = [palm('palmL'), palm('palmR')];
    const wrist = model.bones.findIndex((b) => b.name === 'handL') * 4;
    const faced = [...s.wq.subarray(wrist, wrist + 4)];
    const by = { x: -0.03, y: -0.09, z: -0.06 }; // (an arm held out straight has no further to go)
    const on = { neckR: { x: l.x + by.x, y: l.y + by.y, z: l.z + by.z }, neckL: { x: r.x + by.x, y: r.y + by.y, z: r.z + by.z } } as Record<HoldPoint, { x: number; y: number; z: number }>;
    const state: GripState = new Map();
    const met = { on, wrists: {}, seen: 0 };
    for (let i = 0; i < 12; i++) {
      lay();
      layGrip(model, state, 'blackman_choke', met, s, mats, 1, 1 / 60);
    }
    const [l1, r1] = [palm('palmL'), palm('palmR')];
    expect(Math.hypot(l1.x - on.neckR.x, l1.y - on.neckR.y, l1.z - on.neckR.z)).toBeLessThan(0.02);
    expect(Math.hypot(r1.x - on.neckL.x, r1.y - on.neckL.y, r1.z - on.neckL.z)).toBeLessThan(0.02);
    const dot = Math.abs(faced.reduce((sum, q, i) => sum + q * s.wq[wrist + i], 0));
    expect(2 * Math.acos(Math.min(1, dot))).toBeLessThan(0.35);
    expect(Object.keys(met.wrists).sort()).toEqual(['neckL', 'neckR']);
    for (let i = 0; i < 12; i++) {
      lay();
      layGrip(model, state, null, null, s, mats, 1, 1 / 60);
    }
    expect(state.size).toBe(0);
    expect(palm('palmL').x).toBeCloseTo(l.x, 5);
  });
});
