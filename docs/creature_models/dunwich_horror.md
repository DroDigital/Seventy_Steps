# The Dunwich Horror

**Remodelled 2026-12-24**, asked for by the author ("address the Dunwich Horror model as well"): the body, its bones, its page and all twenty-two clips are
new, and are told in the last section, "The remodel". What stands before it is Phase 11's: the tale's words, the capsule, the blows and their numbers hold;
its budget, its counts of legs and bones, its page, "How it was made", "What it came to", "Proof" and "What I could not judge" are the first body's, kept as history.
What it wears since 2026-12-28 is told at the end, in "The generator's own pictures".

Phase 11 on paper (2026-12-08; docs/CREATURE_REVIEWS.md §28); **built in Phase 11b** (2026-12-12; How it was made, below). A colossal
horror of Dunwich (`src/data/entities/named.ts`, `boss`, standing 32, middle band, `unseen: true`, resistant to shot), fought on the
summit of Sentinel Hill (`src/data/dungeonsWaking.ts`, `hallSetsEarth.ts`); it has no summons, and begins unseen until dusted with
Armitage's Powder of Ibn Ghazi (`src/systems/signatures/dunwichHorror.ts`). Its blows' data live in `src/data/bossMovesMiddle.ts`; their
review and the decisions are §28 and "Decided (2026-12-08, Phase 11)". Nothing of the tale's sneering at the country folk who tell of it
goes into it.

## The tale's words

"The Dunwich Horror" (*Weird Tales*, Apr. 1929), read on terror.us and yankeeclassic.com. What Curtis Whateley sees through the
telescope on Sentinel Hill the moment Armitage's powder reveals it:

> "Bigger'n a barn... all made o' squirmin' ropes... hull thing sort o' shaped like a hen's egg bigger'n anything, with dozens o' legs
> like hogsheads that haff shut up when they step... nothin' solid abaout it - all like jelly, an' made o' sep'rit wrigglin' ropes
> pushed clost together... great bulgin' eyes all over it... ten or twenty maouths or trunks a-stickin' aout all along the sides, big
> as stovepipes, an' all a-tossin' an' openin' an' shuttin'... all grey, with kinder blue or purple rings... an' Gawd in heaven—that
> haff face on top! . . ."

> "Oh, oh, my Gawd, that haff face - that haff face on top of it... that face with the red eyes an' crinkly albino hair, an' no chin,
> like the Whateleys... It was a octopus, centipede, spider kind o' thing, but they was a haff-shaped man's face on top of it, an' it
> looked like Wizard Whateley's, only it was yards an' yards acrost...."

Its tracks, sound, stench and unseen violence across Dunwich: "great raound prints as big as barrel-heads, all sunk daown deep like a
elephant had ben along, only they's a sight more nor four feet could make! I looked at one or two afore I run, an' I see every one was
covered with lines spreadin' aout from one place, like as if big palm-leaf fans—twict or three times as big as any they is—hed of ben
paounded daown into the rud"; "great raound marks bigger raound than a hogshead, an' all sticky with stuff like is on the blowed-up
haouse"; "a kind o' tar-like stuff that smells awful"; "a great swath wider'n a barn is matted daown, an' all the stun walls tumbled
every whichway wherever it goes"; "a thirty-foot swath of crushed shrubbery saplings led steeply upward"; "Haff on 'em's clean gone,
an' nigh haff o' them that's left is sucked most dry o' blood, with sores on 'em"; "a sort of muffled swishing or lapping sound"; "a
kind o' mushy saound, like a elephant puffin' an' treadin'"; "suthin' heavy hed struck the haouse—not lightnin' nor nothin', but
suthin' heavy agin the front, that kep' a-launchin' itself agin an' agin"; "It had caved in like an egg-shell"; "something as big as
a house that one could not see"; "It's a-goin' up—slow-like—creepin'—up ter the top this minute".

Its voice and its destruction on Sentinel Hill: "deep, cracked, raucous vocal sounds ... loud as the rumblings and the thunder above
which they echoed"; `"'Eh-y-ya-ya-yahaah - e'yayayaaaa... ngh'aaaaa... ngh'aaa... h'yuh... h'yuh... HELP! HELP! ...ff - ff - ff -
FATHER! FATHER! YOG-SOTHOTH!...'"`; "A single lightning-bolt shot from the purple zenith to the altar-stone, and a great tidal wave of
viewless force and indescribable stench swept down from the hill to all the countryside"; "It has been split up into what it was
originally made of, and can never exist again. It was an impossibility in a normal world. Only the least fraction was really matter in
any sense we know"; "It was his twin brother, but it looked more like the father than he did."

| | the tale says | the sprite says | the model does |
|---|---|---|---|
| its body | "shaped like a hen's egg bigger'n anything"; "nothin' solid abaout it - all like jelly, an' made o' sep'rit wrigglin' ropes pushed clost together"; "all grey, with kinder blue or purple rings" | "a vast, ridged purple-black bulk of ropy trunks with rows of round mouths, a crest of pale spikes on top and stubby legs along the bottom edge" (`assembly: { body: 'lathe', palette: 'rubber', scale: 9 }`) | a grey hen's egg 6.65 m from its base to its crown (9.0 m from the ground), 5.9 m across, of wriggling ropes pushed close together, girdled with blue and purple bands, its ropes writhing in two waves a quarter apart in every clip; **no purple-black bulk and no crest of spikes** (tale outweighs sprite) |
| its top | "a haff-shaped man's face on top of it, an' it looked like Wizard Whateley's, only it was yards an' yards acrost"; "red eyes an' crinkly albino hair, an' no chin, like the Whateleys" | "a crest of pale spikes on top" (no face) | **a half-formed chinless face on the egg's upper front**, yards across (its red eyes a metre apart), reddish, the eyes faintly aglow, a round mouth where its chin should be, wisps of crinkly albino hair over its brow; its sides grown over by the ropes |
| its legs | "dozens o' legs like hogsheads that haff shut up when they step"; prints "covered with lines spreadin' aout from one place, like as if big palm-leaf fans" | "stubby legs along the bottom edge" | **two dozen** barrel-thick legs (sixteen under the rim, eight under the middle), each of four bones, bent outward as a spider's, each with a round fan sole that half shuts and draws its foot up as it lifts and treads out wide, never all at once |
| its flanks | "ten or twenty maouths or trunks a-stickin' aout all along the sides, big as stovepipes, an' all a-tossin' an' openin' an' shuttin'" | `tentacles: 10` | **twelve** stovepipe trunks (six along each flank in two staggered rows, 0.58 m thick at the root), each of seven bones, grey between blue and purple rings, ending in a round sucking mouth that opens and shuts in its own time; tossing in every clip |
| its eyes | "great bulgin' eyes all over it" | `eyes: 12` | the dozens of bulging eyes Tripo studded over the egg in rows round it, apart from the face's two red ones |
| its unseen state | invisible until dusted with the Powder of Ibn Ghazi (`signatures/dunwichHorror.ts`) | `unseen: true` | nothing drawn while unseen; its prints, its matted swath and its sounds are left all the same (the raised rule: `traceless.ts`, `trample.ts`); dusted, it shows whole and goes again through the dither (`unseenFade.ts`), never a pop; seen whole as it dies, and split up into its ropes |
| its blood and epitaph | "a kind o' tar-like stuff that smells awful"; "Only the least fraction was really matter"; face "looked like Wizard Whateley's" | `gore.ts`: `P('yellow')`; `epitaphs.ts`: "It had its father's face. The hills keep that face now." | **tar** (`gore.ts`, a new kind: black-brown, was Wilbur's yellow); the epitaph kept (the half face is old Whateley's: "it looked more like the father than he did"); its tread heard while unseen (the raised rule: it was muted) |

## Sheet

**Size and capsule** (`data/bodies.ts`, unchanged): colossus at scale 9: **9.0 m tall, 2.7 m in radius**. The egg stands from 2.35 m to
its crown at 9.0 m, 5.9 m across at its widest (4 to 5 m up); its legs stand out round it to 2.7 m from its middle, on the ground; its
trunks reach out from its flanks some 2.5 m further, and in a lash or the suck they are drawn out as jelly (up to 2.3 times their
length) to where the game strikes.

**The stoop**: as a colossus (`systems/hurt.ts`), its `stoop` loop pours the jelly forward over its front: its upper two thirds bent
96° forward (20° at the belly, 30° at the waist, 34° at the chest, 12° at the crown), the egg sunk 0.55 m and brought 0.9 m forward,
the half face held level and gaping, the trunks hung low; its foremost leg drawn back 0.6 m under it and the two beside it stepped
1.4 m out from under the face. Its mouth hangs at 3.4 m: low before it, **not within a blade's reach** (What I could not judge).

**Budget**: horror (named tier; the author's rule) — **14,000 / 6,800 / 3,000 triangles**, **one 1024 px page**, at most **256 bones**
(raised from 128 for every horror and colossus, 2026-12-12: docs/CREATURE_MODELS.md, docs/DECISIONS.md).

**Body plan**: `colossus` + `soft`, a Tripo body on **189 bones of our own** (Tripo rigs only bipeds, so the body is brought unrigged
with `tripo_body.py --ahead`): the egg's core of five (`hips`, `belly`, `waist`, `chest`, `crown`), the half face of three (`face`,
`brow`, `jaw`), **two dozen legs of four** (`thigh<i>`, `shin<i>`, `foot<i>`, `sole<i>`) and **twelve trunks of seven** (six and the
maw), and the root. 38 parts (the egg, the face, each leg `legL0`.., each trunk `trunkL0`..).

**Its model has**:

| name | kind | where | used by |
|---|---|---|---|
| the egg | soft body (seven morphs: `quiver`, `quiver2`, `slump`, `gather`, `spread`, `gape`, `split`) | the grey egg of packed ropes | `dunwich_crash`, `dunwich_rush`, `dunwich_foetor`, `dunwich_furrow`, `stoop`, death |
| `legL0`..`legL11`, `legR0`..`legR11`; `sole0`..`sole23` | parts (four-bone chains), anchors | the two dozen legs and their fan soles | `dunwich_tread`, `dunwich_tread_2`, `dunwich_furrow`, `dunwich_crash`, the creep |
| `trunkL0`..`trunkL5`, `trunkR0`..`trunkR5`; `mawL0`.. `mawR5` | parts (seven-bone chains), anchors | the twelve trunks along both flanks and their round mouths | `dunwich_ropes`, `dunwich_rush`, `dunwich_suck`, `dunwich_foetor`, `dunwich_cry`, every clip's tossing |
| `face`; `mouth`, `eyeL`, `eyeR` | part, anchors | the half face on top, its round mouth and its red eyes | `dunwich_cry` (`"Father! Father! Yog-Sothoth!"`), `stoop`, death |
| `front`, `crown` | anchors | the egg's front at 4.4 m, its crown | `dunwich_crash` |

## Its blows (as in `src/data`, and as decided, §28; as changed in the build, ¶)

All blows come from `src/data/bossMovesMiddle.ts` (middle band; phase 1: `dunwich_ropes` 2, `dunwich_tread` 2, `dunwich_crash` 1,
`dunwich_furrow` 1; phase 2 below 55%: `dunwich_tread` 2, `dunwich_crash` 2, `dunwich_cry` 1, `dunwich_rush` 1, `dunwich_furrow` 1,
`dunwich_foetor` 1, `dunwich_suck` 1; phase 3 below 12%: `dunwich_tread` 1, `dunwich_ropes` 1, `dunwich_cry` 2, `dunwich_furrow`
1, hook `camera_warp`). Each is read again against the tale: five are kept as they stand, two re-staged, and **two replaced** (marked
`¶` for the author to overturn; their weights in the phases are the blows' they replace):

- `dunwich_ropes` (`tentacle_burst`, windup 28, active 12, arc [120, -90], reach 2.4 [scaled by size], radius 0.7, power 1.2; *"Ropy
  tentacles sweep from one side, far round. Go to the side they came from."*): **re-staged ¶.** The trunks along its flanks ("ten or
  twenty maouths or trunks... all a-tossin'") lash out one after another round it, from far behind its right to its left, each drawn
  out and swung through the arc as it passes, its mouth wide. `by: 'trunks'`.
- `dunwich_tread` → `dunwich_tread_2` (`slam` → `slam`, windup 34/24, active 5/5, recovery 14/band, reach 1.4/1.8, radius 1/0.8, power
  0.6/1.2; *"It treads twice where you stand, prints as big as barrels. Roll the first, then the second."*): **kept.** Its three
  foremost legs hoisted, half shut, and trodden down wide ("great raound prints as big as barrel-heads, all sunk daown deep"); then the
  egg lurches forward and its foremost leg treads again further out. `by: 'legs'`.
- `dunwich_crash` (`charge`, windup 36, active 18, lunge 7, radius 1, power 1.5; *"It crashes through the trees at you. Step aside at
  the last."*): **kept.** Crouched and gathered, the whole egg springs, every leg drawn up under it, and comes down on them all at once
  ("suthin' heavy agin the front, that kep' a-launchin' itself agin an' agin"). `by: 'body'`.
- `dunwich_furrow` (`quake`, windup 32, active 1, wave speed 7, width 1, reach 13, power 1.1; *"The ground ploughs up in a ring from it.
  Roll through it as it reaches you."*): **kept.** It rears, every leg hoisted, and comes down on all two dozen together ("a great swath
  wider'n a barn is matted daown, an' all the stun walls tumbled every whichway"). `by: 'legs'`.
- `dunwich_cry` (`roar`, windup 26, active 14, range [0, 14], sanity 1; *'"Father! Father! Yog-Sothoth!": the cry takes the mind.
  Steady yourself.'*): **kept.** The half face reared to the sky and its round mouth gaping, every trunk flung up ("deep, cracked,
  raucous vocal sounds"). `by: 'face'`, `from: 'mouth'`.
- `dunwich_rush` (`wind_push`, windup 30, active 8, arc [40, -40], push 4, power 0.4; *"A rush of air from something unseen shoves you
  back. Guard it."*): **re-staged ¶.** It was staged from "a great tidal wave of viewless force", which is the wave of its unmaking, not
  a blow of its own; now its bulk heaves at the investigator, every maw turned forward and blowing, the foremost two drawn out after
  them as the gust sweeps across ("a sort of muffled swishing or lapping sound"). `by: 'trunks'`.
- `dunwich_thunder` → **`dunwich_foetor` ¶** (the kit's `toxic_cloud`, windup 40, `cloud: { count: 3, radius: 2.4, drift: 0.6, look:
  'miasma' }`, at the thunder's weight, second phase: three banks over the ground of the kit's two, rolling slower, so it is no library
  blow renamed; *"An indescribable, choking stench rolls off the hill from it. Keep out of the banks until they thin."*). In the tale
  the lightning is not the Horror's: the single bolt from the purple zenith fell as Armitage's incantation unmade it, as the Haunter's
  storm stood against it (Phase 10, §15). What it sends over the hill is its stench ("a kind o' tar-like stuff that smells awful";
  "indescribable stench"). Staged from the maws: the egg gathers and heaves, every maw shut tight and then flung wide. `by: 'trunks'`,
  `from: 'mawL0'`.
- `dunwich_tendrils` → **`dunwich_suck` ¶** (the kit's `grab`, at the tendrils' power 0.7 and weight, its mouth drawing you in as it
  fastens: `pull: { speed: 2.5, range: 4 }` over its six active frames, so it is no library blow renamed; *"A round mouth on its flank fastens
  on you to suck. No guard holds it: roll clear."*). The tendrils were invented (nothing of it rises from the ground in the tale; its
  trunks stick out along its sides); what the tale gives its mouths to do is suck ("nigh haff o' them that's left is sucked most dry o'
  blood, with sores on 'em"). Its two foremost trunks are drawn out low after the investigator, their round mouths fastening on.
  `by: 'trunks'`.

## Invented, fitting (the author's rule of 2026-12-07)

Curtis Whateley's telescope gives nearly every part of it, and the tale gives its prints, sounds, stench, house-crushing charges and
cries; what is left to invent is their layout and timing:

1. **The counts**: two dozen legs ("dozens o' legs"), twelve trunks ("ten or twenty maouths or trunks"); the eyes are Tripo's.
2. **The half face's bounds**: a reddish face grown into the egg's upper front, its sides lost in the ropes, looking a little down so it
   reads from the ground when revealed and in the `stoop`.
3. **Its motion**: the legs' creep in travelling waves, the trunks' tossing and the maws' working in times of their own, the stoop, the
   flinches, the stagger, and how it comes apart at its death.

## Tripo

Text to model, family `hd`, `v3.5-20261108`, textured, **unrigged** (our own skeleton, the body brought with `tripo_body.py --ahead`),
our own decimation to 14,000 / 6,800 / 3,000 triangles on a 1024 px page. The prompt, sent exactly:

> A colossal invisible monster from H. P. Lovecraft's "The Dunwich Horror", full body, seen from the side, symmetric. Shaped like a
> giant hen's egg bigger than a barn, with nothing solid about it: all like translucent grey jelly, made of separate wriggling ropes
> pushed close together, banded with faint blue and purple rings, with great bulging eyes all over it. Dozens of thick legs like
> hogsheads along its underside that half shut up when they step. Ten or twenty round mouths or trunks as big as stovepipes sticking
> out all along its sides. On top of it, half a man's face yards across, aged, completely chinless, with red eyes and crinkly
> albino hair, the other half unfinished and melting into the grey ropes. Grim realistic cosmic horror, terrifying, not cartoon.

Negative prompt: `cartoon, cute, toy, solid stone, statue, purple-black, spikes, crest, horns, wings, full human body,
neck, shoulders, bright neon, base, pedestal`

Three generations of the five allowed (the author asked for two more after the first, 2026-12-12):

- `s11-dunwich_horror-a-2026-12-12` (task `01a26c4b-351c-7a74-a0e8-5677bd5bb0ff`): a grey egg of tangled ropes girdled with blue and
  purple bands, studded all over with bulging eyes in rows, a reddish, chinless, red-eyed half face on its upper slope half grown over
  by the ropes, a few short clawed stubs under it. **Kept.**
- `s11-dunwich_horror-b-2026-12-12` (task `01a26c50-b1a0-7d70-8404-bf4fb326ccf9`): the same egg and eyes, but its face a small beaked,
  bird-like one with a sprig of spines over it (a crest the sheet forbids), and no bands. Set aside.
- `s11-dunwich_horror-c-2026-12-12` (task `01a26c52-4d46-77fb-adcc-f3730708749b`): the egg and its bands, but its face an owl's, two
  round staring eyes over a beak: comic, not frightening. Set aside.

None made legs to the tale's ("dozens") or trunks of a stovepipe's length; both are made in code (below).

## How it was made (Phase 11b, 2026-12-12)

**The tale, read again** for this build (2026-12-12): every quotation above is borne out. It gives no number for its legs ("dozens")
or its trunks ("ten or twenty"), no length for either, and nothing of how it moves but what is heard and left ("creepin'", "a kind o'
mushy saound, like a elephant puffin' an' treadin'", "a sort of muffled swishing or lapping sound", the prints and the swath).

**Changes by hand** (`tools/creatures/creatures/dunwich_horror*.py`):

1. **The egg** (`_body`): Tripo's body turned so its kept face looks ahead (it made the face twice, one either side, as the prompt
   asked it "symmetric"; the one behind is painted over as ropes), made again on voxels so its fused ropes have no handles, its clawed
   stubs cut away level under it and the cut domed over, and grown so it stands from 2.35 m to its crown at 9.0 m (the capsule's).
2. **The skeleton**, ours: the egg's core of five bones from its base to its crown, the half face of three on the chest (the face, its
   brow, its jaw under the round mouth), each point of the egg weighted to the core bones of its height and the face's to the face.
3. **Two dozen legs** (`_limbs`), made in code: sixteen under the egg's rim and eight under its middle, each of four bones (thigh,
   shin, foot, sole), barrels swelling between their joints and girdled at them, bent outward at the knee as a spider's. Each sole is a
   round fan pad. **As a leg lifts it half shuts** (`shut<i>`): its fan drawn in to half its breadth and its foot drawn up into its
   shin, each by the bone's own swell (a scale track: the raised rule); it treads out wide. A leg may draw out as a telescope by up to
   1.3 m to reach where it treads (`REACH`).
4. **Twelve trunks**, made in code: six along each flank in two staggered rows, each of six bones and the maw, 0.58 m thick at the
   root and 0.42 before the mouth, grey between blue and purple rings. **Each mouth is round**, a lip on the maw bone and a throat
   inside it, opened and shut by the maw's swell. A trunk may be drawn out as jelly to 2.3 times its length (`reach<j>`, every bone
   alike) where a maw must reach far; it is kept off the egg and the legs by the solver (`clear_trunks`: turned at its root, as little
   as will do, wherever a clip would lay it through them).
5. **What never rests** (`_life`): in every clip, the idle too, each trunk writhes in a wave of its own down its length and tosses at
   its root, each maw opens and shuts in a time of its own, and the egg's ropes writhe (two morphs a quarter wave apart, so the squirm
   travels along them, the first also run on by the shader's own quiver). A clip that does not loop has all this eased in and out, so
   it opens and closes on the carried pose.
6. **The creep** (`_life.gait`): the legs in travelling waves from front to back, each in the wave by where its foot stands (the
   inner ring among the outer by its place, between them: turned half a step, 11.25°), the left side half a wave from the right, each
   planted foot still on the ground (`plant`), each leg half shut as it lifts.
7. **The soft body** (`_morphs`): the ropes' writhe (`quiver`, `quiver2`), the jelly slumped forward (`slump`), drawn in and up
   (`gather`), spread out low (`spread`), the round mouth under the face opened (`gape`), and its death's parting into ropes (`split`).
8. **The page** (`_paint`): Tripo's colours held to a cold grey but for its bands' blues and purples and the face's flesh, faint
   blue and purple bands laid over the ropes; the limbs grey ringed with blue and purple; each sole's underside tar-dark with fourteen
   lines spreading from its middle, its rim tarred; each mouth's lip a livid grey-mauve, its throat black; the face's two eyes laid
   again red and faintly aglow, wisps of crinkly albino hair over its brow; the ropes' crevices shaded. Then (2026-12-13) all of it
   toned as the tale's jelly: kept at 0.7, leaning warm so the moon's blue leaves it grey, its creases a deep violet-grey, a wet glint
   on each rope's crest that faces the sky.
9. **The mesh**: our own decimation over the egg and the limbs together, more texels to the half face (`DENSITY`: the face 1.45, its
   brow and jaw 1.35; 1.8 put a triangle past double the median).

## Clips

`idle` (480 frames: standing, the egg heaving slowly, the ropes writhing over it, every trunk tossing and every maw working, each in
a time of its own), `walk` (60: the creep, two metres a cycle, each leg on the ground three quarters of it, the waves running from front
to back), `run` (40: the same quickened, 2.5 m, the egg rocking more over the legs, the trunks tossing harder), `turn` (60: 0.35
radians a cycle, the legs stepping round in the same waves), four hurts (30 each: the jelly gives away from the blow and quivers, the
trunks flinch in and the maws snap shut, and it settles back), `stagger` (34: rocked back and sagging forward, quivering, the trunks
flailing; the game lays its stoop over it), `stoop` (120, a loop: the jelly poured forward over its front, sunk on its legs, the half
face hanging low before it and gaping, heaving a little), `death` (80, below), `speak` (60, a loop the game lays over what plays while
it cries: the chinless mouth working, the brow knotting, the face lifted a little with each word, a shudder through the jelly at each;
its trunks tossing and its maws working harder than at rest; no leg), `phase` (120, laid over what plays as its fight's phase changes:
the jelly gathers, then heaves up nearly a metre on its legs and rocks back, swelling, every trunk flung high and drawn out a third
again with its maw wide, the face gaping; it shudders side to side, the trunks thrashing, and settles; its soles stay where they
stand), and its blows. `guardBreak` and `parried` play `stagger` (`BORROWS`). Every clip, the idle and the two acts too, keeps the
trunks tossing and the maws working (2026-12-13: the acts were made with none of their own, and laid over a clip that does; now each
has its own, which laid over another adds its agitation to it); every clip that does not loop opens and closes on the carried pose.

**Its death** ("It has been split up into what it was originally made of"): struck, it rears and gapes (12); its legs give and splay
outward, each in its own time (16 to 58), the egg sinking onto them and coming apart, its ropes parting from each other and sinking
(the `split` morph, to 58), the trunks flung up (14) and then falling slack to the ground about it (50 to 80), the half face sagging
open. The game draws it whole as it dies (`unseenFade.ts`), whether it was dusted or not.

## Its blows (as built)

The game's volumes are as `tools/creatures/build/game.json` scales them to its size (reaches and radii 4.74 times the library's,
its carry 2.18 times).

| move | frames | what it does | the game's volume | what strikes (`STRIKES`) | the worst frame (check.py) |
|---|---|---|---|---|---|
| `dunwich_ropes` ¶ | 94 | the egg wound to its right, then the trunks along its flanks lash out one after another round it from far behind its right to its left, each drawn out as jelly and swung through the arc, its mouth wide | reach 11.4 m, radius 3.3 m, at 1.3 m, arc 120..-90, 40 to 52 | the twelve maws | 56 cm inside the sphere |
| `dunwich_tread` | 57 | its three foremost legs hoisted, half shut, and trodden down wide before it, the egg rocked back over its hind legs and thrown forward onto them | reach 6.6 m, radius 4.7 m, 38 to 43 | the foremost soles | 126 cm inside |
| `dunwich_tread_2` | 71 | (its chain) the egg lurched forward over its foremost leg, thrown far out ahead, drawn out as a telescope, and trodden down | reach 8.5 m, radius 3.8 m, 24 to 29 | the foremost soles | 33 cm inside |
| `dunwich_crash` | 114 | crouched and gathered, it springs as the game carries it 15.2 m, every leg drawn up and half shut under it, and comes down on them all at once, the jelly squashing out | reach 5.7 m, radius 4.7 m, 50 to 68 | `front` | 8 cm inside |
| `dunwich_furrow` | 81 | it rears, every leg hoisted and half shut, and comes down on all of them together: the ring ploughs out from it | the wave, frame 32, 15.2 m a second, out to 28.3 m | | none (a wave) |
| `dunwich_cry` | 80 | the half face reared to the sky and its round mouth gaping, every trunk flung up and every maw wide | the mind's roar, 26 to 40, range 66 m | (`mouth`) | none |
| `dunwich_rush` ¶ | 78 | its bulk heaved at the investigator, every maw turned forward and blowing, the foremost two drawn out after them | reach 11.8 m, radius 5.7 m, arc 40..-40, 30 to 38, push | the twelve maws, `front` | 89 cm inside |
| `dunwich_foetor` ¶ | 94 | the egg gathers and heaves, the trunks turned forward and down, every maw shut tight and then flung wide, breathing the banks out | three grey banks, frame 40 | (`mawL0`) | none (a cloud) |
| `dunwich_suck` ¶ | 90 | its foremost two trunks drawn out low after the investigator, their round mouths fastening on, drawing in | reach 4.7 m, radius 2.4 m, arc 30..-30, 38 to 44, unblockable, the pull | the twelve maws | 102 cm inside |

**Blow changes** (the author may overturn any):

1. **(blow change ¶)** `dunwich_thunder` replaced by `dunwich_foetor`, the kit's `toxic_cloud` at the thunder's weight and in its
   place in the second phase (the brief; Its blows above). Its tip, *"An indescribable, choking stench rolls off the hill from it. Keep
   out of the banks until they thin."*, in German, Spanish and French with it (`src/data/lang/story/{de,es,fr}/blows.ts`).
2. **(blow change ¶)** `dunwich_tendrils` replaced by `dunwich_suck`, the kit's `grab` at the tendrils' power and weight; its tip
   and its translations with it.
3. **(numbers, by a gate)** the one gate that moved a number is "no library blow renamed" (tests/bossMovesets.test.ts): the foetor's
   banks are three of 2.4 m drifting at 0.6 (the kit's two of 2.9 at 1.1: the same ground under them, rolling slower off it), and the
   suck draws its prey in as it fastens (`pull`: 2.5 m a second within 4 m, over its six active frames: about a quarter of a metre).
   No other number of any blow changed.
4. **(blow change ¶)** `dunwich_ropes` and `dunwich_rush` re-staged (Its blows above); their numbers and names kept.
5. **(blow change)** every blow now names what strikes and where from (`by`, `from` in `data/bossMovesMiddle.ts`): the trunks for the
   ropes, the rush, the foetor (from `mawL0`) and the suck; the legs for the treads and the furrow; the body for the crash; the face
   for the cry (from `mouth`). What the game wounds is unchanged.
6. **(gore, not data)** its blood is tar (`gore.ts`: a new kind, "a kind o' tar-like stuff that smells awful"), not Wilbur's yellow.

## Invented in the build (to the list above; the author's rule of 2026-12-07)

4. **How long its legs and trunks are and how thick**: a leg of four bones, a barrel between girdled joints, bent outward at the knee as
   a spider's, its sole a round fan of fourteen lines; a trunk of six bones and the maw, 0.58 m thick at the root and 0.42 before the
   mouth. The tale gives "hogsheads" and "stovepipes", no lengths.
5. **How a leg half shuts**: its fan drawn in to half its breadth and its foot drawn up into its shin as it lifts; and that a leg draws
   out as a telescope (up to 1.3 m) and a trunk as jelly (up to 2.3 times its length), so the crash's carry, the far tread and the
   maws' reach are made without a foot sliding (a jelly's limbs need not keep one length; the tale's legs "haff shut up").
6. **Where its legs stand**: sixteen under the egg's rim, eight under its middle between them; **where its trunks root**: six along each
   flank in two staggered rows.
7. **The stoop's shape**: the jelly poured forward over its front, the foremost leg drawn under it and its neighbours stepped out.
8. **Its death's order**: rearing, the legs splaying each in its own time, the egg sinking and parting into its ropes, the trunks flung
   up and falling slack.
9. **Its cry's face and its phase act**: the half face reared and gaping; the jelly heaving up with every trunk flung up.
10. **Its prints' look and the swath's width** (the tale's "barrel-heads", "wider'n a barn"): 0.37 m fans, tar-lined, sunk deep; the
    sounds' timing.

## What it came to

- **Triangles**: 14,000 / 6,800 / 3,000 (the horror budget, to the triangle); **one 1024 px page** at about 31 texels a metre, 36% of
  it used, the half face's density 1.45 (its brow and jaw 1.35); no triangle past double the median.
- **Bones**: 189 of 256 (raised from 128 for it, and for every horror and colossus); 38 parts of 64; seven morphs of sixteen.
- **Clips**: 22, of 1,933 frames (the 20 of the build before the acts, 1,753, and `speak` 60 and `phase` 120).
- **The file**: `public/creatures/models/dunwich_horror.s7m`, about 3.9 MB.
- **Its tone** (2026-12-13): its page toned as the tale's grey jelly (a median grey of 0.33 leaning warm, was 0.47 leaning blue; violet-grey
  creases; a wet glint on the ropes' crests), and its model takes 0.3 of the realm's colour a grey body takes (`data/creatureFx.ts`
  `MODEL_TONE_SHARE`): by moon the night's blue had filled its grey.
- **Hurt shapes** (`hurt_bake.mjs`): 188 capsules over 16 clips (148 of them ending on a joint, so a limb drawn out is struck whole: 2026-12-13), 18,333
  keys, 182,886 bytes; the nearest part 0.08 m from where its
  capsule lets the investigator stand.
- **What the raised rules cost** (measured in Node): posing 128 bones 38 µs a frame, 256 bones 76 µs, 256 that swell and sixteen
  morphs 84 µs.

## Proof

Photographed in the game (`tools/creature_shots.mjs`, 2026-12-13, again after its three fixes, from a scratch copy that holds the body revealed every frame, as
the dust would, and takes it at `--gap 16 --dist 30 --h 6 --aim 5` from (−8, −6), the strips at 17 m with a wider crop), in the turns
the model on the left and its old sprite on the right:

![four sides and two quarters by moon](dunwich_horror_turn_moon.png)
![the same by the investigator's lantern](dunwich_horror_turn_lantern.png)
![each blow on a frame it strikes, from its front, with --volumes: its baked parts (green) and the game's hit sphere and marks: crash 59, cry 33, foetor 49, furrow 43, ropes 46, rush 34, suck 41, the second tread 27, the tread 41](dunwich_horror_strike.png)
![motion strips from its quarter: the creep (0 to 53); the ropes (0, 20, 34, 40, 44, 48, 52, 80); the crash (0, 30, 44, 50, 56, 62, 80, 110); its death (0, 12, 20, 34, 46, 58, 70, 79); phase (0, 14, 30, 44, 60, 74, 90, 119)](dunwich_horror_motion.png)
![its traces in the open world at night: unseen, its fans and its swath alone; dusted, the shape coming by the dither; seen whole; going](dunwich_horror_traces.png)

**Look pass** (2026-12-13, after its fixes): by moon it reads as a great dark slate-grey egg as big as a barn, wet, its
ropes catching glints where they face the sky, ringed in dark round maws, its half face with two red eyes high at its crown, a dozen
ropy trunks hanging from its flanks with red-purple mouths, and two dozen legs packed beneath it like hogsheads. Nothing of it is
purple-black or crested, and nothing of it is cute: it is plain, bulky and wrong in its proportion, more an animal than a demon. Its
grey takes a little of the night's blue now, as the pillars and the ground do, where before the night filled it and it read a pale,
strong blue; its rings' blue and purple are its only colour. By the lantern it is nearly the same at this distance, the lantern
reaching only its lower legs. In the creep its legs step in a wave from front to back and the trunks toss; in the ropes the trunks on
its side sweep out and down in a long sheaf to the ground before it; in the crash the egg pours forward and drops; in its death it
sinks onto its splayed legs, the trunks spreading out over the ground about it; in `phase` the egg heaves up and every trunk is flung
high about the face and drawn out, a crown of ropes that reads at thirty metres, then it shudders and settles; `speak` alone works the
face and tosses the trunks. In the traces, unseen it is a lane of crushed ground with its fans faint in the dark; dusted it comes as a
dithered shadow, seen it stands whole against Arkham's roofs, and going it breaks to the dither and is gone. The arena's pillars stand
in most of the turn's views, as for Father Dagon. No part goes visibly through another in any strip, its death's sinking included at
this distance.


## What I could not judge

- **The stoop does not bring the face within a blade's reach** (the brief asked it): its mouth hangs at 3.4 m, 3.5 m before its
  middle. Every deeper stoop tried put its legs through each other, the egg through its own face's crease or the face through its
  foremost legs past the 2.5 cm gate (sunk a metre with the inner legs drawn up; 25° at the belly; the face tipped down); the gate
  won. Struck in the stoop, it is struck at its legs and its lower egg.
- **Two dozen legs and twelve trunks** for "dozens" and "ten or twenty": inside 256 bones with room; whether they read so at the
  game's distance is the author's to judge.
- **Its death's touches** (the self-hit pass is advisory there): as the egg sinks onto its splayed legs (frames 60 to 80) six pairs pass
  up to 7.9 cm into each other (the body and legs L0, L1, L2 and R0; legs R1 and R2; L2 and L5), for 7 to 32 frames.
- **The turn's brief touches**: legs L4, L6 and L8 meet 4.1 to 4.4 cm on two frames each as it turns on the spot (brief, under 5).
- **Its traces** were photographed in the open world by the first night's start, Arkham's houses behind, not on Sentinel Hill, and
  only as stills; at night its fans show faintly even with the ground lit a little.
- **Motion in play**: frame strips and stills only, no played fight and no video.

## The remodel (2026-12-24)

### Why the first was crude

Its egg was one Tripo piece, but its two dozen legs and twelve trunks were tubes modelled in code, all of one size and set round it like the spokes of a
wheel, its page was painted over in code to one slate grey, and its half face was a small patch lost on the egg. Every part of this one is a piece
Tripo made, wearing the texture Tripo gave it; no two legs, trunks or ropes are of one size or carried alike.

### The tale, read again

*"Bigger'n a barn ... all made o' squirmin' ropes ... hull thing sort o' shaped like a hen's egg bigger'n anything, with dozens o' legs like hogsheads that
haff shut up when they step ... nothin' solid abaout it—all like jelly, an' made o' sep'rit wrigglin' ropes pushed clost together ... great bulgin' eyes all
over it ... ten or twenty maouths or trunks a-stickin' aout all along the sides, big as stovepipes, an' all a-tossin' an' openin' an' shuttin' ... all grey,
with kinder blue or purple rings ... an' Gawd in Heaven—that haff face on top!"*; and the face: *"red eyes an' crinkly albino hair, an' no chin, like the
Whateleys ... a octopus, centipede, spider kind o' thing, but they was a haff-shaped man's face on top of it, an' it looked like Wizard Whateley's, only it
was yards an' yards acrost"*.

### Reference synthesis

Pictures of the Horror by twenty artists on DeviantArt were studied (499 found, 223 looked through; kept in the scratchpad, never committed), each a picture that
clearly shows it: Loneanimator, nathanrosario (two), kingsofevilart, mateuzzzs, cezacherl, linkgamecube23, thunderalchemist18, serenoarts, andreask87,
dawn-of-cthulhu, solarstoneenterprise, mediocre-grimm, my-god-issa-girl, artofsidhenderson, valleytroll, disezno, gomro (two), eitherangel and killer2466687.
The design keeps what the clearest of them share:

- **The half face is large, and it is a man's.** It crowns the thing, lopsided, with white hair blown back from it (Loneanimator, linkgamecube23,
  mediocre-grimm, artofsidhenderson; chinless into the egg, dawn-of-cthulhu). Here it is four metres of the nine.
- **Ropes of very different thickness**, wound and knotted, some standing free of the mass (nathanrosario, my-god-issa-girl, serenoarts, andreask87).
- **Legs very thick, ringed and unevenly splayed**, not a fringe (Loneanimator, kingsofevilart, mediocre-grimm), on feet like palm-leaf fans
  (dawn-of-cthulhu, solarstoneenterprise), as the tale's prints have them.
- **Trunks that curve well clear of the body**, each to a flared round mouth (nathanrosario, kingsofevilart, cezacherl, linkgamecube23, artofsidhenderson).
- **Eyes of many sizes, in clusters** (nathanrosario, thunderalchemist18, serenoarts).
- **A restless, irregular outline** (mateuzzzs's tangle tossing on the hill).

### What was chosen

| the tale | the model |
|---|---|
| a hen's egg of squirming ropes, bulging eyes all over it | one Tripo egg, 6.75 m through, its ropes and its clustered eyes as made; twelve loose ropes that stand off it and writhe |
| "that haff face on top", yards across, red eyes, crinkly albino hair, no chin | a half face 3.95 m high sunk in the egg's top, bowed to whoever stands before it, its brow and its jaw moving |
| "dozens o' legs like hogsheads that haff shut up when they step" | twenty: twelve great ones splayed 2.4 to 3.6 m out, eight lesser beneath; each foot folds its fan and draws up as it lifts |
| "ten or twenty maouths or trunks ... big as stovepipes, an' all a-tossin'" | twelve, 3.5 to 4.7 m long, each a girth and a curve of its own, tossing and opening in times of their own |
| "all grey, with kinder blue or purple rings" | grey over every piece; the trunks and the loose ropes ringed in blue and purple by turns, the legs banded as Tripo made them (since 2026-12-28; until then the trunks' bands leaned to blue, the legs' and the ropes' to purple) |

- **Twenty legs, not two dozen.** With feet a metre and more across, more than twenty tread on each other; fewer and thicker reads as "hogsheads".
- **27,680 / 11,940 / 5,170 triangles, one 1024 px page, 209 bones, 22 clips** (1,933 frames; triangles and pictures now: the last section). The hairlines a collapse leaves in long limbs, a tenth to a third
  of their triangles, are taken out (`tools/creatures/hairlines.py`) and spent on their shape.
- **The page is Tripo's own** (`dunwich_horror_paint.py`): the light painted into each piece evened out; the egg, sallow before and blue behind as it was made,
  brought to one cast, and the egg, the legs, the trunks and the ropes, made apart, to one grey; the eyes, the mouths' flesh and the face keep their own hues in
  it. Laid over: the rings' lean, tar at the soles ("a kind o' tar-like stuff that smells awful") and a small wet light in each of the half face's red eyes.
  (Overtaken by the last section: of all this only the light in the eyes is still laid.)
- **It takes a tenth of the realm's colour** (`MODEL_TONE_SHARE`, 0.3 before): the lift the game gives a dull body's colour is greatest for one so near a pure grey,
  and made its faint rings and its face vivid.
- **Its fight is unchanged**: the nine blows, their numbers and their ranges are as `src/data/bossMovesMiddle.ts` has them.

### Its movement

- *At rest* nothing on it is still: every trunk writhes in a wave of its own and works its mouth, the loose ropes curl, the egg heaves.
- *Nothing goes through anything* (`dunwich_horror_clear.py`): all twelve trunks are laid beside each other at once in every frame, each bending along its whole
  length off the others, the egg, the half face and its jaw, the legs and the ground; one that strikes gives way to none, and the loose ropes give way to all.
- *Its creep* runs in waves from front to back, the right side half a wave after the left; each leg is let off that wave by as little as keeps its fan from
  treading on the next.
- *Its blows* are staged as before with the new limbs: the trunks aimed and drawn out as jelly (`dunwich_horror_aim.py`), the foremost legs trodden down, the
  whole mass launched; the half face reared and howling in the cry. Each trunk of the sweep is followed from its first frame and from its last, and the way
  round that does better is taken, so none leaps from under its own knees to over them. A trunk that reaches goes over its knees.
- *Its run* treads its great legs up to 18 cm wider and its stride is 2.2 m (2.5 before), so that no foot treads on the next.
- *Its death*: the egg sinks and empties, each trunk falls until it lies on the ground, swung aside just enough that none comes down on another, and the ropes go
  slack over what is under them (`dunwich_horror_fall.py` `SPLAY` and `HANG`, both searched).
- *What grows out of the egg goes with its skin*: the roots of the trunks and the ropes are moved by the same morphs as the egg (`dunwich_horror_morphs.seated`) and
  are kept off its outline as it is at that moment, so nothing hangs in the air where the egg was when it stoops or dies.

### Invented, fitting

The loose ropes that stand off the egg; how the trunks make room for each other; the wind in which its legs step; the splay and the slackening of its death.
The tale gives no order to its trunks and no number to its legs but "dozens".

### Proof (2026-12-24)

Photographed in the game as before (from a scratch copy of the tool that holds it revealed), alone, `--gap 16 --dist 24 --h 6 --aim 4.6`, the strips at 19 m.

![four sides and two quarters by moon](dunwich_horror_remodel_moon.png)
![the same by the investigator's lantern](dunwich_horror_remodel_lantern.png)
![each blow on a frame it strikes, from its front, with --volumes](dunwich_horror_remodel_strike.png)
![motion strips from its quarter: the creep, the ropes, the crash, the cry, its death, phase](dunwich_horror_remodel_motion.png)

`check.py` clean; the self-hit pass clean but for `death` and `phase`, which are said and no fault (the author's rule).

### What I could not judge (2026-12-24)

- Stills and frame strips only: no played fight and no video.
- The stoop still brings the face no nearer than before: struck there, it is struck at its legs and its lower egg.
- Its traces unseen and dusted were not photographed again with this body; what draws them is unchanged.

### Its pieces, made with Tripo AI on the author's account

Text to model, family `hd`, `v3.5-20261108`, textured, unrigged. Six generations on 2026-12-24.

| piece | key | task | model | |
|---|---|---|---|---|
| egg (the body's 4th of 5) | `r1-dunwich-body-d1-20261224` | `01a2a761-ca4d-7320-a897-62ed0bbc30d1` | `01a2a763-e124-7deb-823b-a28f089e05d0` | **kept** |
| half face | `r1-dunwich-face-p1-20261224` | `01a2a761-cf13-7c9f-a2d2-38fc4bf49d24` | `01a2a764-a501-73b7-92f2-ef6877fcd328` | **kept** |
| leg | `r1-dunwich-leg-p1-20261224` | `01a2a761-d26f-7642-bfef-c9300a1ebbc5` | `01a2a763-d806-7e4a-9a68-28d0db753bb9` | **kept** |
| trunk | `r1-dunwich-trunk-p1b-20261224` | `01a2a761-fe1e-7ce5-86b3-82972ed4405c` | `01a2a763-3b1b-76cd-9e45-7b176d86daf5` | a snake's jaws |
| trunk | `r1-dunwich-trunk-p2-20261224` | `01a2a767-b22d-7871-90a8-c0aff2f3fd14` | `01a2a769-b784-7e71-8864-09afd615eff7` | **kept** |
| loose rope | `r1-dunwich-rope-p1-20261224` | `01a2a798-97fd-7623-accb-b1de1dfe6705` | `01a2a799-dae8-7e68-8a55-61c6a7f68be0` | **kept** |

### The prompts

**`r1-dunwich-body-d1-20261224`**

> The body alone of the Dunwich Horror from H. P. Lovecraft's tale: a gigantic heaving mass shaped like a hen's egg standing on its broad
> end, bigger than a barn, made entirely of squirming ropes of living flesh pushed close together. The ropes are of many thicknesses, from
> great cables as thick as tree trunks to thin cords, wound round each other, knotted, looped, sliding under and over one another in long
> slanting coils, some loops standing free of the mass, so the outline is uneven and restless. Each rope is ringed and wrinkled like an
> earthworm. Between the ropes great bulging wet eyes push out all over it, of very different sizes, from fists to cartwheels, some alone,
> some crowded in clusters of three to seven, staring every way, their lids torn from the ropes round them. Here and there round puckered
> sockets and sores like suckers. Ash-grey, jelly-wet flesh with rings and bands of bruise-blue and purple on the ropes, darker and tarry
> in the gaps between them. No face, no head, no legs, no arms. Vast, obscene, heavy, realistic creature sculpture, extremely detailed.

Negative: `face, human face, head, nose, mouth, teeth, legs, feet, arms, hands, claws, octopus, squid, suckers in rows, brain, beehive,
wicker basket, ball of yarn, rope with fibres, regular pattern, evenly spaced eyes, pedestal, stone base, statue, cartoon, cute, toy,
glowing`

**`r1-dunwich-face-p1-20261224`**

> A monstrous giant half face, alone, like a mask of living flesh growing out of a mass of ropes: the upper face of a very old, cruel,
> gaunt backwoods wizard, seen from the front. A high wrinkled forehead, a heavy brow ridge, deep eye sockets with two large bulging
> blood-red eyes looking straight ahead, a long hooked crooked nose, sunken cheeks, a wide thin-lipped mouth hanging open on a few long
> brown teeth, and under the mouth no chin and no jaw at all: the flesh there simply runs down into thick grey worm-like ropes. The left
> side of the face is swollen and half melted, sliding into the ropes, so it is lopsided. Crinkly coarse white albino hair grows in thin
> matted tufts back from the forehead and temples. Sickly pinkish-white and grey skin with blue veins, warts and large pores. The edges of
> the face break up into thick ringed ropes of grey flesh. Hideous, sad and evil, realistic horror sculpture, extremely detailed.

Negative: `chin, jaw, beard, neck, shoulders, body, whole head, ears, young, woman, smiling, clown, mask with straps, skull, zombie,
glasses, hat, pedestal, stone base, bust, statue, cartoon, cute, toy, glowing`

**`r1-dunwich-leg-p1-20261224`**

> A single leg of a gigantic boneless monster, alone, standing upright: a massive barrel-thick ringed column of flesh, as thick as a
> hogshead cask, bulging and sagging in uneven swollen rings and folds like the leg of an elephant and the body of a huge caterpillar in
> one, about three times as tall as it is thick, slightly bent outward at the middle where the rings are squeezed together on one side and
> stretched on the other. It narrows a little above the foot and ends in a broad round flat foot that spreads wide on the ground like a
> palm-leaf fan, with thick fleshy ribs running out from its middle to its scalloped edge. Ash-grey wet leathery flesh with bands of
> bruise-blue and purple between the rings, tarry black stains at the foot, warts, veins and scars. The top is cut off flat. No toes, no
> claws, no knee bone. Realistic creature sculpture, extremely detailed, isolated object.

Negative: `toes, toenails, claws, hoof, human leg, body, elephant head, trunk, eyes, mouth, face, shoe, boot, column, pillar, tree,
pedestal, stone base, statue, cartoon, cute, toy, glowing`

**`r1-dunwich-rope-p1-20261224`**

> A single long thick tentacle of a gigantic boneless sea monster for a horror video game, alone, standing straight up along its length,
> about nine times as long as it is thick. It is a rope of living flesh: two or three fat worm-like strands twisted slowly round each
> other into one cable, each strand ringed and wrinkled like an earthworm, thick at its root and tapering evenly to a blunt rounded tip.
> Ash-grey, jelly-wet leathery flesh with bands of bruise-blue and purple, tarry dark in the grooves between the strands, a few warts. The
> root end cut off flat. Realistic creature sculpture, extremely detailed, isolated object.

Negative: `suckers, octopus, eyes, mouth, teeth, face, claw, hand, snake head, rope fibres, hemp, knot, curl, coil, spiral stairs, tree,
branch, root, horn, pedestal, stone base, statue, cartoon, cute, toy, glowing`

**`r1-dunwich-trunk-p1b-20261224`**

> A long lamprey-like sea monster tentacle for a horror video game, laid out straight along its length, about seven times as long as it is
> wide. Its hide is grey leathery elephant skin folded in uneven rings, with bands of dark blue and purple between the rings, warts and
> old scars. It ends in a wide round lamprey mouth like a funnel, open to the front, with ring behind ring of small crooked horny teeth
> around a dark throat, dark red inside. The other end is cut off flat. No eyes, no suckers. Realistic fantasy creature sculpture,
> extremely detailed, isolated object.

Negative: `elephant, eyes, face, suckers, octopus, tongue, jaw, hand, machine, hose, pipe, curl, coil, spiral, pedestal, base, statue,
cartoon, cute, toy, glowing`

**`r1-dunwich-trunk-p2-20261224`**

> A tall sea-monster column for a horror video game, standing perfectly upright and straight, round on every side, about six times as tall
> as it is thick. It is one thick ringed body of grey leathery elephant hide, folded in uneven bulging rings with bands of dark blue and
> purple between them, warts and old scars, a little thicker at its foot. At its top it widens into one large round open funnel mouth
> facing straight up, perfectly circular like the mouth of a sea lamprey, twice as wide as the column: a thick puckered lip all round, and
> inside it ring below ring of small crooked horny teeth going down into a deep dark hollow throat, dark red and purple inside. The foot
> is cut off flat. Realistic fantasy creature sculpture, extremely detailed, isolated object.

Negative: `jaws, upper jaw, lower jaw, snout, tongue, snake, worm head, elephant, eyes, face, octopus, suckers, hand, bend, curve, curl,
coil, spiral, flat underside, tree, roots, vase, machine, hose, pipe, pedestal, base, statue, cartoon, cute, toy, glowing`

## Its weight and its sounds (2026-12-24)

Of its 9 blows (each phase's taken apart), 6 were quicker than a body of 9 m can move; none is now
([docs/BOSS_WEIGHT.md](../BOSS_WEIGHT.md)). The poses are as they were; the pace along them is new. Most changed: `dunwich_rush`
lands on frame 48 (was 30), `dunwich_furrow` lands on frame 48 (was 32), `dunwich_crash` lands on frame 63 (was 50).

Heard: "a kind o' mushy saound, like a elephant puffin' an' treadin'": its feet, its puffing breath, the ropes of it squirming,
and the swishing, lapping sound of it at its feeding.

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the picture Tripo AI made with its body, on its own unwrap and in full colour (`dunwich_body`, 2048 px a side), on one sheet of 4096 × 3968: 137
texels to the metre where the baked page had 45. The pieces laid on it many times, and the triangles that no cut could put right, 85 % of its surface, wear a
picture sampled anew from the originals' own colours (`dunwich_horror_laid.jpg`). Cut along the picture's islands, its three levels have 42,764 / 21,178 /
8,763 triangles (they had 27,680 / 11,940 / 5,170); shape, bones, clips and hurt shapes are as they were. The file is 6,994 kB (was 4,870). Put right on the
generator's own picture, at its full size and no further than this (`tools/creatures/mends/dunwich_horror.py`): The sallow of its ropes and of the rims of its
eyes taken half way to grey; the eyes, and the blue and purple in the folds, are as they came. Grey as the rest of it, and blue or purple in rings only. The
grey between the folds lifted, the wet lights left as they are; and each of its bands a whole ring round it.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

Nothing on it was made by code, so its painter has little left to do: it lays the small wet light in the half face's two red eyes and nothing else. They throw
the lantern back besides (`src/data/eyeLights.ts`, `shine`); the eyes all over the egg are dark. The one grey is the mend's now, and so are the rings: blue
and purple by turns on the trunks and the loose ropes, each where the drum had a band of its own or about there, with a ragged edge that wavers as the folds
do. Rings drawn as clean hoops were tried and thrown out: they looked like toys. The half face and the legs wear their pictures as Tripo AI made them. So the
soles are as dark as it made them, with no tar laid over, and a leg is paler and warmer on one side than on the other.
