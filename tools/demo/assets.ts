/**
 * The files of the demo's build (docs/DEMO_BUILD.md): each one ships because the demo reaches it, and nothing else of public/ does.
 *   - the fonts the interface loads, with their licence texts (public/fonts), and the title's theme;
 *   - the wagon and its horse (public/mounts), the investigator's lantern (public/lantern), and the four eyes of the dial of the mind (public/eye);
 *   - the menus' views (public/plates) of the Elder Signs the demo keeps, of every mount its page offers (the motor car's row among
 *     them, though the car itself is the full game's), and of what the settings change;
 *   - the realm and boss tracks the demo keeps, named as the game names them (KEEP.realmTracks, KEEP.bossTracks);
 *   - every recorded sound (public/audio) but the motor car's and those of the arms it has not (FULL_SOUNDS), and the burning of an oil it has not: the sample sets name them whole, and none of them is the story's; of the
 *     effects that were once made in code (public/audio/made) only those of what it has (`hasEffect`); of the
 *     creatures' own (public/audio/foes) only those of the creatures it keeps, and the small lives', and of the places' (public/audio/places) only its own; of what is sung in the night sky (public/audio/claim) the night itself, and of the songs after it the first;
 *   - the voice clips of the speakers the demo keeps whose words its bundle holds (a clip is `clipOf(speaker, words)`,
 *     src/data/speech.ts), and the voice index cut down to them;
 *   - the creature art the demo's own atlases hold (tools/demo/art, made by tools/demo/pack_art.py);
 *   - the baked 3D model of each creature the demo keeps that has one (public/creatures/models/<roster id>.s7m: docs/CREATURE_MODELS.md),
 *   - the models of the small lives that keep about the demo's realms (public/creatures/life: docs/FAUNA_MODELS.md),
 *     with its variants' and phases' own bodies (`<roster id>_eldritch`, `_boss`, `_phase<k>`: src/data/modelAssets.ts), and of no
 *     other: a model's file is named for the creature it is;
 *   - what grows on the investigator himself (public/creatures/models/worn: docs/creature_models/outsideness.md), for the demo's way goes as far as the first of it;
 *   - the bodies of the far land its realms and its sea show (public/far/<id>.s7f: docs/HORIZON.md), and the picture each of those wears.
 * Left out: every CREDITS.md (their texts name what the full game holds), the source indexes, the full atlases.
 * Paths are relative to the build's root, with forward slashes.
 */

import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { KEEP } from '../../src/data/demoContent.ts';
import { assetOwner } from '../../src/data/modelAssets.ts';
import { OFFERED_MOUNT_IDS } from '../../src/data/mounts.ts';
import { LIFE_MODELS } from '../../src/data/lifeModels.ts';
import { thingsOf } from '../../src/data/personThings.ts';
import { clipOf } from '../../src/data/speech.ts';
import { farWears } from '../../src/render/far/farFormat.ts';
import { FAR_KEPT, hasEffect, hasPlaceSound, hasVoice, livesThere, oilsOrOther } from './rules/keep.ts';

/** The picture a far body's file says it wears. */
function pictureOf(file: string): string[] {
  const b = readFileSync(file);
  const worn = farWears(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
  return worn ? [`far/${worn}.webp`] : [];
}

/** The fonts the interface loads (src/ui/fonts.ts), and the licence texts that go with them. */
const FONTS = [
  'fonts/EBGaramond-Italic.woff2',
  'fonts/EBGaramond-Regular.woff2',
  'fonts/IMFellEnglish-Italic.woff2',
  'fonts/IMFellEnglish-Regular.woff2',
  'fonts/SeventySigns-Regular.woff2',
  'fonts/SeventyTitling-Regular.woff2',
  'fonts/SpecialElite-Regular.woff2',
  'fonts/Vollkorn-Italic.woff2',
  'fonts/Vollkorn-Regular.woff2',
  'fonts/Vollkorn-SemiBold.woff2',
  'fonts/LICENSE-SeventySigns.txt',
  'fonts/LICENSE-SpecialElite.txt',
  'fonts/OFL-EBGaramond.txt',
  'fonts/OFL-IMFellEnglish.txt',
  'fonts/OFL-SeventyTitling.txt',
  'fonts/OFL-Vollkorn.txt',
];

/** The mount the demo gives: the wagon and its horse (src/render/mountModels.ts); the motor car is the full game's. */
const MOUNTS = ['mounts/horse.s7m', 'mounts/wagon.s7m'];

/** The lantern at the investigator's belt (src/render/lanternModel.ts). */
const LANTERN = 'lantern/lantern.s7m';

/** The eye in the dial of the mind, one for each of its four states (src/render/instrument/eyeModels.ts). */
const EYES = ['lucid', 'uneasy', 'fractured', 'unmoored'].map((band) => `eye/${band}.s7m`);

/** The menus' views of the game (src/ui/plates.ts, src/ui/settingViews.ts): the demo's own signs, the mounts offered (src/ui/mounts.ts shows a row of each), and the settings' (all taken on its road). */
const plates = (pub: string): string[] => [...KEEP.signs.map((id) => `plates/${id}.webp`), ...OFFERED_MOUNT_IDS.map((id) => `plates/mount_${id}.webp`), ...listed(join(pub, 'plates'), /^set_\w+\.webp$/).map((f) => `plates/${f}`)];

/** The sounds of what the demo has not (the motor car: tools/mount_sounds.py; the axe, the cutlass and the rapier: src/data/impactSamples.ts), which nothing in it asks for. */
const FULL_SOUNDS = /^(car_|ride_engine|hit_(?:axe|cutlass|rapier)\d)/;
/** Of what is sung in the night sky (public/audio/claim) that which is heard past the demo's end: the songs of the later seals and steps, and the flutes of the Court. */
const SUNG_LATER = /^(couplet[2-4]|step[2-4]|flute\w*)\.mp3$/;

/** Whether a sound is of no oil for the lantern that the demo has not (src/data/lanternSounds.ts: `amb/lantern_<id>`). */
const oilKept = oilsOrOther();

/** The title's theme (src/render/audio/music.ts). */
const TITLE = 'music/subterranean-pulse.mp3';

/** The creature art the demo's own atlases hold, under tools/demo/art (tools/demo/pack_art.py). */
export const ART_ROOT = 'tools/demo/art';

/** Where the creatures' baked models are, under public/ and under a build's root. */
const MODELS = 'creatures/models';

/** Where the small lives' models lie (docs/FAUNA_MODELS.md). */
const LIVES = 'creatures/life';

/** What the demo ships: its files (paths under the build's root, as they are written), and the voice index it writes. */
export interface DemoShip {
  files: string[];
  voiceIndex: string[];
}

const dashed = (id: string): string => id.replace(/_/g, '-');

/** The files of a folder whose names match, sorted; none if the folder is not there. */
const listed = (dir: string, match: RegExp): string[] => (existsSync(dir) ? readdirSync(dir).filter((f) => match.test(f)).sort() : []);

/** The voice clips of the speakers the demo keeps, each for every line among `lines` (the strings a build holds). */
export function voiceClipsFor(lines: ReadonlySet<string>): Set<string> {
  const clips = new Set<string>();
  for (const line of lines) for (const speaker of KEEP.voices) clips.add(clipOf(speaker, line));
  return clips;
}

/** What the demo ships from the repository at `root`, given the strings its bundle holds (`literalsOf`, tools/demo/leak.ts). */
export function demoShip(root: string, lines: ReadonlySet<string>): DemoShip {
  const pub = join(root, 'public');
  const art = join(root, ART_ROOT, 'creatures');
  const all = JSON.parse(readFileSync(join(pub, 'voice', 'index.json'), 'utf8')) as string[];
  const clips = voiceClipsFor(lines);
  const voiceIndex = all.filter((clip) => clips.has(clip));
  const files = [
    ...FONTS,
    ...figureAssets(root, true).map(id => `people/${id}.s7m`),
    ...KEEP.placePeople.flatMap(thingsOf).flatMap((id) => [`people/things/${id}.s7m`, `people/textures/${id}.jpg`]), // (what those who wait work with: tools/people/thing.py)
    ...MOUNTS,
    LANTERN,
    ...EYES,
    ...plates(pub),
    'RENDERER-LICENSES.txt',
    TITLE,
    ...KEEP.realmTracks.map((id) => `music/realms/${dashed(id)}.mp3`),
    ...KEEP.bossTracks.map((id) => `music/bosses/${dashed(id)}.mp3`),
    ...listed(join(pub, 'audio', 'sfx'), /\.mp3$/).filter((f) => !FULL_SOUNDS.test(f)).map((f) => `audio/sfx/${f}`),
    ...listed(join(pub, 'audio', 'made'), /^[a-z]+$/).flatMap((group) => listed(join(pub, 'audio', 'made', group), /\.mp3$/).filter((f) => hasEffect(`${group}/${f.replace(/\d+\.mp3$/, '')}`)).map((f) => `audio/made/${group}/${f}`)),
    ...listed(join(pub, 'audio', 'foes'), /^[a-z_]+$/).filter(hasVoice).flatMap((who) => listed(join(pub, 'audio', 'foes', who), /\.mp3$/).map((f) => `audio/foes/${who}/${f}`)),
    ...listed(join(pub, 'audio', 'places'), /^[a-z_]+$/).filter(hasPlaceSound).flatMap((who) => listed(join(pub, 'audio', 'places', who), /\.mp3$/).map((f) => `audio/places/${who}/${f}`)),
    ...listed(join(pub, 'audio', 'claim'), /\.mp3$/).filter((f) => !SUNG_LATER.test(f)).map((f) => `audio/claim/${f}`),
    ...listed(join(pub, 'audio', 'amb'), /\.mp3$/).filter((f) => !FULL_SOUNDS.test(f) && oilKept(f.slice(0, -4))).map((f) => `audio/amb/${f}`),
    ...voiceIndex.map((clip) => `voice/${clip}.mp3`),
    'voice/index.json',
    ...new Set(listed(join(pub, 'far'), /\.s7f$/).filter((f) => FAR_KEPT.has(f.slice(0, -4))).flatMap((f) => [`far/${f}`, ...pictureOf(join(pub, 'far', f))])), // (what stands at the horizon and goes upon the sea of the realms it keeps: docs/HORIZON.md)
    ...listed(join(art, 'reviewed'), /^(index\.json|creatures-\d+\.png)$/).map((f) => `creatures/reviewed/${f}`),
    ...listed(join(art, 'allies'), /^(index\.json|allies-\d+\.png)$/).map((f) => `creatures/allies/${f}`),
    ...listed(join(pub, MODELS), /\.s7m$/).filter((f) => (KEEP.entities as readonly string[]).includes(assetOwner(f.slice(0, -4)))).map((f) => `${MODELS}/${f}`), // (a kept creature's own and its forms' own: src/data/modelAssets.ts)
    `${MODELS}/worn/outsideness.s7m`,
    ...Object.entries(LIFE_MODELS).filter(([id]) => livesThere(id)).flatMap(([, life]) => [life.still, life.wing, life.hung]).flatMap((id) => (id ? [`${LIVES}/${id}.s7m`] : [])),
  ];
  return { files, voiceIndex };
}

/** Where a shipped file is copied from (under the build's root). `voice/index.json` is written from the voice index, not copied. */
export function sourceOf(root: string, file: string): string {
  return file.startsWith('creatures/') && !file.startsWith(`${MODELS}/`) && !file.startsWith(`${LIVES}/`) ? join(root, ART_ROOT, file) : join(root, 'public', file);
}

/** Baked figure bodies present for this edition. The Trader always uses Morgan. */
export function figureAssets(root: string, demo: boolean): string[] {
  const cast = JSON.parse(readFileSync(join(root, 'tools/people/sources.json'), 'utf8')).cast;
  const ids = demo ? ['investigator', ...KEEP.npcs, ...KEEP.placePeople.filter((id) => Object.hasOwn(cast, id))] : Object.keys(cast); // (of those who wait at the places, whoever has a figure of their own)
  const missing = ids.filter(id => !existsSync(join(root, 'public/people', id + '.s7m')));
  if (missing.length) throw new Error('Missing character models in public/people for ' + missing.join(', '));
  return ids.sort();
}
