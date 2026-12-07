# The priest of the Esoteric Order of Dagon

Phase 9 on paper (2026-12-07; docs/CREATURE_REVIEWS.md, "Phase 9 on paper: Innsmouth"): its sheet, not built. A standard enemy of
Innsmouth (`src/data/entities/lesser.ts`, `caster`), met one at a time in the realm's table, in Y'ha-nthlei, at its places, and at the
head of the tide procession; it summons the Deep One. Nothing here changes a number in the game; the moveset below is the one it will
be built with (`src/data/foeMovesLesser.ts`, §10). Its blows are named `order_*`: `priest_*` is the Leng high priest's.

## The tale's words

"The Shadow over Innsmouth" (1936), checked by a script against the text. The narrator sees the priest first in the doorway of the
church basement:

> "clad in some peculiar vestments"; "the tall tiara he wore"; "the indeterminate face and robed, shambling form beneath it"; "that
> strangely diademmed priest"; and at the last, "that humped, tiaraed priest in the black church basement".

In the flight from the town, the Order's men on the road: "one figure was strangely robed, and unmistakably surmounted by a tall
tiara"; "Two of the figures I glimpsed were in voluminous robes, and one wore a peaked diadem which glistened whitely in the
moonlight"; "it seemed to me the creature was almost hopping"; "robed and tiaraed—seemed to progress in an almost hopping fashion".
Of the Order: "some of them had tall tiaras of that nameless whitish-gold metal". The tiara itself, as the narrator saw its like in
the historical society:

> "It was tall in front, and with a very large and curiously irregular periphery, as if designed for a head of almost freakishly
> elliptical outline." "The material seemed to be predominantly gold, though a weird lighter lustrousness hinted at some strange
> alloy". Its patterns: "some simply geometrical, and some plainly marine—chased or moulded in high relief".

What the Order does, Zadok: "the haowlin' night arter night from the churches an' Order o' Dagon Hall"; and how Obed Marsh called the
things up, with "a funny kind o' thingumajig made aout o' lead or something, that he said ud bring up the fish things from any place
in the water whar they might be a nest o' 'em. The idee was to drop it daown with the right kind o' prayers an' sech."

| | the tale says | the sprite says | the model does |
|---|---|---|---|
| its body | "robed, shambling form"; "humped"; "almost hopping" | "a tall figure" | a humped, stooping fish-frog under the robes, kin to the Deep One; it hops |
| its face | "the indeterminate face" | the hood's shadow | the Deep One's head, seen dimly under the tiara's brim: the bulging lidless eyes, the wide mouth |
| its robes | "peculiar vestments"; "voluminous robes" | "a heavy grey-brown robe with a long dark stole down the front" | voluminous vestments to the ground, in the frames' grey-brown with the dark stole (the tale gives no colour) |
| its head | "the tall tiara he wore"; "a peaked diadem which glistened whitely" | "a tall pointed, fish-like hood" | **the tiara, not a hood**: tall in front, its rim irregular and too wide for a man's head, whitish gold, chased with geometric and sea patterns |
| its hands | (none named) | "the hands hang at the sides" | webbed paws out of the wide sleeves, the Deep One's |
| its field note | (the game's words) "The Order's priests wear the tiara from the church on New Church Green and chant from behind a screen of others. Kill the singer and the song goes on." | | kept: it agrees with the tale |

## Sheet

**Size and capsule** (`data/bodies.ts`, unchanged): robed at a sprite scale of 2.3: 2.07 m tall, 0.46 m in radius; the tiara's peak
at the top, the humped body under it about 1.75 m.

**Body plan**: jointed, on the biped kit with the hop; the robes skinned to the legs and folding at the knee as Keziah Mason's skirts;
the tiara rigid on the head; the stole on two bones of its own. The skeleton fitted to the generated body by hand.

**Its model must have**:

| name | kind | where | used by |
|---|---|---|---|
| `handL`, `handR` | parts | the paws out of the sleeves | `order_paw` (right), `order_sleeves` (both), the call (the lead charm in the right) |
| `palmL`, `palmR`, `clawR` | anchors | | the strikes; the charm's drop |
| `tiara` | part, rigid | on the head | `order_bow` strikes with its peak (`tiaraTip` anchor) |
| `feet`, `hem` | parts | | `order_hop` lands on them |
| `mouth`, `jaw` | anchor, part | | the chant, the prayers |
| `charm` | prop part | hung at the right wrist | the call |

## Its moveset

It cast the library's bolt, summons and roar (0.9 of power, and the Deep One it calls). The tale gives it no blow of the body at all:
what it gives is the robes, the tiara, the hop, the howling and the lead charm dropped with prayers. So its close blows are invented,
and light: it keeps its distance as a caster (5 to 10 m) and strikes close only at one who comes in.

| attack | built on | its job | what does it | power | the tale |
|---|---|---|---|---|---|
| `order_paw` | `sweep` | quick blow | a webbed paw swept out of the sleeve | about 0.5 | invented |
| `order_hop` | `slam` | heavy blow | a humped hop onto the prey, the robes flung out | about 0.9 | "almost hopping" |
| `order_sleeves`, then `order_bow` | `combo`, then `combo_3` | chain of two | both robed arms flung down over the prey, then a deep bow that drives the tiara's peak into it | about 0.45, then 0.65 | invented, on "the tall tiara he wore" |
| `order_call` | `summon`, with sanity | from afar; brings the Deep One | it drops the lead charm on its cord to the ground and prays; a Deep One comes up where it falls | sanity about 0.3; the summons | "drop it daown with the right kind o' prayers an' sech" |
| `order_chant` | `roar` | on the mind, from afar | the Order's howling, its head thrown back, the tiara catching the light | sanity about 0.6 | "the haowlin' night arter night" |
| `order_rite` | `great_mark` (light) | from afar | the sea rises under the prey's feet where it points: one mark, late | about 0.6 | invented (the Order's rite at the water); replaces the old bolt |

- **Its budget**: about 3.1 of power where it had 0.9 and a summons, held by `tests/foeAfar.test.ts` (one priest, not a pack).
- **The summons in an own set**: `tests/foeMovesets.test.ts` takes a standard enemy's own blows to be close or from afar, and a
  summons is neither; a summons that also takes the mind (its prayers heard) is from afar (`fromAfar` in `data/foePace.ts`). If the
  engine cannot carry both on one blow, the test's list must name the priest's summons when it is built (the author's).
  `tests/foeFx.test.ts` rigs the priest's old `projectile`, `summon` and `roar`; it follows the new ids when built.
- **How it chooses** (`caster`): the call, the chant and the rite from 5 to 10 m, each in its turn; the paw, the hop and the chain
  only within 2 m; never twice running.
- **Its tells**: the paw's sleeve drawn back; the hop's crouch; the sleeves raised high; the charm swung out on its cord; the chant's
  head thrown back; the rite's pointing paw.

## Invented, fitting (the author's rule of 2026-12-07)

1. **Its body under the robes** as the Deep One's (the tale: "humped", "indeterminate face", "almost hopping"); the webbed paws.
2. **The robes' colours and the stole**, the frames', where the tale gives none.
3. **Every close blow**: the paw, the sleeves, the bow with the tiara.
4. **The rite**: the sea rising under the feet.
5. **The lead charm's look**: a rough lead weight on a cord, cast with signs (the tale: "a funny kind o' thingumajig made aout o' lead").
6. **Its motion**: the hop, the bowing, the chant's sway.

## Tripo

**Recommended: yes**, textured, the tiara generated with the body and then cut out by hand to ride its own rigid bone; its skin kept
to the kin's palette where it shows. The prompt (key `s9-priest-a-<date>`):

> A priest of the Esoteric Order of Dagon from H. P. Lovecraft's "The Shadow over Innsmouth", full body, standing in a symmetric
> A-pose, arms held away from the body. A humped, stooping fish-frog creature in voluminous heavy grey-brown vestments that reach the
> ground, a long dark stole down the front, wide sleeves; long webbed greyish-green paws out of the sleeves. On its head a tall tiara
> of whitish gold, tall in front, with a very large and curiously irregular rim made for a freakishly elliptical head, chased in high
> relief with geometric and marine patterns. Under the tiara an indeterminate fish's face, dim: bulging lidless eyes that never close,
> a wide mouth. Grim realistic dark horror, not cartoon, not cute.

Negative prompt: `hood, cowl, mask, staff, sceptre, armor, spiked crown, halo, wings, tail, tentacles, cartoon, cute, toy, smiling,
friendly, base, pedestal`
