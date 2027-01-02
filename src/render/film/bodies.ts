/**
 * The bodies of the films' people (2026-12-27). To be fit for a lens at arm's length one of the world's people is cut finer, given a neck, cuffs and shoulders, bound to the net of their coat
 * (coatNets.ts) and painted anew: long work. And the same eleven sleep in the ward, go down the stair and stand about in the library. So it is done once for each of them in each of their clothes:
 * whoever is made of the same person again shares the skin and its page, and what moves is their own, their joints, their hands and how their clothes lie. Render only.
 */

import * as THREE from 'three';
import type { WoolName } from '../../data/filmMatter';
import { piecesWith } from '../figureModels';
import type { Figure } from '../figures';
import type { Rgb } from '../palette';
import { armsOut, jointsOut, setIn } from './armsOut';
import { greyed } from './beard';
import { coatNetOf, type CoatNet } from './coatNets';
import { collared } from './collar';
import { cuffed, linenOf } from './cuffs';
import { dyed } from './dyed';
import type { Look } from './filmCast';
import type { Clothes } from './filmCloth';
import { handless, handsOf, type Hand, type Side } from './filmHands';
import { divided, finer } from './finer';
import { measured } from './girth';
import { bareheaded } from './hair';
import { necked } from './nape';
import { combed, redress } from './redress';
import { unshaded } from './sleevePage';
import { stranded } from './strands';
import { opened, throated } from './throat';
import { toned } from './tones';
import { woollen } from './woollen';
import { coated, marked, onNet, type OnNet } from './wornCoat';
import { parted, yoked } from './yoke';

export const WOVEN: Readonly<Record<string, WoolName | undefined>> = { peaslee: 'homespun', willett: 'serge' }; // whose clothes are of a wool of their own (woollen.ts); he is Dr. Armitage here
const PAINTED: ReadonlySet<string> = new Set(['zamacona']); // who has no hair but what is painted on his head, and is seen from near by (strands.ts)
const FOLDS = 0.013; // metres between two corners of a coat, at the most

interface Body {
  skin: THREE.BufferGeometry;
  page: THREE.Texture;
  hands: Rgb; // the colour of theirs
  hung: readonly Hung[];
  coat: { net: CoatNet; on: OnNet } | null;
}
/** What hangs on one of their joints: hair, a shirt's sleeve. */
interface Hung {
  joint: number;
  its: THREE.Object3D;
}
const bodies = new Map<string, Body>();

/** Lets go of all of them: a film is over. */
export const forgetBodies = (): void => bodies.clear();

const dyes: unknown[] = [];
/** One word for somebody in some clothes. */
const wordFor = (who: string, look: Look): string => JSON.stringify([who, look], (_, x: unknown) => {
  if (typeof x !== 'function') return x;
  if (!dyes.includes(x)) dyes.push(x);
  return `dye ${dyes.indexOf(x)}`;
});

/** Has `make` hang things on somebody's joints, and gives what hangs there since. */
function hungBy(f: Figure, make: () => void): Hung[] {
  const { bones } = f.skin!;
  const had = new Set(bones.flatMap((b) => b?.children ?? []));
  make();
  return bones.flatMap((b, joint) => (b && bones.indexOf(b) === joint ? b.children.filter((o) => !had.has(o)).map((its) => ({ joint, its })) : []));
}

const pageOf = (f: Figure): THREE.IUniform<THREE.Texture> => (f.skin!.mesh.material as THREE.ShaderMaterial).uniforms.uMap;

/** Makes a body of one of the world's people, on `f`. */
function cutOf(f: Figure, who: string, look: Look): { body: Body; hands: Record<Side, Hand> } {
  const skin = f.skin!;
  const net = coatNetOf(who, skin.names);
  toned(skin, who);
  parted(f, armsOut(f), skin.mesh.geometry);
  if (net) marked(skin.mesh.geometry, net);
  if (look.tint) dyed(skin, look.tint);
  unshaded(skin);
  if (look.worn) redress(skin, look.worn);
  if (who === 'peaslee') combed(skin);
  if (who === 'willett') greyed(skin);
  if (WOVEN[who]) woollen(skin);
  const { bare } = look;
  const hair = bare ? hungBy(f, () => bareheaded(f, bare, who, inLinen(look))) : [];
  measured(who, f);
  const tone = handless(f);
  const hands = handsOf(f, tone);
  const of = skin.mesh.geometry;
  skin.mesh.geometry = finer(of, piecesWith(f, (name) => /^(coat|skirt)/.test(name), 0.05)(of)); // (a coat's skirts and their lining lie a finger's breadth apart and go with many joints: made finer, one came through the other)
  skin.mesh.geometry = necked(skin, yoked(f, skin.mesh.geometry), !look.near);
  if (net) {
    const worn = skin.mesh.geometry.getAttribute('aWorn');
    skin.mesh.geometry = divided(skin.mesh.geometry, (v) => worn.getX(v) > 0, FOLDS);
  }
  skin.mesh.geometry = setIn(f, skin.mesh.geometry);
  if (look.near) {
    opened(f);
    skin.mesh.geometry = throated(skin, skin.mesh.geometry);
  }
  const strands = PAINTED.has(who) ? hungBy(f, () => stranded(f, bare)) : [];
  let sewn = Infinity;
  const shirt = hungBy(f, () => {
    if (look.near) collared(f, look.cuff ?? linenOf(skin));
    sewn = cuffed(f, inLinen(look), look.cuff, look.table);
  });
  const on = net && onNet(skin.mesh.geometry, net, sewn);
  return { body: { skin: skin.mesh.geometry, page: pageOf(f).value, hands: tone, hung: [...hair, ...strands, ...shirt], coat: net && on && { net, on } }, hands };
}

/** Whether they are in a nightshirt, and nothing under it. */
const inLinen = (look: Look): boolean => !!(look.worn && look.cuff);

/** Gives `f`, one of the world's people as the world has them, the body the films have of them, and hands of their own. */
export function bodied(f: Figure, who: string, look: Look): { hands: Record<Side, Hand>; clothes?: Clothes } {
  const skin = f.skin!;
  const word = wordFor(who, look);
  const known = bodies.get(word);
  let hands: Record<Side, Hand>;
  if (known) {
    jointsOut(f);
    skin.mesh.geometry = known.skin;
    pageOf(f).value = known.page;
    for (const { joint, its } of known.hung) skin.bones[joint].add(its.clone());
    hands = handsOf(f, known.hands);
  } else {
    const made = cutOf(f, who, look);
    bodies.set(word, made.body);
    hands = made.hands;
  }
  const { coat } = bodies.get(word)!;
  return { hands, clothes: coat ? coated(f, coat.net, coat.on, inLinen(look) ? 'linen' : 'tweed') : undefined };
}
