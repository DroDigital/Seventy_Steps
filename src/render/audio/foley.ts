/**
 * Foley (playtest round 6): the sounds of bodies moving, read off the simulation each frame. The
 * investigator's footsteps, one a stride, on what they walk on (the sea's shallows, a dungeon's stone,
 * a road, open ground); the whoosh of every blow a moment before it lands (the investigator's cuts
 * and swings, a creature's lower the bigger it is); a roll's tumble and a backstep's scuffs; the
 * Laudanum's cork and its swallow, the Reagent's needle, a flask lobbed and burst, an oil laid along the blade, a guard taken up, an arm taken
 * up, an arm reinforced, a knee bent and risen from (round 40: each placed on its move's own frames, data/foleySounds.ts
 * HAND_FRAMES); read-only on the simulation. Round 83: the footsteps are understated (quieter at every
 * pace, a lilt between the feet, no two alike, the bright recordings dulled: data/footSounds.ts `STEP_VOICE`) and a room that answers a
 * footfall (data/acoustics.ts `Echo`) is heard giving it back, faintly. Round 86: a step on a dungeon room's floor is lifted back (`STEP_VOICE.indoors`, footing.ts `indoorLift`, foley.ts `indoorsAt`): round 83 had left it almost unheard there.
 * Round 124: the steps back at round 80's level everywhere, each foot a little to its own side, the ear settling into a long walk
 * (`STEP_VOICE.settle`: new ground and a stop undo it), and a walk that ends drawing its trailing foot up (`STEP_VOICE.plant`).
 * 2026-11-28: a footfall falls as the drawn figure's boot does and on its side (render/stridePhase.ts: they ran a tenth to a quarter faster
 * than the legs), and no two are alike: each is a heel and a ball from two takes of its ground, its top end and its instant its own, and
 * the walk's lilt and brightness wander (`STEP_VOICE.life`, footing.ts `stepLife`, `createStepMood`).
 */

import type { Entity } from '../../core/ecs';
import type { V3 } from '../../core/geom';
import type { Echo } from '../../data/acoustics';
import { baseOf } from '../../data/bossMoves';
import { ARM_VOICE, SWING_MIX, type Striker } from '../../data/blowSounds';
import { ATTACK_SOUNDS, soundOf, type AttackSound, type SoundPick } from '../../data/creatureSounds';
import { SALTS } from '../../data/salts';
import { fileOf, SAMPLE_SETS, setOf, type SampleSetId } from '../../data/samples';
import { CLASS_GAIN, HAND_FRAMES, HANDS } from '../../data/foleySounds';
import { STEP_VOICE } from '../../data/footSounds';
import type { Sound } from '../../data/sounds';
import type { AttackId } from '../../data/schema';
import { PUDDLE } from '../../data/rainTuning';
import { WORLD } from '../../data/tuning';
import type { MoveDef } from '../../data/moves';
import { moveDef } from '../../systems/actions';
import { isAbsent, type Game } from '../../systems/components';
import { chunkContent } from '../../world/chunks';
import { standingWater } from '../../world/marsh';
import { worldLayout } from '../../world/placements';
import { segmentDistance } from '../../world/roads';
import { dungeonRoomAt, inDungeon } from '../../world/terrain';
import { chunkOf } from '../../world/worldMap';
import { groundAt, type GroundKind } from '../../world/groundKind';
import { puddleUnder, soakedAt } from '../../world/puddles';
import { wetness } from '../wetness';
import { dullness } from './cues';
import { createStepGate, stepLength } from '../stridePhase';
import { createStepMood, echoesOf, footFeel, footPan, settleAnew, settleGain, settleStep, stepGain, stepLevel, stepLife, stepLowpass } from './footing';
import { lanternHands } from './lanternFoley';
import type { Sampler, SampleEcho, SampleLife } from './sampler';
import { drawn, isOwn } from './soundPick';

export type Surface = 'water' | 'stone' | 'road' | 'dirt';

export const STEPS: Record<Surface, SampleSetId> = { water: 'stepWater', stone: 'stepStone', road: 'stepRoad', dirt: 'stepDirt' }; // (a creature's tread is taken from the same: creatureSteps.ts)
const SWING_LEAD = 4; // frames before a blow lands that its whoosh is heard
const TICK = 0.05; // seconds: a frame this soon after the body last moved is a frame between two simulation steps, drawn faster than 60 Hz (render/footfalls.ts TICKS_BETWEEN)
const SWING_RANGE = 26; // metres a creature's swing carries
const OWN_BLOW = 0.9; // the level of a creature's own recording in a blow (2026-12-25): they come at one loudness, so not its library blow's, which is set to a shared recording's
const TELL_RANGE = 34; // ...and the sound that announces its blow from afar (2026-12-02)

/** What the ground is at (x, y, z): the arena's flags are stone. */
export function surfaceAt(g: Game, x: number, y: number, z: number): Surface {
  if (!g.overworld) return 'stone';
  if (inDungeon(x, z)) return 'stone'; // (a dungeon's room is dry however far below the sea's level its floor lies; round 122)
  if (y < (standingWater(x, z) ?? WORLD.seaLevel) - 0.05) return 'water';
  const [cx, cz] = [chunkOf(x), chunkOf(z)];
  if (worldLayout().chunk(cx, cz).dungeons.some(({ rect: r }) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1)) return 'stone';
  if (chunkContent(cx, cz).roads.some((s) => segmentDistance(x, z, s.a, s.b) < s.width / 2)) return 'road';
  return 'dirt';
}

/**
 * Whether (x, y, z) is on the floor of one of a dungeon's rooms, which is what lifts a step (`STEP_VOICE.indoors`, round 86). `surfaceAt` says 'stone'
 * all through the rectangle round a dungeon, and a branching one's holds open ground between its branches: that selects a recording, it does not
 * say the body is indoors.
 */
export const indoorsAt = (g: Game, x: number, y: number, z: number): boolean => !!g.overworld && surfaceAt(g, x, y, z) === 'stone' && dungeonRoomAt(x, z) !== null;

/** Metres between footfalls at `speed`: the ground the drawn figure covers between two heel strikes (2026-11-28, render/stridePhase.ts; it was a length of the foley's own, a tenth to a quarter shorter than the legs'). */
export const strideAt = stepLength;

/** The frame a creature's attack lands, its bolt leaves or its roar begins: where its own sound is heard (round 20). */
export const strikeFrame = (def: MoveDef): number | undefined => def.hit?.window[0] ?? def.volley?.frame ?? def.pool?.frame ?? def.marks?.frame ?? def.wave?.frame ?? def.cloud?.frame ?? def.sanity?.window[0] ?? def.shot?.frame ?? def.sweep?.window[0]; // (2026-12-22: a beam's too, the merchant's lamp's; the Yithian's had been named and never heard)

/** How the attack `move` of creature `rosterId` sounds as it lands: the creature's own, else the attack library's, else nothing beyond the whoosh. */
export function attackSound(rosterId: string | undefined, move: string): AttackSound | undefined {
  const of = baseOf(move) as AttackId; // a horror's own blow sounds as the blow it is built on, unless it has its own (2026-11-24)
  const base = ATTACK_SOUNDS[move as AttackId] ?? ATTACK_SOUNDS[of];
  const mine = rosterId ? soundOf(rosterId)?.attacks : undefined;
  const own = mine?.[move as AttackId] ?? mine?.[of];
  return own ? { gain: 0.8, ...base, set: own } : base;
}

/** The sound that announces creature `rosterId`'s attack `move` as its wind-up begins (2026-12-02: a standard enemy's blow from afar is heard before it is seen, in time to turn to it). */
export const tellSound = (rosterId: string | undefined, move: string): SoundPick | undefined => (rosterId ? soundOf(rosterId)?.tells?.[move as AttackId] : undefined);

/** Whether a move running `frame` (at `was` the frame before, or a new move) has just reached `at`. */
export const reached = (at: number, frame: number, was: number | null): boolean => frame >= at && (was === null || was < at);

export interface Foley {
  /** `place` says how a sound at a spot is heard */
  update(seconds: number, place: (at: V3, range: number) => { gain: number; pan: number }): void;
}

/** Plays a recipe where `at` is (null: in the head): gameAudio's. */
export type Recipe = (key: string, sound: Sound, o?: { at?: V3 | null; gain?: number; range?: number; vary?: number }) => boolean;

/** `room` says how the place the investigator stands in answers a footfall (none: dry); gameAudio's reads it from the engine's reverb. */
export function createFoley(g: Game, sampler: Sampler, recipe: Recipe, room: () => Echo | undefined = () => undefined): Foley {
  const seen = new Map<Entity, { move: string | null; frame: number }>();
  let last: V3 | null = null;
  const gate = createStepGate(); // (2026-11-28: a footfall as the drawn figure's boot comes down)
  const mood = createStepMood(); // (and the walk's slow wander: its lilt, its top end, its heel and ball)
  let before = 0;
  let movedAt = -1e9; // the render second the body last moved
  let foot: 1 | -1 = 1; // the feet take turns (each heard a little to its own side, and its room's return to that side)
  let busy = 0; // seconds the ear has been walking (round 124: STEP_VOICE.settle)
  let underfoot: GroundKind | null = null; // the ground of the last footfall: new ground is heard whole
  let [fell, walkFrom, plantedAt, lastLevel, planted] = [-1e9, -1e9, -1e9, 0, true]; // the last footfall, the first of its walk, the last plant, the last step's level, and whether the walk's end is heard
  const play = (id: SampleSetId, gain = 1, pan = 0, pitch = 1, lowpass?: number, echoes?: SampleEcho[], life?: SampleLife): boolean => sampler.play(SAMPLE_SETS[id], { gain, pan, pitch, lowpass, echoes, ...(life ? { life } : {}) });
  const hand = (id: keyof typeof HANDS, gain = 1): boolean => recipe(`hands:${id}`, HANDS[id], { gain: CLASS_GAIN[id === 'burst' || id === 'deflagrate' || id === 'anvil' ? 'impact' : 'hands'] * gain });
  g.events.on('OilChosen', () => void hand('bottles', 0.8)); // (2026-12-29: which weapon oil is next...
  g.events.on('OilSpent', () => void hand('dried', 0.8)); // ...and the one on the blade worn off)
  g.events.on('SaltChosen', ({ salt }) => void hand(salt ? 'paper' : 'fold', 0.8)); // (2026-12-23: the next flask's salt, or none)
  g.events.on('LanternOilChosen', ({ oil }) => void hand(oil ? 'flask' : 'fold', 0.8)); // (2026-12-28: the next oil for the lantern, or none)
  let [arm, edge, knee]: [string, number, boolean | null] = [g.player.weapon, reinforcement(), null]; // what is in hand, how far it is reinforced, whether they kneel: heard to change

  /** A step on the ground at `p` (of `ground`, if known): the surface's recording as the ground takes it (round 80: snow and sand softer, mud lower, boards hollow; round 83: the bright ones dulled, and a room's faint answer; round 124: to the side of the foot that fell). `dull` closes its top further. */
  function stepOn(p: V3, gain: number, speed = 0, o: { ground?: GroundKind; dull?: number; life?: SampleLife } = {}): Surface {
    const surface = surfaceAt(g, p.x, p.y, p.z);
    const feel = footFeel(surface, o.ground ?? groundAt(g, p.x, p.y, p.z));
    const own = stepLowpass(surface, feel.lowpass);
    const lowpass = o.dull ? Math.min(own ?? o.dull, o.dull) : own;
    const answer = room();
    play(feel.set ?? STEPS[surface], gain * feel.gain * stepGain(surface, indoorsAt(g, p.x, p.y, p.z)), footPan(foot), feel.pitch, lowpass, answer && echoesOf(answer, foot, lowpass, speed), o.life);
    return surface;
  }

  /** A walk of a while that has stopped: the trailing foot drawn up beside the other, once, a moment after the last footfall (round 124). */
  function plant(seconds: number, p: V3): void {
    const s = STEP_VOICE.plant;
    if (planted || seconds - fell < s.wait || seconds - movedAt < 0.12) return; // (still moving between two simulation steps is not a stop)
    planted = true;
    if (fell - walkFrom < s.after || seconds - plantedAt < s.every || seconds - fell > s.wait + 0.6) return; // (a shuffle, a stop just heard, or one seen too late to be this walk's)
    plantedAt = seconds;
    foot = foot === 1 ? -1 : 1;
    stepOn(p, lastLevel * s.gain * settleGain(busy), 0, { dull: s.lowpass });
  }

  function steps(seconds: number): void {
    const { transform, actor } = g.ecs.c;
    const tr = transform.get(g.player.id);
    const a = actor.get(g.player.id);
    const dt = Math.max(1e-3, seconds - before);
    before = seconds;
    busy = settleStep(busy, dt, seconds - fell < STEP_VOICE.settle.gap); // (round 124: the ear settles into a walk, and comes back as it stops)
    if (!tr || !a) return;
    const moved = last ? Math.hypot(tr.pos.x - last.x, tr.pos.z - last.z) : 0;
    last = { ...tr.pos };
    if (g.player.mount.active || moved > 3 || a.move !== null || g.ecs.c.dead.has(g.player.id)) return gate.pass(true), (planted = true), undefined; // mounted, a jump, a move or a fall: no stride (and no foot drawn up after it)
    const span = moved > 0 && seconds - movedAt <= TICK ? seconds - movedAt : dt; // (the metres took the time since the body last moved, not since the last frame: a frame drawn faster than the simulation sees it move on some frames only)
    if (moved > 0) movedAt = seconds;
    const speed = moved / Math.max(1e-3, span);
    if (speed < 0.3) {
      if (seconds - movedAt > TICK) gate.pass(); // (standing; a frame between two simulation steps is not, and a heel that comes down in it is heard on the next)
      return plant(seconds, tr.pos);
    }
    const fallen = gate.step(moved, speed);
    if (!fallen) return;
    foot = fallen;
    const m = mood.at(seconds, Math.random);
    const lilt = m.liltOf(foot); // (the softer foot of the pair, and how much softer, wander: footing.ts `createStepMood`)
    const ground = groundAt(g, tr.pos.x, tr.pos.y, tr.pos.z);
    if (ground !== underfoot) [busy, underfoot] = [settleAnew(busy), ground]; // (new ground underfoot is heard whole)
    if (seconds - fell >= STEP_VOICE.settle.gap) walkFrom = seconds; // (a walk begins)
    [fell, planted] = [seconds, false];
    const pace = gate.pace; // (the pace he keeps, not one frame's reading of it)
    lastLevel = stepLevel(pace) * lilt * (1 + STEP_VOICE.jitter * (2 * Math.random() - 1));
    const settled = settleGain(busy);
    const surface = stepOn(tr.pos, lastLevel * settled, pace, { ground, life: stepLife(pace, m, Math.random) }); // (2026-11-28: heel and ball from two takes, a moment apart; its top end and its instant its own)
    const pool = surface !== 'water' ? puddleUnder(g, tr.pos.x, tr.pos.y, tr.pos.z, wetness.value) : 0; // (2026-12-31: a puddle that is seen is heard, at every stride through it)
    const wet = pool > 0 ? soakedAt(tr.pos.x, tr.pos.z, wetness.value) : wetness.value; // (2027-01-02: one that is drying too, and R'lyeh's, that no rain left)
    if (surface !== 'water' && (wet > 0.3 || pool > 0) && Math.random() < Math.max(wetness.value, pool)) play('stepWater', STEP_VOICE.splash * wet * (1 + PUDDLE.stride.louder * pool) * stepGain('water') * settled, footPan(foot), (1.1 + 0.25 * Math.random()) * (1 - PUDDLE.stride.lower * pool), stepLowpass('water')); // a stride on ground the rain has soaked splashes (round 34; round 83: fainter and duller)
  }

  /** A shared recording's rate in a creature's blows: lower for a wider body. */
  const bySize = (id: Entity): number => Math.max(0.55, Math.min(1.2, 1.25 - 0.25 * (g.ecs.c.body.get(id)?.radius ?? 0.5)));
  /** One of a creature's sounds for a blow heard at `gain`: its own as it was made, a shared one at `pitch` and `level` (2026-12-25). */
  const playOf = (pick: SoundPick, gain: number, pan: number, pitch: number, level: number): boolean =>
    drawn(pick, Math.random).some((id) => sampler.play(setOf(id), { gain: gain * (isOwn(id) ? OWN_BLOW : level), pan, pitch: isOwn(id) ? 1 : pitch, lowpass: dullness(gain), must: true })); // (`must`: a foe's warning and its blow are heard whatever else sounds)

  function moves(place: (at: V3, range: number) => { gain: number; pan: number }): void {
    const { actor, transform, body } = g.ecs.c;
    for (const [id, a] of actor) {
      const was = seen.get(id);
      seen.set(id, { move: a.move, frame: a.frame });
      const def = moveDef(a);
      if (!def || !a.move || isAbsent(g, id)) continue;
      const prev = was && was.move === a.move && was.frame <= a.frame ? was.frame : null; // a new move, or the same begun again
      const player = id === g.player.id;
      if (player) {
        if (a.move === 'roll' && reached(5, a.frame, prev)) play('roll');
        if (a.move === 'roll' && reached(26, a.frame, prev)) play('roll', 0.55);
        if (a.move === 'backstep' && (reached(2, a.frame, prev) || reached(10, a.frame, prev))) {
          foot = foot === 1 ? -1 : 1; // (two scuffs, one foot then the other)
          stepOn(transform.get(id)!.pos, STEP_VOICE.backstep);
        }
        if (a.move === 'drink' && reached(HAND_FRAMES.drink.cork, a.frame, prev)) play('cork');
        if (a.move === 'drink' && reached(HAND_FRAMES.drink.swallow, a.frame, prev)) hand('swallow');
        if (a.move === 'parry' && reached(HAND_FRAMES.parry.guard, a.frame, prev)) hand('guard');
        if (a.move === 'inject' && reached(HAND_FRAMES.inject.needle, a.frame, prev)) hand('needle');
        if (a.move === 'inject' && reached(HAND_FRAMES.inject.plunger, a.frame, prev)) hand('plunger');
        if (a.move === 'throw' && reached(HAND_FRAMES.throw.glug, a.frame, prev)) hand('glug');
        if (a.move === 'throw' && reached(HAND_FRAMES.throw.lob, a.frame, prev)) hand('lob');
        if (a.move === 'coat' && reached(HAND_FRAMES.coat.stopper, a.frame, prev)) hand('stopper');
        if (a.move === 'coat' && reached(HAND_FRAMES.coat.cloth, a.frame, prev)) hand('cloth');
        lanternHands(g, a.move, a.frame, prev, play);
      }
      const tell = !player && prev === null && a.frame < 8 ? tellSound(g.ecs.c.dread.get(id)?.id, a.move) : undefined; // a bone dug out, a meep before the glibber
      if (tell) {
        const { gain, pan } = place(transform.get(id)!.pos, TELL_RANGE);
        if (gain > 0) playOf(tell, gain, pan, bySize(id), 0.9);
      }
      const strike = player ? undefined : strikeFrame(def);
      if (strike !== undefined && reached(strike, a.frame, prev)) {
        const sound = attackSound(g.ecs.c.dread.get(id)?.id, a.move); // its jaws, its claws, its lash, its spit (round 20)
        const at = transform.get(id)?.pos;
        if (sound && at) {
          const { gain, pan } = place(at, SWING_RANGE);
          if (gain > 0) playOf(sound.set, gain, pan, bySize(id) * (sound.pitch ?? 1), sound.gain);
        }
      }
      if (def.hit && player) { // (2026-12-28: the arm's own air, loudest as the blow lands, the older whoosh laid low beneath it; that one whole while the arm's has not loaded)
        const arm = ARM_VOICE[g.player.weapon as Striker];
        const heavy = a.move.startsWith('heavy') || def.hit.poise >= 30;
        const own = sampler.buffer(fileOf(SAMPLE_SETS[arm.swing].files[0]!)) !== null;
        if (own && reached(Math.max(0, def.hit.window[0] - arm.lead), a.frame, prev)) play(arm.swing, heavy ? SWING_MIX.heavy : SWING_MIX.light, 0, SWING_MIX.pitch[heavy ? 1 : 0]);
        if (reached(Math.max(0, def.hit.window[0] - SWING_LEAD), a.frame, prev)) play(heavy ? 'swingHeavy' : 'swingLight', own ? SWING_MIX.under : 1);
        continue;
      }
      if (!def.hit || !reached(Math.max(0, def.hit.window[0] - SWING_LEAD), a.frame, prev)) continue;
      const at = transform.get(id)?.pos;
      if (!at) continue;
      const { gain, pan } = place(at, SWING_RANGE);
      const size = body.get(id)?.radius ?? 0.5;
      if (gain > 0) play('swipe', gain * 0.8, pan, Math.max(0.6, Math.min(1.15, 1.2 - 0.3 * size)), dullness(gain)); // its own swing, not the investigator's (round 59)
    }
    for (const id of seen.keys()) if (!actor.has(id)) seen.delete(id);
  }

  /** A flask's burst where each new pool lies, a horror's spill, and the arm and the knee: heard as they change. */
  const burned = new Set<Entity>();
  function things(place: (at: V3, range: number) => { gain: number; pan: number }): void {
    const { hazard, transform } = g.ecs.c;
    for (const [id, h] of hazard) {
      if (burned.has(id)) continue;
      burned.add(id);
      const at = transform.get(id)?.pos;
      if (!at) continue;
      if (h.salt && SALTS[h.salt].burst) recipe('hands:deflagrate', HANDS.deflagrate, { at: { ...at }, gain: CLASS_GAIN.impact, range: 48 });
      else if (h.fire) recipe('hands:burst', HANDS.burst, { at: { ...at }, gain: CLASS_GAIN.impact, range: 36 });
      else {
        const { gain, pan } = place(at, 30);
        if (gain > 0) play('splat', gain, pan, 0.8 + 0.2 * Math.random(), dullness(gain));
      }
    }
    for (const id of burned) if (!hazard.has(id)) burned.delete(id);
    if (g.player.weapon !== arm) {
      if (arm !== '') hand('equip');
      arm = g.player.weapon;
    }
    const now = reinforcement();
    if (now > edge) hand('anvil');
    edge = now;
    const kneeling = g.player.kneeling !== null;
    if (knee !== null && kneeling !== knee) hand(kneeling ? 'kneel' : 'rise', 0.9);
    knee = kneeling;
  }
  function reinforcement(): number {
    return Object.values(g.player.reinforced).reduce((n, v) => n + v, 0);
  }

  return {
    update(seconds, place) {
      steps(seconds);
      moves(place);
      things(place);
    },
  };
}
