/**
 * The people of a film (2026-12-25; data/film.ts): the game's own figures, stood in a set, bare-headed or in other clothes where a scene asks for it, with hands that
 * can hold things (filmHands.ts), lit by the way they face each lamp and casting their own shadow (filmShadow.ts). How they are posed: filmPoses.ts. A `place` holds the
 * figure, so the whole of it can be laid down or turned. Render only.
 */

import * as THREE from 'three';
import { buildFigure, type Figure } from '../figures';
import { dropApart, dropBound, piecesWith, tintFittedPage } from '../figureModels';
import { finer } from './finer';
import { bareheaded } from './hair';
import { hungSleeves } from './sleeves';
import { neck } from './necks';
import { handsOf, type Hand, type Side } from './filmHands';
import { rotateHue, type Rgb } from '../palette';
import { cuffed, shirted } from './cuffs';
import { combed, evened, redress, tweed, type Dye } from './redress';
import { filmed, grained } from './fine';
import { castsAsItIs } from './filmShadow';
import { coatOf, type Coat } from './filmCoat';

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
  table?: Table; // what their elbows lie on, and do not go through
  hangs?: Partial<Record<Side, boolean>>; // which of their arms have nothing to do (filmPoses.ts `hang`)
  laps?: Partial<Record<Side, readonly [down: number, over: number]>>; // and which hands lie on a thigh, and where (`onThigh`)
  coat?: Coat; // the investigator's, solved as cloth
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
  page.anisotropy = 8;
  page.needsUpdate = true;
}

export interface Look {
  bare?: Rgb; // without the hat, their hair this colour under it (not the investigator, whose hat's brim is one with the head)
  tint?: (c: Rgb) => Rgb; // over the colours of their page
  casts?: boolean;
  worn?: Dye; // their clothes dyed, whatever the world dresses them in
  cuff?: Rgb; // the linen at their wrists
  table?: number; // the height of the one their arms lie on
  own?: boolean; // the picture is what they see: of themselves, a right forearm
}

/** The investigator ('player') or a person of the world's, by their id (data/npcs.ts), with nothing in their hands. */
export function actor(who: 'player' | string, look: Look = {}): Actor {
  const f = buildFigure(who === 'player' ? 'player' : `npc:${who}`);
  neck(f.head);
  const place = new THREE.Group();
  place.add(f.root);
  place.userData.actor = { who, joints: { head: f.head, handR: f.handR, handL: f.handL, lap: f.body } }; // (by which a check finds them: tools/film_close.mjs)
  if (f.fixture) f.fixture.visible = false;
  if (who !== 'player') for (const hand of [f.handR, f.handL]) for (const held of hand.children) held.visible = false; // (a doctor's bag, a stick)
  if (look.tint) tintFittedPage(f.skin, look.tint);
  if (look.worn) redress(f.skin, look.worn);
  if (who === 'peaslee') combed(f.skin);
  if (look.bare) bareheaded(f, look.bare);
  if (who === 'player') {
    dropBound(f, (name) => name === 'flask', 0.4); // (the loop at his belt that his oil hangs in: there is none in it)
    dropApart(f, ([x, y]) => x > 0.165 && y > 0.8 && y < 1.2); // (and the hook at his side for the lantern: it came through his sleeve)
  }
  if (look.own) dropBound(f, (name) => !/^(elbow|forearm|hand|palm|thumb|index|middle|ring|little)\w*R/.test(name), 0.3, true);
  const hands = handsOf(f);
  if (who === 'player') evened(f.skin);
  const of = f.skin!.mesh.geometry;
  f.skin!.mesh.geometry = finer(of, piecesWith(f, (name) => /^(coat|skirt)/.test(name), 0.05)(of)); // (a coat's skirts and their lining lie a finger's breadth apart and go with many joints: made finer, one came through the other)
  const falls = hungSleeves(f);
  if (who === 'player') shirted(hands, look.cuff ?? [0.62, 0.59, 0.52]);
  else cuffed(f, look.cuff ?? [0.8, 0.77, 0.7], falls, look.worn && look.cuff ? 'cloth' : 'wool', look.table); // (a nightshirt's are of its own linen)
  for (const m of f.materials) {
    if (m.uniforms.uCharacter) m.uniforms.uCharacter.value = 1; // lit by the set's lamps: the lantern's own share is not lit here
    m.defines.FIGURE_LIT = ''; // by the way they face each, as the investigator is in the world
    filmed(m);
    grained(m);
    closely(m);
  }
  if (look.casts !== false) for (const skin of [f.skin!, ...(who === 'player' ? [] : [hands.R.skin!, hands.L.skin!])]) castsAsItIs(skin);
  const a: Actor = { f, place, hands, shut: 0 };
  a.coat = coatOf(a);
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
export const armitage = (table?: number): Actor => actor('willett', { bare: [0.74, 0.72, 0.68], worn: tweed, table });

/** The people of a set, each made when first asked for and seen only in the frames that ask for them. */
export interface Cast {
  /** A frame begins: nobody is on. */
  begin(): void;
  on(name: string, make: () => Actor): Actor;
  /** Everybody has been posed: what hangs on them falls as it will. */
  dress(time: number, indoors: boolean): void;
  /** The investigator, with empty hands. */
  me(): Actor;
  /** The tall man in the good coat: the investigator's own figure, a head taller, his coat gone black. */
  man(): Actor;
}

export function createCast(root: THREE.Object3D): Cast {
  const people = new Map<string, Actor>();
  const cast: Cast = {
    begin() {
      for (const a of people.values()) a.place.visible = false;
    },
    on(name, make) {
      let a = people.get(name);
      if (!a) {
        people.set(name, (a = make()));
        root.add(a.place);
      }
      a.place.visible = true;
      return a;
    },
    dress(time, indoors) {
      for (const a of people.values()) if (a.place.visible) a.coat?.(time, indoors);
    },
    me: () => cast.on('me', emptyHanded),
    man: () => cast.on('man', () => {
      const a = emptyHanded({ tint: goodCoat });
      a.place.scale.setScalar(1.14);
      return a;
    }),
  };
  return cast;
}

/** Him with nothing in his hands nor at his belt. */
export function emptyHanded(look: Look = {}): Actor {
  const a = actor('player', look);
  for (const g of Object.values(a.f.arms ?? {})) g.visible = false;
  for (const worn of [a.f.lantern, a.f.holstered, a.f.beltOil]) if (worn) worn.visible = false;
  return a;
}
