# Edward Hutchinson

Phase 10 on paper (2026-12-07; docs/CREATURE_REVIEWS.md §18): his sheet, not built. A horror of Providence, the fifteenth met
(`src/data/entities/named.ts`, `caster`, standing 26), fought in the ward of Castle Ferenczy (`world/places/hutchinson.ts`); he calls
the reanimated corpse (already modelled). His blows' data `src/data/bossMovesMiddle.ts`; their review and the decisions are §18 and
"Decided (2026-12-07, Phase 10)".

## The tale's words

"The Case of Charles Dexter Ward" (Weird Tales, 1941), read on hplovecraft.com and checked by a script against that text. The tale
gives nothing of his body. In Salem-Village: "Hutchinson had a house well out toward the woods, and it was not altogether liked by
sensitive people because of the sounds heard there at night. He was said to entertain strange visitors, and the lights seen from his
windows were not always of the same colour." At the trials: "fortie Witches and the Blacke Man were wont to meete in the Woodes behind
Mr. Hutchinson's house". In 1928, the master of Castle Ferenczy, with "a career already so long as to antedate all common memory".

His work, in his own letter: "Must digg deeper and have less Hearde"; "I have hadde 3 Talkes with What was therein inhum'd"; "It will
be ripe in a yeare's time to have up y e Legions from Underneath". His end: "a titan explosion in the Transylvanian mountains east of
Rakus, and the utter extirpation with all its inmates of the ill-regarded Castle Ferenczy".

| | the tale says | the sprite says | the model does |
|---|---|---|---|
| his body | nothing; "a career already so long as to antedate all common memory" | hidden | invented: a tall, gaunt man of no age, the face long and pale, a close-cut grey beard, deep-set eyes |
| his dress | nothing | "a long black hooded cloak with the face hidden", a cowl | the frames' long black hooded cloak, the hood up, the face in its shadow; under it the dark, plain clothes of an old-world nobleman of no clear century; a heavy ring |
| his hands | nothing | | long, pale; the light of his blows in them |
| his lights | "the lights seen from his windows were not always of the same colour" | | the light in his hands changes colour from blow to blow |
| his raising | "He whome I call'd up"; "have up y e Legions from Underneath" | | a leaden jar opened, the dead called |

## Sheet

**Size and capsule** (`data/bodies.ts`, unchanged): robed at a sprite scale of 2.2: 1.98 m tall, 0.44 m in radius. He stands about
1.95 m in the hood; the cloak's hem brushes the ground.

**Body plan**: jointed, on the biped kit; the cloak cloth on its own chains (as the priest's robe), the hood a part of the head.

**His model must have**:

| name | kind | where | used by |
|---|---|---|---|
| `handL`, `handR`, `palmL`, `palmR` | parts, anchors | both hands | `hutchinson_bolt`, `_bolt_2`, `hutchinson_fan`, `hutchinson_ray`, `hutchinson_arc`, `hutchinson_castle` (raised), `hutchinson_fangs` (re-staged: the hand at the throat) |
| `hood` | part | the hood | his arrival (it falls into place); the face's shadow |
| `cloak` | cloth | the cloak | his motion; the step out of the dark |
| `mouth` | anchor | | the words over the jar; his recorded lines |
| `eyeL`, `eyeR` | anchors | in the hood's shadow | the eldritch glow, the only light of his face |

## His blows (as decided, §18)

- `hutchinson_bolt`, `_bolt_2` (kept, invented): a light from the right hand, then one of another colour from the left.
- `hutchinson_bat`, `hutchinson_fangs` (re-staged ¶): no bat and no teeth: he steps out of the dark beside you, and his hand strikes at
  the throat. Numbers kept, line rewritten.
- `summon` (kept): a leaden jar opened, the words, the dead man stands.
- `hutchinson_castle` (kept): both hands raised; the castle's fire and stone fall.
- `hutchinson_fan`, `hutchinson_ray`, `hutchinson_arc` (kept, invented): the lights of changing colour.

## Invented, fitting (the author's rule of 2026-12-07)

1. **His whole body and dress**: the frames' hooded cloak; the gaunt ageless face, the beard, the ring, the clothes under the cloak.
2. **Every blow of his hands**, and their light changing colour from blow to blow.
3. **The jar** he opens to call the dead; the step out of the dark.
4. **His motion**: slow and still, the cloak hanging straight; every pose, gait and timing.

## Tripo

**Recommended: yes.** Text to model, family `hd`, `v3.5-20261108`, textured, a biped rig, our own decimation. The prompt (to be sent
exactly; key `s10-edward-hutchinson-a-<date>`):

> Edward Hutchinson, an ancient wizard who has lived for centuries, from H. P. Lovecraft's "The Case of Charles Dexter Ward", full body,
> standing in a symmetric A-pose, arms held away from the body. A tall, gaunt man of no age wrapped in a long black hooded cloak that
> reaches the ground, the hood raised, his long pale face half in the hood's shadow, deep-set eyes, a close-cut grey beard. Under the
> open cloak, the plain dark clothes of an old-world nobleman of no clear century, a heavy ring on one long pale hand. Grim realistic
> horror portrait, not cartoon.

Negative prompt: `cartoon, monk, grim reaper, scythe, skull face, wizard pointed hat, staff, wand, magic glow, vampire fangs, bat,
cape collar, armor, smiling, base, pedestal`
