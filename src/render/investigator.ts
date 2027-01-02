/**
 * The investigator (spec §3B). Since 2026-12-22 his body is one skin on a skeleton of his own (docs/PLAYER.md "The body": public/people/investigator.s7m, built by
 * tools/player/body/, worn by playerBody.ts): a fedora low over a lean face, a rust scarf at the neck, a dark double-breasted field coat belted at the waist whose skirts
 * hang as cloth, gloves whose fingers close on what they hold, laced boots, a satchel on its strap and a holster at the belt. What he takes up is parts of its own on his joints
 * (data/player, tools/player/model.py): the lantern, the revolver's grip in its holster, an oil flask; the sword-cane (a stick, and the blade drawn from it), the
 * found weapons, the revolver, the Laudanum, the Reagent's syringe, the Powder of Ibn Ghazi, a match, the book of the incantation. Where the body cannot be read he is drawn
 * from its coarsest level cut at the joints, baked with those parts.
 */

import * as THREE from 'three';
import { PLAYER_BELT_OIL, PLAYER_PARTS, type PlayerPart } from '../data/player/playerIndex';
import { PLAYER_BLENDS } from './figureJoints';
import { skinFigure } from './figureSkin';
import { part, skeleton, type Figure } from './figures';
import { wearLantern } from './lanternBody';
import { fitPour } from './lanternPour';
import { BODY_JOINTS, hangPlayer, jointOf } from './playerFrame';
import { partGeometry } from './playerParts';
import { takesOil } from './bladeCoat';

/** What `skeleton` wants to know of his frame; his joints are then hung as tools/player/frame.py has them (playerFrame.ts). */
const FRAME = { hip: 0.92, shoulder: [0.18, 0.565], hipX: 0.11, neck: [0.64, 0], leg: 0.91, thigh: 0.42, upper: 0.3, fore: 0.28, ankle: 0.08 } as const;

/** `shown`: as a page of the menus shows him (showpieces.ts). */
export function investigator(shown = false): Figure {
  const f = skeleton('humanoid', FRAME);
  f.character = 'player';
  hangPlayer(f);
  f.arms = {};
  f.props = {};
  const own = (q: PlayerPart): boolean => q.group === 'body';
  // what the skin is made of (figureSkin.ts), or drawn as where his own cannot be read: not what he holds or wears at the belt
  const body = PLAYER_PARTS.filter(own).map((p) => part(f, jointOf(f, p.joint)!, partGeometry([p.id], true), p.tex, p.glow));
  for (const p of PLAYER_PARTS.filter((q) => !own(q))) {
    const [kind, name] = p.group.split(':');
    const parent = jointOf(f, p.joint)!;
    const lit = kind === 'flash' || kind === 'flame'; // these are an object the game moves and lights by, and a mesh in it
    const holder = lit ? new THREE.Group() : parent;
    if (lit) parent.add(holder);
    const mesh = part(f, holder, partGeometry([p.id], true), p.tex, p.glow);
    const placed = lit ? holder : mesh;
    if (p.at) placed.position.set(...p.at);
    if (p.turn) placed.quaternion.set(...p.turn);
    mesh.visible = lit || kind === 'gear' || kind === 'holstered';
    if (kind === 'arm') {
      mesh.name = p.group;
      takesOil(mesh.material as THREE.ShaderMaterial, name);
      f.arms[name] = mesh;
    } else if (kind === 'prop') {
      mesh.name = p.group;
      f.props[name] = mesh;
    }
    else if (kind === 'gun') f.gun = mesh;
    else if (kind === 'holstered') f.holstered = mesh;
    else if (kind === 'tucked') f.tucked = mesh;
    else if (kind === 'gear') mesh.name = p.id;
    else if (kind === 'flash') (f.flash = holder).visible = false;
    else if (kind === 'flame') {
      f.flame = holder;
      f.flameMesh = mesh;
    }
  }
  f.arms.cane.visible = true;
  // Oil belongs to each pilot's inventory. Reuse the hand mesh outside the permanent skin.
  const oil = (f.props.flask as THREE.Mesh).clone();
  oil.name = 'beltOil';
  oil.position.set(...PLAYER_BELT_OIL.at);
  oil.quaternion.set(...PLAYER_BELT_OIL.turn);
  f.torso.add(oil);
  f.beltOil = oil;
  skinFigure(f, body, Object.fromEntries(BODY_JOINTS.map((name) => [name, jointOf(f, name)!])), PLAYER_BLENDS, 'investigator');
  wearLantern(f, shown);
  if (!shown) fitPour(f);
  return f;
}

/** The action spends the last flask on entry. The clip still owns it until release. */
export function showCarriedOil(f: Figure, stock: number, throwing: boolean): void {
  if (f.beltOil) f.beltOil.visible = stock > 0 && !throwing && !f.held?.props.includes('flask');
}
