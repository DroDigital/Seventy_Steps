# The Gorgon of Medusa's Coil

Phase 11 on paper (2026-12-08; docs/CREATURE_REVIEWS.md §26): her sheet, not built. A horror of Dunwich
(`src/data/entities/named.ts`, `mind_thief`, standing 22, first band), fought at her burned plantation house (`world/places/gorgon.ts`,
`sites.ts`); she has no summons. Her blows' data live in `src/data/bossMovesFirst.ts`; their review and the decisions are §26 and
"Decided (2026-12-08, Phase 11)". Nothing of "Medusa's Coil"'s racial caricature or twist is carried into any body or word here.

## The tale's words

"Medusa's Coil" (*Weird Tales*, Jan. 1939; H. P. Lovecraft for Zealia Bishop), read on hplovecraft.com, Shopizen and Wikipedia. Her
living body and her hair, as Antoine de Russy saw her when Denis brought her home to Riverside:

> "She was apparently not much over twenty; of medium size, fairly slim, and as graceful as a tigress in posture and motions. Her
> complexion was a deep olive—like old ivory—and her eyes were large and very dark. She had small, classically regular
> features—though not quite clean-cut enough to suit my taste—and the most singular head of jet black hair that I ever saw."

> "Coiled up, it made her look like some Oriental princess in a drawing of Aubrey Beardsley's. Hanging down her back, it came well
> below her knees and shone in the light as if it had possessed some separate, unholy vitality of its own."

Her eyes, hair and occult rites: "Sometimes I thought it moved slightly of itself, and tended to arrange itself in distinct ropes or
strands"; "her hair—that dense, exotic, overnourished growth of oily inkiness—made one shiver as a great black python might have done";
"her eyes struck me sometimes as the eyes of some unholy forest creature or animal-goddess too immeasurably ancient to be fully human";
"It seemed as if her coiled hair visibly tightened about her head"; "a young woman who called herself 'Tanit-Isis'—letting it be known
that her real name—her name in this latest incarnation, as she put it—was Marceline Bedard"; "the Roodmas dance around the stone
pillars at Auteuil"; "No more Atlantean magic or hair-snake rites for Madame de Russy!"; "All of you had better look out if ever I
chant the old rites or try to call up what lies hidden in Yuggoth, Zimbabwe, and R'lyeh."

How she and the hair strike, and how the braid survives her death: "that woman—that leopardess, or gorgon, or lamia, or whatever she
was"; "For a minute I couldn't move, and she came within an ace of completely hypnotising me"; "She sprang for me with claws out like a
leopard's"; "that blasphemous braid of coarse black hair begin to twist and squirm of itself"; "That damnable hair had a life of its
own, that couldn't be ended by killing the creature itself"; "Tough—like iron wires"; "in another second the braid had turned on me
and began to strike venomously with one of its ends which had knotted itself up like a sort of grotesque head"; "the monstrous thing
was crawling along the floor by itself like a great black snake"; "striking at poor dazed Marsh like a maddened rattler as it had
struck at me, finally coiling around him as a python would"; "So I saw those monstrous coils tighten—saw poor Frank crushed to death
before my eyes". Seen years later in the cellar grave:

> "Surpassing all in horror was the streaming black hair—which covered the rotting body, but which was itself not even slightly
> decayed. All I had heard of it was amply verified. It was nothing human, this ropy, sinuous, half-oily, half-crinkly flood of serpent
> darkness. Vile, independent life proclaimed itself at every unnatural twist and convolution, and the suggestion of numberless
> reptilian heads at the out-turned ends was far too marked to be illusory or accidental."

And her end's dread: "She and that hair will come up out of their graves, for God knows what purpose!" (Of Marsh's painting: "She was
nude except for that hideous web of hair spun around her"; "the shapes of nightmare that float around in that perpetual daemon twilight!
The blasphemies that lurk and leer and hold a witches' sabbat with that woman as a high priestess!")

| | the tale says | the sprite says | the model does |
|---|---|---|---|
| her body | "not much over twenty; of medium size, fairly slim, and as graceful as a tigress in posture and motions"; "complexion was a deep olive—like old ivory"; "small, classically regular features" | "a figure in dark clothes and boots with snake-like tentacle hair and white glowing eyes" (`palette: 'charcoal'`) | a slim, pale-olive woman of eerie stillness and feline carriage, high-cheekboned, unnaturally composed; **nothing** of the tale's racial caricature |
| her eyes | "her eyes were large and very dark"; "the eyes of some unholy forest creature or animal-goddess too immeasurably ancient to be fully human" | "white glowing eyes" | **large, very dark eyes** with a faint cold wet glint; **no white glow** (tale outweighs sprite) |
| her hair | "jet black hair ... well below her knees"; "arrange itself in distinct ropes or strands"; "oily inkiness"; "Tough—like iron wires"; "suggestion of numberless reptilian heads at the out-turned ends"; **not** literal green snakes | "snake-like tentacle hair" (`tentacles: 10`) | ten heavy, oily, coarse jet-black ropy hair strands hanging below her knees (two thick main braids and eight long knotted ropes), their out-turned knotted tips only *suggesting* serpent heads—never scaly cartoon reptiles |
| her dress | living dress undescribed (1916 Paris / Missouri); nude in Marsh's portrait | "dark clothes and boots" | invented, fitting 1916 and the frames: a slim, high-collared long dark charcoal-black dress to the ankles and dark laced boots, keeping her ominous and never sexualised |
| her hands | "claws out like a leopard's" | | long slim hands with dark curved nails |
| her field note | (the game's words) "A Gorgon of Medusa's Coil: a woman whose hair is a living thing and whose husband painted her. She looks at him as though from a long way back." | | **reported**: her husband Denis did not paint her; his artist friend Frank Marsh painted her portrait. Also reported: the porch's stone figures (`world/places/gorgon.ts`) are the game's own—in the tale she hypnotizes rather than petrifies |

## Sheet

**Size and capsule** (`data/bodies.ts`, unchanged): `humanoid` (`[0.9, 0.18]`) at a sprite scale of 2.1: **1.89 m tall, 0.378 m in
radius**. She stands about 1.76 m tall (1.82 m to the coiled crown of oily hair over her brow), slim inside the capsule so baked hurt
parts match her body and her streaming ropes of hair where they lie.

**Budget**: horror (named tier) — 14,000 / 6,800 / 3,000 triangles, one 1024 px page, at most 128 bones.

**Body plan**: jointed, on the `biped` kit (about 26 bones including the jaw; the dress's hem flared in the mesh, no cloth columns: Phase 10's lesson) plus **ten multi-bone living
hair-rope chains** built and rigged by hand from the scalp (two thick main braids `braidL`/`braidR` of 6 bones each, with a free-offset
root on `braidR` so it detaches and crawls off alone in `death`; and eight long knotted hair-ropes `tress0`..`tress7` of 4 bones each —
44 hair bones, roughly **70 bones** in all, comfortably inside 128). Every hair-rope hangs below the knee at rest and coils, whips and
strikes out along its own hit volume.

**Her model must have**:

| name | kind | where | used by |
|---|---|---|---|
| `braidL`, `braidR` | parts (6-bone chains) | the two thick main coiled jet-black braids | `gorgon_coil`, `gorgon_portrait` (re-staged: main braid sweeps the arc), `death` (`braidR` crawls off alone) |
| `knotL`, `knotR` | anchors | the knotted serpent-head-like tips of the main braids | `gorgon_coil`, `gorgon_strike`, `gorgon_strike_2`, `gorgon_portrait` |
| `tress0`..`tress7` | parts (4-bone chains) | the eight long ropy hair-strands reaching below her knees | `gorgon_tresses`, `gorgon_dance`, `arrive`, idle independent writhing |
| `handL`, `handR`, `clawL`, `clawR` | parts, anchors | slim clawed hands | `gorgon_strike_2`, `gorgon_dance_2` (leopard-like spring) |
| `eyeL`, `eyeR` | anchors | large, very dark eyes | `gorgon_glance` (the hypnotic stare) |
| `jaw`, `mouth` | part, anchor | her mouth | her recorded lines (`speak`, `arrive`, `death`) |
| (the hem) | mesh | the long dark 1916 dress, its hem flared in the mesh and skinned to the thighs and shins | `gorgon_dance`'s turn, her feline walk and run; robed, so listed in `tests/modelDrapeBuilt.test.ts` |

## Her blows (as in `src/data`, and as decided, §26)

All six blows come from `src/data/bossMovesFirst.ts` (first band; phase 1: `gorgon_coil` 1, `gorgon_glance` 1, `gorgon_strike` 2,
`gorgon_dance` 1; phase 2 below 50%: `gorgon_glance` 1, `gorgon_coil` 2, `gorgon_tresses` 1, `gorgon_portrait` 1, `gorgon_dance` 1).
Five are kept as they stand; one is re-staged (marked `¶` for the author to overturn):

- `gorgon_coil` (`grab`, windup 30, active 6, reach 2, radius 0.5, arc [30, -30], power 1.4, unblockable; *"Her hair coils out far to
  take hold. Roll back out of its reach, not aside."*): **kept.** Both main braids dart straight out, their knotted ends hooking and
  coiling tight like a python ("coiling around him as a python would").
- `gorgon_glance` (`gaze`, windup 22, active 16, range [0, 20], sanity 0.5, effect `gaze`; *"A glance, quick, and the mind stiffens.
  Break her sight at once."*): **kept.** She draws her chin level, coils tightening visibly about her brow, and fixes her large dark
  eyes on the investigator ("For a minute I couldn't move, and she came within an ace of completely hypnotising me").
- `gorgon_strike` → `gorgon_strike_2` (`lunge` → `lunge`, windup 22/14, active 10/8, lunge 4.8/2.4, power 1.3/1.3; *"The serpents
  strike twice, the second further. Roll the first, and keep rolling."*): **kept.** The main braids strike forward venomously like a
  maddened rattler on the first lunge, then she springs further in after them, claws out like a leopard's, the second braid snapping
  through.
- `gorgon_dance` → `gorgon_dance_2` (`combo` → `combo_3`, windup 24/22, active 6/5, arc [180, -180], power 1.0/1.5, lunge 0.8/2; *"She
  dances round once and lunges out of it. Guard the turn; roll the lunge."*): **kept.** A graceful, sinister full turn of the Roodmas
  dance that whips all ten hair-ropes around her, followed by a sudden feline lunge out of the spin.
- `gorgon_tresses` (`tentacle_burst`, windup 30, active 12, arc [150, -150], reach 2.6, radius 0.7, power 1.2; *"The tresses sweep all
  about her, and far. Be beyond them, or roll through."*): **kept.** All ten iron-wire hair-ropes flare out horizontally and lash wide
  around her ("a great black python", "flood of serpent darkness").
- `gorgon_portrait` (`sweep_beam`, windup 40, active 44, once, rest 300, arc [50, -50], length 12, width 0.8, power 1.2,
  `beamStyles.ts`: `'braid'`; currently *"The portrait's gaze sweeps a short arc. Get behind where it began, or roll through."*):
  **re-staged ¶.** In the tale, Marsh's portrait never projects a sweeping gaze or beam, whereas `beamStyles.ts` already draws the sweep
  as `'braid'` ("her snakes, twined"). Re-stage it as **her great uncoiled braid lashing out far and sweeping the short arc** like a
  living black python of iron wire—numbers unchanged, on-screen line rewritten without "portrait's gaze" (e.g., *"Her great braid
  uncoils and sweeps a short arc far out. Get behind where it began, or roll through."*).

## Invented, fitting (the author's rule of 2026-12-07)

The tale describes her face, complexion, eyes, slim tigress-like carriage, living ropy hair hanging "well below her knees", knotted serpent-head ends,
hypnotic stare, feline leap, and crawling severed braid, and leaves her living dress undescribed; so:

1. **Her dress**: a slim, high-collared long dark charcoal-black dress of 1916 and dark laced boots (keeping the frames' dark clothes
   and boots, fitting the tale's period, and avoiding the nude painting's framing).
2. **The ten hair-ropes' arrangement**: two thicker main braids and eight knee-length ropy strands so every blow and the crawling-off
   death (`braidR`) read cleanly at game resolution.
3. **The staging of her dance, her tresses' sweep and her braid's long sweep** (`gorgon_portrait` re-staged ¶), plus her feline walk,
   idle hair-twitching, flinches, stagger and death (she collapses as the severed main braid detaches and crawls off into the dark).

## Tripo

**Recommended: yes (body only; hair built by hand).** Text to model, family `hd`, `v3.5-20261108`, textured, biped rig fitted to our
kit with a jaw bone added (the dress's hem flared in the mesh, no cloth columns), our own decimation to 14,000 / 6,800 / 3,000 triangles on a 1024 px page. **Tripo generates
her body in the dark 1916 dress with her hair pulled close to the scalp**, and all ten living ropy hair-strands and knotted main braids
are modelled and rigged by hand from the scalp so they never fuse to the back, whip cleanly to 2.6 m, and detach to crawl away in
`death`. The prompt (to be sent exactly; key `s11-medusa_gorgon-a-<date>`):

> A sinister young woman of 1916 from a classic Gothic horror tale, full body, standing upright in a symmetric A-pose, arms held away
> from the body, slim and graceful in posture like a tigress. Deep olive-ivory pale complexion, small classically regular cold
> features, large very dark haunting eyes with no glow, dark lips, jet black hair pulled sleek and tight close to the skull with no
> loose hair hanging down (hair tendrils will be added separately). Dressed in a slim, austere, high-collared long dark charcoal-black
> period gown of 1916 reaching to dark laced ankle boots, long tight sleeves, long slim hands with dark nails. Grim realistic Gothic
> horror portrait, unsettling and composed, not cartoon, not cute.

Negative prompt: `snakes, reptile scales, green skin, glowing white eyes, long loose hair, flowing hair, tentacles, nude, revealing
clothes, modern clothes, jewelry bright, crown, horns, wings, smiling, cartoon, cute, anime, base, pedestal`
