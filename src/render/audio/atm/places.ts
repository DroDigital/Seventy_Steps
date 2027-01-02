/**
 * What the dungeons, the horrors' halls and the open arenas sound of (2026-12-28; docs/PLACE_SOUND.md): one of the atmosphere audio hub's
 * parts (render/audio/atmosphereAudio.ts). A few times a second it reads where the investigator stands and how the fight goes, asks
 * render/audio/placePlan.ts what is heard from there, and has render/audio/loopVoices.ts play it; and it plays what comes now and then:
 * a thing's own turns, the sounds from the dark, what goes by unseen (render/audio/haunts.ts), what a heavy blow shakes loose
 * (render/audio/hallAnswer.ts), and a horror's place answering as the fight closes, and as the horror falls. Read-only on the simulation.
 */

import { CLAIM_QUIET } from '../../claimQuiet';
import { birdStill } from '../../company/birds';
import type { V3 } from '../../../core/geom';
import { FURNISHING, ITEM_STIRS, type Stir } from '../../../data/placeFurnishing';
import { PLACE as P, type PlaceSpot, type PlaceThing, type Range } from '../../../data/placeSound';
import { fileOf, setOf } from '../../../data/samples';
import type { PlaceSoundId } from '../../../data/placeSets';
import { AMBIENCE } from '../../../data/samples';
import { AUDIO } from '../../../data/tuning';
import { engagedFights } from '../../../systems/bossFight';
import { kitOfRoom, type RoomLayout } from '../../../world/dungeonKit';
import { dungeonRoomAt } from '../../../world/terrain';
import { takeSeen, type SeenPlay } from '../../seenPlays';
import { standingIn } from '../../standing';
import { worldUniforms } from '../../worldMaterial';
import type { AtmAudioContext, AtmAudioPart } from '../atmosphereAudio';
import { roofStir, whatStirs } from '../furnishing';
import { createHallAnswer } from '../hallAnswer';
import { createHaunts } from '../haunts';
import { createLoopVoices } from '../loopVoices';
import { createOcclusion } from '../occlusion';
import { held, planPlaces, ringShare, sounding, type LoopWant, type PlaceView, type StageState } from '../placePlan';
import { arenaSites, dungeonSites, entranceSites, type DungeonSites, type Sited, type StageSite, type ZoneSite } from '../placeSites';
import { soundscapeAt } from '../soundscape';

const NONE: readonly LoopWant[] = [];
const between = ([lo, hi]: Range, rand = Math.random): number => lo + (hi - lo) * rand();

/** Something that takes its turn now and then. */
interface Turn {
  next: number;
  thing?: { thing: PlaceThing; places: Sited[]; stage: StageSite | null };
  spot?: { spot: PlaceSpot; stage: StageSite | null };
}

/** The place the turns, the haunts and the answers are of: a zone, a hall, or an arena within whose ring one stands. */
interface Here {
  key: string;
  zone: ZoneSite | null;
  stage: StageSite | null;
  things: { thing: PlaceThing; places: Sited[]; stage: StageSite | null }[];
}

/** The world's own clock, by which its pendulums are seen to swing (render/motion.ts). */
const clock = (): number => worldUniforms.uTime.value as number;
/** The next moment of the world's clock after `now` at which a thing of this beat takes its turn. */
export const beatAfter = (b: { s: number; at?: number }, now: number): number => (Math.floor((now - (b.at ?? 0)) / b.s + 1e-6) + 1) * b.s + (b.at ?? 0);

const byThing = (sited: readonly Sited[], stage: StageSite | null): Here['things'] => {
  const all = new Map<PlaceThing, Sited[]>();
  for (const s of sited) if (!held(s.thing)) all.set(s.thing, [...(all.get(s.thing) ?? []), s]);
  return [...all].map(([thing, places]) => ({ thing, places, stage }));
};

export function createPlaces(ctx: AtmAudioContext): AtmAudioPart {
  const { e, g, sampler } = ctx;
  const voices = createLoopVoices(e, sampler);
  const ears = createOcclusion(g);
  const answer = createHallAnswer(ctx);
  const haunts = createHaunts(ctx);
  const lastWanted = new Map<PlaceSoundId, number>(); // the one-shots fetched for a place, and the seconds they were last of use
  let turns: Turn[] = [];
  let last: StageSite | null = null; // the last hall of the dungeon the investigator is in: whose horror its rooms' `living` and `after` are of
  let here: Here | null = null;
  let looked = -Infinity;
  let lookedBy = -Infinity; // ...and by the clock on the wall (ms), which goes on under a journey
  let about: { sites: DungeonSites; room: RoomLayout; zone: ZoneSite } | null = null; // the room whose furniture may stir: none in a horror's hall
  let stirs = 0; // when it next does
  let stirred: V3 | null = null; // and what did last
  let woken: { stage: string; at: number } | null = null;
  const states = new Map<string, StageState>();
  let fighting = false;
  const fought = new Map<string, number>(); // by stage, for a horror with no script of its own: the seconds it was last seen to hunt
  const me = (): V3 | null => g.ecs.c.transform.get(g.player.id)?.pos ?? null;

  /** How it goes with a stage's horror: its fight's phase, or for one without a script, whether it hunts and what is left of it. */
  function read(s: StageSite): StageState {
    const ow = g.overworld!;
    const state: StageState = { dead: s.spawns.every((id) => ow.slain.has(id)), engaged: false, roused: 0 };
    if (state.dead) return state;
    for (const spawn of s.spawns) {
      const id = ow.alive.get(spawn);
      if (id === undefined || g.ecs.c.dead.has(id)) continue;
      const f = g.ecs.c.fight.get(id);
      const hp = g.ecs.c.health.get(id);
      if (f) {
        if (!f.engaged) continue;
        state.engaged = true;
        const phases = f.script.phases.length;
        state.roused = Math.max(state.roused, phases > 1 ? f.phase / (phases - 1) : hp ? 1 - hp.hp / hp.max : 0); // (one with a single phase is roused by its wounds)
      } else if (g.ecs.c.brain.get(id)?.state === 'engage') {
        state.engaged = true;
        state.roused = Math.max(state.roused, hp ? 1 - hp.hp / hp.max : 0);
      }
    }
    return state;
  }
  const state = (s: StageSite): StageState => {
    let st = states.get(s.id);
    if (!st) states.set(s.id, (st = read(s)));
    return st;
  };

  /** Whether a stage's horror has a script (and so sends word as its fight closes). */
  const scripted = (s: StageSite): boolean => s.spawns.some((spawn) => g.ecs.c.fight.has(g.overworld!.alive.get(spawn) ?? -1));
  /** The open arenas as they now are: a horror called up elsewhere (Hastur, before the one who named him) has brought its air there, and left its things behind. */
  const arenasNow = (): StageSite[] =>
    arenaSites().map((s) => {
      const held = s.spawns.map((spawn) => g.ecs.c.fight.get(g.overworld!.alive.get(spawn) ?? -1)?.arena).find((a) => a && Math.hypot(a.x - s.x, a.z - s.z) > s.radius);
      return held ? { ...s, x: held.x, z: held.z, y: g.world.ground(held.x, held.z), radius: held.radius, things: [] } : s;
    });

  const fetchSet = (id: PlaceSoundId, seconds: number): void => {
    if (!lastWanted.has(id)) void sampler.load(setOf(id).files.map(fileOf));
    lastWanted.set(id, seconds);
  };

  /** The one-shots a place may ask for, fetched as it comes near and let go a while after it is left. */
  function fetchFor(stages: readonly StageSite[], zones: readonly ZoneSite[], seconds: number): void {
    for (const s of stages) {
      for (const id of [s.sound.wake, s.sound.end]) fetchSet(id, seconds);
      for (const t of s.sound.things ?? []) if (!held(t)) fetchSet(t.id, seconds);
      for (const t of [...(s.sound.spots ?? []), ...(s.sound.seen ?? [])]) fetchSet(t.id, seconds);
      for (const m of [s.sound.matter, s.sound.also]) if (m) fetchSet(answer.setFor(m), seconds);
    }
    for (const z of zones) {
      for (const t of z.sound.things ?? []) if (!held(t)) fetchSet(t.id, seconds);
      for (const t of z.sound.spots ?? []) fetchSet(t.id, seconds);
      for (const h of z.sound.haunts ?? []) fetchSet(h.id, seconds);
      for (const s of furnished()) fetchSet(s.id, seconds);
      fetchSet(answer.setFor(z.sound.matter), seconds);
    }
    for (const [id, last] of lastWanted) {
      if (seconds - last < P.forget * 2 && seconds >= last) continue;
      lastWanted.delete(id);
      sampler.forget(setOf(id).files.map(fileOf));
    }
  }

  /** What the furniture about the investigator, and the roof over them, may sound of. */
  function furnished(): Stir[] {
    if (!about) return [];
    const roof = roofStir(about.sites.layout, about.room, about.zone.sound.matter);
    const items = new Set(standingIn(about.sites.layout).filter((s) => s.room === about!.room).map((s) => s.item));
    return [...(roof ? [roof] : []), ...[...items].map((i) => ITEM_STIRS[i])];
  }

  /** One of them settles, ticks or stirs: seldom, and never in a fight. */
  function stir(seconds: number, ear: V3): void {
    stirs = seconds + between(FURNISHING.every);
    if (!about || fighting) return;
    const now = whatStirs(about.sites.layout, about.room, about.zone.sound.matter, standingIn(about.sites.layout), ear, stirred);
    if (!now) return;
    stirred = now.at;
    played(now.stir.id, now.at, FURNISHING.range, { gain: (now.stir.gain ?? 1) * FURNISHING.gain * P.thing * P.still, pitch: now.stir.pitch && between(now.stir.pitch) });
  }

  function settle(next: Here | null, seconds: number): void {
    if (next?.key === here?.key) return;
    here = next;
    turns = [];
    if (!next) return;
    const spots = next.stage ? next.stage.sound.spots : next.zone?.sound.spots;
    for (const thing of next.things) turns.push({ thing, next: thing.thing.every ? seconds + between(thing.thing.every) * Math.random() : beatAfter(thing.thing.beat!, clock()) });
    for (const spot of spots ?? []) turns.push({ spot: { spot, stage: next.stage }, next: seconds + between(spot.every) * (0.4 + 0.6 * Math.random()) });
  }

  /** One sound of the place's; `first`: whatever else sounds (else it gives way when the voices are taken: a warning must never want for one). */
  const played = (id: PlaceSoundId, at: V3 | null, range: number, o: { gain: number; pitch?: number; delay?: number; lowpass?: number }, first = false): boolean =>
    (first || e.playing < AUDIO.polyphony * (fighting ? P.voices.fight : P.voices.calm)) && ctx.recorded(id, at, range, { ...o, bus: e.placed ?? undefined });

  function take(t: Turn, seconds: number, ear: V3): void {
    if (t.thing) {
      const { thing, places, stage } = t.thing;
      t.next = thing.every ? seconds + between(thing.every) : beatAfter(thing.beat!, clock());
      if (CLAIM_QUIET.calls < 1) return; // (nor does anything of a place's in the silence about the thing in the night sky)
      if (!sounding(thing.when, (stage ?? (thing.when && last)) ? state((stage ?? last)!) : null, thing.part)) return;
      const heard = places.filter((p) => Math.hypot(p.at.x - ear.x, p.at.z - ear.z) < thing.range);
      const p = heard[Math.floor(Math.random() * heard.length)];
      const fight = stage && state(stage).engaged && !state(stage).dead ? P.fight.thing : 1;
      if (p) played(thing.id, p.at, thing.range, { gain: (thing.gain ?? 1) * P.thing * P.still * fight, pitch: thing.pitch && between(thing.pitch) });
    } else if (t.spot) {
      const { spot, stage } = t.spot;
      t.next = seconds + between(spot.every);
      if (CLAIM_QUIET.calls < 1 || birdStill(spot.id)) return;
      const st = stage ? state(stage) : spot.when && last ? state(last) : null;
      if (!sounding(spot.when, st) || (stage && st?.engaged && !st.dead && spot.when !== 'fight')) return; // (in a fight nothing calls from the dark)
      const [a, d] = [Math.random() * Math.PI * 2, between(spot.away ?? P.spot.away)];
      played(spot.id, { x: ear.x + Math.cos(a) * d, y: ear.y + 1, z: ear.z + Math.sin(a) * d }, d * 2.4, { gain: (spot.gain ?? 1) * P.spot.gain * P.still, lowpass: spot.lowpass, pitch: spot.pitch && between(spot.pitch) });
    }
  }

  /** What is seen to happen in a court, heard there as it does. */
  function hear(p: SeenPlay): void {
    const s = arenasNow().find((a) => a.sound.seen && Math.hypot(a.x - p.at.x, a.z - p.at.z) < a.radius * 1.6);
    for (const seen of s?.sound.seen ?? []) {
      if (seen.what !== p.what || !sounding(seen.when, state(s!))) continue;
      const fight = state(s!).engaged && !state(s!).dead ? P.fight.thing : 1;
      const [first, end] = seen.scale ?? [1, 1];
      played(seen.id, p.at, seen.range, { gain: (seen.gain ?? 1) * P.thing * P.still * fight * (p.what === 'drum' ? p.share : 1), pitch: first * (end / first) ** (p.what === 'drum' ? 0 : p.share) });
    }
  }

  /** The stage a horror's event is of. */
  const stageOf = (entity: number): StageSite | null => {
    const origin = g.ecs.c.origin.get(entity);
    if (!origin) return null;
    const p = g.ecs.c.transform.get(entity)?.pos;
    const d = p && dungeonRoomAt(p.x, p.z);
    const all = [...arenasNow(), ...(d ? dungeonSites(d.layout)?.stages ?? [] : [])];
    return all.find((s) => s.spawns.includes(origin)) ?? (here?.stage?.spawns.includes(origin) ? here.stage : null);
  };
  const speak = (s: StageSite, id: PlaceSoundId, how: { gain: number; delay: number }): void => void played(id, { x: s.x, y: s.y + 3, z: s.z }, s.radius * 3 + 30, { gain: how.gain * P.still, delay: how.delay }, true);
  function wake(s: StageSite, seconds: number): void {
    if (woken?.stage === s.id && seconds - woken.at < 20) return; // (two horrors of one hall wake together)
    woken = { stage: s.id, at: seconds };
    speak(s, s.sound.wake, P.wake);
  }
  g.events.on('BossEngaged', ({ entity }) => {
    const s = g.overworld && stageOf(entity);
    if (s) wake(s, looked);
  });
  g.events.on('Vanquished', ({ entity }) => {
    const s = g.overworld && stageOf(entity);
    if (s && s.spawns.every((id) => g.overworld!.slain.has(id))) speak(s, s.sound.end, P.end);
  });

  /** The realm's or the kit's beds sink beneath the place's own, by how much of it is heard. */
  function giveWay(share: number, roofed: boolean, spots: boolean): void {
    ctx.yieldBeds(1 - (1 - (roofed ? P.kit : P.region)) * share, 1 + (spots ? P.rarer - 1 : 0) * share);
  }

  function look(seconds: number, at: V3, leap?: number): void {
    states.clear();
    const d = dungeonRoomAt(at.x, at.z);
    const sites = d && dungeonSites(d.layout);
    const inside = d && sites ? { sites, room: d.room } : null;
    const arenas = inside ? [] : arenasNow().filter((s) => Math.hypot(s.x - at.x, s.z - at.z) < s.radius + P.ring.outer + 12);
    const entrances = inside ? [] : entranceSites().filter((w) => Math.hypot(w.x - at.x, w.z - at.z) < P.door.range + 12);
    const region = g.overworld!.region;
    const view: PlaceView = {
      me: at, inside, arenas, entrances, state,
      fighting: (fighting = engagedFights(g).length > 0 || [...arenas, ...(inside?.sites.stages ?? [])].some((s) => state(s).engaged)),
      land: AMBIENCE[soundscapeAt(region, at) ?? '']?.beds ?? [],
      held: voices.keys,
    };
    voices.tell(planPlaces(view), (w) => (w.site ? ears.occludedAt(nearSide(w.site, at)) : 0), seconds, leap);
    const hall = inside?.sites.stageOf(inside.room) ?? null;
    const ring = arenas.find((s) => Math.hypot(s.x - at.x, s.z - at.z) < s.radius * 1.35) ?? null;
    const stage = hall ?? ring;
    last = inside?.sites.stages.at(-1) ?? null;
    const zone = inside ? inside.sites.zoneOf(inside.room) : null;
    if (!about && zone && !hall) stirs = seconds + between(FURNISHING.every) * Math.random();
    about = inside && zone && !hall ? { ...inside, zone } : null;
    fetchFor(inside ? inside.sites.stages.filter((s) => s === hall || inside.sites.doorsOf(inside.room).some((x) => x.a === s.room || x.b === s.room)) : arenas, zone ? [zone] : [], seconds);
    settle(stage ? { key: `stage:${stage.id}`, stage, zone: null, things: byThing(stage.things, stage) } : zone ? { key: zone.key, zone, stage: null, things: byThing(zone.things, null) } : null, seconds);
    answer.at(stage, zone, view.fighting);
    haunts.at(stage ? null : zone, inside?.room ?? null, view.fighting, !!last && state(last).dead, seconds);
    giveWay(inside ? (zone ?? stage ? 1 : 0) : ring ? ringShare(Math.hypot(ring.x - at.x, ring.z - at.z), ring.radius) : Math.max(0, ...arenas.map((s) => ringShare(Math.hypot(s.x - at.x, s.z - at.z), s.radius))), !!inside && kitOfRoom(inside.sites.layout, inside.room).roof !== 'open', !!(stage?.sound.spots ?? zone?.sound.spots));
    if (stage && state(stage).engaged && !scripted(stage)) { // (one with no script of its own sends no word that its fight has closed)
      if (seconds - (fought.get(stage.id) ?? -Infinity) > P.anew) wake(stage, seconds);
      fought.set(stage.id, seconds);
    }
  }

  return {
    update(_fx, seconds, _camera, paused) {
      const at = g.overworld ? me() : null;
      const seen = takeSeen();
      const leap = ctx.leap();
      if (paused && at && leap === undefined) return; // (the place is still there behind the menu, as the land's own beds are; nothing new comes)
      if (!at) {
        if (seconds - looked >= P.every || seconds < looked) {
          looked = seconds;
          voices.tell(NONE, () => 0, seconds);
          giveWay(0, false, false);
          settle(null, seconds);
          about = null;
        }
        return;
      }
      const wall = performance.now();
      if (seconds - looked >= P.every || seconds < looked || (leap !== undefined && wall - lookedBy >= P.every * 1000)) { // (under a journey the world stands still, and its clock with it, while one is taken from one place to another)
        [looked, lookedBy] = [seconds, wall];
        look(seconds, at, leap);
      }
      voices.follow(ctx.listener, ctx.right, e.space?.state.on ?? false);
      if (paused) return; // (what the place holds is there as the world comes; nothing in it takes its turn before it moves)
      for (const t of turns) if ((t.thing?.thing.beat ? clock() : seconds) >= t.next) take(t, seconds, at);
      if (seconds >= stirs) stir(seconds, at);
      for (const p of seen) hear(p);
      haunts.update(seconds, at);
    },
  };
}

/** Where a thing is looked for from `me`: the near side of its own body, so that it does not stand in its own way. */
function nearSide(s: Sited, me: V3): V3 {
  const [dx, dz] = [me.x - s.at.x, me.z - s.at.z];
  const d = Math.hypot(dx, dz);
  const k = d > 0.01 ? Math.min(1, s.reach / d) : 0;
  return { x: s.at.x + dx * k, y: s.floor + Math.min(1, Math.max(0, s.at.y - s.floor - 0.6)), z: s.at.z + dz * k };
}
