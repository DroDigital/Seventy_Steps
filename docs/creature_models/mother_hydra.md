# Mother Hydra

Phase 8 (docs/CREATURE_MODELS.md §15), by §12's method and her decided table (docs/CREATURE_REVIEWS.md §12, decided 2026-12-06 under
the author's rule, "everything should be highly lore accurate", and amended by him on 2026-12-07: "If literally nothing-almost nothing
is described in the tale for either aesthetics or attacks, movements, etc. you may invent things but only if they are fitting"). A
colossus, 10.5 m; one fight with Father Dagon (`src/systems/seaBosses.ts`). Her files: `tools/creatures/creatures/mother_hydra*.py`
(the body, its clay, its poses, its clips, its blows, its stagger and fall, its page), her blows' data in `src/data/bossMovesDream.ts`,
her children's arms in `src/render/strikeArms.ts`, her stoop's hook in `src/render/models/modelPlayer.ts`.

## The tale, the sprite and the model

**The tale's words** ("The Shadow over Innsmouth", written 1931). Of her, one sentence, Zadok Allen's:

> "...the children shud never die, but go back to the Mother Hydra an' Father Dagon what we all come from onct..."

Nothing else is said of her: no shape, no size, no deed. She is what the Deep Ones "all come from", so she is given the body the tale
gives her kind, the narrator's sight of them on the Rowley road:

> "I think their predominant colour was a greyish-green, though they had white bellies. They were mostly shiny and slippery, but the
> ridges of their backs were scaly. Their forms vaguely suggested the anthropoid, while their heads were the heads of fish, with
> prodigious bulging eyes that never closed. At the sides of their necks were palpitating gills, and their long paws were webbed. They
> hopped irregularly, sometimes on two legs and sometimes on four. I was somehow glad that they had no more than four limbs. Their
> croaking, baying voices, clearly used for articulate speech, held all the dark shades of expression which their staring faces lacked."

> "...the bobbing heads and flailing arms were alien and aberrant..."; "...the ground almost shaking with their alien-rhythmed
> footfalls..."; "...flopping, hopping, croaking, bleating..."; "half ichthyic and half batrachian in suggestion".

Her frames (`canonLooks: false`) were a many-headed sea serpent of the Greek name: heads on necks, tentacles, coils. None of it is in
the tale, and the decided table drops all of it.

| | the tale says | the sprite said | the model does |
|---|---|---|---|
| her body | of her, nothing; of her kind, "vaguely suggested the anthropoid"; "no more than four limbs" | a serpent's trunk, several heads, tentacles | a Deep One's body at 10.5 m: a trunk, two arms, two legs, one head; no tentacle, no second head, no coil |
| her head | "the heads of fish, with prodigious bulging eyes that never closed" | serpents' heads | a fish's head, deep and blunt, set low between the shoulders with no neck to speak of; a wide mouth round its fore end on a shovel jaw; two great pale eyes standing out at its sides, unlidded (they never blink in any clip) |
| her gills | "At the sides of their necks were palpitating gills" | | at the sides of the neck, three leaves a side, on bones of their own: they open and close in every clip and stand out when she calls |
| her paws | "their long paws were webbed" | | long arms to broad webbed paws (the wrists hang below the knees), the fingers long, the web between them; long flat feet, three toes, webbed |
| her hide | "a greyish-green, though they had white bellies ... mostly shiny and slippery, but the ridges of their backs were scaly" | green and violet scales | greyish-green, mottled, darker down the back; the belly, the throat, the palms and the soles white; a wet sheen painted where she faces the sky; a scaled ridge down the back |
| how she goes | "hopped irregularly, sometimes on two legs and sometimes on four" | it swam upright | carried crouched on two legs; she goes by hops, both feet off the ground all but together and not quite in time; she comes down onto all four where the fight opens her head, at her phase's change and at her arrival |
| her voice | "croaking, baying voices" | | at her phase's change, on all four, the jaw wide and the gills shaken; her hop begins on a croak; her recorded lines are unchanged |
| her children | "the children shud never die, but go back to the Mother Hydra" | three tentacles out of the ground | three marks, no bodies: at each three long webbed arms of a man's size break the water, flail and go under ("bobbing heads and flailing arms") |

## Invented, fitting (the author's rule of 2026-12-07)

The tale describes nothing of her, so everything here is grown out of what it says of her kind and of the sea. Each can be struck out
without touching the rest.

**Her look** (what marks her ancient, and the Mother, beside a Deep One):

1. **A heavy, broad build**: the trunk wide and deep, the belly full, the haunches heavy, the head sunk between the shoulders. (A plain
   Deep One enlarged would be her kind's lean frame.)
2. **The gills grown to frills**: three leaves a side, the lowest the longest, standing out from the neck. (The tale: gills "at the
   sides of their necks"; their size is mine.)
3. **The ridge of the back tall**: a row of seven blunt scaled plates from the nape to the hips. (The tale: "the ridges of their backs
   were scaly"; plates standing from it are mine.)
4. **A crust of sea growth**: eight lumps of barnacle and shell on the shoulders and down the back, unlike on her two sides, and a
   scatter of pale pitted crust between them.
5. **The throat's pouch** under the jaw, which fills before she spits or calls. (Her kind is "half batrachian in suggestion"; a frog's
   throat is where that led.)
6. **The eyes' colour**: pale yellow with a black pupil. (The tale gives their size and that they never close, not their colour.)

**Her blows** (the tale gives her none; each is staged on what her kind's body is said to have and do):

7. **The clasp**: both webbed paws spread wide and brought together on the ground before her.
8. **The sweep of the paws**: one long arm swept flat over the ground from her right round to her left, then the other back, the whole
   trunk turning with it from the planted feet.
9. **The hop as a blow**: she sits into her haunches, leaps, and lands on all four; the ground about her landing wounds, and a wash
   of water goes up from it (the tide's burst her blows already had; no pool is left).
10. **The call**: she draws up, the throat full, the head back, the jaw wide and the gills stood out; her children's arms answer.
11. **The gout of sea-water**: the throat filled, the head drawn back, then thrust forward and low with the jaw wide; two gouts,
    each a heavy head of water with foam on its brow, and the pools they leave drawn as water.
12. **Going under and rising**: she goes down onto all four and sinks until only the back, the ridge and the eyes show, the water
    drawn down after her (the game's pull, drawn as her tide and not as a funnel); then she rises whole, the arms flung up and out and
    brought down on the water all round her.

**Her motion** (where the tale is silent):

13. Her breath: three slow breaths in her idle, the trunk rising on each; the head carried slowly from side to side.
14. Her turn (a shuffle round on the spot), her four flinches, her stagger (the trunk thrown back, the paws flung up).
15. Her arrival: from all four, low, the head comes up first and she draws herself onto two legs, the gills opening.
16. Her fall: struck, she sways, goes down onto all four and under, turning as she goes, the head last (her death's own words in
    `src/data/bossDeathsDeep.ts`: "She sinks into a whirl of the deep she rose from, turning as she goes under").
17. Her stoop: sitting on all four as a frog sits, the haunches back between the splayed knees, the arms propped straight before the
    feet, the head low before her.

## Sheet (§12.1)

**Size and capsule** (data/bodies.ts, unchanged): 10.5 m high, 3.15 m in radius.

**How she is made at her size**: the kits (`biped.py`, its gait and its blows) hold a man's metres, so her joints, her clay and every
clip are written for a body 1.8 m tall and made K = 10.5 / 1.8 times as great: the skeleton, the clay, the anchors, a clip's offsets
and its stride are multiplied; a pose is turns, which are the same at any size. The skin's sharing between bones (0.035 m for a man) is
multiplied too. The gates are not: the self-hit gate's depth (1.5 cm), its margin and the seams are the same metres for her as for a
man, so she is held about six times as strictly for her size.

**Bones** (32): a plantigrade biped (`biped.py`) with hands of a thumb and two webbed fingers and feet of webbed toes, a jaw, and
three bones of her own: `gillL`, `gillR` (the frills, children of the neck) and `throat` (the pouch, a child of the jaw), each on a
chain that never rests. Parts (16): hips, chest, head (with the gills), jaw (with the throat), each arm, forearm and hand, each thigh,
shin and foot. Anchors: the eyes, `muzzle`, `mouth` (where the water leaves her), `brow`, the gills, the palms, `clawL`, `clawR` (the
first fingers' tips: the web's edge, what a sweep strikes with), the heels, balls and feet, the knees, `belly`. Nothing is severed: she
goes under whole (`SEVER = {}`).

**Hurt zones**: unchanged, and not from her model's parts (the machinery reads a colossus's zones from her assembly's bands,
`src/systems/hurt.ts`, and their breadths from her old frames, `REVIEWED_BODY`): legs to 0.34 of her height, torso to 0.72, head above;
stooped, the head's zone is a column before her, 1.1 m ahead and up to 4.5 m. Her `stoop` puts her head there: low before her, on all
four (see `mother_hydra_acts.png`, its first picture).

**Her page** (1024 px, painted in code, `mother_hydra_paint.py`), brought to her old frames' lightness (`REVIEWED_MATTER`, which the
game still tones her by). Nothing keeps its own light.

**The budget**: 19,000 / 9,000 / 3,600 triangles (a horror's: check.py has no colossus's kind), one 1024 px page at 63 texels to the metre (58% used), 1,901,992 bytes.

## Clips (§8)

Twenty-two clips, 1,864 frames. **Carried**: `idle` (5 s), `walk` (the hop: two seconds a hop at her pace, 5.25 m), `run` (the same hop, longer and quicker: 7 m in a second and a half), `turn`, four hurts. **Her own**:
`stagger`, `death`, and her eight blows below. **Laid over whatever plays**: `stoop` (a loop: mixed in while the simulation holds her
head open, `stooped`, and out again when it lets her rise), `speak` (by her voice's loudness), `phase` (she drops to all four and gives
her kind's voice), `arrive` (her arrival, bidden by her scene). At any speed she hops: the tale gives her kind no other gait.

## Her blows (as decided)

Each on its move's frames from the game; what strikes is within 0.15 m of the game's hit sphere on every frame the blow is open
(check.py), and what she looses leaves her mouth where the game looses it.

| move | was | frames | strikes on | the game's volume | what strikes (`by`), from | deepest inside the volume's edge |
|---|---|---|---|---|---|---|
| `hydra_clasp` | the same | 93 | 41 to 47 | reach 8.29 m, radius 3.87 m, arc 30 | both hands (`hands`) | 0.47 m inside at the worst frame |
| `hydra_hop` | `hydra_brine` (a pool; removed) | 100 | 46 to 54, carried 5.17 m on 40 to 54 | about her, radius 6.08 m, all round | her haunches (`thighs`) | 3.49 m inside |
| `hydra_paws` | `hydra_heads` | 60 | 38 to 50 | reach 12.16 m, radius 3.87 m, arc 100 to -100 | the right hand's claw (`handR`) | 0.78 m inside |
| `hydra_paws_2` | `hydra_heads_2` | 70 | 18 to 30 | the same, arc -100 to 100 | the left hand's claw (`handL`) | 0.78 m inside |
| `hydra_spawn` | the same; marks drawn as arms | 94 | marks on 40 | three marks that seek | `jaw`, from `mouth` (her call) | none: the ground strikes |
| `hydra_spit` | the same; a gout of sea-water | 77 | looses on 36 | two bolts, spread 24, pools of 3.06 m | `jaw`, from `mouth` | 0 cm from where the bolt leaves |
| `hydra_depths` | the same | 83 | none | she goes under | `chest` | none |
| `hydra_depths_burst` | the same | 73 | 16 to 22 | about her, radius 8.93 m | both hands (`hands`) | 0.57 m inside |

No number of a kept blow moved. The hop is the one new blow: a `dive` with a tell of 46 frames, 8 frames open, reach 0, radius 1.1
(6.08 m at her size), all round, carried 2.2 (5.17 m), power 1.1 (38), in the brine's place at the brine's weights (1, then 2).
The sweep's volume is centred 12.16 m out and her claws reach about 9.3 m: they are in its inner edge only, as her heads' were not
either; the volume is the game's and was not mine to shrink.

## Proof (§13)

`build.py mother_hydra --redo all`: every seam clean, every clip of the twenty-two clear of itself (the deepest touch 0.0 cm, 1.5
allowed). `check.py mother_hydra`: clean (two notes: `guardBreak` and `parried` play `stagger`). In the game (`?arena`, by the
photograph tool at `--gap 16 --dist 30 --h 6 --aim 5`): `mother_hydra_turn_moon.png`, `mother_hydra_turn_lantern.png` (the model left,
her old sprite right), `mother_hydra_strike.png` (clasp, sweep, the hop in the air and landed, the burst, with the game's volumes;
the gout leaving), `mother_hydra_acts.png` (stooped; the phase's drop and cry; the fall; her children's arms about the investigator),
`mother_hydra_page.png` (her page). Tests: `tests/motherHydra.test.ts`.

## What I could not judge

- Whether she reads as a Deep One or as a frog. The tale gives the fish's head, the bulging eyes, the gills, the webbed paws and
  the hop; at 400x225 the squat, the white belly and the wide mouth read frog first. The author's eye is wanted.
- Her old sprite was an armoured, clawed thing with a lit crest; the model is the tale's body and far plainer. The game still tones
  her by the old frames' matter (`REVIEWED_MATTER`), so her page was brought to that mean; a review should set her own.
- The arena's pillars stand between the lens and a body of her size in most pictures; nothing was photographed in her own water.
- Her children's arms are small and dim under the burst's light: I could see them rise, not judge their web.
- Her levels of detail and the gates are a horror's in a man's metres; none was fitted to a colossus.
- Motion was judged from still frames only: no video was made.
