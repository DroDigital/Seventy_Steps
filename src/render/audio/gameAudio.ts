/**
 * The game's sound (Phase 6; recorded in playtest round 6): event stingers (cues.ts), creature calls,
 * the drones and recorded ambience for where the investigator stands, the foley of bodies moving
 * (foley.ts), and a boss fight's music (bossMusic.ts). A stinger or a voice with recordings
 * (data/samples.ts) plays one of them, dulled with distance (keeping a share of its recipe beneath,
 * where that gives it weight); until they have loaded, the recipes play. What is said aloud (the
 * `Said` event: a person at an Elder Sign, a horror that speaks) plays its recording (speech.ts;
 * the voices), and a talk's next lines are fetched as it begins. The investigator grunts as
 * blows land on them; what the creatures' throats and bodies give out is creatureVoices.ts's. The
 * listener is the camera. A failing mind (round 22) hears a
 * whisper now and then at one ear, and nothing else is added to the sound. Read-only on the simulation.
 * 2026-12-28 (docs/IMPACT.md §6): hits and blows, what falls and breaks, the blows he takes and the revolver are their own (blowAudio.ts,
 * struckAudio.ts, fallAudio.ts, gunAudio.ts); the older cue of each is heard only until their recordings are there.
 */

import type * as THREE from 'three';
import type { Entity } from '../../core/ecs';
import type { V3 } from '../../core/geom';
import { AMBIENCE, fileOf, PLANNED_SETS, RECORDED_FOR, SAMPLE_SETS, setOf, STINGER_SAMPLES, recipeShare, type Ambience, type SampleSetId } from '../../data/samples';
import { STINGERS, type Sound, type StingerId } from '../../data/sounds';
import { CLASS_GAIN, HANDS, STINGER_VARY } from '../../data/foleySounds';
import { AUDIO } from '../../data/tuning';
import { CREATURE_STEPS } from '../../data/creatureSteps';
import { FALL_MIX } from '../../data/fallSounds';
import { ENDING_NARRATION } from '../../data/endingNarration';
import type { EndingId } from '../../data/endings';
import { NARRATOR } from '../../data/intro';
import { shown, spokenAs } from '../../data/speech';
import { bossLine } from '../../data/speechLines';
import type { VoiceId } from '../../data/voices';
import { isLightShy } from '../../systems/lightShy';
import type { Game, GameEvents } from '../../systems/components';
import { kitIdOfRoom } from '../../world/dungeonKit';
import { dungeonRoomAt } from '../../world/terrain';
import type { FxParams } from '../fx';
import { createAmbience } from './ambience';
import { roomAmbience } from './roomAmbience';
import { createBossMusic } from './bossMusic';
import { bossScene } from './bossScene';
import { realmTrackOf, type RealmTrackId } from '../../data/realmMusic';
import { createRealmMusic } from './realmMusic';
import { createDread } from './dread';
import { createWeatherBed } from './weatherBed';
import { createLeafBed, rainOf } from './leafBed';
import { LEAF_SOUND } from '../../data/windTuning';
import { worldUniforms } from '../worldMaterial';
import { wetness } from '../wetness';
import { bedKind } from '../../data/weatherSkins';
import { CUES, cueFor, dullness, placeSound, type Cue } from './cues';
import type { Drones } from './drones';
import { effectsOf } from './effects';
import type { AudioEngine } from './engine';
import { createActFoley } from './actFoley';
import { createClaimCrickets } from './claimCrickets';
import { createClaimVoice, type ClaimVoice } from './claimVoice';
import { createGrowthFoley } from './growthFoley';
import { createLimbAudio } from './limbAudio';
import { createHeldAudio } from './heldAudio';
import { createCareAudio } from './careAudio';
import { createKeyTrial } from './keyTrial';
import { createBlowAudio } from './blowAudio';
import { createFallAudio } from './fallAudio';
import { createSeverAudio } from './severAudio';
import { createGunAudio } from './gunAudio';
import { createImpactEar } from './impactEar';
import { createStruckAudio } from './struckAudio';
import type { Fallen } from '../physics/fallen';
import { createFoley } from './foley';
import { createCreatureFoley } from './creatureFoley';
import { createCreatureSteps } from './creatureSteps';
import { createCreatureVoices } from './creatureVoices';
import { createAttackAudio } from './attackAudio';
import { createStormAudio } from './stormAudio';
import { createWayAudio } from './wayAudio';
import { createTrapAudio } from './trapAudio';
import { createJourneyAudio, leaps, musicUnder, type JourneyEar } from './journeyAudio';
import { overWater } from './deepBus';
import { STORM_MIX, thunderRoll } from '../../data/stormSounds';
import { createMountAudio } from './mountAudio';
import { createShipAudio } from './shipAudio';
import { createMountBed } from './mountBed';
import { createVarier } from './vary';
import { createSampler, setFiles } from './sampler';
import { loudCurve, voicedCurve } from '../../core/pace';
import { createHisVoice } from './hisVoice';
import { createSpeech } from './speech';
import { HEART } from '../feel';
import { createCaseVoice } from '../caseVoice';
import { CLAIM_QUIET } from '../claimQuiet';
import { DREAD_AIR } from '../shock';
import { playSound } from './synth';
import { createAtmosphereAudio, type RecordedOptions } from './atmosphereAudio';
import { createOcclusion, heard } from './occlusion';
import { RAPS } from '../../data/doorSounds';
import { speakerDef } from '../../data/speakers';
import { topicOf } from '../../systems/npcs';
import { MIND_TIDE } from './mindTide';
import { soundscapeAt } from './soundscape';

export interface GameAudio {
  /** `paused`: the world stands still, and so do its creatures' voices. */
  update(fx: FxParams, seconds: number, camera: THREE.Camera, paused: boolean, cinematic?: boolean, heardAt?: V3): void;
  /** A voice where `at` is, recorded if it can be (round 18: the small lives' cries as they take fright). */
  cry(id: VoiceId, at: V3, gain?: number, who?: string): void; // `who`: the small life or the thing it is, which may have a voice of its own (2026-12-25)
  /** A recording from afar: panned anywhere, duller the quieter (round 18: the thunder after lightning). */
  far(set: SampleSetId, gain?: number, pitch?: number): void;
  /** Thunder of `gain` (1: overhead; less, farther or through a roof): the recording, and beneath it a recipe made to its distance (round 52). */
  thunder(gain: number): void;
  /** A stinger heard without place, recorded if it can be (round 20: an Echo drawn into the investigator). */
  stinger(sound: StingerId, o?: { gain?: number; pitch?: number }): void;
  /** A recording heard without place (round 20: a cutscene's laugh, its choir). */
  sample(set: SampleSetId, o?: { gain?: number; pitch?: number }): void;
  /** A recording where `at` is (null: in the head): its level fading with the distance to `range` metres, dulled and panned (round 40: the doors). */
  sampleAt(set: SampleSetId, at: V3 | null, o?: { gain?: number; pitch?: number; range?: number; delay?: number }): boolean;
  /** A recipe where `at` is (null: in the head), a little different each time, the more by `vary` (0: as written), `key` telling one sound from another (round 40). A recording that stands in front of it (data/plannedSounds.ts) is played to last `fit` seconds, if told. */
  recipe(key: string, sound: Sound, o?: { at?: V3 | null; gain?: number; pitch?: number; range?: number; vary?: number; fit?: number; pan?: number; level?: number }): boolean; // `level`: a share of the whole, made after a recording's own clamp at 1 (the ride's: audio/mountAudio.ts)
  /** Whether a recording stands in front of the recipe `key` and has loaded (the door's own recording needs no recorded thud beneath it). */
  recordedFor(key: string): boolean;
  /** Gets the realm's track ready (fetched, decoded) without sounding it: the world's sound begins when it shows (round 29). */
  warm(): void;
  /** Holds the narrator's line, or lets it go on, at the word an ending's gesture answers (round 98). */
  holdVoice(on: boolean): void;
  /** What a journey sounds of: the veil tells it (2026-12-30: ui/veil.ts `hears`). */
  readonly journey: JourneyEar;
  /** What is sung in the night sky (2027-01-02: claimScene.ts tells it its seconds, and claimSongs.ts sings the rest). */
  readonly claim: ClaimVoice;
}

const HURT: ReadonlySet<string> = new Set(['hit', 'stagger', 'guardBreak', 'riposte', 'interrupted']);
const DYING_TOP = 3000; // Hz: what the dying hear, over the water the world goes under: about as dull as the world itself is to them by then (AUDIO.muffle)
const AHEAD = 5; // the first lines of a talk whose recordings are loaded as it begins

/** `fallen`: the physics of what has fallen, once it is there: a body it has taken up is heard through its knocks alone. */
export function createGameAudio(e: AudioEngine, drones: Drones, g: Game, fallen: () => Fallen | undefined = () => undefined): GameAudio {
  const listener = { x: 0, y: 0, z: 0 };
  const right = { x: 1, y: 0, z: 0 };
  const sampler = createSampler(e);
  void sampler.load(setFiles([...Object.values(SAMPLE_SETS), ...Object.values(PLANNED_SETS)]));
  void effectsOf(e).begin(); // 2026-12-31: what was made in code, recorded
  const ambience = createAmbience(e, sampler);
  const foley = createFoley(g, sampler, (key, sound, o) => recipe(key, sound, o), () => (e.space?.state.on ? e.space.state.echo : undefined)); // round 83: the room answers a footfall
  const acts = createActFoley(g, (key, sound, o) => recipe(key, sound, o));
  const growth = createGrowthFoley(g, sampler); // 2026-12-29: what comes out of his clothes on the Tall Man's way
  const busy = (): boolean => e.playing >= AUDIO.polyphony * CREATURE_STEPS.busy; // the voices too taken for a step or a breath: the blows and cries come first
  const treads = createCreatureSteps(g, sampler, busy); // 2026-12-02: the creatures' footfalls (a model's at its clips' contacts)
  const weatherBed = createWeatherBed(e, sampler); // round 59: the rain is recorded
  const dread = createDread(e, g, (set, gain, pitch) => void sampler.play(SAMPLE_SETS[set], { gain, pan: (Math.random() * 2 - 1) * 0.6, lowpass: 700 + 3000 * gain, pitch })); // round 26: the ground goes quiet, and far off it is heard
  const occlusion = createOcclusion(g); // round 80: a wall, a roof or a horror's fog between the investigator and a sound dulls it
  const place = (at: V3 | null, range: number): { gain: number; pan: number; lowpass: number; occ: number } => {
    const p = placeSound(listener, right, at, range);
    return at && p.gain > 0 ? heard(p, occlusion.occludedAt(at)) : { ...p, lowpass: dullness(p.gain), occ: 0 }; // (`lowpass`: the distance's, or the wall's if duller)
  };
  /** One of a set's takes where `at` is; false when none has loaded. */
  const recorded = (id: SampleSetId | string, at: V3 | null, range: number, o: RecordedOptions = {}): boolean => {
    const { gain, pan, lowpass } = place(at, range);
    return gain > 0 && sampler.play(setOf(id), { gain: gain * (o.gain ?? 1), pan: at ? pan : o.pan ?? pan, pitch: o.pitch, delay: o.delay, fit: o.fit, lowpass: at ? Math.min(lowpass, o.lowpass ?? lowpass) : o.lowpass, bus: o.bus });
  };
  const impactEar = createImpactEar({ e, sampler, listener, right, occlusion }); // 2026-12-28: how blows, falls, breakages and shots are heard
  const blows = createBlowAudio(g, impactEar);
  const limbs = createLimbAudio(g, sampler); // 2027-01-02: what is in his sleeve, as it stirs of itself
  const falls = createFallAudio({ g, ear: impactEar, fallen, old: (at) => void recorded('bodyfall', at, AUDIO.eventRange, { gain: FALL_MIX.old }) });
  const severs = createSeverAudio(impactEar);
  const gun = createGunAudio({ g, ear: impactEar, duck: (amount) => e.duck(amount) });
  const marked = createCreatureFoley((id, at, range, o) => recorded(id, at, range, o), busy, falls.carried); // 2026-12-19: a body's own sounds on its clips' frames (a boss's change of phase)
  const leafBed = createLeafBed(e, sampler, right, (at, gain) => void recorded('treeCreak', at, LEAF_SOUND.creak.range, { gain })); // round 125 (recorded in round 126): the trees about the investigator, and a trunk's groan in a gust
  const crickets = createClaimCrickets(e, sampler); // 2027-01-02: those that draw in about him before the thing in the night sky comes
  const varier = createVarier(); // round 40: a recipe is drawn a little anew each time it plays, and never at the last play's pitch
  /** A recipe where `at` is: placed, dulled by the distance, varied. */
  const recipe: GameAudio['recipe'] = (key, sound, o = {}) => {
    const at = o.at ?? null;
    const { gain, pan, lowpass } = place(at, o.range ?? AUDIO.eventRange);
    if (gain <= 0) return false;
    const rec = RECORDED_FOR[key]; // a recording of it, once there is one (data/plannedSounds.ts), plays in front, and the recipe keeps a third beneath it (or none: a horse's voice, round 59)
    const took = !!rec && recorded(rec, at, o.range ?? AUDIO.eventRange, { fit: o.fit, gain: Math.min(1, o.gain ?? 1) * (o.level ?? 1), pan: o.pan });
    const under = recipeShare(rec, took);
    if (under <= 0) return true;
    return playSound(e, varier(key, sound, o.vary ?? 1), { gain: gain * (o.gain ?? 1) * (o.level ?? 1) * under, pan: at ? pan : o.pan ?? pan, pitch: o.pitch, lowpass: at ? lowpass : undefined, fit: o.fit });
  };
  const mounts = createMountAudio(g, recipe, sampler, createMountBed(e, sampler)); // round 50: a ride heard, the hoofbeats the gait's own
  const ship = __DEMO__ ? null : createShipAudio(e, g, recipe, (set, at, o = {}) => recorded(set, at, o.range ?? AUDIO.eventRange, o), place); // 2026-12-23: the Alert
  createStormAudio(g, recipe, (set, at, o = {}) => recorded(set, at, o.range ?? AUDIO.eventRange, o)); // round 52: a bolt on the ground, its ring and its crack
  createCareAudio(g, recipe, (set, at, o = {}) => recorded(set, at, at ? AUDIO.eventRange : 1, o)); // 2026-12-29: Zadok Allen's night on the wharf
  createKeyTrial(g, recipe); // 2026-12-29: the key at the Court, tried and held back
  createHeldAudio(g, recipe); // 2026-12-29: a low note with each turning at the Guide, and with each name at the Court
  createTrapAudio(g, recipe); // 2026-11-27: the dungeons' traps, their warnings and strokes
  createWayAudio(g, recipe, (set, at, o = {}) => recorded(set, at, at ? AUDIO.eventRange : 1, o)); // round 62: the wards, vents and waves of a way, and what is heard under its omens
  createAttackAudio(g, (set, at, o = {}) => recorded(set, at, o.range ?? AUDIO.eventRange, o));
  const atmosphere = createAtmosphereAudio({ e, g, sampler, recipe, recorded, listener, right, yieldBeds: ambience.yield, leap: () => leaps(journey) }); // round 80: the places heard, the night's voices, the ground underfoot
  const throats = createCreatureVoices({ e, g, sampler, place, recorded, recipe, busy }); // 2026-12-25: the creatures' calls, cries and bodies
  const journey = createJourneyAudio(e, sampler, g); // 2026-12-30: the way between two places
  const claim = createClaimVoice(e, sampler); // 2027-01-02: what is sung in the night sky
  let lastSeconds: number | null = null;
  const play = (cue: Cue): void => {
    const { gain, pan, lowpass, occ } = place(cue.at, AUDIO.eventRange);
    const level = gain * (cue.gain ?? 1);
    const [set, beneath] = STINGER_SAMPLES[cue.sound] ?? [null, 1];
    const over = cue.sound === 'unmade' ? e.deep?.node : cue.sound === 'death' ? overWater(e) : undefined; // (UNMADE stands on while the world goes; and who falls is dead once there is none left to hear it in)
    const took = set !== null && (over ? sampler.play(setOf(set), { gain: level, pan, pitch: cue.pitch, bus: over }) : recorded(set, cue.at, AUDIO.eventRange, { gain: cue.gain, pitch: cue.pitch }));
    if (!took || beneath > 0) playSound(e, varier(`stinger:${cue.sound}`, STINGERS[cue.sound], STINGER_VARY[cue.sound] ?? 1), { gain: level * (took ? beneath : 1), pan, pitch: cue.pitch, lowpass: over ? DYING_TOP : occ > 0 ? lowpass : undefined, bus: over });
  };
  const struck = createStruckAudio({ // the blows he takes, from inside; where on him one was is not found, his cry and its old cue
    g, ear: impactEar, right,
    daze: (amount) => e.daze(amount),
    ring: (sound) => void playSound(e, sound, {}),
    before: (ev) => {
      if (HURT.has(ev.outcome)) recorded('hurt', null, 1);
      const cue = ev.outcome === 'guardBreak' ? null : cueFor(g, 'Hit', ev); // (a guard broken has been heard)
      if (cue) play(cue);
    },
    fell: () => void recorded('bodyfall', g.ecs.c.transform.get(g.player.id)?.pos ?? null, AUDIO.eventRange, { gain: FALL_MIX.old, delay: FALL_MIX.his }),
  });
  /** What the blows, the falls and the revolver sound for themselves: their older cue is not played. */
  function heardWhole<K extends keyof GameEvents>(type: K, ev: GameEvents[K]): boolean {
    if (type === 'Hit') {
      const hit = ev as GameEvents['Hit'];
      const [on, him] = [blows.hit(hit), struck.hit(hit)];
      if (hit.target === g.player.id && !hit.lingering && HURT.has(hit.outcome) && !him) recorded('hurt', null, 1);
      return on || him;
    }
    if (type === 'Shot') return gun.shot(ev as GameEvents['Shot']);
    if (type === 'DryFire') return gun.dry(ev as GameEvents['DryFire']);
    return (type === 'Reloading' || type === 'Reloaded') && gun.reloads;
  }
  g.events.on('Echoes', (ev) => void (ev.change === 'spent' && ev.on === 'ware' && recipe('hands:coins', HANDS.coins, { gain: CLASS_GAIN.hands }))); // a ware bought: coins counted out (a level has its own sound)
  for (const type of Object.keys(CUES) as (keyof GameEvents)[]) {
    g.events.on(type, (ev) => {
      if (heardWhole(type, ev)) return;
      const cue = cueFor(g, type, ev);
      if (cue) play(cue);
    });
  }

  g.events.on('Hit', (ev) => {
    if (ev.target !== g.player.id && !ev.lingering && HURT.has(ev.outcome)) throats.struck(ev.target); // a creature cries out as it is struck, in its own voice (round 20)
  });
  g.events.on('Knocked', ({ npc, at, nth }) => {
    for (const l of RAPS[nth] ?? []) recorded(l.set, at, AUDIO.eventRange, { gain: l.gain, pitch: l.pitch * (0.98 + 0.04 * Math.random()), delay: l.at });
    const who = nth === 0 && speakerDef(npc);
    if (who) speech.ahead(`npc:${npc}`, topicOf(g, who).lines.slice(0, 2)); // the answer is ready before the third (2026-12-28)
  });
  g.events.on('BodyAct', ({ entity, act }) => void (act === 'flinch' && isLightShy(g, entity) && throats.recoils(entity))); // 2026-12-28: the lantern's light falls on what cannot bear it (systems/lightShy.ts)
  g.events.on('Foreboding', ({ sound, pitch }) => void recorded(sound, null, 1, { gain: 0.95, pitch })); // round 26: something vast, far off
  g.events.on('Wandered', ({ at, sound }) => void (sound && recorded(sound, at, 170, { gain: 0.9, pitch: 0.9 }))); // a file comes out of the dark, heard from afar (round 26)
  g.events.on('Vanished', ({ at, struck }) => {
    if (!struck) return;
    play({ sound: 'vanish', at });
    recorded('whisper', at, 25, { pitch: 1.2 });
  });
  let hush = 0; // the world's high end, closed on an unmaking and let go again on the waking (round 31)
  let hushTo = 0;
  g.events.on('Respawned', () => void (hushTo = 0));
  g.events.on('Fell', ({ sea }) => void (!sea && play({ sound: 'plunge', at: null }))); // over an edge (round 54): the breath, the rush of air; the death at the foot of it is UNMADE's (into the sea it is the splash's, round 55)
  g.events.on('ArchOpened', ({ x, z }) => { // the Ultimate Gate comes up out of the floor before the Guide (render/dreamedKey.ts): stone, far down, and the light in his sphere
    const at = { x, y: g.world.ground(x, z) + 1, z };
    recorded('rumble', at, 60, { gain: 1, pitch: 0.55 });
    recorded('umrWake', at, 60, { gain: 0.8, pitch: 0.7 });
  });
  g.events.on('Splash', ({ at, size }) => {
    play({ sound: 'splash', at, gain: 0.55 + 0.6 * size, pitch: 1.2 - 0.45 * size }); // by how hard it came: a step in is a plash, a fall a crash
    hushTo = Math.max(hushTo, 0.45); // and the water closes over the world's high end
  });
  g.events.on('Seized', ({ at }) => {
    play({ sound: 'seized', at, gain: 1 });
    hushTo = Math.max(hushTo, 0.8); // held, and the world goes dull and far
  });
  g.events.on('Died', ({ entity }) => {
    if (entity === g.player.id) { // UNMADE: the heart stops, the world dulls and goes under, the voices the dying hear
      hushTo = 1;
      play({ sound: 'unmade', at: null });
      for (const [delay, gain, pitch] of [[0.7, 0.5, 0.7], [1.5, 0.4, 0.62], [2.4, 0.32, 0.8]] as const) sampler.play(SAMPLE_SETS.whisper, { gain, pitch, delay, bus: e.deep?.node, lowpass: DYING_TOP });
      return;
    }
    throats.died(entity);
  });

  const speech = createSpeech(e, undefined, (speaker, text, buf, rate) => g.events.emit('Speaking', { speaker, text, rate, seconds: buf.duration / rate, curve: voicedCurve(buf.getChannelData(0), buf.sampleRate), loud: loudCurve(buf.getChannelData(0), buf.sampleRate) })); // the voices of the people and of the horrors that speak; a caption is told when and how a line sounds
  g.events.on('Said', ({ speaker, text }) => speech.say(speaker, text));
  const cased = createCaseVoice(g, listener, right); // the voice out of the Major's case is heard from where the case is
  const his = createHisVoice(g, e, speech); // 2027-01-02: and what is heard of the voice that is nowhere
  g.events.on('Speaking', ({ speaker, seconds }) => void (speaker.startsWith('boss:') && music.duck(seconds))); // a horror's line: its theme goes low under it (round 44)
  g.events.on('Silenced', () => speech.stop());
  g.events.on('Talked', ({ npc, voice, lines }) => speech.ahead(spokenAs(npc, voice), lines.slice(0, AHEAD))); // their recordings loaded before they are said
  const warmBoss = ({ entity }: { entity: Entity }): void => {
    const id = g.ecs.c.fight.get(entity)?.id ?? g.ecs.c.dread.get(entity)?.id;
    if (id) speech.ahead(`boss:${id}`, (['arrive', 'fall'] as const).flatMap((moment) => bossLine(id, moment)?.text ?? []));
  };
  g.events.on('FirstSight', warmBoss);
  g.events.on('BossEngaged', warmBoss); // get both recordings ready before their scene's voice beat
  g.events.on('Ending', ({ id }) => speech.ahead(NARRATOR, (ENDING_NARRATION[id as EndingId] ?? []).map((l) => shown(l.say)))); // and the narrator's three lines, before the ending's scene says the first (round 55)

  const music = createBossMusic(e);
  const realm = createRealmMusic(e); // round 28: each realm's background track, crossfaded
  let region: string | null = null;

  /** The track of where the investigator is: their realm's, or the stairs of slumber's. */
  const trackHere = (at: V3 | undefined): RealmTrackId | null => {
    const stairs = g.overworld && at ? dungeonRoomAt(at.x, at.z) : null;
    return g.overworld ? realmTrackOf(g.overworld.region ?? region, stairs?.layout.def.id, stairs?.room.def.id) : null;
  };

  /** Inside a legacy dungeon: what its room sounds like (its kit's, and its dungeon's own: round 124), else null (outside, or ruins under the sky). */
  const inside = (p: V3): Ambience | null => {
    const d = dungeonRoomAt(p.x, p.z);
    return d ? roomAmbience(d.layout.def.id, kitIdOfRoom(d.layout, d.room)) : null;
  };

  let lastBeat = HEART.beats; // the beats already heard
  let whisperAt = Infinity; // seconds of the next whisper a failing mind hears
  /** Whispers, from the Fractured on: every so often, hard to one side, low, in a room where nobody speaks. */
  function whispers(stress: number, seconds: number): void {
    const k = (stress - AUDIO.whisper.from) / (1 - AUDIO.whisper.from);
    if (k < 0) {
      whisperAt = Infinity;
      return;
    }
    const [slow, quick] = AUDIO.whisper.every;
    if (!Number.isFinite(whisperAt)) whisperAt = seconds + slow * (0.5 + Math.random());
    if (seconds < whisperAt) return;
    whisperAt = seconds + (slow + (quick - slow) * Math.min(1, k)) * (0.6 + 0.8 * Math.random());
    const [lo, hi] = AUDIO.whisper.gain;
    sampler.play(SAMPLE_SETS.whisper, { gain: lo + (hi - lo) * Math.min(1, k), pan: Math.random() < 0.5 ? -0.9 : 0.9, pitch: 0.78 + 0.22 * Math.random() });
  }
  return {
    journey,
    claim,
    warm() {
      realm.warm(trackHere(g.ecs.c.transform.get(g.player.id)?.pos));
    },
    holdVoice(on) {
      speech.hold(on);
    },
    far(set, gain = 1, pitch) {
      sampler.play(SAMPLE_SETS[set], { gain, pan: (Math.random() * 2 - 1) * 0.7, lowpass: 900 + 4000 * gain, pitch, bus: e.bed ?? undefined });
    },
    thunder(gain) {
      sampler.play(SAMPLE_SETS.thunder, { gain, pan: (Math.random() * 2 - 1) * 0.7, lowpass: 900 + 4000 * gain, bus: e.bed ?? undefined });
      const far = Math.min(1, Math.max(0, (1 - gain) / 0.6)); // (a thunderclap's gain is 1 - 0.6 far; through a roof it is a third of that, and sounds as far)
      recipe('storm:thunder', thunderRoll(far), { gain: STORM_MIX.thunder * Math.min(1, gain + 0.15), pan: (Math.random() * 2 - 1) * 0.5, vary: 1 });
    },
    stinger(sound, o = {}) {
      play({ sound, at: null, ...o });
    },
    sample(set, o = {}) {
      recorded(set, null, 1, o);
    },
    sampleAt: (set, at, o = {}) => recorded(set, at, o.range ?? AUDIO.eventRange, o),
    recipe,
    recordedFor: (key) => !!RECORDED_FOR[key] && setOf(RECORDED_FOR[key]).files.some((f) => sampler.buffer(fileOf(f))),
    cry: (id, at, gain, who) => throats.cry(id, at, gain, who),
    update(fx, seconds, camera, paused, cinematic = false, heardAt) {
      const dt = lastSeconds === null ? 0 : seconds - lastSeconds;
      lastSeconds = seconds;
      camera.updateMatrixWorld();
      const m = camera.matrixWorld.elements;
      const len = Math.hypot(m[0], m[2]) || 1;
      Object.assign(listener, heardAt ?? { x: camera.position.x, y: camera.position.y, z: camera.position.z }); // (round 77: a long Cinematic boom is heard from nearer the investigator)
      Object.assign(right, { x: m[0] / len, z: m[2] / len });
      e.detune = fx.detune + fx.wobble * Math.sin(seconds * 0.7);
      e.setDistortion(fx.distortion);
      hush += (hushTo - hush) * (hushTo > hush ? 0.018 : 0.012); // a few seconds to close, a few to open
      e.setMuffle(Math.max(HEART.need, hush * 0.9, DREAD_AIR.muffle, MIND_TIDE.muffle)); // near death the world dulls, and the heart is heard (round 23); a sanity blow closes its high end (round 80), and Unmoored it breathes (round 80)
      region = g.overworld ? (g.overworld.region ?? region) : 'arena'; // out at sea, the last shore's drone
      const scene = bossScene(g); // round 44: the fights engaged, and the horror nearest unmet
      const leap = leaps(journey);
      drones.set(region, scene.fights.length > 0, leap);
      const at = g.ecs.c.transform.get(g.player.id)?.pos;
      const roofed = (g.overworld && at && inside(at)) || null;
      ambience.set(roofed || (AMBIENCE[soundscapeAt(region, at) ?? ''] ?? null), leap);
      weatherBed.set(bedKind(g.overworld?.region, g.overworld?.weather.kind ?? 'clear'), g.overworld?.weather.amount ?? 0, !!roofed); // round 26 (round 80: on snow and sand a storm is the wind alone, not the wash of rain)
      if (at) leafBed.set(at.x, at.z, worldUniforms.uTime.value, worldUniforms.uWind.value, rainOf(g.overworld?.weather), !!roofed || !g.overworld, CLAIM_QUIET.wind);
      crickets.update();
      his.update(seconds);
      if (e.ctx) cased.update(e.ctx.currentTime);
      e.setStill(CLAIM_QUIET.far);
      ambience.update(seconds);
      music.update({ ...scene, scene: cinematic });
      realm.update(seconds, { track: trackHere(at), fight: scene.fights.length > 0, hush: Math.max(e.hushed, musicUnder(journey)), share: Math.min(CLAIM_QUIET.score, 1 - claim.under), paused });
      dread.update(seconds, paused);
      drones.update(fx, seconds, CLAIM_QUIET.score);
      atmosphere.update(fx, seconds, camera, paused);
      if (paused) {
        ship?.pause();
        throats.pause(seconds);
        return void mounts.pause();
      }
      ship?.update(dt);
      mounts.update(dt, seconds, { time: worldUniforms.uTime.value, wind: worldUniforms.uWind.value, wet: wetness.value }); // (2026-11-28: the ride's air is the world's wind against it, and a soaked ground splashes)
      if (HEART.beats !== lastBeat) { // near death, the heart (round 14; hurtFx.ts and the health bar keep to it), louder as it nears the end (round 23)
        lastBeat = HEART.beats;
        playSound(e, STINGERS.heartbeat, { gain: 0.7 + 0.5 * HEART.need });
      }
      whispers(fx.heard, seconds); // (round 80: the mind's pressure leans the whispers in: fx.ts)
      throats.update(seconds);
      blows.update();
      struck.update(seconds);
      falls.update(seconds);
      severs.update(seconds);
      gun.update();
      foley.update(seconds, place);
      treads.update(seconds, place);
      marked.update(seconds);
      acts.update(seconds);
      growth.update(seconds);
      limbs.update();
    },
  };
}
