/**
 * The standard enemies' own blows (2026-12-02; docs/CREATURE_MODELS.md §10: "each fights as itself, near and far"). The rank and file drew
 * 110 attacks from 19 shared blows of the library, 104 of them struck identically by another creature. Each creature written here strikes
 * blows of its own instead, made with the horrors' kit (data/bossMoveKit.ts): a library blow it is built on, with this body's own timing,
 * reach and path, the part that performs it (`by`), where what it looses leaves the body (`from`), and a line on how it is met. A creature
 * here has a quick blow, a heavy one and a chain at close quarters, and two blows from afar that take their turn in a pack
 * (systems/foeChoice.ts); none winds up quicker than data/foePace.ts allows, and none weighs more than the blow it is built on, so the
 * set shares the budget the shared blows had (tests/foeMovesets.test.ts). By roster id; one creature so far, the rest to follow tier by
 * tier (this file is split then). Pure data: no Three.js.
 *
 * The ghoul ("Pickman's Model"; the ghouls of "The Dream-Quest of Unknown Kadath"): "a forward slumping, and a vaguely canine cast", "the
 * dog face with its pointed ears ... and drooling lips", "scaly claws", "half-hooved feet"; it gnaws what it finds in graveyards, and the
 * ghouls of the dream "meep" and "glibber". Its jaws snap (the old bite), both arms rake from its right round to its left (the old sweep),
 * it worries its prey with a rake, a backhand and a pounce that ends in the teeth (the old chain of three), it bounds in on all fours (the
 * old lunge's job); from afar it claws a bone or a shard of headstone out of the ground and hurls it, and it rears and glibbers, which
 * takes the mind and not the body.
 */

import { link, own, type OwnTable } from './bossMoveKit';

export const FOE_MOVES = {
  ghoul: {
    ghoul_snap: own('bite', { arc: [0, 0], by: 'jaw' }, 'The jaws come straight and quick, with no swing to warn of them. Guard, or keep a pace further off than it likes.'),
    ghoul_rake: own('sweep', { radius: 0.65, range: [0, 2.3], by: 'hands' }, 'Both arms rake from its right round to its left. Roll into them as they come, not away, and you are through.'),
    ghoul_worry: own('combo', { arc: [60, -45], reach: 1.2, radius: 0.45, lunge: 0.6, power: 0.75, follow: 'ghoul_worry_2', by: 'hands' }, 'It worries its prey: a rake, a backhand, then a pounce with the teeth. Guard the two claws, and roll the pounce.'),
    ghoul_worry_2: link('combo_2', { arc: [-60, 60], reach: 1.2, radius: 0.45, lunge: 0.4, power: 0.75, follow: 'ghoul_worry_3', by: 'hands' }),
    ghoul_worry_3: link('combo_3', { reach: 1.1, radius: 0.5, height: 0.5, lunge: 1.8, power: 1.35, poise: 1.4, by: 'jaw' }, 'The pounce that ends its worrying is the heavy one, a breath late. Roll it, then strike while it gathers itself.'),
    ghoul_bound: own('lunge', { arc: [0, 0], radius: 0.5, height: 0.45, lunge: 3.8, range: [2.3, 5.5], power: 1.15, poise: 1.1, by: 'jaw' }, 'It drops to all fours and bounds, the teeth last. Roll aside as its hands leave the ground, and it lands past you.'),
    ghoul_bone: own('projectile', { windup: 48, range: [4.5, 11], power: 0.4, poise: 0.4, bolts: { speed: 11, radius: 0.26 }, by: 'hands', from: 'palmR' }, 'It claws a bone from the ground and hurls it. You hear it dig: turn, and step off the line of the throw.'),
    ghoul_glibber: own('roar', { windup: 40, active: 24, range: [2.4, 11], sanity: 1, by: 'head', from: 'mouth' }, 'Its meeping and glibbering take the mind, not the body. Put stone between you, or strike it while it cries.'),
  },
} as const satisfies OwnTable;
