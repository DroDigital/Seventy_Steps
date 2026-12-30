from pathlib import Path
R = Path('/home/user/Seventy_Steps')
def sub(f, pairs):
    p = R / f
    s = p.read_text()
    for a, b in pairs:
        assert s.count(a) == 1, (f, s.count(a), a[:90])
        s = s.replace(a, b)
    p.write_text(s)

(R / 'src/render/audio/drawnSounds.ts').write_text('''/**
 * The sounds that are drawn in code, each by its name (2026-12-28; docs/TITLE.md): the rain, the beds of closed places, a wheel on each ground, an
 * engine, a light's flame. A drawing is always the same, and all of them together are a second and a half of work, half a second of which stood
 * between the choice in the menu and the world. So they are drawn ahead, off the page's own thread (render/madeAhead.ts), and one that is wanted
 * before it has come is drawn where it is wanted. Pure.
 */

import { HEARTH } from '../../data/lightSounds';
import { bedTexture } from './bedTextures';
import { flameTexture } from './hearthTexture';
import { dropTexture, washTexture, type Samples, type Texture } from './rainTexture';
import { engineTexture, wheelTexture } from './rideTextures';

/** The rain's samples a second (it was the sound card's own, which is not known before there is one; the others have always had theirs). */
export const RAIN_RATE = 48000;

const both = ({ left, right }: Texture): Samples[] => [left, right];
const flame = (kind: keyof typeof HEARTH.flames): Samples[] => [flameTexture(HEARTH.flames[kind], HEARTH.texture.rate, HEARTH.texture.seconds, HEARTH.level)];

const DRAW = {
  'rain:wash': () => both(washTexture(RAIN_RATE, 7, 1)),
  'rain:drops': () => both(dropTexture(RAIN_RATE, 9, 11, 1)),
  'rain:shower': () => both(dropTexture(RAIN_RATE, 11, 34, 2)),
  'bed:still': () => [bedTexture('still')],
  'bed:trickle': () => [bedTexture('trickle')],
  'bed:embers': () => [bedTexture('embers')],
  'bed:hum': () => [bedTexture('hum')],
  'bed:abyss': () => [bedTexture('abyss')],
  'wheel:dirt': () => [wheelTexture('dirt')],
  'wheel:road': () => [wheelTexture('road')],
  'wheel:stone': () => [wheelTexture('stone')],
  'wheel:water': () => [wheelTexture('water')],
  'engine:1': () => [engineTexture(1)],
  'engine:2': () => [engineTexture(2)],
  'engine:3': () => [engineTexture(3)],
  'engine:4': () => [engineTexture(4)],
  'flame:fire': () => flame('fire'),
  'flame:torch': () => flame('torch'),
  'flame:lamp': () => flame('lamp'),
} satisfies Record<string, () => Samples[]>;

export type DrawnSound = keyof typeof DRAW;
export const DRAWN_SOUNDS = Object.keys(DRAW) as DrawnSound[];

/** Draws it: its samples, a list to a channel. */
export const drawSound = (name: DrawnSound): Samples[] => DRAW[name]();

const kept = new Map<DrawnSound, Samples[]>();
const asked = new Set<DrawnSound>();

/** Its samples, a list to a channel, for one who lays them in the sound card's own memory: they are not kept here beyond that. */
export function soundOf(name: DrawnSound): Samples[] {
  const had = kept.get(name);
  kept.delete(name);
  asked.add(name);
  return had ?? drawSound(name);
}

/** One drawn off the page's thread, kept unless it was wanted before it came. */
export function keepSound(name: DrawnSound, channels: Samples[]): void {
  if (!asked.has(name)) kept.set(name, channels);
}
''')

(R / 'src/render/sculpted.ts').write_text('''/** A geometry as bare numbers, for one that is made on another thread and handed over (2026-12-28; render/madeWorker.ts). */
import * as THREE from 'three';

export interface Sculpted {
  index: Uint32Array;
  attrs: { name: string; size: number; array: Float32Array }[];
}

export const sculptedOf = (g: THREE.BufferGeometry): Sculpted => ({
  index: Uint32Array.from(g.index!.array),
  attrs: Object.entries(g.attributes).map(([name, a]) => ({ name, size: a.itemSize, array: a.array as Float32Array })),
});

export function geometryOf({ index, attrs }: Sculpted): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setIndex(new THREE.BufferAttribute(index, 1));
  for (const { name, size, array } of attrs) g.setAttribute(name, new THREE.BufferAttribute(array, size));
  return g;
}

/** The numbers themselves, to be handed over and not copied. */
export const numbersIn = ({ index, attrs }: Sculpted): (Uint32Array | Float32Array)[] => [index, ...attrs.map((a) => a.array)];
''')

(R / 'src/render/farShapes.ts').write_text('''/**
 * The forms of the far silhouettes, kept (render/skyline.ts draws them): each its layers, its veils, its glow and its lamp (rounds 80 and 117). None of
 * them ever changes, and a game begun wants every one of them at once: they are made ahead, off the page's own thread (2026-12-28; render/madeAhead.ts),
 * and one that is wanted before it has come is made where it is wanted.
 */

import type * as THREE from 'three';
import { farLookOf } from '../data/farLooks';
import type { LampDef } from '../data/horizonLife';
import { SKYLINES, type Silhouette } from '../data/skylines';
import { glowGeometry, glows, lampFor, lampPlace } from './horizonGlow';
import { geometryOf, sculptedOf, type Sculpted } from './sculpted';
import { layersOf, stripGeometry, veilsOf } from './skylineMesh';

export interface FarShape {
  geometry: THREE.BufferGeometry;
  /** Where its lamp stands on it, if it has one. */
  lampAt: { x: number; y: number } | null;
}
export type FarNumbers = Sculpted & { key: string; lampAt: FarShape['lampAt'] };

/** What a failing mind sees on the horizon where nothing is: a city of towers. */
export const FALSE_CITY: { readonly region: string; readonly def: Silhouette } = { region: 'beyond', def: { kind: 'towers', at: [0, 0], width: 700, height: 240, seed: 97 } };

const keyOf = (region: string, def: Silhouette, lamp?: LampDef): string => `${region}:${def.kind}:${def.seed}:${def.width}:${def.height}:${lamp ? 1 : 0}`;

function make(region: string, def: Silhouette, lamp?: LampDef): FarShape {
  const look = farLookOf(region, def.kind);
  const { main, layers } = layersOf(def, look);
  const lampAt = lamp ? lampPlace(main, lamp) : null;
  return { geometry: glowGeometry(stripGeometry(layers), glows(def), lampAt, veilsOf(def.width, def.height, look)), lampAt };
}

const kept = new Map<string, FarShape>();

export function farShape(region: string, def: Silhouette, lamp?: LampDef): FarShape {
  const key = keyOf(region, def, lamp);
  let shape = kept.get(key);
  if (!shape) kept.set(key, (shape = make(region, def, lamp)));
  return shape;
}

/** Every one there is, as numbers. */
export function farNumbers(): FarNumbers[] {
  const all = Object.entries(SKYLINES).flatMap(([region, list]) => list.map((def, index) => ({ region, def, lamp: lampFor(region, index) })));
  return [...all, { ...FALSE_CITY, lamp: undefined }].map(({ region, def, lamp }) => {
    const { geometry, lampAt } = make(region, def, lamp);
    return { key: keyOf(region, def, lamp), lampAt, ...sculptedOf(geometry) };
  });
}

/** One made off the page's thread, kept unless it was wanted before it came. */
export function keepFar({ key, lampAt, ...numbers }: FarNumbers): void {
  if (!kept.has(key)) kept.set(key, { geometry: geometryOf(numbers), lampAt });
}
''')

sub('src/render/skyline.ts', [
('''/** A silhouette's geometry, once for every skyline made (it never changes): its layers, veils, glow and lamp (round 80, 117). */
const built = new Map<string, { geometry: THREE.BufferGeometry; lampAt: { x: number; y: number } | null }>();
function shape(region: string, def: Silhouette, lamp?: LampDef): { geometry: THREE.BufferGeometry; lampAt: { x: number; y: number } | null } {
  const key = `${region}:${def.kind}:${def.seed}:${def.width}:${def.height}:${lamp ? 1 : 0}`;
  const had = built.get(key);
  if (had) return had;
  const look = farLookOf(region, def.kind);
  const { main, layers } = layersOf(def, look);
  const lampAt = lamp ? lampPlace(main, lamp) : null;
  const made = { geometry: glowGeometry(stripGeometry(layers), glows(def), lampAt, veilsOf(def.width, def.height, look)), lampAt };
  built.set(key, made);
  return made;
}

''', ''),
('''      const outline = shape(id, def, lamp);
''', '''      const outline = farShape(id, def, lamp);
'''),
('''  const fakeDef: Silhouette = { kind: 'towers', at: [0, 0], width: 700, height: 240, seed: 97 };
  const fakeMesh = new THREE.Mesh(shape('beyond', fakeDef).geometry, silhouetteMaterial(tone, 'beyond', fake, fakeDef, shared));
''', '''  const { region: fakeRegion, def: fakeDef } = FALSE_CITY;
  const fakeMesh = new THREE.Mesh(farShape(fakeRegion, fakeDef).geometry, silhouetteMaterial(tone, fakeRegion, fake, fakeDef, shared));
'''),
('''import { beamAt, domeStrength, glowGeometry, glows, lampFor, lampPlace } from './horizonGlow';
''', '''import { FALSE_CITY, farShape } from './farShapes';
import { beamAt, domeStrength, glows, lampFor } from './horizonGlow';
'''),
('''import { layersOf, stripGeometry, veilsOf } from './skylineMesh';
''', ''),
])

sub('src/render/portalOutline.ts', [
('''import * as THREE from 'three';

export type Outline''', '''import * as THREE from 'three';
import { GATE_FRAMES, type GateFrame } from '../data/gateFrames';
import { GATE_OPENING } from './gateOpenings';

export type Outline'''),
('''export function outlineTexture(f: OutlineField): THREE.DataTexture {
''', '''const kept = new Map<GateFrame, OutlineField>();

/** A frame's opening, measured once: ahead and off the page's own thread (2026-12-28; render/madeAhead.ts), or where it is first wanted. */
export function openingOf(frame: GateFrame): OutlineField {
  let f = kept.get(frame);
  if (!f) kept.set(frame, (f = outlineField(GATE_OPENING[frame])));
  return f;
}

export const everyOpening = (): (readonly [GateFrame, OutlineField])[] => GATE_FRAMES.map((frame) => [frame, outlineField(GATE_OPENING[frame])]);

/** One measured ahead, kept unless it was wanted before it came. */
export function keepOpening(frame: GateFrame, field: OutlineField): void {
  if (!kept.has(frame)) kept.set(frame, field);
}

export function outlineTexture(f: OutlineField): THREE.DataTexture {
'''),
])
sub('src/render/portalViews.ts', [
('''      const f = outlineField(GATE_OPENING[isGateFrame(frame) ? frame : 'miskatonic']);
''', '''      const f = openingOf(isGateFrame(frame) ? frame : 'miskatonic');
'''),
('''import { GATE_OPENING } from './gateOpenings';
''', ''),
])

sub('src/render/shotBodies.ts', [
('''import type { Sculpted } from './madeWorker';
import { SHAPES } from './shotShapes';
''', '''import { geometryOf, type Sculpted } from './sculpted';
import { SHAPES } from './shotShapes';
'''),
('''export function keepBody(form: ShotForm, { index, attrs }: Sculpted): void {
  if (kept.has(form)) return;
  const g = new THREE.BufferGeometry();
  g.setIndex(new THREE.BufferAttribute(index, 1));
  for (const { name, size, array } of attrs) g.setAttribute(name, new THREE.BufferAttribute(array, size));
  kept.set(form, g);
}''', '''export function keepBody(form: ShotForm, sculpted: Sculpted): void {
  if (!kept.has(form)) kept.set(form, geometryOf(sculpted));
}'''),
])

sub('src/render/madeWorker.ts', [
('''/**
 * A thread that makes what no file holds before it is wanted (2026-12-28; render/madeAhead.ts deals the work out): the leaf atlas; the small waves of all
 * the water; a surface's picture, in every seed it is worn with, and the form it is lit by; the body of a thing that is thrown.
 */
import type { ShotForm } from '../data/shotForms';
import { packHeight } from './relief';
import { reliefSet } from './reliefMaps';
import { SHAPES } from './shotShapes';
''', '''/**
 * A thread that makes what no file holds before it is wanted (2026-12-28; render/madeAhead.ts deals the work out): the leaf atlas; the small waves of all
 * the water; a surface's picture, in every seed it is worn with, and the form it is lit by; the body of a thing that is thrown; a sound that is drawn;
 * the far silhouettes; the openings of the gates between the realms.
 */
import type { GateFrame } from '../data/gateFrames';
import type { ShotForm } from '../data/shotForms';
import { drawSound, type DrawnSound } from './audio/drawnSounds';
import type { Samples } from './audio/rainTexture';
import { farNumbers, type FarNumbers } from './farShapes';
import { everyOpening, type OutlineField } from './portalOutline';
import { packHeight } from './relief';
import { reliefSet } from './reliefMaps';
import { numbersIn, sculptedOf, type Sculpted } from './sculpted';
import { SHAPES } from './shotShapes';
'''),
('''export type Task = { leaves: true } | { waves: true } | { surface: TextureKind; seeds: readonly number[] } | { body: ShotForm };
''', '''export type Task =
  | { leaves: true } | { waves: true } | { surface: TextureKind; seeds: readonly number[] }
  | { body: ShotForm }
  | { sound: DrawnSound } | { far: true } | { openings: true };
'''),
('''export interface Sculpted {
  index: Uint32Array;
  attrs: { name: string; size: number; array: Float32Array }[];
}
/** What a task came to, or `null` when there is no more to do. */
export type Made = { leaves: Level[] } | { waves: Uint8Array } | { surface: TextureKind; painted: Painted[] } | ({ body: ShotForm } & Sculpted) | null;
''', '''/** What a task came to, or `null` when there is no more to do. */
export type Made =
  | { leaves: Level[] } | { waves: Uint8Array } | { surface: TextureKind; painted: Painted[] }
  | ({ body: ShotForm } & Sculpted)
  | { sound: DrawnSound; channels: Samples[] } | { far: FarNumbers[] } | { openings: (readonly [GateFrame, OutlineField])[] }
  | null;
'''),
('''  const g = SHAPES[task.body]();
  return {
    body: task.body,
    index: Uint32Array.from(g.index!.array),
    attrs: Object.entries(g.attributes).map(([name, a]) => ({ name, size: a.itemSize, array: a.array as Float32Array })),
  };
}
''', '''  if ('body' in task) return { body: task.body, ...sculptedOf(SHAPES[task.body]()) };
  if ('sound' in task) return { sound: task.sound, channels: drawSound(task.sound) };
  if ('far' in task) return { far: farNumbers() };
  return { openings: everyOpening() };
}
'''),
('''    : 'surface' in made ? made.painted.flatMap((p) => (p.form ? [p.pixels, p.form] : [p.pixels]))
    : [made.index, ...made.attrs.map((a) => a.array)];
''', '''    : 'surface' in made ? made.painted.flatMap((p) => (p.form ? [p.pixels, p.form] : [p.pixels]))
    : 'body' in made ? numbersIn(made)
    : 'sound' in made ? made.channels
    : 'far' in made ? made.far.flatMap(numbersIn)
    : made.openings.map(([, field]) => field.data);
'''),
])

sub('src/render/madeAhead.ts', [
(''' * atlas, the water's small waves and every surface that is worn somewhere in the world (render/wornSurfaces.ts), each with the form it is lit by; and
 * the bodies of what is thrown. Some fifteen seconds' work, dealt out among as many threads as the machine can spare (render/madeWorker.ts). What is
 * wanted before it has come is made where it is wanted, as all of it would be with no thread to be had.
 */
import { SHOT_FORMS } from '../data/shotForms';
import type { Made, Task } from './madeWorker';
import { keepForm } from './reliefAtlas';
''', ''' * atlas, the water's small waves and every surface that is worn somewhere in the world (render/wornSurfaces.ts), each with the form it is lit by; the
 * bodies of what is thrown; and last what the game begun will ask for all at once, the sounds that are drawn, the far silhouettes and the openings of
 * the gates. Some seventeen seconds' work, dealt out among as many threads as the machine can spare (render/madeWorker.ts). What is wanted before it has
 * come is made where it is wanted, as all of it would be with no thread to be had.
 */
import { SHOT_FORMS } from '../data/shotForms';
import { DRAWN_SOUNDS, keepSound } from './audio/drawnSounds';
import { keepFar } from './farShapes';
import type { Made, Task } from './madeWorker';
import { keepOpening } from './portalOutline';
import { keepForm } from './reliefAtlas';
'''),
('''const costOf = (task: Task): number => ('leaves' in task ? 8 : 'waves' in task ? 3 : 'surface' in task ? 1 + 0.3 * task.seeds.length : 0.8);
''', '''const costOf = (task: Task): number => ('leaves' in task ? 8 : 'waves' in task || 'far' in task ? 3 : 'surface' in task ? 1 + 0.3 * task.seeds.length : 0.8);
'''),
('''const BODIES: readonly Task[] = SHOT_FORMS.map((body) => ({ body }));
''', '''const BODIES: readonly Task[] = SHOT_FORMS.map((body) => ({ body }));
const REST: readonly Task[] = [{ far: true }, { openings: true }, ...DRAWN_SOUNDS.map((sound) => ({ sound }))]; // (nobody waits for these)
'''),
('''const [FIRST, ...REST] = WORN.map(([surface, ...seeds]): Task => ({ surface, seeds }));
const SURFACES: readonly Task[] = [FIRST!, { leaves: true }, { waves: true }, ...REST]; // (the leaves are the longest of them)
''', '''const [FIRST, ...OTHERS] = WORN.map(([surface, ...seeds]): Task => ({ surface, seeds }));
const SURFACES: readonly Task[] = [FIRST!, { leaves: true }, { waves: true }, ...OTHERS]; // (the leaves are the longest of them)
'''),
('''  if ('body' in made) return keepBody(made.body, made);
  for (const''', '''  if ('body' in made) return keepBody(made.body, made);
  if ('sound' in made) return keepSound(made.sound, made.channels);
  if ('far' in made) return made.far.forEach(keepFar);
  if ('openings' in made) return made.openings.forEach(([frame, field]) => keepOpening(frame, field));
  for (const'''),
('''/** Begins all of it. */
''', '''/** Whether it is one of the surfaces, which the menu waits for. */
const covers = (made: NonNullable<Made>): boolean => 'surface' in made || 'leaves' in made || 'waves' in made;

/** Begins all of it. */
'''),
('''    for (const tasks of threads ? deal([...SURFACES, ...BODIES], threads) : []) {
''', '''    for (const tasks of threads ? deal([...SURFACES, ...BODIES, ...REST], threads) : []) {
'''),
('''          keep(data);
          return ('body' in data ? bodies : surfaces).one();
''', '''          keep(data);
          if (covers(data)) surfaces.one();
          else if ('body' in data) bodies.one();
          return;
'''),
])

sub('src/render/audio/weatherBed.ts', [
('''import { dropTexture, washTexture, type Texture } from './rainTexture';
''', '''import { RAIN_RATE, soundOf, type DrawnSound } from './drawnSounds';
'''),
('''    const loop = (t: Texture): AudioBufferSourceNode => {
      const b = ctx.createBuffer(2, t.left.length, ctx.sampleRate);
      b.copyToChannel(t.left, 0);
      b.copyToChannel(t.right, 1);
''', '''    const loop = (name: DrawnSound): AudioBufferSourceNode => {
      const drawn = soundOf(name);
      const b = ctx.createBuffer(drawn.length, drawn[0].length, RAIN_RATE);
      drawn.forEach((samples, k) => b.copyToChannel(samples, k));
'''),
('''    loop(washTexture(ctx.sampleRate, 7, 1)).connect(wash).connect(roof);
''', '''    loop('rain:wash').connect(wash).connect(roof);
'''),
('''    loop(dropTexture(ctx.sampleRate, 9, 11, 1)).connect(drops).connect(roof);
''', '''    loop('rain:drops').connect(drops).connect(roof);
'''),
('''    loop(dropTexture(ctx.sampleRate, 11, 34, 2)).connect(shower).connect(roof);
''', '''    loop('rain:shower').connect(shower).connect(roof);
'''),
])
sub('src/render/audio/ambience.ts', [
('''import { bedTexture, GENERATED_BEDS, generatedOf, TEXTURE, type GeneratedBed } from './bedTextures';
''', '''import { GENERATED_BEDS, generatedOf, TEXTURE, type GeneratedBed } from './bedTextures';
import { soundOf } from './drawnSounds';
'''),
('''    const x = bedTexture(id);
''', '''    const [x] = soundOf(`bed:${id}`);
'''),
])
sub('src/render/audio/mountBed.ts', [
('''import { RIDE_TEXTURE, wheelTexture } from './rideTextures';
''', '''import { soundOf } from './drawnSounds';
import { RIDE_TEXTURE } from './rideTextures';
'''),
('''      const x = wheelTexture(ground);
''', '''      const [x] = soundOf(`wheel:${ground}`);
'''),
])
sub('src/render/audio/carEngine.ts', [
('''import { RIDE_TEXTURE, engineTexture } from './rideTextures';
''', '''import { soundOf } from './drawnSounds';
import { RIDE_TEXTURE } from './rideTextures';
'''),
('''  const firings = engineTexture(1 + Math.floor(Math.random() * 4)); // (one of four drawings: no two sessions' engines alike)
''', '''  const [firings] = soundOf(`engine:${([1, 2, 3, 4] as const)[Math.floor(Math.random() * 4)]}`); // (one of four drawings: no two sessions' engines alike)
'''),
])
sub('src/render/audio/hearth.ts', [
('''import { flameTexture } from './hearthTexture';
''', '''import { soundOf } from './drawnSounds';
'''),
('''      buf.getChannelData(0).set(flameTexture(HEARTH.flames[kind], rate, seconds, HEARTH.level));
''', '''      buf.getChannelData(0).set(soundOf(`flame:${kind}`)[0]);
'''),
])

# the figures: those who can be seen at once, the rest a few a frame
sub('src/render/actorViews.ts', [
('''  /** `sheltered`: the camera is under a roof, where there is no breeze to stir a person's cloth. */
  update(alpha: number, time: number, sheltered?: boolean): void;
''', '''  /** `sheltered`: the camera is under a roof, where there is no breeze to stir a person's cloth. `budget`: the ms a frame may spend on the figures of those too far off to be seen (all of them at once, unsaid). */
  update(alpha: number, time: number, sheltered?: boolean, budget?: number): void;
'''),
('''  function sync(): void {
    for (const [id, model] of g.ecs.c.model) {
''', '''  /** A figure for everyone new: at once for those who can be seen, and for those farther off as the frames have time for it (2026-12-28: the first frame of a world built everyone there is in it, most of a second on a slow machine). */
  function sync(budget: number): void {
    const began = performance.now();
    const me = g.ecs.c.transform.get(g.player.id)?.pos;
    const waits = (id: Entity): boolean => {
      const at = g.ecs.c.transform.get(id)?.pos;
      return !!at && !!me && Math.hypot(at.x - me.x, at.z - me.z) > SEEN && performance.now() - began >= budget;
    };
    for (const [id, model] of g.ecs.c.model) {
'''),
('''      if (model.startsWith(GATE_PREFIX) && !gateNear(id, model.slice(GATE_PREFIX.length))) continue;
''', '''      if (model.startsWith(GATE_PREFIX) && !gateNear(id, model.slice(GATE_PREFIX.length))) continue;
      if (waits(id)) continue;
'''),
('''    update(alpha, time, shelter = false) {
      sheltered = shelter;
      sync();
''', '''    update(alpha, time, shelter = false, budget = Infinity) {
      sheltered = shelter;
      sync(budget);
'''),
('''function dispose(f: Figure): void {
''', '''const SEEN = 100; // metres: past it a man is five pixels tall, in the mist

function dispose(f: Figure): void {
'''),
])
sub('src/main.ts', [
('''        views.update(alpha, time, enclosed);
''', '''        views.update(alpha, time, enclosed, journeys.budget);
'''),
])

# a hall's gate is hung once its hall stands
sub('src/render/gateViews.ts', [
('''  /** The leaves, hung once the models are read (the world is built after them; this waits if not). */
  const hang = (): void => {
    if (tried || !modelsReady()) return;
''', '''  /** The leaves, hung once the models are read and its court stands about it: nobody sees it before (2026-12-28: a game begun hung every gate in the world at once). */
  const hang = (): void => {
    if (tried || !modelsReady() || !courtStands(door.style!)) return;
'''),
])

# a page is tinted colour by colour, not texel by texel
sub('src/render/figureModels.ts', [
('''  const rgba = new Uint8Array(texture.image.data as Uint8Array);
  for (let i = 0; i < rgba.length; i += 4) {
    const [r, g, b] = tint([rgba[i] / 255, rgba[i + 1] / 255, rgba[i + 2] / 255]);
    rgba[i] = Math.round(r * 255);
    rgba[i + 1] = Math.round(g * 255);
    rgba[i + 2] = Math.round(b * 255);
  }
''', '''  const rgba = new Uint8Array(texture.image.data as Uint8Array);
  const [seen, made] = [new Int32Array(1 << 16).fill(-1), new Int32Array(1 << 16)]; // the last colours met and what each came to (2026-12-28): most texels are of one lately met
  for (let i = 0; i < rgba.length; i += 4) {
    const colour = (rgba[i] << 16) | (rgba[i + 1] << 8) | rgba[i + 2];
    const at = (colour ^ (colour >>> 11)) & 0xffff;
    if (seen[at] !== colour) {
      const [r, g, b] = tint([rgba[i] / 255, rgba[i + 1] / 255, rgba[i + 2] / 255]);
      [seen[at], made[at]] = [colour, (Math.round(r * 255) << 16) | (Math.round(g * 255) << 8) | Math.round(b * 255)];
    }
    [rgba[i], rgba[i + 1], rgba[i + 2]] = [made[at] >> 16, (made[at] >> 8) & 255, made[at] & 255];
  }
'''),
])
