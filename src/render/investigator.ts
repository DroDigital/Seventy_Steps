/**
 * The investigator (spec §3B). Round 81: modelled in Blender (tools/player/, docs/PLAYER.md) and baked into `data/player`: a 1920s field coat cinched at the waist with its
 * sloped shoulders, double row of buttons and turned-up collar, a rust scarf with its two ends, a belt with its buckle, cartridge loop and half-belt, a satchel slung over
 * the left shoulder to the right hip behind, a fedora with its band and pin over short hair and a lean face, gloves that close round what they hold, laced boots, the
 * lantern at the belt, the revolver in its holster, an oil flask on the belt; and what they take up: the sword-cane (a stick, and the blade drawn from it), the found
 * weapons, the revolver, the lobbed flask, the Laudanum, the Reagent's syringe, the Powder of Ibn Ghazi, a match, the book of the incantation. The joints are the
 * old figure's (a pose written for it fits), the parts hang on them as figures.ts's `skeleton` has them. The people's coat skirts are bodyKit's `coatSkirt` (round 116).
 */

import * as THREE from 'three';
import { PLAYER_PARTS, type PlayerPart } from '../data/player/playerIndex';
import { jointsOf, skinFigure } from './figureSkin';
import { part, skeleton, type Figure } from './figures';
import { partGeometry } from './playerParts';

/** The figure's frame, as `skeleton` builds it for the investigator (tools/player/frame.py has the same numbers). */
const FRAME = { hip: 0.92, shoulder: [0.28, 0.58], hipX: 0.11, neck: [0.64, 0], leg: 0.9, thigh: 0.42, upper: 0.3, fore: 0.28, ankle: 0.07 } as const;

/** What the figure's parts hang from: a joint's name in the data is the figure's own field. */
const joint = (f: Figure, p: PlayerPart): THREE.Object3D => {
  switch (p.joint) {
    case 'skirtR': return f.skirt[0];
    case 'skirtL': return f.skirt[1];
    case 'lantern': return f.lantern!;
    default: return f[p.joint];
  }
};

export function investigator(): Figure {
  const f = skeleton('humanoid', { ...FRAME, shoulder: [...FRAME.shoulder], neck: [...FRAME.neck] });
  f.character = 'player';
  for (let i = 0; i < 2; i++) {
    const panel = new THREE.Group();
    f.body.add(panel);
    f.skirt.push(panel); // right, then left: the baked parts name them
  }
  f.lantern = new THREE.Group(); // the pivot where the strap ends at the belt: tools/player/frame.py
  f.lantern.position.set(0.29, -0.005, 0.02);
  f.torso.add(f.lantern);
  f.arms = {};
  f.props = {};
  const merged = new Map<string, PlayerPart[]>(); // the body's parts on one joint and texture are one mesh
  for (const p of PLAYER_PARTS.filter((q) => q.group === 'body')) {
    const k = `${p.joint}|${p.tex}|${p.glow}`;
    merged.get(k)?.push(p) ?? merged.set(k, [p]);
  }
  const body: THREE.Mesh[] = []; // what the skin is made of (figureSkin.ts): the body's parts and the cuffs, not what he holds, the holstered grip or the flame
  for (const group of merged.values()) body.push(part(f, joint(f, group[0]), partGeometry(group.map((p) => p.id)), group[0].tex, group[0].glow));
  for (const p of PLAYER_PARTS.filter((q) => q.group !== 'body')) {
    const [kind, name] = p.group.split(':');
    const parent = joint(f, p);
    const holder = p.at ? new THREE.Group() : parent; // a part with a place of its own (the flame, the muzzle's flash) is an object there: the game moves and lights by it
    if (holder !== parent) {
      holder.position.set(...p.at!);
      parent.add(holder);
    }
    const mesh = part(f, holder, partGeometry([p.id]), p.tex, p.glow);
    mesh.visible = false;
    if (kind === 'arm') f.arms[name] = mesh;
    else if (kind === 'prop') f.props[name] = mesh;
    else if (kind === 'gun') f.gun = mesh;
    else if (kind === 'holstered') (f.holstered = mesh).visible = true;
    else if (kind === 'flash') {
      f.flash = holder; // the game shows and hides the holder (poses.ts, playerPose.ts); the flash inside it is always lit
      holder.visible = false;
      mesh.visible = true;
    }
    else if (kind === 'flame') {
      f.flame = holder;
      f.flameMesh = mesh;
      mesh.visible = true;
    }
  }
  // Subtle coat-sleeve joint caps seal the elbow bend seams in close-up camera views without altering baked clips.
  const cuff = (r: number, h: number, y: number, rgb: readonly [number, number, number]): THREE.BufferGeometry => {
    const g = new THREE.CylinderGeometry(r * 0.96, r, h, 7);
    g.translate(0, y, 0);
    const n = g.getAttribute('position').count;
    const c = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) [c[i * 3], c[i * 3 + 1], c[i * 3 + 2]] = rgb;
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    return g;
  };
  const coatCol: readonly [number, number, number] = [0.18, 0.17, 0.16];
  body.push(part(f, f.elbowL, cuff(0.068, 0.08, 0.01, coatCol), 'cloth', 0), part(f, f.elbowR, cuff(0.068, 0.08, 0.01, coatCol), 'cloth', 0), part(f, f.head, cuff(0.092, 0.075, 0.075, [0.12, 0.1, 0.09]), 'cloth', 0));
  f.arms.cane.visible = true;
  const skin = skinFigure(f, body, jointsOf(f, { lantern: f.lantern }), undefined, 'investigator');
  if (skin.fitted) {
    // The cage is already its own mesh. Its light and live pendulum remain on the same joint.
    for (const mesh of body) if (mesh.parent === f.lantern) mesh.visible = true;
    // tools/player/model.py packs the strap, mount, holster, oil loop and satchel last, in that order.
    const gear = body.find(mesh => mesh.parent === f.torso)!;
    const firstStrap = 1136 * 3;
    gear.geometry.setDrawRange(firstStrap, gear.geometry.attributes.position.count - firstStrap);
    gear.visible = true;
  }
  // Oil belongs to each pilot's inventory. Reuse the hand mesh outside the permanent skin.
  const oil = (f.props.flask as THREE.Mesh).clone();
  oil.name = 'beltOil';
  oil.position.set(-0.13, 0.057, 0.157);
  f.torso.add(oil);
  f.beltOil = oil;
  return f;
}

/** The action spends the last flask on entry. The clip still owns it until release. */
export function showCarriedOil(f: Figure, stock: number, throwing: boolean): void {
  if (f.beltOil) f.beltOil.visible = stock > 0 && !throwing && !f.held?.props.includes('flask');
}
