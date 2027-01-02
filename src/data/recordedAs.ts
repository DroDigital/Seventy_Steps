/**
 * What every recipe that never changes is recorded as (2026-12-31, docs/SOUND.md "Every made sound recorded"): the sets are
 * data/effectSets.ts, the takes public/audio/made. The recipes made anew for each play (a hoof on its ground, a door of its leaf, a mist of its
 * length) say it where they are made. Where one set stands for several recipes, `gain` is what each was louder or softer than their mean, so
 * that nothing in the mix moved. tests/effects.test.ts holds that no recipe is left without a recording. Loaded for its tags alone.
 */

import { AIL_BEATS, AIL_ENDS, AIL_TAKES, BITES, GRIPS, HOLD_ENDS, WRENCH } from './ailSounds';
import { FAR, type FarId } from './ambienceSounds';
import { RING } from './dreadSounds';
import type { EffectId } from './effectSets';
import { as, type Recorded } from './effectTag';
import { LOOT_LANDS, LOOT_RARE, LOOT_TAKES } from './foeLootSounds';
import { ACTS, HANDS, MIST_CLOSE, UI } from './foleySounds';
import { BOARD_CREAK, BREATH, GEAR, STEP_LAYERS } from './footSounds';
import { BARED } from './lanternSounds';
import { LURK_SOUNDS } from './lurkSounds';
import { MIND_SOUNDS } from './mindSounds';
import { CREAK, HARNESS_SHAKE, LIP_FLUTTER, RIG_RATTLE, SPECTRAL_DISMISS, SPECTRAL_SUMMON, SPECTRAL_WHISPER, TAIL_SWISH, TRACE_SHIFT, UNHITCH } from './mountSounds';
import { PAPER_BURN } from './paperSounds';
import { ROOM_SOUNDS, type RoomSoundId } from './roomSounds';
import { ENGINE_STROKES, TELEGRAPH } from './shipSounds';
import { BAR_SOUNDS, RATTLE } from './shortcutSounds';
import { STINGERS, type Sound, type StingerId } from './sounds';
import { STRIKE_CRACK, STRIKE_WARN } from './stormSounds';
import { TOME_SHUT } from './tomeSounds';
import { TRAP_SPRUNG, TRAP_WARN } from './trapSounds';
import { VIAL_COMES, VIAL_DROP } from './vialTuning';
import { VOICES, type VoiceId } from './voices';

type Told = EffectId | readonly [EffectId, Partial<Omit<Recorded, 'id'>>];
const tell = (sound: Sound, told: Told): void => void (typeof told === 'string' ? as(sound, told) : as(sound, told[0], told[1]));

/** Each of `sounds` is `<group>/<its name>`. */
function named(group: string, sounds: Readonly<Record<string, Sound>>): void {
  for (const [id, sound] of Object.entries(sounds)) as(sound, `${group}/${id}` as EffectId);
}

named('ui', UI);
named('hands', HANDS);
as(ACTS.gulp, 'hands/swallow', { gain: 0.76 });
{
  const { gulp: _, ...acts } = ACTS;
  named('act', acts);
}
named('gear', GEAR);
named('body', BREATH);
named('foot', STEP_LAYERS as Readonly<Record<string, Sound>>);
as(BOARD_CREAK, 'foot/creak');
as(MIST_CLOSE, 'mist/close');

/** The stingers that are recorded here. `found`, an Elder Sign's, is not: its bell is an older recording (data/samples.ts `STINGER_SAMPLES`), and the author
 * asked for it as it was, with no second bell over it (2027-01-01). Those of the revolver and a turned page have been heard as recordings alone since 2026-12-28 (data/samples.ts `STINGER_SAMPLES`, render/audio/gunAudio.ts). */
export const RECORDED_STINGERS: Readonly<Partial<Record<StingerId, Told>>> = {
  hit: ['him/thump', { gain: 0.68, pitch: 1.12 }],
  riposte: ['him/thump', { gain: 1.5, pitch: 0.92 }],
  kill: ['him/thump', { gain: 1.6, pitch: 0.82 }],
  guardBreak: ['him/thump', { gain: 0.6, pitch: 1.05 }],
  parried: ['him/steel', { gain: 1.9 }],
  blocked: ['him/steel', { gain: 0.53, pitch: 0.86 }],
  dodged: 'him/dodged',
  breathless: 'him/breathless',
  noneLeft: 'him/none_left',
  lock: 'him/lock',
  slip: 'him/slip',
  refused: 'him/refused',
  heartbeat: 'him/heartbeat',
  absorb: 'him/absorb',
  lampOut: 'lamp/out',
  lampLit: 'lamp/lit',
  levelUp: 'cue/level_up',
  ...(Object.fromEntries((['plunge', 'splash', 'seized', 'vanish', 'erupted', 'quaked', 'teleport', 'darkness', 'summon', 'swept', 'rewired', 'revealed', 'petrified', 'named', 'rammed', 'healed', 'quest', 'sight', 'better', 'worse', 'cracks', 'ready', 'insight', 'echoes', 'release', 'phase', 'death', 'unmade', 'rise', 'place', 'travel', 'boss', 'vanquished', 'title', 'rested', 'ending'] as const).map((id) => [id, `cue/${id}`])) as Partial<Record<StingerId, EffectId>>),
};
for (const [id, told] of Object.entries(RECORDED_STINGERS)) tell(STINGERS[id as StingerId], told);

as(BARED, 'lamp/bared');
as(MIND_SOUNDS.lanternSpit, 'lamp/spit');
as(MIND_SOUNDS.lanternOut, 'lamp/dies');
as(MIND_SOUNDS.lanternKindle, 'lamp/kindle');
as(MIND_SOUNDS.breath, 'mind/breath');
as(RING, 'mind/ring');

for (const [matter, { sound }] of Object.entries(LOOT_LANDS)) as(sound, `loot/land_${matter}` as EffectId);
for (const [matter, { sound }] of Object.entries(LOOT_TAKES)) as(sound, `loot/take_${matter}` as EffectId);
as(LOOT_RARE, 'loot/rare');
as(TOME_SHUT, 'tome/shut');
as(VIAL_COMES, 'vial/comes');
as(VIAL_DROP, 'vial/drop');
as(PAPER_BURN, 'paper/burn');

named('ail', AIL_TAKES);
for (const [id, sound] of Object.entries(AIL_BEATS)) as(sound, `ail/${id}_beat` as EffectId);
for (const [id, sound] of Object.entries(AIL_ENDS)) as(sound, `ail/${id}_end` as EffectId);
named('ail', BITES);
named('hold', { ...GRIPS, ...HOLD_ENDS, wrench: WRENCH });

named('gate', { ...BAR_SOUNDS, rattle: RATTLE });
named('lurk', LURK_SOUNDS);
for (const [kind, sound] of Object.entries(TRAP_WARN)) as(sound, (kind === 'darts' ? 'trap/warn_plate' : kind === 'spikes' ? 'trap/warn_spring' : `trap/warn_${kind}`) as EffectId);
named('trap', TRAP_SPRUNG as Readonly<Record<string, Sound>>);
for (const [id, sound] of Object.entries(ROOM_SOUNDS)) as(sound, `room/${id as RoomSoundId}`);
as(STRIKE_WARN, 'storm/warn');
as(STRIKE_CRACK, 'storm/crack');

as(TRACE_SHIFT, 'mount/harness', { gain: 0.85 });
as(HARNESS_SHAKE, 'mount/harness', { gain: 1.17 });
as(CREAK, 'mount/bone_creak');
as(RIG_RATTLE, 'mount/bone_rattle');
as(UNHITCH, 'mount/unhitch');
as(TAIL_SWISH, 'mount/swish');
as(LIP_FLUTTER, 'mount/lips');
as(SPECTRAL_WHISPER, 'mount/whisper');
as(SPECTRAL_SUMMON, 'mount/bone_comes');
as(SPECTRAL_DISMISS, 'mount/bone_goes');
if (!__DEMO__) { // (the Alert is the full game's)
  as(ENGINE_STROKES[0]!, 'ship/stroke');
  as(ENGINE_STROKES[1]!, 'ship/stroke', { gain: 0.56, pitch: 0.92 });
  as(TELEGRAPH, 'ship/telegraph');
}

/** The voices that no recording of an animal or a throat was found for (the rest are data/samples.ts `VOICE_SAMPLES`). */
export const RECORDED_VOICES = ['tekeli', 'piping', 'cough', 'squawk', 'caw', 'whistle', 'viol', 'pipes', 'choir'] as const satisfies readonly VoiceId[];
for (const id of RECORDED_VOICES) as(VOICES[id].call, `voice/${id}`);

/** The far voices, by the file each is recorded in. */
for (const [id, sound] of Object.entries(FAR)) as(sound, `far/${(id as FarId).replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`)}` as EffectId);
