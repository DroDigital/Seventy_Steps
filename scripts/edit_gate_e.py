import sys
def sub(path, pairs):
    s=open(path).read()
    for a,b in pairs:
        n=s.count(a)
        if n!=1: print('!!',path,n,repr(a[:200])); sys.exit(1)
        s=s.replace(a,b)
    open(path,'w').write(s)
R='/home/user/Seventy_Steps/'
sub(R+'src/render/deep/pane.ts',[("uniform float t, rows,","uniform float rows,")])
sub(R+'src/render/portalViews.ts', [
("""import { carriedLight } from './flashLights';
""","""import type { Pane, PaneLight } from './deep/gate';
import { carriedLight } from './flashLights';
"""),
("""/** A gate's window at a moment (render/shaders/gateWindow.ts's uniforms of these names). */
export interface Pane {
  readonly time: number;
  readonly turn: number;
  readonly wake: number;
  readonly flare: number;
  readonly touch: number;
  readonly body: readonly [across: number, up: number, near: number];
}
/** The light of the realm beyond it, and of its own edge. */
export interface PaneLight {
  readonly sky: Rgb;
  readonly lamp: Rgb;
  readonly mist: Rgb;
  readonly edge: Rgb;
}

""",""),
])
sub(R+'src/render/sight.ts', [
("""import { gatePlace } from '../systems/checkpoints';
import { roofedAt } from '../world/terrain';
import { yawOfDir } from '../world/worldMap';
import { GATE_MIDDLE } from './deep/figures';
import type { Opening } from './deep/picture';
import { GATE_OPENING } from './gateOpenings';
import type { Body, Passage } from './passage';
import { openingOf } from './portalOutline';
import { portalWindow } from './portalWindow';
""","""import { gatePlace } from '../systems/checkpoints';
import type { GatePlace } from '../world/placements';
import { roofedAt } from '../world/terrain';
import { yawOfDir } from '../world/worldMap';
import { GATE_MIDDLE } from './deep/figures';
import type { Eye, Pane, PaneLight } from './deep/gate';
import type { Opening } from './deep/picture';
import { GATE_OPENING } from './gateOpenings';
import type { Body, Passage } from './passage';
import { openingOf } from './portalOutline';
import { seenBeyond } from './portalViews';
import { portalWindow } from './portalWindow';
"""),
("""/** A gate as it is seen now. */
export interface Mouth {
  /** Its middle: shares of the picture from its top left. */
  readonly at: readonly [x: number, y: number];
  /** How large a metre of it is (a share of the picture's height), and how wide it is seen against its own width: from aside it is narrow. */
  readonly metre: number;
  readonly wide: number;
}

""",""),
("""  readonly faces: { readonly x: number; readonly z: number };
  /** Null where it is behind the eye. */
  mouth(): Mouth | null;
  readonly opening: Opening;
""","""  readonly faces: { readonly x: number; readonly z: number };
  /** The eye that it is seen by now, in its own room (deep/gate.ts); and, once one is through it, in that of its twin. */
  eye(): Eye;
  beyond(): Eye;
  /** How its window is by now (null: it has none yet), and what lights it. */
  pane(): Pane | null;
  readonly lit: PaneLight;
  readonly opening: Opening;
"""),
("""/** `flame`: where the lantern hangs now; `stands`: where the investigator does, and whether something carries them; `stress`: 0..1. */
export function createSight(passage: Pick<Passage, 'stand'>, camera: THREE.PerspectiveCamera, flame: () => Spot, stands: () => { readonly at: Spot; readonly rides: boolean }, stress: () => number): Sight {
  const v = new THREE.Vector4();
""","""/** `flame`: where the lantern hangs now; `stands`: where the investigator does, and whether something carries them; `stress`: 0..1; `pane`: how a gate's window is (render/portalViews.ts). */
export function createSight(passage: Pick<Passage, 'stand'>, camera: THREE.PerspectiveCamera, flame: () => Spot, stands: () => { readonly at: Spot; readonly rides: boolean }, stress: () => number, pane: (gate: string) => Pane | null): Sight {
  const v = new THREE.Vector4();
  const [room, turn] = [new THREE.Matrix4(), new THREE.Euler()];
  /** The eye in the room of a gate. */
  const before = (gate: GatePlace): Eye => {
    camera.updateMatrixWorld();
    room.makeRotationY(yawOfDir(gate.face)).setPosition(gate.x, gate.y, gate.z).invert().multiply(camera.matrixWorld);
    turn.setFromRotationMatrix(room, 'YXZ');
    const [, , , , , , , , , , , , x, y, z] = room.elements;
    return { at: [x!, y!, z!], turn: turn.y, tilt: turn.x, roll: turn.z, focal: camera.projectionMatrix.elements[5]! / 2 };
  };
"""),
("""      const faces = { x: Math.sin(yaw), z: Math.cos(yaw) };
      const beside = (m: number): Spot => ({ x: heart.x + faces.z * m, y: heart.y, z: heart.z - faces.x * m });
      return {
        heart,
        faces,
        mouth() {
          const [middle, a, b] = [seen(heart), seen(beside(-0.5)), seen(beside(0.5))];
          return middle && a && b && { at: [middle.x, middle.y], metre: middle.metre, wide: (Math.abs(b.x - a.x) * camera.aspect) / middle.metre };
        },
""","""      const twin = gatePlace(at.to);
      return {
        heart,
        faces: { x: Math.sin(yaw), z: Math.cos(yaw) },
        eye: () => before(at),
        beyond: () => before(twin ?? at),
        pane: () => pane(id),
        lit: seenBeyond(id),
"""),
(""" * What the veil must know of the world it is drawn over (2026-12-28; ui/veil.ts, docs/VEIL.md): where the lantern hangs, and a gate stands, in the
 * picture; whether there is a roof over it; how much a failing mind sees; and what stands of it all (render/passage.ts), which the veil says. Read as
 * a journey begins and as it ends, from the camera the last picture was drawn with. Render only.
""",""" * What the veil must know of the world it is drawn over (2026-12-28; ui/veil.ts, docs/VEIL.md): where the lantern hangs in the picture; how a gate is
 * seen, and its window; whether there is a roof over it; how much a failing mind sees; and what stands of it all (render/passage.ts), which the veil
 * says. Read as a journey begins and as it ends, from the camera the last picture was drawn with. Render only.
"""),
])
sub(R+'src/ui/deep.ts', [
("""import type { Begun } from '../render/deep/between';
""","""import type { Begun } from '../render/deep/between';
import type { Eye, Pane, PaneLight } from '../render/deep/gate';
"""),
("""  /** The gate that is walked into, and the picture of the land beyond it, once that is there. */
  gate(opening: Opening, land: Promise<ImageBitmap | null>): void;
  /** Where that gate is seen by now (its middle, in shares of the game's picture from its top left), how large a metre of it (a share of the picture's height), and how wide against its own width: it stands there until nothing else does. */
  mouth(at: readonly [number, number], metre: number, wide: number): void;
""","""  /** The gate that is walked into, what lights its window, and the picture of the land beyond it, once that is there. */
  gate(opening: Opening, lit: PaneLight, land: Promise<ImageBitmap | null>): void;
  /** The eye that gate is seen by in the world by now, and how its window is: it stands there until nothing else does; and once the other place comes, the eye that sees that, in the room of the gate one comes out of (render/deep/gate.ts). */
  mouth(eye: Eye, pane?: Pane | null): void;
"""),
("""/** What a journey begins with (render/deep/between.ts), its places as shares of the game's picture instead of the deep's own pixels, and so a metre of the gate (of its height). */
""","""/** What a journey begins with (render/deep/between.ts), its places as shares of the game's picture instead of the deep's own pixels. */
"""),
("""  /** So much of the height of the game's picture, in the deep's own pixels. */
  const high = (share: number): number => (share * pictureBox(innerWidth, innerHeight).height * (devicePixelRatio || 1)) / grid.k;
""",""),
("""      tell({ begin: { ...how, flame: at(how.flame), gate: how.gate && { ...how.gate, metre: high(how.gate.metre) } }, journey });
""","""      tell({ begin: { ...how, flame: at(how.flame) }, journey });
"""),
("""    gate(opening, land) {
      const mine = journey;
      tell({ gate: opening });
""","""    gate(opening, lit, land) {
      const mine = journey;
      tell({ gate: opening, lit });
"""),
("""    mouth: (place, metre, wide) => tell({ mouth: at(place), metre: high(metre), wide }),
""","""    mouth: (eye, pane = null) => tell({ mouth: eye, pane }),
"""),
])
sub(R+'src/ui/veil.ts', [
("""  /** Seconds that the walk into it takes: the light in it swells as long. */
  readonly walk?: number;
""",""),
("""    const [p, mouth] = [sight?.seen(heart) ?? { x: 0.5, y: 0.6 }, gate?.mouth()];
""","""    const p = sight?.seen(heart) ?? { x: 0.5, y: 0.6 };
"""),
("""      gate: gate ? { corners: gate.opening.corners, metre: mouth?.metre ?? 0.05, wide: mouth?.wide ?? 1, walk: by.walk ?? long } : undefined,
""","""      gate: gate ? { corners: gate.opening.corners, eye: gate.eye(), pane: gate.pane() ?? ASLEEP } : undefined,
"""),
("""    if (gate) deep().gate(gate.opening, gate.land);
""","""    if (gate) deep().gate(gate.opening, gate.lit, gate.land);
"""),
("""    const mouth = gate?.mouth(); // (it is walked into: where it is seen changes from frame to frame, and the water has it where the world does)
    if (mouth) {
      eye = [mouth.at[0], 1 - mouth.at[1]];
      deep().mouth(mouth.at, mouth.metre, mouth.wide);
    }
""","""    if (gate) { // (it is walked into: how it is seen changes from frame to frame, and the water has it as the world does)
      const middle = sight?.seen(heart);
      if (middle) eye = [middle.x, 1 - middle.y];
      deep().mouth(gate.eye(), gate.pane());
    }
"""),
("""    } else at += dt * (next ? HURRY : 1);
    const t = at - OPENS_AFTER[way()];
""","""    } else at += dt * (next ? HURRY : 1);
    if (gate) deep().mouth(gate.beyond()); // (we go through it, and come to rest where the world is seen from: that may be walking on already)
    const t = at - OPENS_AFTER[way()];
"""),
("""/** Nothing of the world stands. */
""","""/** A gate's window that has not been drawn yet. */
const ASLEEP: Pane = { time: 0, turn: 0, wake: 0, flare: 0, touch: 0, body: [0, 1, 0] };
/** Nothing of the world stands. */
"""),
("""import type { Stand } from '../render/passage';
""","""import type { Pane } from '../render/deep/gate';
import type { Stand } from '../render/passage';
"""),
("""      how = { way: 'title' };
      if (!deep().awake) {
""","""      [how, gate] = [{ way: 'title' }, null];
      if (!deep().awake) {
"""),
])
sub(R+'src/ui/journeys.ts', [
("""{ way: 'gate', gate, light: gateLight(twin?.region), walk: frames / 60 }); // made to close as the walk ends
""","""{ way: 'gate', gate, light: gateLight(twin?.region) }); // made to close as the walk ends
"""),
])
sub(R+'src/main.ts', [
("""() => Math.min(1 - game.mind.sanity / 100, settings.fxCap))); // what a journey takes apart""","""() => Math.min(1 - game.mind.sanity / 100, settings.fxCap), portals.pane)); // what a journey takes apart"""),
])
