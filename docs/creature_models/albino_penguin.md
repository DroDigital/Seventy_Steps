# The Blind Albino Penguin

Phase 13 on paper (2026-12-16; docs/CREATURE_REVIEWS.md §30); **decided** the same day ("Decided (2026-12-16, Phase 13)": harmless
`attacks: []` kept, atrophied eye-slits only, `OWN_STEP` webbed footfalls added, Tripo HD unrigged on 24 bones; Phase 13a). A standard
(harmless) creature of the Mountains of Madness (`src/data/entities/lesser.ts`, `skirmisher`, `flee: 1`, `range: [4, 8]`, `aggro: 8`,
`attacks: []`, `voice: 'squawk'`), met in
the realm's spawn table (`regions.ts`: weight 3), at the Bridged Towers (`monumentsDeep.ts`), in the `penguin_march` wanderers
(`wanderers.ts`: 5 to 8 birds marching blind across the snow), and in the Elder City (`dungeonsDeep.ts`: arcade, tunnels ×3, gallery ×2).
Nothing here changes a number in the game; it keeps `attacks: []` (the harmless exception in `tests/foesStrike.test.ts` `MIND_ONLY`).

## The tale's words

*At the Mountains of Madness* (*Astounding Stories*, Feb.–Apr. 1936), chapters VIII, X and XI (read on literature.org and
yankeeclassic.com; exact URLs in docs/CREATURE_REVIEWS.md, "Quotations and sources (Phase 13)"). Quotations are short; the rest is in my
words with the chapter.

- **Size and shape** (VIII, X). The birds that stayed behind in the Elder City's dark tunnels are "the great, grotesque penguins" (VIII).
  When Dyer and Danforth meet them in the subterranean abyss, one "white, waddling thing was fully six feet high" (X)—"only a
  penguin—albeit of a huge, unknown species larger than the greatest of the known king penguins, and monstrous in its combined albinism
  and virtual eyelessness" (X).
- **Albinism and blind eyes** (X). Generations in "perpetual blackness had destroyed their pigmentation and atrophied their eyes to mere
  useless slits"—"eyeless albinos of the same unknown and gigantic species", white and pale throughout.
- **Voice and tracks** (X, XI). Their cry is the "raucous squawking of a penguin" (X), and in terror of the shoggoth they flee
  "squawking and screaming and displaying signs of a panic" (XI). They leave "occasional penguin tracks" across the cavern floors (X).
- **Temperament** (X, XI). Toward men they are "indifferent and unheeding", showing a "manifest indifference of the trio to our presence"
  (X). Though "Penguins, attacked in a body, retaliate savagely with their beaks", "the huge birds we had seen appeared to be singularly
  peaceful" (XI).

| | the tale says | the sprite says | the model does |
|---|---|---|---|
| its body and height | "fully six feet high" (~1.83 m); "larger than the greatest of the known king penguins"; "white, waddling thing" | "a tall, blind, pale grey-white penguin with a smooth body and no eyes" (`cone`, `pallid`, `scale: 1.9`, `eyes: 0, limbs: 0`) | a six-foot (~1.80 m) heavy, grotesque king-penguin body standing upright on two broad webbed feet, tapered smooth torso, heavy long flippers at its sides, thick neck and strong tapered beak |
| its colour | "combined albinism"; "perpetual blackness had destroyed their pigmentation"; "white" | `palette: 'pallid'`, "pale grey-white" | bone-white and pallid pinkish-grey plumage (matte, cold-shaded, never snow-bright neon), pale fleshy-pink webbing and pallid horn-grey beak |
| its eyes | "virtual eyelessness"; "atrophied their eyes to mere useless slits" | `eyes: 0`, "no eyes" | **no eyeballs and no glow**: only two sunken, pale atrophied skin slits on the sides of the head (`MODEL_EYES.albino_penguin = null`) |
| how it moves | "waddling thing"; leaves "occasional penguin tracks"; panics and flees the shoggoth | `cone` (`FEET.cone = null` in `creatureSteps.ts`), `flee: 1`, `speed: 1.6` | heavy side-to-side penguin waddle on its two broad webbed feet, flippers held out for balance when fleeing (`OWN_STEP` footfall contacts proposed: question 4) |
| its temperament and blows | "indifferent and unheeding", "singularly peaceful" (retaliates only if attacked in a body) | `attacks: []`, `damage: 0` (`MIND_ONLY` in `tests/foesStrike.test.ts`); unused `foeBlows.ts` entry ("a flipper's slap") | keeps `attacks: []` (harmless exception under §10): flees, squawks, flinches, staggers and falls, never strikes back |
| its blood | red-blooded bird (kept for food by the Elder Things; slain in the tunnels) | `gore.ts`: `S('red')` | red blood (`S('red')`), matching the tale |
| its field note | (the game's words) "A blind white bird that wanders the dark galleries beneath the ice, going toward the sound of its own feet. Miserable things. Their ancestors were bred." | | fits the tale closely |

## Sheet

**Size and capsule** (`data/bodies.ts`, unchanged): `cone` (`[0.95, 0.26]`) at scale 1.9: **1.805 m tall, 0.494 m in radius**. The tale's
"fully six feet high" is 1.83 m—a near-exact match to the 1.805 m capsule. The crown of the head stands at 1.80 m, the plump tapered
barrel chest about 0.85 m across at mid-belly, the long heavy flippers hanging down to knee height (~0.50 m) and swinging wide as it
waddles and panics, and the two broad webbed feet planted flat on the ground inside the 0.494 m radius.

**Budget**: standard enemy — **5,000 / 2,500 / 1,150 triangles**, **one 256 px page**, at most **64 bones** (128 cap).

**Body plan**: `jointed`, unrigged Tripo HD body on **24 bones of our own** (brought with `tripo_body.py --ahead`; Tripo's biped rig
would stretch a penguin's short legs and pin its flippers like human arms):

- **Core and head** (9 bones): `root`, `hips`, `belly`, `chest`, `neck`, `head`, `jaw` (lower mandible for the raucous squawk and
  panic cry), and `tail0`–`tail1` (the stiff wedged penguin tail-prop).
- **Flippers** (6 bones): `flipperUpperL/R`, `flipperMidL/R`, `flipperTipL/R` (heavy, stiff-edged paddles—three bones each so they flex
  and flap during panic flee and hurt flinches without rubbery bending).
- **Legs and webbed feet** (9 bones): `thighL/R`, `shinL/R`, `footL/R`, `toeL/R` (short, set far back so the walk rocks side-to-side in
  a genuine waddle; `footL`/`footR` plant flat on the snow and cavern stone).

**Its model must have**:

| name | kind | where | used by |
|---|---|---|---|
| `body` | part | the tapered albino torso and wedged tail | struck; waddle rock, hurt flinches, heavy side-collapse in death |
| `head`, `jaw`; `beak` | parts, anchor | the blind head with sunken atrophied eye-slits and heavy beak | `squawk` voice (`beak`), curious head-cock in `idle`, frantic open-beak panic in `run` (`flee`), `SEVER` |
| `flipperL`, `flipperR` | parts | the long heavy pale flippers | balance in `walk`, frantic flapping in `run`, `SEVER` |
| `footL`, `footR` | parts, anchors | the short legs and broad pale webbed feet | planted waddle contacts (`OWN_STEP` proposed: question 4), `SEVER` |

**What never rests**: the heavy chest breathes slowly; the head turns and cocks side to side listening in the dark (blind, orienting by
sound: *"going toward the sound of its own feet"*); the flippers shift slightly at its sides.

## Its blows (as in `src/data`, and §10 exemption)

**As it stands in `src/data/entities/lesser.ts`**: `attacks: []`, `damage: 0`, `skirmisher` (`flee: 1`, `range: [4, 8]`, `aggro: 8`). It
is explicitly exempted in `tests/foesStrike.test.ts` (`MIND_ONLY`: *"the harmless"*).

**Proposed under §10**: **keep `attacks: []`** (question 4). In the tale, Dyer notes *"the huge birds we had seen appeared to be
singularly peaceful"* and *"indifferent and unheeding"* to men; giving them hostile blows would break both the tale's pathos and the
game's existing `penguin_march` encounters. The model therefore carries carried clips (`idle`, `walk`, `run` [panic waddle-flee], `turn`),
four `hurt` clips, `stagger` (`guardBreak`/`parried` borrowed), and `death` (heavy side-tumble, flippers twitching flat)—no attack clips.

**Footfall note**: `src/data/creatureSteps.ts` has `FEET.cone = null` (silent glide for Yithians and cones). Because the penguin waddles
visibly on two broad webbed feet and the tale notes *"occasional penguin tracks"*, adding an `OWN_STEP` entry for `albino_penguin` (soft
webbed slap on snow/stone) is proposed in question 4.

**Severed** (`SEVER`): a killing cut may take `head`, `flipperL`, `flipperR`, `footL` or `footR`.

## Invented, fitting (the author's rule of 2026-12-07)

The tale gives its species (giant king-penguin-like, six feet tall), albinism, atrophied slit eyes, raucous squawking, waddling gait,
tracks and peaceful indifference; left to invent:

1. **Exact plumage and bare-part tints**: cold chalk-white down darkened to dirty pale grey along the belly and lower tail (from
   wandering dark damp tunnels), pallid greyish-pink feet and flipper edges, pale bone-grey beak, and faint pink-grey skin inside the
   atrophied eye-slits.
2. **Listening idle**: subtle side-to-side head cocks in `idle` so its blindness reads immediately without eyes.
3. **Panic flee and fall**: wings half-raised and flapping awkwardly as it waddles fast away in `run`, and its heavy topple onto one
   flank in `death`.

## Page and paint

One 256 px page. Matte bone-white and pale cool grey plumage—kept below 0.78 luminance so snow light and the investigator's lantern never
blow it to flat white—with darker cool-grey feather seams down the back and flanks, soiled pale grey near the tail and feet, pallid
flesh-grey webbed feet, pale horn-grey beak with dark nostril grooves, and sunken pale-pinkish atrophied eye-slits with **no eye pupils
and no emissive glow anywhere**.

## Tripo

**Recommended: yes.** Text to model, family `hd`, `v3.5-20261108`, textured, **unrigged** (our own 24-bone penguin skeleton brought with
`tripo_body.py --ahead`), our own decimation to 5,000 / 2,500 / 1,150 triangles on a 256 px page. Up to five generations: keys
**`s13-albino_penguin-a1-<date>` to `a5`**. The prompt to be sent exactly:

> A gigantic, grotesque blind albino penguin standing six feet tall, from H. P. Lovecraft's "At the Mountains of Madness", full body,
> neutral symmetric upright stance facing straight ahead. Built like a monstrously overgrown king penguin with a heavy, smooth tapered
> torso, thick neck, strong long pale grey beak, long heavy paddle-like flippers hanging slightly out from its sides, short wedged tail,
> and two broad webbed feet planted flat on the ground. Complete albinism: matte bone-white and pallid grey-white plumage stained slightly
> damp grey near the feet, pale pinkish-grey skin on the webbing. Strictly NO eyes: where eyes would be, only two small sunken atrophied
> pale skin slits closed over empty sockets. Grim realistic Antarctic horror, eerie and unnatural, grotesque, not cartoon, not cute.

Negative prompt: `eyes, eyeballs, pupils, glowing eyes, black feathers, orange beak, yellow patch, cute, cartoon, mascot, toy, plush,
smiling, bowtie, tuxedo, snow base, pedestal, wings feathered like eagle`
