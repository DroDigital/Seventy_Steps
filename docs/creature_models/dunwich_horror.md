# The Dunwich Horror

Phase 11 on paper (2026-12-08; docs/CREATURE_REVIEWS.md §28): its sheet, not built. A colossal horror of Dunwich
(`src/data/entities/named.ts`, `boss`, standing 32, middle band, `unseen: true`, resistant to shot), fought on the summit of Sentinel
Hill (`src/data/dungeonsWaking.ts`, `hallSetsEarth.ts`); it has no summons, and begins unseen until dusted with Armitage's Powder of
Ibn Ghazi (`src/systems/signatures/dunwichHorror.ts`). Its blows' data live in `src/data/bossMovesMiddle.ts`; their review and the
decisions are §28 and "Decided (2026-12-08, Phase 11)".

## The tale's words

"The Dunwich Horror" (*Weird Tales*, Apr. 1929), read on terror.us and yankeeclassic.com. What Curtis Whateley sees through the
telescope on Sentinel Hill the moment Armitage's powder reveals it:

> "Bigger'n a barn... all made o' squirmin' ropes... hull thing sort o' shaped like a hen's egg bigger'n anything, with dozens o' legs
> like hogsheads that haff shut up when they step... nothin' solid abaout it - all like jelly, an' made o' sep'rit wrigglin' ropes
> pushed clost together... great bulgin' eyes all over it... ten or twenty maouths or trunks a-stickin' aout all along the sides, big
> as stovepipes, an' all a-tossin' an openin' an' shuttin'... all grey, with kinder blue or purple rings... an' Gawd in heaven—that
> haff face on top! . . ."

> "Oh, oh, my Gawd, that haff face - that haff face on top of it... that face with the red eyes an' crinkly albino hair, an' no chin,
> like the Whateleys... It was a octopus, centipede, spider kind o' thing, but they was a haff-shaped man's face on top of it, an' it
> looked like Wizard Whateley's, only it was yards an' yards acrost...."

Its tracks, sound, stench and unseen violence across Dunwich: "great raound prints as big as barrel-heads, all sunk daown deep like a
elephant had ben along, only they's a sight more nor four feet could make! I looked at one or two afore I run, an' I see every one was
covered with lines spreadin' aout from one place, like as if big palm-leaf fans—twict or three times as big as any they is—hed of ben
paounded daown into the rud"; "great raound marks bigger raound than a hogshead, an' all sticky with stuff like is on the blowed-up
haouse"; "a kind o' tar-like stuff that smells awful"; "a great swath wider'n a barn is matted daown, an' all the stun walls tumbled
every whichway wherever it goes"; "a thirty-foot swath of crushed shrubbery saplings led steeply upwards"; "Haff on 'em's clean gone,
an' nigh haff o' them that's left is sucked most dry o' blood, with sores on 'em"; "a sort of muffled swishing or lapping sound"; "a
kind o' mushy saound, like a elephant puffin' an' treadin'"; "suthin' heavy hed struck the haouse—not lightnin' nor nothin', but
suthin' heavy agin' the front, that kep' a-launchin' itself agin' an' agin"; "It had caved in like an egg-shell"; "something as big as
a house that one could not see"; "It's a-goin' up—slow-like—creepin'—up ter the top this minute".

Its voice and its destruction on Sentinel Hill: "deep, cracked, raucous vocal sounds ... loud as the rumblings and the thunder above
which they echoed"; `"'Eh-y-ya-ya-yahaah - e'yayayaaaa... ngh'aaaaa... ngh'aaa... h'yuh... h'yuh... HELP! HELP! ...ff - ff - ff -
FATHER! FATHER! YOG-SOTHOTH!...'"`; "A single lightning bolt shot from the purple zenith to the altar-stone, and a great tidal wave of
viewless force and indescribable stench swept down from the hill to all the countryside"; "It has been split up into what it was
originally made of, and can never exist again. It was an impossibility in a normal world. Only the least fraction was really matter in
any sense we know"; "It was his twin brother, but it looked more like the father than he did."

| | the tale says | the sprite says | the model does |
|---|---|---|---|
| its body | "shaped like a hen's egg bigger'n anything"; "nothin' solid abaout it - all like jelly, an' made o' sep'rit wrigglin' ropes pushed clost together"; "all grey, with kinder blue or purple rings" | "a vast, ridged purple-black bulk of ropy trunks with rows of round mouths, a crest of pale spikes on top and stubby legs along the bottom edge" (`assembly: { body: 'lathe', palette: 'rubber', scale: 9 }`) | a 9 m translucent grey gelatinous hen's-egg ovoid built of packed wriggling ropes banded with pale blue and purple rings; **no purple-black bulk and no crest of pale spikes** (tale outweighs sprite) |
| its top | "a haff-shaped man's face on top of it, an' it looked like Wizard Whateley's, only it was yards an' yards acrost"; "red eyes an' crinkly albino hair, an' no chin, like the Whateleys" | "a crest of pale spikes on top" (no face) | **a monstrous half-formed chinless human face ~3 m across crowning the upper front slope**, with two red eyes and sparse crinkly albino hair, one side dissolving back into wriggling grey ropes |
| its legs | "dozens o' legs like hogs-heads that haff shut up when they step"; prints "covered with lines spreadin' aout from one place, like as if big palm-leaf fans" | "stubby legs along the bottom edge" | a ring of **fourteen** thick hogshead-like legs beneath the ovoid, each with a fan-ribbed sole that half-shuts on lift and stamps wide on contact |
| its flanks | "ten or twenty maouths or trunks a-stickin' aout all along the sides, big as stovepipes, an' all a-tossin' an openin' an' shuttin'" | `tentacles: 10` | **twelve** stovepipe-thick grey-ringed trunks protruding along its flanks, each ending in an opening and shutting round sucking mouth |
| its eyes | "great bulgin' eyes all over it" | `eyes: 12` | sixteen+ wet bulging eyes studded across the grey ropy ovoid, apart from the two red eyes of the top half-face |
| its unseen state | invisible until dusted with the Powder of Ibn Ghazi (`signatures/dunwichHorror.ts`) | `unseen: true` | hidden while `unseen` (`revealed <= 0`); when dusted, appears whole as pale grey-white dusted translucent jelly; seen whole at death before splitting apart |
| its blood and epitaph | "a kind o' tar-like stuff that smells awful"; "Only the least fraction was really matter"; face "looked like Wizard Whateley's" | `gore.ts`: `P('yellow')`; `epitaphs.ts`: "It had its father's face. The hills keep that face now." | **both reported**: yellow ichor was Wilbur's (the Horror leaves awful-smelling tarry stuff); the half-face was Old Whateley's, while the *rest* of it looked more like its father Yog-Sothoth [NOT IN THE TALE]. Also reported: muting its footsteps while unseen (`DECISIONS.md`) hides the tale's "mushy saound, like a elephant puffin' an' treadin'" |

## Sheet

**Size and capsule** (`data/bodies.ts`, unchanged): colossus at scale 9: **9.0 m tall, 2.7 m in radius**. The ovoid bulk stands about
8.8 m tall and 5.2 m across inside the capsule, with the fourteen hogshead legs grounded at `y = 0` so melee blades always meet them
where drawn, and the twelve stovepipe trunks reaching out around it (`model.over` when flung wide).

**The stoop**: as a colossus (`systems/hurt.ts`), its `stoop` loop lowers the upper flanks and dips the giant top half-face down toward
blade reach while open/staggered.

**Budget**: colossus horror — **24,000 / 10,000 / 4,500 triangles**, **two 1024 px pages** (one for the gelatinous grey ropy ovoid,
blue/purple rings, hogshead legs, stovepipe trunks and bulging flank eyes; one for the giant half-formed Whateley face and crinkly
albino hair—or one 1024 px page if texel density holds within 0.5–2.0×), at most 128 bones.

**Body plan**: `colossus` + `soft`, **built in code** (**98 bones**, well inside 128):

- **Core ovoid** (4 spine/mass bones + morphs & world shader `writhe`): bundled, closely packed undulating grey gelatinous rope-tubes
  forming the hen's-egg mass, translucent/wet-rimmed, with pale blue and purple annular bands and sixteen+ bulging flank eyes.
- **Fourteen hogshead legs** (`leg0`..`leg13`, 2 bones each = 28 bones, plus half-shutting fan-pad morph): arranged around the base,
  creeping in travelling waves and half-closing as each lifts.
- **Twelve stovepipe trunks/mouths** (`trunk0`..`trunk11`, 5 bones each = 60 bones): six per flank, protruding along the sides, tossing
  constantly and opening/shutting their round sucking maws on morphs.
- **Top half-face** (`face`, `jawTop`, brow/cheek/hair bones = 6 bones): a chinless, red-eyed, albino-haired partial human face ~3 m
  across emerging out of the upper front slope of the hen's-egg mass, its far side unfinished and melting into wriggling ropes.

**Its model must have**:

| name | kind | where | used by |
|---|---|---|---|
| `ovoid` | soft body (`writhe` + morphs) | the 9 m grey gelatinous hen's-egg mass of packed ropes | `dunwich_crash`, `dunwich_rush`, `dunwich_foetor` (replacement ¶), `stoop`, Powder-of-Ibn-Ghazi reveal |
| `leg0`..`leg13`, `sole0`..`sole13` | parts (2-bone chains), anchors | the fourteen hogshead legs and palm-fan soles | `dunwich_tread`, `dunwich_tread_2`, `dunwich_furrow`, creeping walk/run |
| `trunk0`..`trunk11`, `maw0`..`maw11` | parts (5-bone chains), anchors | the twelve stovepipe mouths along both flanks | `dunwich_ropes`, `dunwich_tendrils`, `dunwich_cry`, idle tossing and snapping |
| `face`, `jawTop`, `mouthTop` | part, anchor | the giant half-formed chinless Whateley face on top | `dunwich_cry` (`"Father! Father! Yog-Sothoth!"`), `stoop`, death |
| `redEyeL`, `redEyeR` | anchors | the two red eyes of the top half-face | faint red glint when revealed |
| `flankEye0`..`flankEye15` | anchors | the bulging eyes studded over the grey ovoid | wet specular glint when revealed |

## Its blows (as in `src/data`, and as decided, §28)

All blows come from `src/data/bossMovesMiddle.ts` (middle band; phase 1: `dunwich_ropes` 2, `dunwich_tread` 2, `dunwich_crash` 1,
`dunwich_furrow` 1; phase 2 below 55%: `dunwich_tread` 2, `dunwich_crash` 2, `dunwich_cry` 1, `dunwich_rush` 1, `dunwich_furrow` 1,
`dunwich_thunder` 1, `dunwich_tendrils` 1; phase 3 below 12%: `dunwich_tread` 1, `dunwich_ropes` 1, `dunwich_cry` 2, `dunwich_furrow`
1, hook `camera_warp`). Seven are kept as they stand; **one is replaced** (marked `¶` for the author to overturn):

- `dunwich_ropes` (`tentacle_burst`, windup 28, active 12, arc [120, -90], reach 2.4 [scaled by size], radius 0.7, power 1.2; *"Ropy
  tentacles sweep from one side, far round. Go to the side they came from."*): **kept.** The six stovepipe trunks on one flank unfurl
  and whip wide across the front, mouths gaping and snapping.
- `dunwich_tread` → `dunwich_tread_2` (`slam` → `slam`, windup 34/24, active 5/5, recovery 14/band, reach 1.4/1.8, radius 1/0.8, power
  0.6/1.2; *"It treads twice where you stand, prints as big as barrels. Roll the first, then the second."*): **kept.** The foremost
  hogshead legs hoist, half-shutting, and pound down twice into Sentinel Hill.
- `dunwich_crash` (`charge`, windup 36, active 18, lunge 7, radius 1, power 1.5; *"It crashes through the trees at you. Step aside at
  the last."*): **kept.** The whole barn-sized ovoid rears slightly and launches itself forward, crushing everything in its path
  ("suthin' heavy agin' the front, that kep' a-launchin' itself agin' an' agin").
- `dunwich_furrow` (`quake`, windup 32, active 1, wave speed 7, width 1, reach 13, power 1.1; *"The ground ploughs up in a ring from it.
  Roll through it as it reaches you."*): **kept.** All fourteen hogshead legs slam down together, ploughing up earth and tumbled stone
  in a widening ring ("a thirty-foot swath ... all the stun walls tumbled every whichway" [NOT FOUND]).
- `dunwich_cry` (`roar`, windup 26, active 14, range [0, 14], sanity 1; *'"Father! Father! Yog-Sothoth!": the cry takes the mind.
  Steady yourself.'*): **kept.** The giant chinless half-face on top gapes wide while the stovepipe trunks flare open, loosing deep,
  cracked, thunder-loud cries.
- `dunwich_rush` (`wind_push`, windup 30, active 8, arc [40, -40], push 4, power 0.4; *"A rush of air from something unseen shoves you
  back. Guard it."*): **kept.** The ovoid heaves forward and drives a rushing wave of viewless force off its flanks ("a great tidal
  wave of viewless force").
- `dunwich_thunder` (`thunderfall`, windup 40, once, rest 300, 6 marks in ring [0, 10], delay 34, stagger 6, radius 1.25, power 0.9;
  currently *"The thunder that broke over Sentinel Hill. Leave each mark as it flares."*): **replaced ¶ by `dunwich_foetor`** (the
  kit's `toxic_cloud`, at `dunwich_thunder`'s weight, second phase). In the tale, lightning is **not** the Horror's weapon—the single
  bolt from the purple zenith *destroyed* it at the climax of Armitage's incantation [NOT IN THE TALE] ("A single lightning bolt shot from the purple
  zenith to the altar-stone... 'It has been split up into what it was originally made of'"), just as the Haunter's storm stood against
  it (Phase 10, §15). What the Horror truly sends rolling across Sentinel Hill is its overwhelming, sickening stench ("a kind o'
  tar-like stuff that smells awful"; "a great tidal wave of viewless force and indescribable stench swept down from the hill to all
  the countryside"). Staged as banks of viewless grey-tar miasma venting from its stovepipe mouths and drifting across the summit
  (line: *"An indescribable, choking stench rolls off the hill from it. Keep out of the banks until they thin."*).
- `dunwich_tendrils` (`tentacle_rise`, windup 40, active 1, 2 seeking marks, speed 4.6, lock 20, delay 68, stagger 26, radius 1.45,
  power 0.7; *"Two tendrils follow your feet, and stop sooner than most. Keep moving, and roll the moment they stop."*): **kept.** Two
  lower stovepipe trunks snake low through the matted grass after the investigator's feet before rearing up to clamp shut.

## Invented, fitting (the author's rule of 2026-12-07)

Curtis Whateley's terrified telescope account gives nearly every anatomical feature, and the tale gives its prints, sounds, stench,
house-crushing charges and cries; what is left to invent is only their exact layout and timing:

1. **The counts within the 128-bone budget**: fourteen hogshead legs ("dozens o' legs"), twelve stovepipe flank trunks ("ten or twenty
   maouths or trunks") and sixteen+ bulging eyes ("great bulgin' eyes all over it"), arranged cleanly around the 9 m ovoid.
2. **The half-face's boundary**: one cheek and brow clearly formed in Wizard Whateley's chinless cast, the other side unfinished and
   dissolving into the packed grey ropes, angled slightly forward on the upper slope so it is readable from the ground when revealed
   and during `stoop`.
3. **The `dunwich_tendrils` ground-reach**: snaking two lower stovepipe trunks low through the grass to strike at the feet (in the
   tale the trunks project along the sides rather than burrowing underground).
4. **Its motion**: the travelling-wave creep of the fourteen half-shutting hogshead legs, the `writhe` shader's constant squirming of
   packed ropes, the `stoop` dip, flinches, stagger and its collapse as the zenith bolt splits it into nothing.

## Tripo

**Recommended: no — build in code.** Like the Haunter of the Dark, the Shunned House entity, the Colour and the Unnamable, the Dunwich
Horror is a translucent, non-solid colossus ("nothin' solid abaout it - all like jelly, an' made o' sep'rit wrigglin' ropes pushed
clost together") with fourteen half-shutting hogshead legs, twelve independently tossing stovepipe mouths, and a giant half-formed
human face yards across melting into its crown. A single static Tripo mesh fuses the ropes, legs and trunks into a generic tentacled
ball or cartoon octopus and cannot rig 98 independent bones cleanly for self-hit checks. Build the entire colossus in code (`colossus`
+ `soft` + `writhe` shader + morphs).

Only if the author overturns code-only for the top half-face relief alone (as a high-detail mesh grafted onto the procedural grey ovoid,
key `s11-dunwich_horror_face-a-<date>`):

> A monstrous, unfinished half-formed giant human face relief emerging out of translucent grey wriggling rope-like jelly, from H. P.
> Lovecraft's "The Dunwich Horror". An aged, gaunt, completely chinless New England man's face yards wide—deep-set burning red eyes,
> sparse crinkly white albino hair, a sharp nose, gaping mouth—with its left half melting away incomplete into packed grey gelatinous
> tentacles and ropes banded with faint blue-purple rings. Grim realistic Lovecraftian cosmic horror, terrifying, not cartoon.

Negative prompt: `full human body, neck, shoulders, symmetrical bust, statue, marble, smiling, cartoon, cute, zombie gore, bright
neon, base, pedestal`
