# Simon Orne

Phase 10 on paper (2026-12-07; docs/CREATURE_REVIEWS.md §17): his sheet, not built. A horror of Providence, the fourteenth met
(`src/data/entities/named.ts`, `caster`, standing 25), fought on his burying ground in Salem (`world/places/orne.ts`, before the tomb
house, among his leaden jars); he calls the reanimated corpse (already modelled). His blows' data `src/data/bossMovesMiddle.ts`; their
review and the decisions are §17 and "Decided (2026-12-07, Phase 10)".

## The tale's words

"The Case of Charles Dexter Ward" (Weird Tales, 1941), read on hplovecraft.com and checked by a script against that text. The tale
gives nothing of his body: he is a name in records and letters. "Simon Orne lived in Salem until 1720, when his failure to grow
visibly old began to excite attention. He thereafter disappeared, though thirty years later his precise counterpart and self-styled son
turned up to claim his property." In Prague at the last, "the evil old man called Josef Nadek, who had dwelt in it alone ever since
anyone could remember"; his end, "the total wrecking of a house by night in the oldest quarter of Prague".

His craft, in his own letter to Curwen: "doe not call up Any that you can not put downe"; "Ask of the Lesser, lest the Greater shall
not wish to Answer". What Ward kept of his: "the Hutchinson cipher and Orne formulae and diagrams". The raising they all practise:
"call up the Shape of any dead Ancestour from the Dust".

| | the tale says | the sprite says | the model does |
|---|---|---|---|
| his body | nothing; "his failure to grow visibly old" | "a pale, white-faced bald man" | invented: a lean man of middle years who does not age, pale, the head shaven |
| his dress | nothing (Salem, about 1720) | "a black coat and black trousers", a brim | invented: the plain black of the early 1700s: a long coat, waistcoat, breeches, dark stockings, plain shoes; a low-brimmed black hat |
| his sword | nothing | | invented: a gentleman's smallsword at the hip, drawn in the fight |
| his jars | (his place's) the leaden jars of "Custodes" and "Materia" | | invented: a leather satchel of small leaden jars at his left side |
| his craft | "Orne formulae and diagrams"; "call up the Shape of any dead Ancestour from the Dust" | | the circle drawn with the sword's point; the dead raised out of strewn salts |

## Sheet

**Size and capsule** (`data/bodies.ts`, unchanged): humanoid at a sprite scale of 2.1: 1.89 m tall, 0.38 m in radius. He stands about
1.85 m with the hat.

**Body plan**: jointed, on the biped kit; the smallsword a part of its own in the right hand, its scabbard on the left hip; the satchel
a rigid part on the left hip.

**His model must have**:

| name | kind | where | used by |
|---|---|---|---|
| `sword`, `swordTip` | part, anchor | the smallsword, right hand | `orne_thrust`, `orne_riposte` to `_3`, `orne_circle` (drawn with the tip) |
| `handL`, `palmL` | part, anchor | the left hand | `orne_salts`, `orne_fan`, `orne_flasks` (both hands), the summons' strewing |
| `satchel` | part | the left hip | every jar he takes from it |
| `mouth` | anchor | | the words over the salts; his recorded lines |
| `eyeL`, `eyeR` | anchors | | the eldritch glow |
| `coat` | cloth | the coat's skirts | his motion |

## His blows (as decided, §17)

All kept as invented, fitting (the tale shows nothing he does with his body), but one re-staged:

- `orne_salts`: two leaden jars thrown from the left hand.
- `orne_thrust`; `orne_riposte` to `_3`: the smallsword.
- `summon`: salts strewn from a jar, words over them, the dead man stands out of them.
- `orne_fan` (re-staged ¶): a handful of salts flung from the palm in a fan; no bolts.
- `orne_vanish`, then the thrust: gone, and back beside you.
- `orne_circle`: a diagram drawn in the air with the sword's point; the circle answers on the ground.
- `orne_flasks`: three flasks thrown high.

## Invented, fitting (the author's rule of 2026-12-07)

Almost all of him:

1. **His whole body and dress**: a lean, ageless man of Salem of middle years in the plain black of the early 1700s, the frames' pale
   face and shaven head, the low brim.
2. **The smallsword** and every blow of it.
3. **The satchel of leaden jars**, the jars thrown, the salts flung, the flasks.
4. **His motion**: a duellist's stance, upright and spare; every pose, gait and timing.

## Tripo

**Recommended: yes.** Text to model, family `hd`, `v3.5-20261108`, textured, a biped rig, our own decimation; the sword and the satchel
separated by hand. The prompt (to be sent exactly; key `s10-simon-orne-a-<date>`):

> Simon Orne, an ageless Salem wizard of the early eighteenth century from H. P. Lovecraft's "The Case of Charles Dexter Ward", full
> body, standing in a symmetric A-pose, arms held away from the body. A lean man of middle years who has not aged in a century, very
> pale white face, cold and composed, the head shaven, under a plain low-brimmed black hat. Dressed in the plain black clothes of New
> England about 1720: a long black coat to the knees, black waistcoat, black breeches, dark stockings, plain black shoes. A slender
> smallsword in its scabbard at the left hip, and a worn leather satchel holding small leaden jars at the left side. Grim realistic
> horror portrait, not cartoon.

Negative prompt: `cartoon, wizard robe, pointed hat, tricorn, pilgrim buckle hat, cape, magic glow, staff, wand, beard, long hair,
smiling, armor, pirate, base, pedestal`
