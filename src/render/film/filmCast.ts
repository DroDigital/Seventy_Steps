/**
 * The people of a film (2026-12-25; data/film.ts): the game's own figures, stood in a set, bare-headed or in other clothes where a scene asks for it, with hands that
 * can hold things (filmHands.ts), lit by the way they face each lamp and casting their own shadow (filmShadow.ts). How they are posed: filmPoses.ts. A `place` holds the
 * figure, so the whole of it can be laid down or turned. Render only.
 */

import * as THREE from 'three';
import { buildFigure, type Figure } from '../figures';
import type { FigureSkin } from '../figureSkin';
import { bodyModel, dropApart, dropBound, piecesWith } from '../figureModels';
import { bodied, WOVEN } from './bodies';
import { dyed } from './dyed';
import { eyed, type Eyes } from './eyes';
import { finer } from './finer';
import { sleeveNet } from './clothCut';
import { clothed, type Clothes, type Laying } from './filmCloth';
import { giving } from './collar';
import { glances } from './glances';
import { neck } from './necks';
import { handless, handsOf, type Hand, type Side } from './filmHands';
import { rotateHue, type Rgb } from '../palette';
import { asFilmed } from './ownBodies';
import { shirted } from './cuffs';
import { hemmed } from './sleeveEnds';
import { toned } from './tones';
import { evened, tweed, type Dye } from './redress';
import { detailed, filmed, grained } from './fine';
import { fallsAt, type Falling } from './elbowTrack';
import { castsAsItIs } from './filmShadow';
import { measured } from './girth';
import type { CoatBed } from '../coatCloth';
import { coatOf, type Coat } from './filmCoat';
import type { Moment } from './filmSet';
import type { Lens, V3 } from '../../data/film';

/** A table's top: how high, and from where to where, metres. */
export interface Table {
  top: number;
  x: readonly [number, number];
  z: readonly [number, number];
}

export interface Actor {
  f: Figure;
  place: THREE.Group;
  hands: Record<Side, Hand>;
  shut: number; // how far the eyes are (filmPoses.ts `lids`)
  seat?: number; // the height of what they sit on, while they do
  bed?: number; // ...or of what they lie on
  couch?: CoatBed; // and where that ends beside them, if their coat goes over its edge (the investigator's: filmCoat.ts)
  looks?: V3; // what the investigator's eyes are on, where that is told of by itself: they go there before the head does (glances.ts)
  table?: Table; // what their elbows lie on, and do not go through
  hangs?: Partial<Record<Side, boolean>>; // which of their arms have nothing to do (filmPoses.ts `hang`)
  laps?: Partial<Record<Side, readonly [down: number, over: number]>>; // and which hands lie on a thigh, and where (`onThigh`)
  clings?: number; // how what they wear rubs on their back where it has settled, because they have lain so for long (tools/film/cloth/meets.ts)
  holds?: Record<Side, number>; // how often each hand has been brought to something in this frame (filmReach.ts `hold`)...
  falls?: (side: Side, nth: number) => number | undefined; // ...where its elbow falls then, as it was found ahead of time (elbowTrack.ts)...
  asked?: (side: Side, nth: number, k: number, to: THREE.Vector3, weighs: readonly number[]) => void; // ...and who is told what each of its places weighs, to find it (tools/film_lay.page.js)
  shoulders?: Readonly<Record<Side, THREE.Vector3>>; // where their arms hang from, at rest: under a coat that is cloth they come up and forward with what an arm does (filmReach.ts)
  coat?: Coat; // the investigator's, solved as cloth
  sees?: (time: number, lens?: Lens) => void; // turns their eyes, where they have any that turn, to what they look at
  clothes?: Clothes; // and what else hangs on them
  collar?: () => void; // has theirs go with their neck a little, where it was sewn for them (collar.ts)
}

/** What a material is painted with, read smoothly, for a lens that comes close. The world's own textures are read by the texel there, and are left so: a copy is read here. */
function closely(m: THREE.ShaderMaterial): void {
  let page = m.uniforms.uMap.value as THREE.Texture | null;
  if (!page) return;
  if (!('FITTED_FIGURE' in m.defines)) {
    const copy = page.clone();
    m.uniforms.uMap.value = page = copy;
    m.addEventListener('dispose', () => copy.dispose());
  }
  page.magFilter = THREE.LinearFilter;
  page.minFilter = THREE.LinearMipmapLinearFilter;
  page.anisotropy = 16;
  page.needsUpdate = true;
}

export interface Look {
  bare?: Rgb; // without the hat, their hair this colour under it (not the investigator, whose hat's brim is one with the head)
  tint?: (c: Rgb) => Rgb; // over the colours of their page
  casts?: boolean;
  worn?: Dye; // their clothes dyed, whatever the world dresses them in
  cuff?: Rgb; // the linen at their wrists
  table?: number; // the height of the one their arms lie on
  own?: boolean; // the picture is what they see: of themselves, a right arm
  near?: boolean; // a lens comes near to their face: it has a throat (throat.ts), and a collar that was sewn under it (collar.ts)
}

const MOUTH = 0.006; // metres over the investigator's wrist his own sleeves end

/** A lens may be anywhere: the coarser forms the world draws somebody by from farther off are not theirs here. */
function nearest(f: Figure): void {
  const levels = f.skin!.mesh.parent;
  if (levels instanceof THREE.LOD) for (const { object } of levels.levels.splice(1)) levels.remove(object);
}

/** His sleeves go with his arms, as his file has them: the world hangs them on some two hundred joints of a cloth of its own (sleeveRig.ts), of which the finer one here would find nothing left to cut. The rest of his coat goes on as it does there. */
function asCut(skin: FigureSkin): void {
  const [level] = bodyModel('investigator')!.lods;
  const g = skin.mesh.geometry;
  g.setAttribute('position', new THREE.BufferAttribute(level.pos, 3));
  g.setAttribute('aSkinIndex', new THREE.BufferAttribute(level.bones, 4));
  g.setAttribute('aSkinWeight', new THREE.BufferAttribute(level.weights, 4, true));
  const { sleeves, top } = skin;
  if (sleeves && top) skin.sleeves = { ...sleeves, step: top.step, wait: top.wait, drop: top.drop, lay() {} };
}

/** Takes off him what he has in his hands and at his belt, and all of him that is not shown: hidden, it would still be made ready to be drawn. (And the lantern is drawn by programs of its own, lanternBody.ts, which know nothing of a film's light.) */
function bare({ root, arms, lantern, holstered, beltOil }: Figure): void {
  const off: (THREE.Object3D | undefined)[] = [...Object.values(arms ?? {}), ...(lantern?.children ?? []), holstered, beltOil];
  root.traverse((o) => !o.visible && off.push(o));
  for (const thing of off) thing?.removeFromParent();
  if (lantern) lantern.visible = false; // (or his coat would be pressed in where it hangs: render/lanternSwing.ts `hangsNow`)
}

/** The investigator as a film has him: his own model, with nothing in his hands, and with the hands and the sleeves a near lens asks for. */
function investigator(f: Figure, look: Look): { hands: Record<Side, Hand>; clothes: Clothes; eyes?: Eyes } {
  const skin = f.skin!;
  bare(f);
  asCut(skin);
  toned(skin, 'player');
  const nets = (['R', 'L'] as const).map((side) => sleeveNet(f, 'player', side, MOUTH)); // (before anything is taken off them)
  if (look.tint) dyed(skin, look.tint);
  dropBound(f, (name) => name === 'flask', 0.4); // (the loop at his belt that his oil hangs in: there is none in it)
  dropApart(f, ([x, y]) => x > 0.165 && y > 0.8 && y < 1.2); // (and the hook at his side for the lantern: it came through his sleeve)
  measured('player', f);
  if (look.own) dropBound(f, (name) => !/^(shoulder|arm|upper|elbow|forearm|hand|palm|thumb|index|middle|ring|little)\w*R/.test(name), 0.3, true); // (whole to the shoulder: a sleeve that ended at the elbow showed its ragged end)
  const hands = handsOf(f, handless(f));
  evened(skin);
  const of = skin.mesh.geometry;
  skin.mesh.geometry = finer(of, piecesWith(f, (name) => /^(coat|skirt)/.test(name), 0.05)(of)); // (a coat's skirts and their lining lie a finger's breadth apart and go with many joints: made finer, one came through the other)
  const eyes = look.own ? undefined : eyed(f);
  shirted(hands, look.cuff ?? [0.62, 0.59, 0.52]);
  hemmed(skin.mesh.material as THREE.ShaderMaterial, nets);
  return { hands, eyes, clothes: clothed(f, nets, Infinity, 'coat') };
}

/** The investigator ('player') or a person of the world's, by their id (data/npcs.ts), with nothing in their hands. */
export const actor = (who: 'player' | string, look: Look = {}): Actor => asFilmed(() => made(who, look));

function made(who: 'player' | string, look: Look): Actor {
  const f = buildFigure(who === 'player' ? 'player' : `npc:${who}`);
  neck(f.head);
  const place = new THREE.Group();
  place.add(f.root);
  place.userData.actor = { who, joints: { head: f.head, handR: f.handR, handL: f.handL, lap: f.body } }; // (by which a check finds them: tools/film_close.mjs)
  if (f.fixture) f.fixture.visible = false;
  if (who !== 'player') for (const hand of [f.handR, f.handL]) for (const held of hand.children) held.visible = false; // (a doctor's bag, a stick)
  if (look.worn) for (const o of f.torso.children) if (o instanceof THREE.Mesh) o.visible = false; // (a satchel's strap goes with the coat they wear in the world)
  nearest(f);
  const { hands, clothes, eyes } = who === 'player' ? investigator(f, look) : { ...bodied(f, who, look), eyes: undefined };
  const worn = new Set<unknown>();
  f.root.traverse((o) => o instanceof THREE.Mesh && worn.add(o.material));
  for (const m of f.materials) {
    if (!worn.has(m)) continue; // (of what was taken off him)
    if (m.uniforms.uCharacter) m.uniforms.uCharacter.value = 1; // lit by the set's lamps: the lantern's own share is not lit here
    m.defines.FIGURE_LIT = ''; // by the way they face each, as the investigator is in the world
    if (who !== 'player' && 'FIGURE_BIND' in m.defines) m.defines.FIGURE_HUNG = '';
    filmed(m);
    grained(m, WOVEN[who]);
    detailed(m, who);
    closely(m);
  }
  if (look.casts !== false) for (const skin of [f.skin!, ...(who === 'player' ? [] : [hands.R.skin!, hands.L.skin!])]) castsAsItIs(skin);
  place.userData.actor.clothes = clothes;
  const a: Actor = { f, place, hands, shut: 0, clothes, shoulders: clothes?.coat && { R: f.armR.position.clone(), L: f.armL.position.clone() } };
  a.coat = coatOf(a);
  a.sees = eyes && glances(a, eyes);
  if (look.near) a.collar = giving(f);
  return a;
}

/** The tall man's: what is cloth on the investigator goes to black, his scarf to wine, and the face is left a face. */
function goodCoat(c: Rgb): Rgb {
  const most = Math.max(...c);
  const vivid = most > 0 ? (most - Math.min(...c)) / most : 0;
  const cloth = 1 - Math.min(1, Math.max(0, (most - 0.52) / 0.16)) * Math.min(1, vivid * 2.2);
  const [r, g, b] = rotateHue(c, -0.05 * vivid * cloth);
  const dark = 1 - 0.62 * cloth;
  return [r * dark, g * dark, b * dark * (1 + 0.12 * cloth)];
}

/** Dr. Armitage: nobody has painted him, so he is a man of his build, whiter, in a librarian's dark tweed where the dream has that man in a pale coat. */
export const armitage = (table?: number): Actor => actor('willett', { bare: [0.74, 0.72, 0.68], worn: tweed, table, near: true });

/** The people of a set, each made when first asked for and seen only in the frames that ask for them. */
export interface Cast {
  /** All who have been asked for, by the name they are on as, seen or not. */
  readonly people: ReadonlyMap<string, Actor>;
  /** A frame begins: nobody is on. */
  begin(m: Moment): void;
  /** Somebody is on; `under`: what they stand in, if not the set itself. */
  on(name: string, make: () => Actor, under?: THREE.Object3D): Actor;
  /** Everybody has been posed: what hangs on them falls as it will. `laid`: how it was laid ahead of time for the moment, on whom of them (clothTrack.ts). */
  dress(time: number, indoors: boolean, laid?: (name: string) => Laying | null, lens?: Lens): void;
  /** The investigator, with empty hands. */
  me(): Actor;
  /** The tall man in the good coat: the investigator's own figure, a head taller, his coat gone black. */
  man(): Actor;
}

export function createCast(root: THREE.Object3D): Cast {
  const people = new Map<string, Actor>();
  let falling: Falling = () => undefined;
  const cast: Cast = {
    people,
    begin(m) {
      falling = fallsAt(m.scene.id, m.t);
      for (const a of people.values()) {
        a.place.visible = false;
        a.holds = { R: 0, L: 0 };
        a.looks = undefined; // (or who is told of no more would look where they did in the last shot)
      }
    },
    on(name, make, under = root) {
      let a = people.get(name);
      if (!a) {
        people.set(name, (a = make()));
        a.holds = { R: 0, L: 0 };
        a.falls = (side, nth) => falling(name, side, nth);
        under.add(a.place);
      }
      a.place.visible = true;
      return a;
    },
    dress(time, indoors, laid, lens) {
      for (const [name, a] of people) {
        if (!a.place.visible) continue;
        a.coat?.(time, indoors);
        a.clothes?.lay(laid?.(name));
        a.sees?.(time, lens);
        a.collar?.();
      }
    },
    me: () => cast.on('me', () => actor('player')),
    man: () => cast.on('man', () => {
      const a = actor('player', { tint: goodCoat });
      a.place.scale.setScalar(1.14);
      return a;
    }),
  };
  return cast;
}

