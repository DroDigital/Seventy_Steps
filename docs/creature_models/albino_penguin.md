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
| its eyes | "virtual eyelessness"; "atrophied their eyes to mere useless slits" | `eyes: 0`, "no eyes" | **no eyeballs and no glow**: only two sunken, pale atrophied skin slits on the sides of the head (`EYE_LIGHTS.albino_penguin = null`) |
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

(As first painted; what it wears now is the last section.)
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

## How it was made (Phase 13a, 2026-12-16)

**Tripo** (text to model, family `hd`, `v3.5-20261108`, textured, unrigged; the exact prompt and negative prompt above):

- `s13-albino_penguin-a1-20261216` (task `01a2800b-022d-7142-aaaa-200991568ae1`, model `01a2800c-4d46-7726-955f-e705cc796c93`,
  export `01a2800c-df1b-7149-86de-f6a0c38e3feb`), **kept on the first generation**: a heavy, grotesque six-foot overgrown king penguin
  standing upright facing straight ahead with long paddle flippers cleanly separated from the barrel flanks, two broad pale-pinkish
  webbed feet flat on the ground, stiff wedged tail behind, strong pale-grey beak, and two sunken pale-pinkish atrophied eye-slits
  with no eyeballs. Exported as GLB, unpacked with `glb_plain.mjs`, and brought via `tripo_body.py albino_penguin <plain.glb> --ahead x`.

**Changes by hand** (`tools/creatures/creatures/albino_penguin*.py`):

1. **Size and centring** (`albino_penguin_body.py`): grown to 1.80 m (inside its 1.805 m `cone` capsule; `HEIGHT, RADIUS = 1.805, 0.494`)
   and shifted by `DX = 0.005 m, DZ = 0.12 m` so the barrel centres over `(0, 0)` with the broad webbed feet planted slightly forward.
2. **Skeleton**: our own **24-bone** penguin skeleton (`albino_penguin.py`): core and head (10 bones: `root`, `hips`, `belly`, `spine`,
   `chest`, `neck`, `head`, `jaw`, `tail0`, `tail1`), flippers (6 bones: `flipperUpper/Mid/Tip` L/R), and short legs & webbed feet
   (8 bones: `thigh`, `shin`, `foot`, `toe` L/R).
3. **Weights by region** (`albino_penguin_body.py`): flippers isolated along the exact measured air-gap midpoint between flank and
   paddle (`y = 0.40..1.18`) so flapping flippers never pull torso flank vertices; lower mandible (`jaw`) hinged under the beak slit;
   short legs and broad webbed feet weighted below `y = 0.30`; stiff wedged tail behind `z = -0.28`.
4. **Page and paint** (as first built; now the last section): Tripo's texture reprojected onto the 256 px page, compressed to `MEAN_LUMA = 0.33`
   and capped at `MAX_LUMA = 0.45` (the initial 0.54 luminance pass bloomed to flat white under the investigator's lantern), with AO
   hollows deepened, subtle damp cool-grey staining near the lower belly/tail/ankles, cool horn-grey beak shading, pale-pinkish
   webbing and eye-slits preserved, and strictly **zero emissive glow anywhere** (`EYE_LIGHTS.albino_penguin = null` and
   `MODEL_TONE_SHARE.albino_penguin = 0.22` in `src/data/creatureFx.ts`).
5. **Footfalls and harmless status**: keeps `attacks: []` (`damage: 0`, exempt harmless in `tests/foesStrike.test.ts`); added
   `OWN_STEP.albino_penguin` in `src/data/creatureSteps.ts` (`smack`, gain 0.45, pitch 0.72, `feet: { hind: 2, fore: 0, walk: 0.24, run: 0.36, soft: true }`)
   so its broad webbed waddle is heard on snow and cavern stone.

**Numbers** (as built; now the last section): **5,000 / 2,500 / 1,150** triangles across three LODs; **24 bones**; one **256 px** page (91 texels/m, 64% used, density
0.75–1.92 of median, worst pull 1.42); 335,496 bytes; **10 clips** (550 frames, 0 warnings; `guardBreak`/`parried` borrow `stagger`,
`evade` borrows `run`); 1.80 m tall in its 1.805 m capsule. Baked hurt shape (`hurt_bake.mjs albino_penguin`): 23 capsules, 5 clips,
4,792 bytes.

## Clips

`idle` (240 frames: slow heavy chest breath, blind listening head-cocks side to side, slight flipper shifts, occasional beak gape),
`walk` (48: heavy side-to-side penguin waddle on `footL`/`footR` markers, stride 0.42 m), `run` (28: frantic panic waddle-flee pitched
forward with flippers flapping awkwardly and beak open, stride 0.64 m), `turn` (40: waddling shuffle round on the spot, 0.75 rad), four
hurts (20 each), `stagger` (34: reels back onto its stiff wedged tail with flippers thrown wide), and `death` (80: rears back and
topples heavily sideways onto its right flank, flippers twitching flat before falling still).

## Proof

Photographed in the game (`tools/creature_shots.mjs`, 2026-12-16), the model on the left, its old sprite on the right:

![four sides and two quarters by moon](albino_penguin_turn_moon.png)
![the same by the investigator's lantern](albino_penguin_turn_lantern.png)
![motion strips at 3/4 view by lantern: walk (0, 12, 24, 36); panic run (0, 7, 14, 21); death side-tumble (10, 24, 38, 58)](albino_penguin_motion.png)

**Look pass**: first pass at `MEAN_LUMA = 0.54` blew out to bloomy white under the lantern and pulled a triangle of torso flank when the
flippers lifted in `run` and `death`. Lowering `MEAN_LUMA` to `0.33` with `MODEL_TONE_SHARE = 0.22` gave crisp matte bone-white / cool
pale-grey plumage under both moon and lantern with zero bloom and clearly legible sunken eye-slits; isolating flipper weights along the
exact measured air-gap midpoint removed all flank stretching across `walk`, `run`, and `death`.

## What I could not judge

- **Self-hit advisory in `death`**: `body` and `footR` overlap up to 8.0 cm while lying collapsed on its right flank (advisory; zero
  faults across all active clips, with a single-frame 2.8 cm brief touch on `body`/`footL` in `run`).
- **Motion in play**: verified from stills and motion strips, not a live snow-march run across the Mountains of Madness.

## Its own texture again (2026-12-24; overtaken by the last section)

At the author's word (2026-12-24) the page is Tripo's own texture (`albino_penguin_paint.py`, `tripo_page.worn`): the layered down, the horn-grey beak,
the fleshy pink of the feet and the closed eyes. The light Tripo painted in is evened, and its middle held at .39 so that white down does not burn by the
lantern. Put right by "combined albinism" and "white": the down's faint cast goes 0.6 of the way to a bone white, the pinks spared. Nothing is painted
over it, and nothing glows.

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the picture Tripo AI made with its body, on its own unwrap and in full colour (`albino_penguin`, 2048 px a side), on one sheet of 2048 × 2168: 813
texels to the metre where the baked page had 93. The few triangles that no cut could put right, 0.9 % of its surface, wear a picture sampled anew from the
original's own colours (`albino_penguin_laid.jpg`). Cut along the picture's islands, its three levels have 9,222 / 4,270 / 2,060 triangles (they had 5,000 /
2,500 / 1,150); shape, bones, clips and hurt shapes are as they were. The file is 646 kB (was 335).

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

All of it is the generator's: it has no mend, and its painter draws nothing. So its light is no longer evened and its down no longer goes to one bone white:
the back keeps its faint cold and the breast its faint cream, and the lids and the feet are a plain pink. Both are white enough for "combined albinism". It
has no eyes, only the closed lids, and nothing of it is lit. Seen and left: by the lantern the left of its breast goes nearly flat white, and the tips of its
flippers and its tail are dark.
