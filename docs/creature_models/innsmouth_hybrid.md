# The Innsmouth hybrid

Phase 9 on paper (2026-12-07; docs/CREATURE_REVIEWS.md, "Phase 9 on paper: Innsmouth"): its sheet, not built. A standard enemy of
Innsmouth (`src/data/entities/lesser.ts`, `skirmisher`), met in the realm's table, in the Waite House, in Y'ha-nthlei, at its places
and in the tide procession. It is the "Innsmouth look": a townsman of the Marsh blood, still a man, going toward the Deep Ones' kind.
Nothing here changes a number in the game; the moveset below is the one it will be built with (`src/data/foeMovesLesser.ts`, §10).

## The tale's words

"The Shadow over Innsmouth" (1936), checked by a script against the text. The one hybrid the tale draws whole is Joe Sargent, the
bus-driver:

> "He was a thin, stoop-shouldered man not much under six feet tall, dressed in shabby blue civilian clothes and wearing a frayed golf
> cap." "He had a narrow head, bulging, watery-blue eyes that seemed never to wink, a flat nose, a receding forehead and chin, and
> singularly undeveloped ears. His long thick lip and coarse-pored, greyish cheeks seemed almost beardless except for some sparse
> yellow hairs". "His hands were large and heavily veined, and had a very unusual greyish-blue tinge. The fingers were strikingly
> short in proportion to the rest of the structure, and seemed to have a tendency to curl closely into the huge palm."

Of him besides: "the odd, deep creases in the sides of his neck"; "dull, expressionless face"; "as if peeling from some cutaneous
disease"; "a few straggling yellow strands upon a grey scabrous surface"; "peculiarly shambling gait"; "his feet were inordinately
immense". Of the look in general, the ticket agent: "queer narrow heads with flat noses and bulgy, starry eyes that never seem to
shut"; "Rough and scabby, and the sides of the necks are all shriveled or creased up. Get bald, too, very young." Its stages, Zadok:
"children as ud look human at fust, but later turn more'n more like the things"; of old Captain Marsh's kin, "Can't shet his eyes no
more, an' is all aout o' shape. They say he still wears clothes". The narrator: "changes invoking osseous factors as basic as the shape
of the skull", and at the last, "the mirror definitely told me I had acquired the Innsmouth look".

The hunt for the narrator is the hybrids': "lanterns bobbing in the darkness, and horrible croaking voices"; "crouching, shambling
gait"; "doglike sub-humanness of their crouching gait"; "One man moved in a positively simian way, with long arms frequently touching
the ground"; "croaking and jabbering in some hateful guttural patois". At his door: "a firm knock came at my outer door"; "the knocking
was repeated—continuously, and with growing insistence"; "Instantly the outside knocking became a violent battering"; "the besiegers
had brought some ponderous object into play as a battering-ram"; and before it, "the lock of my door was being tried—cautiously,
furtively, tentatively—with a key".

| | the tale says | the sprite says | the model does |
|---|---|---|---|
| its body | "a thin, stoop-shouldered man not much under six feet tall" | "a gaunt, pale-green humanoid" | a thin, stooped man about 1.85 m, the long arms hanging forward |
| its head | "a narrow head, bulging, watery-blue eyes that seemed never to wink, a flat nose, a receding forehead and chin, and singularly undeveloped ears" | "a flat fish-like face" | the tale's face: narrow, the eyes bulging and unwinking, flat-nosed, chinless, the ears small; a long thick lip; no fish's head |
| its neck | "the odd, deep creases in the sides of his neck" | | the deep creases where gills will be; nothing open yet |
| its skin | "coarse-pored, greyish cheeks"; "as if peeling"; "a grey scabrous surface" | pale-green | grey and coarse, scabbed and peeling in patches, near-bald with sparse yellow strands |
| its hands and feet | "large and heavily veined", "greyish-blue", the short fingers curled into "the huge palm"; "inordinately immense" feet | | large blue-grey hands, the fingers curled in; immense feet in broken shoes |
| what it wears | "shabby blue civilian clothes", "a frayed golf cap" | "a long olive coat, trousers and boots" | **the tale's**: a shabby blue suit gone shapeless, a frayed cap, broken shoes. The frames' coat is set aside |
| how it goes | "peculiarly shambling gait"; "crouching, shambling gait"; "long arms frequently touching the ground" | stands upright | a crouching shamble, the knuckles touching down when it runs |
| its stages | "look human at fust, but later turn more'n more like the things" | the eldritch frames: "stooped, grey-blue-skinned" | the base at Sargent's stage; its eldritch skin the far stage (below) |
| its field note | (the game's words) "A man to the waist and something else about the eyes: the Innsmouth look, the wide unblinking stare, the skin gone rough." | | kept: it agrees with the tale |

**Its stages.** Two are built: the base, Sargent's (above); the eldritch skin, the far stage the tale names ("Can't shet his eyes no
more, an' is all aout o' shape"), by a morph of the same body: the skull flattened back, the eyes grown to the Deep One's, the neck's
creases opened to gills, the fingers webbed, the skin gone the kin's greyish-green, the clothes the same. No stage chosen per
creature.

## Sheet

**Size and capsule** (`data/bodies.ts`, unchanged): humanoid at a sprite scale of 2.1: 1.89 m tall, 0.378 m in radius; "not much
under six feet tall" fits.

**Body plan**: jointed, on the biped kit, its clothes skinned to the body as the people's are; the cap rigid on the head. The skeleton
fitted to the generated body by hand.

**Its model must have**:

| name | kind | where | used by |
|---|---|---|---|
| `handL`, `handR` | parts | the large hands | the cuff (right), the seize (both), the knock (right) |
| `palmL`, `palmR` | anchors | the palms | the seize; `palmR` where the lantern leaves |
| `knuckleR` | anchor | the curled fist | the cuff, the knock |
| `shoulderL` | anchor | the left shoulder | the battering |
| `lantern` | prop part | in the left hand | carried; flung by `hybrid_lantern` |
| `mouth`, `jaw` | anchor, part | | the jabbering |
| `head`, `eyeL`, `eyeR` | | | the eldritch morph, the glow |

## Its moveset

It struck the library's sweep, grab and chain (5.5 of power). It will have six blows of its own, kept near that toll.

| attack | built on | its job | what does it | power | the tale |
|---|---|---|---|---|---|
| `hybrid_cuff` | `sweep` | quick blow | the huge hand, the short fingers curled in, swung across | about 0.9 | "seemed to have a tendency to curl closely into the huge palm" |
| `hybrid_seize` | `grab` | heavy blow, no guard holds it | both large hands close on the prey and hold it | 1.4 | the hunt: "lanterns bobbing in the darkness"; the hands, "large and heavily veined" |
| `hybrid_knock`, `_2`, then `hybrid_batter` | `combo`, `combo_2`, `combo_3` | chain of three | two firm knocks of the fist at the prey, then its whole weight thrown in at the shoulder | about 0.7, 0.7, then 1.4 | "a firm knock came at my outer door"; "with growing insistence"; "Instantly the outside knocking became a violent battering" |
| `hybrid_lantern` | `projectile` (a lob) | from afar | the lantern it carries, flung underhand | about 0.4 | "lanterns bobbing in the darkness" (the throw invented) |
| `hybrid_jabber` | `roar` | on the mind, from afar | it croaks and jabbers at the prey | sanity about 0.4 | "croaking and jabbering in some hateful guttural patois" |

- **How it chooses** (`skirmisher`): the cuff, the seize and the knock close; the lantern and the jabber from afar, each in its turn;
  never twice running.
- **Its budget**: about 5.6 where the old set had 5.5, as the cultist's own blows kept the cultist's.
- **Its tells**: the cuff's hand drawn back; the seize's two hands raised; the knocks' fist cocked twice, then the shoulder dropped;
  the lantern swung back; the jabber's jaw working.

## Invented, fitting (the author's rule of 2026-12-07)

1. **The lantern thrown** (the tale gives the lanterns, not a throw), and the lantern carried in its left hand.
2. **The knock and the battering turned on the investigator's body**, not a door.
3. **The far stage's morph** (the tale gives the stage, not its look but "all aout o' shape"): the flattened skull, the open gills, the
   webbed fingers, from its kind's body.
4. **Its broken shoes and the suit's colour gone shapeless**; every pose, gait and timing of its clips.

## Tripo

**Recommended: yes**, from Sargent's words, textured; the skeleton fitted by hand; the far stage made by hand as a morph of that body,
not a second generation, so the two stages share one body. Its skin brought toward the kin's grey only, not their green. The prompt
(key `s9-hybrid-a-<date>`):

> A man of Innsmouth with "the Innsmouth look" from H. P. Lovecraft's "The Shadow over Innsmouth", full body, standing in a symmetric
> A-pose, arms held away from the body, legs apart. A thin, stoop-shouldered man not much under six feet tall, dressed in shabby
> shapeless blue civilian clothes of the 1920s and a frayed golf cap, broken old shoes on inordinately immense feet. A narrow head,
> bulging watery-blue eyes that never wink, a flat nose, a receding forehead and chin, singularly undeveloped small ears, a long thick
> lip; coarse-pored greyish cheeks, almost beardless but for sparse yellow hairs; the skin rough and scabby, peeling in patches; odd
> deep creases in the sides of the neck. Large heavily veined hands with a greyish-blue tinge, the fingers strikingly short and curled
> into the huge palms. Dull expressionless face. Grim realistic horror, not cartoon, not cute.

Negative prompt: `fish head, gills, fins, tail, scales, webbed hands, tentacles, cartoon, cute, toy, smiling, friendly, muscular
bodybuilder, armor, modern clothing, hood, robe, coat, base, pedestal`
