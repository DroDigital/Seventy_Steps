# 76. The Other Gods

[Phase 20 attack review](../CREATURE_REVIEWS.md#76-the-other-gods) · `other_gods` · horror · design for review

In [The Other Gods](https://www.hplovecraft.com/writings/texts/fiction/og.aspx) nobody sees them. Barzai the Wise climbs
Hatheg-Kla to look on the gods of earth, and those he hears dancing are not the gods of earth. Atal, below him, learns
it from the cry alone: “The other gods! The other gods! The gods of the outer hells that guard the feeble gods of
earth!” There is a “loathsome laughing” in the dark, “an eclipse foretold in no books of men or of earth’s gods”, slopes
that “shoot up endlessly into the black heavens”, and then “Merciful gods of earth, I am falling into the sky!” What is
left is “a curious and Cyclopean symbol fifty cubits wide, as if the rock had been riven by some titanic chisel”.

What they are is said in two other places. [The Dream-Quest](https://www.hplovecraft.com/writings/texts/fiction/dq.aspx)
has them at Azathoth’s flutes and drums, “to which detestable pounding and piping dance slowly, awkwardly, and absurdly
the gigantic ultimate gods, the blind, voiceless, tenebrous, mindless Other Gods whose soul and messenger is the
crawling chaos Nyarlathotep”, and says that they “have grunted as they rolled and tumbled mindlessly”.
[Nyarlathotep](https://www.hplovecraft.com/writings/texts/fiction/n.aspx) calls them “gargoyles”. Their young, “the
nameless larvae of the Other Gods”, are “shapeless black things” that “lurk and caper and flounder”, “feeling about with
slimy paws”, “and like them are blind and without mind”. Falling through the same dark Carter meets “sightless feelers”
and “slimy snouts”.

| The tale says | The sprite says | The model does |
|---|---|---|
| “tenebrous” | Pink-grey, wet sinew. Frames 2396, 2409, 2405, 2401, 2402, 2403. | **Nearly black.** It is made out by its wet edge against the sky. The pink-grey stays only in the soles, the palms and the inside of the snout. |
| “blind” | No eyes, but a red open middle like one | No eyes and no sockets. It turns to a sound a moment late, and turns too far. |
| “gigantic” | 5.4 m, on two swollen feet | Keep both. The feet are too large and the legs too short: that is why the dance is awkward. |
| “slimy paws” (the larvae) | Four hooked tentacles | Four long arms that end in blunt wet paws, never quite the same length. |
| “sightless feelers”, “slimy snouts” | A crown of feelers | Keep the crown. Under it a blunt snout without a mouth. |
| “voiceless” | A red hollow | No mouth. What is heard is their weight, and the flutes. |
| “dance slowly, awkwardly, and absurdly” | None | **It never stops dancing.** Every blow is a step of it. |
| “gods”, always many | One | One is fought. From 50% the others of the dance are seen in the dark (decision 3). |

## Body, contact and motion

**H / R / aim** 5.400 / 1.320 / 3.240 m, `k` 2.842 (√k 1.686). 3,700 HP (4,600 proposed), 800 poise, damage 60, speed
2.6, aura 7, sanity damage 16. Gore `none`. About 90 bones: two legs of four each with a broad foot, a trunk of six that
bends the wrong way at one joint, four arms of six with a paw, a snout, twelve feelers of three.

It is too heavy for its legs and it does not know it. The weight goes over one foot, the trunk comes after it a beat
late, the arms last, and the head goes round once more when all the rest has stopped. The time is the flutes’, which are
not its own, and it is always a little behind. Seen alone, in silence, it would be funny. That is the tale’s “absurdly”,
and it has to be in the clips. Connect `paw_r`, `paw_l`, `paw_rr`, `paw_ll`, `foot_r`, `foot_l`, `trunk` and `snout` to
the blows in §76.

- **One step, one blow.** The two paws are one step, the two feet the next. Nothing begins from a stand.
- **The size must show.** At 5.4 m a blow needs 38 frames before it lands (docs/BOSS_WEIGHT.md). Today the first paw has
  33.
- **Reachable all round**: the feet fill the 1.32 m, and an arm hanging at rest comes down to 1.2 m.
- **No footholds for a walk beneath.** The legs are short and close; the body stays solid.
- It must read against the black sky of the summit: a cold rim from the eclipse, never a glow from inside.

A killing blow leaves no blood. It leaves a wet print of a paw, too large.

**How they are heard:** they are voiceless. Take the choral, the wail and the shriek off them. The feet are heard, the
slap and drag of the paws, a breath through a snout with no throat behind it, and far off, out of time, the flutes. One
shriek is kept, and it is not theirs: Barzai’s, a man’s, going upward (`othergods_scream`).

Current note: “The Other Gods, who guard the gods of Earth on Kadath. They are above all gods; they are not at all
gods.” They guard them, and the tale calls them gods throughout. New note: “The blind, voiceless, mindless gods of the
outer hells, who guard the feeble gods of earth. They dance, and it is not to any music of their own. Barzai the Wise
went up to look.”

## Shots and phases

- `cutscenesDeep.ts` keeps its 3.2 / 2.8 / 2.4 s and its captions. At 0.1 the cloud on Hatheg-Kla dances, and a part of
  the cloud is a leg. At 1.8 the thunder, the runes in the floor, and it stands in the riven symbol, one foot lifted. At
  3.4 the pipes, “out of time”, and it puts the foot down late. Named at 5.7.
- **At 50% the eclipse is whole.** The dance stops on a lifted foot. The rim of light goes round the summit and closes,
  and on every side, out beyond the crags where nothing can stand, the tops of others can be seen that have stopped on
  the same foot. Then all of them step together. Two seconds and a half; nothing wounds it: no blood.
- Those others are **shapes of the dark, not bodies**: drawn in the sky’s own shader, no collision, no blow, twice as
  tall as this one, never lit. They keep the time from then on. When a tremor comes, they have stamped too.
- **The fall** (`bossDeathsDeep.ts`) stays: the shadow sweeps across, the thunder, and the moon comes back. It rolls
  over its own feet, once, and does not get up because it is no longer there. Keep the epitaph.

## Invented, fitting

No tale draws one of them. The paws, the feelers and the snouts are the larvae’s and the void’s, which Lovecraft says
are like them; that the grown gods keep them is ours. So are the two legs (it dances, so it stands), the number of arms,
which is the sprite’s, and the 5.4 m. That the eclipse shows the others is ours; that they are many is his.

## Page and paint

One 1024 px page and 17,000 / 8,200 / 3,500 triangles. Hide like a wet slug’s, near black with a little violet in it,
folded at the joints; the soles and palms a dead pink-grey, worn smooth; grit of the summit pressed into the feet. No
light of its own, no eyes, no teeth, no red.

## Reference synthesis (2026-12-23)

Looked for on DeviantArt and ArtStation with eleven queries, and eleven more for the court they dance in: 513 results.
Clear pictures of them, of their larvae or of the dance were kept in the scratchpad, never committed. The ones that
settled the design:

| artist | picture | what it shows |
|---|---|---|
| Clone-Artist | [The Court of Azathoth](https://www.deviantart.com/clone-artist/art/The-Court-of-Azathoth-174134079) | “Lesser Other Gods”: a crowd of leaning trunk-like giants, so close that they are one wall. This is what 50% shows |
| HarlequinBlood | [In The Court of Azathoth](https://www.deviantart.com/harlequinblood/art/In-The-Court-of-Azathoth-350289983) | an upright body on one foot, the other leg thrown up over its head, too many little hands: this is the dance |
| GutsnGore13 | [Dance of the Three Deities](https://www.deviantart.com/gutsngore13/art/Dance-of-the-Three-Deities-904576351) | three dancers and the moon going out behind them |
| Le-caide | [larva of the other gods](https://www.deviantart.com/le-caide/art/larva-of-the-other-gods-706850915) | long jointed limbs with small paws; the head only a lump |
| KingsOfEvilArt | [Lovecraft - Nameless Larva of an Other God](https://www.deviantart.com/kingsofevilart/art/Lovecraft---Nameless-Larva-of-an-Other-God-395540894) | a larva without eyes, all feelers, sprawling |
| KingsOfEvilArt | [Lovecraft - Other Gods](https://www.deviantart.com/kingsofevilart/art/Lovecraft---Other-Gods-594036102) | two of them, and no two alike |
| Brainwronged | [Larvae of the outer gods](https://www.deviantart.com/brainwronged/art/Larvae-of-the-outer-gods-186361155) | a closed husk hanging in space |
| MaestroMorte | [The Other Gods](https://www.deviantart.com/maestromorte/art/The-Other-Gods-864150140) | the climber on the peak, very small, and the whole black sky open over him |
| Phantasm-D-Lagosa | [The Other Gods WIP2](https://www.deviantart.com/phantasm-d-lagosa/art/The-Other-Gods-WIP2-133151895) | a man on a ledge under a pale moon; the dark round it is all bodies |
| TheVaultsofMcTavish | [Necronomicon Page 143](https://www.deviantart.com/thevaultsofmctavish/art/Necronomicon-Page-143-438370043) | a blunt head with no eyes at all: how much is lost when they are |
| jackrezz | [Random Outer God I](https://www.deviantart.com/jackrezz/art/Random-Outer-God-I-404192116) | a body of swollen lumps nothing could stand up on |
| jsantiagogutierrez | [Court Of Azathoth](https://www.deviantart.com/jsantiagogutierrez/art/Court-Of-Azathoth-896404246) | a courtier all folds and tubes |
| hubertspala | [Cajoler of Azathoth](https://www.deviantart.com/hubertspala/art/INKTOBER-13---Cajoler-of-Azathoth-640468719) | a courtier in ink, bent, dripping |

**What they share, read against the tale:**

- **They lean, and they are crowded** (Clone-Artist, HarlequinBlood, GutsnGore13). None stands straight. A god that
  floats is not this one; a god that treads is.
- **A lump for a head** (Le-caide, KingsOfEvilArt’s larva). Many of the others have one great eye or a mouth full of
  teeth. The tale’s are “blind” and “voiceless”; left out.
- **A very small man under them** (MaestroMorte, Phantasm-D-Lagosa). The sky is not behind them. It is made of them.
- **What makes it frightening.** It is dancing, badly, and it has not noticed you. Then it steps your way because the
  dance does.

Draft Tripo prompt for the Other Gods (nothing is generated until the author has decided)

> A gigantic blind mindless dancing god, seen whole from the front, standing: a heavy sagging trunk on two very short
> thick legs with enormous swollen flat feet, four long heavy arms of slightly different lengths hanging clear of the
> body and ending in blunt wet paws without claws, a small lowered head that is only a blunt snout under a crown of
> thick short feelers. No eyes, no eye sockets, no mouth, no teeth. Near-black wet slug-like hide in deep folds, pale
> dead pink-grey only on the palms and soles. Clumsy, enormous, absurd and horrible, realistic. Neutral stance, feet
> apart, arms away from the sides. No horns, no wings, no tentacles, no clothes, no glow, no base.
