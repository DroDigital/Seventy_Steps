/**
 * An oil poured into the lantern, as it is seen (2026-12-28; docs/LANTERN.md; the clip `pour`, tools/player/clips/items.py). The flask that oil comes in (oilVessels.ts) is in his left hand, its stopper
 * gone; its lip is held beside the hood, and the oil falls in a thread past the glowing glass into the open mouth of the tank; its drops go after it, and the flask is empty
 * when he puts it by. While his hand is at the lantern it hangs still under it, and as he works the shutter his fingers turn it a little by the rim of its hood. Render only: actorViews.ts asks for it.
 */
import * as THREE from 'three';
import { LANTERN_HOOD, LANTERN_LIGHTS, LANTERN_POUR as P } from '../data/lanternLook';
import { LANTERN_OIL_IDS, type LanternOilId } from '../data/lanternOils';
import { PLAYER_VIAL } from '../data/player/playerHands';
import { smoothstep } from './figureJoints';
import { part, type Figure } from './figures';
import type { LanternState } from './lanternView';
import { put, type LootMat } from './lootKit';
import { openVessel } from './oilVessels';
import { LANTERN_POUR_FRAG, LANTERN_POUR_VERT } from './shaders/lanternPour';
import { worldUniforms } from './worldMaterial';

const LIP = new THREE.Vector3(0, -0.031, 0.02); // of what he holds, in its own frame (items.py MOUTH)
const TURN = -0.26; // a flask stands turned in his hand so that its spout, where it has one, is its low side as he tips it
const GIRTH = 0.037, SIZE = [0.76, 0.92] as const; // his hand closes about so much: a broad flask is drawn smaller in it, within these
/** How much each part shines of itself in his hand, and how glossy it is (shaders/playerShade.ts). */
const LOOKS: Partial<Record<LootMat, readonly [own: number, gloss: number]>> = { liquid: [0.3, 0.6], glow: [1, 0], cloth: [0, 0.12], metal: [0, 0.86], stone: [0, 0.2], wood: [0, 0.2] };

interface Flask { size: number; pieces: readonly (readonly [LootMat, THREE.BufferGeometry])[] }
const flasks = new Map<LanternOilId, Flask>();
/** An oil's flask with its lip at the origin, standing. */
function flaskOf(id: LanternOilId): Flask {
  let flask = flasks.get(id);
  if (!flask) {
    const v = openVessel(id);
    const pieces = (Object.entries(v.parts) as [LootMat, THREE.BufferGeometry][]).map(([mat, geo]) => {
      geo.translate(-(v.spout ?? 0), -v.mouth, 0);
      geo.setAttribute('aSplat', new THREE.BufferAttribute(new Float32Array(geo.getAttribute('position').count).fill(LOOKS[mat]?.[1] ?? 0), 1));
      return [mat, geo] as const;
    });
    flasks.set(id, (flask = { size: Math.min(SIZE[1], Math.max(SIZE[0], GIRTH / v.lie.r)), pieces }));
  }
  return flask;
}

const STEPS = 72;
let strip: THREE.BufferGeometry | null = null;
/** The thread's two edges, from the lip (x 0) to the tank (x 1). */
function thread(): THREE.BufferGeometry {
  if (strip) return strip;
  const at = new Float32Array((STEPS + 1) * 6);
  const faces: number[] = [];
  for (let i = 0; i <= STEPS; i++) {
    at.set([i / STEPS, -1, 0, i / STEPS, 1, 0], i * 6);
    if (i < STEPS) faces.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
  }
  strip = new THREE.BufferGeometry();
  strip.setAttribute('position', new THREE.BufferAttribute(at, 3));
  strip.setIndex(faces);
  return strip;
}

/** Gives him the six flasks, none of them shown, and the thread that falls from one: once his lantern hangs (lanternBody.ts). */
export function fitPour(f: Figure): void {
  if (!f.lamp || !f.props || f.pour) return;
  const hand = new THREE.Group();
  hand.name = 'prop:vial';
  hand.position.set(...PLAYER_VIAL.at);
  hand.quaternion.set(...PLAYER_VIAL.turn);
  hand.visible = false;
  f.handL.add(hand);
  f.props.vial = hand;
  const held = new Map<LanternOilId, THREE.Group>();
  for (const id of LANTERN_OIL_IDS) {
    const { size, pieces } = flaskOf(id);
    const at = new THREE.Group();
    at.position.copy(LIP);
    at.rotation.y = TURN;
    at.scale.setScalar(size);
    at.visible = false;
    for (const [mat, geo] of pieces) {
      const mesh = mat === 'glass' ? put(f, at, geo, 'glass') : part(f, at, geo, 'cloth', LOOKS[mat]?.[0] ?? 0);
      mesh.name = mat;
      mesh.userData.lantern = true; // (what paints a figure's parts over leaves these: companionFigure.ts)
    }
    hand.add(at);
    held.set(id, at);
  }
  const w = worldUniforms, now = f.lamp.now;
  const own = {
    uLip: { value: new THREE.Vector3() }, uLands: { value: new THREE.Vector3() }, uRuns: { value: new THREE.Vector4() }, uDrops: { value: new THREE.Vector3(-1, -1, -1) },
    uFlameAt: { value: new THREE.Vector3() }, uOilColour: { value: new THREE.Vector3() },
  };
  const material = new THREE.ShaderMaterial({ uniforms: { ...w, ...own, uFire: now.uFire, uMark: now.uMark }, vertexShader: LANTERN_POUR_VERT, fragmentShader: LANTERN_POUR_FRAG, side: THREE.DoubleSide });
  f.lamp.adopt(material);
  const mesh = new THREE.Mesh(thread(), material);
  mesh.name = 'lantern-pour';
  mesh.userData.lantern = true;
  mesh.frustumCulled = false; // (its program lays it between the two)
  mesh.visible = false;
  f.lamp.turned.add(mesh);
  f.pour = { hand, held, thread: mesh, now: own, left: new THREE.Vector3(P.filler[0], 0, P.filler[2]) };
}

/** What `fitPour` has given a figure. */
export interface Pour {
  readonly hand: THREE.Group;
  readonly held: ReadonlyMap<LanternOilId, THREE.Group>;
  readonly thread: THREE.Mesh;
  /** Where the oil left the lip, in the lantern's own frame. */
  readonly left: THREE.Vector3;
  readonly now: {
    uLip: { value: THREE.Vector3 }; uLands: { value: THREE.Vector3 }; uRuns: { value: THREE.Vector4 }; uDrops: { value: THREE.Vector3 }; uFlameAt: { value: THREE.Vector3 }; uOilColour: { value: THREE.Vector3 };
  };
}

const upAndDown = (at: number, w: readonly [number, number, number, number]): number => smoothstep(w[0], w[1], at) * (1 - smoothstep(w[2], w[3], at));

/** What his hand does to the lantern at `frame` of a move: how firmly it is stilled, 0 to 1, and how far its hood is turned under his fingers, radians. */
export function handOn(move: string | null, frame: number): { held: number; twist: number } {
  if (move === 'pour') return { held: upAndDown(frame, P.holds), twist: 0 };
  if (move !== 'hood') return { held: 0, twist: 0 };
  const held = upAndDown(frame, LANTERN_HOOD.holds);
  return { held, twist: LANTERN_HOOD.twist * smoothstep(...LANTERN_HOOD.turns, frame) * held };
}

/** How much of what he pours is in the tank at `frame`, 0 to 1. */
export const pouredIn = (frame: number): number => smoothstep(...P.fills, frame);

/** Where along their fall the thread's foot and head and its three drops are at `frame`: 0 the lip, 1 the tank. */
export function runOf(frame: number): { foot: number; head: number; drops: [number, number, number] } {
  const share = (since: number): number => Math.min(1.2, Math.max(0, since / P.falls)); // (it goes across as evenly as time does, and down as it falls: the program's)
  const [from, until] = P.runs;
  return { foot: share(frame - until), head: share(frame - from), drops: P.drops.map((at) => (frame < at || frame > at + P.falls * 1.1 ? -1 : share(frame - at))) as [number, number, number] };
}

const [lip, at] = [new THREE.Vector3(), new THREE.Vector3()];

/** Shows the flask of `oil` in his hand and what runs from it, at `frame` of the move (null: he does not pour). His lantern hangs as it does now, and burns as `lamp` says. */
export function pourOil(f: Figure, oil: LanternOilId | null, frame: number | null, lamp: LanternState): void {
  const p = f.pour;
  if (!p || !f.lamp) return;
  const pours = oil !== null && frame !== null;
  f.lamp.now.uOpen.value = pours ? upAndDown(frame, P.caps) : 0;
  const { foot, head, drops } = pours ? runOf(frame) : { foot: 1, head: 0, drops: [-1, -1, -1] };
  p.thread.visible = pours && p.hand.visible && ((head > 0 && foot < 1) || drops.some((d) => d >= 0 && d <= 1));
  if (!pours) return;
  for (const [id, flask] of p.held) {
    flask.visible = id === oil;
    if (id !== oil) continue;
    const left = 1 - smoothstep(P.runs[0], P.runs[1], frame);
    for (const m of flask.children) if (m.name === 'liquid' || m.name === 'glow') m.visible = left > 0.02;
  }
  if (!p.thread.visible) return;
  const now = p.now;
  if (frame < P.leftAt) p.left.copy(f.lamp.turned.worldToLocal(p.hand.localToWorld(lip.copy(LIP)))); // (what falls after that falls from where it left the flask, and the hand is away)
  now.uLip.value.copy(f.lamp.turned.localToWorld(lip.copy(p.left)));
  now.uLands.value.copy(f.lamp.turned.localToWorld(at.set(...P.filler)));
  now.uRuns.value.set(head, foot, P.leaves, frame / 60);
  now.uDrops.value.set(...drops as [number, number, number]);
  now.uFlameAt.value.copy(lamp.flame);
  now.uOilColour.value.set(...LANTERN_LIGHTS[oil].oil);
}
