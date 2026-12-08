# The Terrible Old Man

Phase 10 on paper (2026-12-07; docs/CREATURE_REVIEWS.md §16): his sheet, not built. A horror of Providence, the thirteenth met
(`src/data/entities/named.ts`, `caster`, standing 24), fought in the bottle room of the Old Captain's House in Kingsport
(`src/data/lairs.ts`); he calls the moon-bog wraith (already modelled). His blows' data `src/data/bossMovesFirst.ts`; their review and
the decisions are §16 and "Decided (2026-12-07, Phase 10)". His recorded lines (§1) are not changed.

## The tale's words

"The Terrible Old Man" (The Tryout, 1921), read on hplovecraft.com and checked by a script against that text. His body: "the tall,
lean, Terrible Old Man"; "his long white hair and beard"; to the robbers "a tottering, almost helpless greybeard, who could not walk
without the aid of his knotted cane, and whose thin, weak hands shook pitifully". At the gate: "the Terrible Old Man leaning quietly on
his knotted cane and smiling hideously". His eyes: "Mr. Czanek had never before noticed the colour of that man's eyes; now he saw that
they were yellow." What he was: "believed to have been a captain of East India clipper ships in his day".

His bottles: "many peculiar bottles, in each a small piece of lead suspended pendulum-wise from a string"; he talks to them, "addressing
them by such names as Jack, Scar-Face, Long Tom, Spanish Joe, Peters, and Mate Ellis, and that whenever he speaks to a bottle the
little lead pendulum within makes certain definite vibrations as if in answer". How he comes: "a soft tread or tapping on the walk
inside the gate". How those who came for him were found: "horribly slashed as with many cutlasses, and horribly mangled as by the
tread of many cruel boot-heels"; heard, "certain especially inhuman cries".

| | the tale says | the sprite says | the model does |
|---|---|---|---|
| his body | "the tall, lean, Terrible Old Man" | "an old white-haired man", short | tall and lean, stooped over his cane; very old, the skin thin and spotted |
| his head | "his long white hair and beard" | white hair, a beard, a brim | long white hair to the shoulders, a long white beard; bareheaded |
| his eyes | "now he saw that they were yellow" | | yellow, a dull old yellow, never blinking |
| his cane | "his knotted cane" | a cane | a knotted, dark cane, as tall as his hip |
| his hands | "thin, weak hands shook pitifully" | | thin, long, spotted; they shake in the first phase |
| his dress | (the tale names none) "a captain of East India clipper ships" | "a beige-grey coat and trousers" | invented: an old sea-captain's long dark coat of another century, worn and salt-stained, brass buttons gone green; beige-grey shirt and breeches under it |
| his bottles | "many peculiar bottles, in each a small piece of lead suspended pendulum-wise from a string" | | the arena's: the table of bottles, each with its lead on a string |

## Sheet

**Size and capsule** (`data/bodies.ts`, unchanged): humanoid at a sprite scale of 1.8: 1.62 m tall, 0.32 m in radius. Stooped, he
stands about 1.75 m, a little over the capsule as the Hound stands over its own (`model.over`); straightened in the second phase about
1.9 m. No reach moves.

**Body plan**: jointed, on the biped kit, with a cane held in the right hand as a part of its own.

**His model must have**:

| name | kind | where | used by |
|---|---|---|---|
| `cane` | part | the knotted cane, in the right hand | `oldman_cutlass` to `_3` (swung), `oldman_shipmates` (struck on the floor), `oldman_fog` (the tapping) |
| `caneTip` | anchor | the cane's foot | the shipmates' strike; the tread's start |
| `handL`, `palmL` | part, anchor | the left hand | the summons (it lifts a bottle), `oldman_pendulums` (it points) |
| `mouth` | anchor | in the beard | his words to the bottles; his recorded lines |
| `eyeL`, `eyeR` | anchors | the yellow eyes | the arrival; the eldritch glow |
| `coat` | cloth | the long coat's skirts | his motion |

## His blows (as decided, §16)

- `summon` (kept, re-staged): he lifts a bottle and names its man; the lead swings; the wraith comes.
- `oldman_tread` (replaces ¶ `oldman_bottle`, at its weight, `quake` narrow): the crew's boot-heels run along the floor at you.
- `oldman_cutlass` to `_3` (kept): the cane swung, and the glint of many blades along its arc.
- `oldman_pendulums` (kept, invented): the leads swing out of the bottles on the table.
- `oldman_fog` (re-staged ¶): no fog; the cane's tapping behind you, and he is there.
- `oldman_shipmates` (re-staged ¶): he strikes the floor with the cane; the crew's boot-heels come down on the marks.

## Invented, fitting (the author's rule of 2026-12-07)

1. **His dress**: the old sea-captain's long coat, the frames' beige-grey under it; bareheaded.
2. **The bottle lifted** to call his man; the leads swung out of the bottles as the pendulums.
3. **The crew** seen only as glints along the cane's arc, their boot-heels unseen.
4. **The tread** running along the floor.
5. **His straightening** at the phase change, the shaking gone from his hands; every pose, gait and timing.

## Tripo

**Recommended: yes.** Text to model, family `hd`, `v3.5-20261108`, textured, a biped rig, our own decimation; the cane separated by
hand into its part. The prompt (to be sent exactly; key `s10-terrible-old-man-a-<date>`):

> The Terrible Old Man from H. P. Lovecraft's tale, a very old retired sea captain of East India clipper ships, full body, standing in a
> symmetric A-pose, arms held away from the body, the right hand holding a knotted wooden walking cane upright. Tall and lean, a little
> stooped, so old that no one can remember when he was young: long white hair to the shoulders, a long white beard, thin spotted skin,
> thin long hands, unsettling dull yellow eyes. Dressed in a worn long dark sea captain's coat of the eighteenth century, salt-stained,
> its brass buttons gone green, over a beige-grey shirt and breeches and old boots. Bareheaded. Grim realistic horror portrait, not
> cartoon, not friendly.

Negative prompt: `cartoon, wizard, robe, pointed hat, hat, cap, pirate, eyepatch, parrot, hook hand, peg leg, smiling, friendly,
Santa, muscular, armor, sword, base, pedestal`
