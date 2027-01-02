/** Every recipe the game can play, by a name of its own, and, where it plays by a key that a recording stands in front of (data/plannedSounds.ts), that key. For the tests alone. */
import { AIL_BEATS, AIL_ENDS, AIL_TAKES, BITES, GRIPS, HOLD_ENDS, WRENCH } from '../src/data/ailSounds';
import { FAR } from '../src/data/ambienceSounds';
import { wayBursts, wayGathers, TIMBRE } from '../src/data/attackSounds';
import { carBrake, ENGINE_START, ENGINE_STOP, EXHAUST_POP, gearShift } from '../src/data/carSounds';
import { DOOR_LOOKS } from '../src/data/doors';
import { doorSound } from '../src/data/doorSounds';
import { RING } from '../src/data/dreadSounds';
import { LOOT_LANDS, LOOT_RARE, LOOT_TAKES } from '../src/data/foeLootSounds';
import { ACTS, HANDS, MIST_CLOSE, mistPass, UI } from '../src/data/foleySounds';
import { BOARD_CREAK, BREATH, GEAR, STEP_LAYERS } from '../src/data/footSounds';
import { BARED } from '../src/data/lanternSounds';
import { LURK_SOUNDS } from '../src/data/lurkSounds';
import { MIND_SOUNDS } from '../src/data/mindSounds';
import * as mount from '../src/data/mountSounds';
import { PAPER_BURN } from '../src/data/paperSounds';
import '../src/data/recordedAs';
import { ROOM_SOUNDS } from '../src/data/roomSounds';
import { ENGINE_STROKES, TELEGRAPH } from '../src/data/shipSounds';
import { BAR_SOUNDS, RATTLE } from '../src/data/shortcutSounds';
import { STINGERS, type Sound } from '../src/data/sounds';
import { STRIKE_CRACK, STRIKE_WARN, thunderRoll } from '../src/data/stormSounds';
import { TOME_SHUT } from '../src/data/tomeSounds';
import { TRAP_SPRUNG, TRAP_WARN } from '../src/data/trapSounds';
import { VIAL_COMES, VIAL_DROP } from '../src/data/vialTuning';
import { VOICES } from '../src/data/voices';

export interface Recipe {
  name: string;
  sound: Sound;
  key?: string;
}

const GROUNDS: mount.Ground[] = ['dirt', 'road', 'stone', 'water'];
const all = (group: string, of: Readonly<Record<string, Sound | undefined>>): Recipe[] => Object.entries(of).flatMap(([id, sound]) => (sound ? [{ name: `${group}:${id}`, sound }] : []));

export function recipes(): Recipe[] {
  const horse = { urge: mount.HORSE_URGE, halt: mount.HORSE_HALT, snort: mount.SNORT, blow: mount.HORSE_BLOW, whicker: mount.HORSE_WHICKER, summon: mount.NICKER };
  const car = { summon: ENGINE_START, dismiss: ENGINE_STOP, pop: EXHAUST_POP, shift: gearShift(true), brake: carBrake('road') };
  return [
    ...all('ui', UI), ...all('hands', HANDS), ...all('act', ACTS), ...all('gear', GEAR), ...all('body', BREATH), ...all('foot', STEP_LAYERS as Record<string, Sound>),
    ...all('stinger', STINGERS), ...all('mind', MIND_SOUNDS), ...all('lurk', LURK_SOUNDS), ...all('warn', TRAP_WARN), ...all('trap', TRAP_SPRUNG), ...all('room', ROOM_SOUNDS), ...all('bar', BAR_SOUNDS), ...all('far', FAR),
    ...all('one', { BOARD_CREAK, MIST_CLOSE, mistPass: mistPass(2), RING, BARED, PAPER_BURN, TOME_SHUT, VIAL_COMES, VIAL_DROP, LOOT_RARE, RATTLE, STRIKE_CRACK, STRIKE_WARN, near: thunderRoll(0), far: thunderRoll(1), TELEGRAPH, bell: ENGINE_STROKES[0], stroke: ENGINE_STROKES[1] }),
    ...all('ail', AIL_TAKES), ...all('ail beat', AIL_BEATS), ...all('ail end', AIL_ENDS), ...all('bite', BITES), ...all('grip', GRIPS), ...all('hold', { ...HOLD_ENDS, WRENCH }),
    ...all('mount', { RIG_RATTLE: mount.RIG_RATTLE, TRACE_SHIFT: mount.TRACE_SHIFT, CREAK: mount.CREAK, UNHITCH: mount.UNHITCH, SPECTRAL_WHISPER: mount.SPECTRAL_WHISPER, SPECTRAL_SUMMON: mount.SPECTRAL_SUMMON, SPECTRAL_DISMISS: mount.SPECTRAL_DISMISS, HARNESS_SHAKE: mount.HARNESS_SHAKE, TAIL_SWISH: mount.TAIL_SWISH, LIP_FLUTTER: mount.LIP_FLUTTER }),
    ...GROUNDS.flatMap((g) => [
      { name: `hoof:${g}`, sound: mount.hoofBeat(g) }, { name: `hoof:${g}:bone`, sound: mount.hoofBeat(g, { shoe: 'bone', hind: true }) }, { name: `scrape:${g}`, sound: mount.hoofScrape(g) },
      { name: `thump:${g}:wood`, sound: mount.wheelThump('wood', g) }, { name: `thump:${g}:rubber`, sound: mount.wheelThump('rubber', g) },
    ]),
    ...Object.entries(horse).map(([id, sound]) => ({ name: `horse:${id}`, sound, key: `mount:grey:${id}` })),
    ...Object.entries(car).map(([id, sound]) => ({ name: `car:${id}`, sound, key: `mount:automobile:${id}` })),
    ...Object.entries(LOOT_LANDS).map(([id, { sound }]) => ({ name: `lands:${id}`, sound })), ...Object.entries(LOOT_TAKES).map(([id, { sound }]) => ({ name: `takes:${id}`, sound })),
    ...Object.entries(DOOR_LOOKS).flatMap(([id, look]) => [false, true].map((closing) => ({ name: `door:${id}:${closing}`, sound: doorSound(look, 1, closing, () => 0.5).sound }))),
    ...(Object.keys(TIMBRE) as (keyof typeof TIMBRE)[]).flatMap((m) => [{ name: `gather:${m}`, sound: wayGathers(m, 0.8) }, { name: `burst:${m}`, sound: wayBursts(m, 4) }]),
    ...Object.entries(VOICES).map(([id, v]) => ({ name: `voice:${id}`, sound: v.call })),
  ];
}
