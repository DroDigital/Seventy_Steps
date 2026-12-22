# 71. Rhan-Tegoth

[Phase 18 attack review](../CREATURE_REVIEWS.md#71-rhan-tegoth) · `rhan_tegoth` · great old one · design for review

[The Horror in the Museum](https://www.hplovecraft.com/writings/texts/fiction/hm.aspx), by H. P. Lovecraft for Hazel Heald,
has a photograph of it, and at the end the thing itself. “There was an almost globular torso, with six long, sinuous limbs
terminating in crab-like claws. From the upper end a subsidiary globe bulged forward bubble-like; its triangle of three
staring, fishy eyes, its foot-long and evidently flexible proboscis, and a distended lateral system analogous to gills,
suggesting that it was a head. Most of the body was covered with what at first appeared to be fur, but which on closer
examination proved to be a dense growth of dark, slender tentacles or sucking filaments, each tipped with a mouth suggesting
the head of an asp. On the head and below the proboscis the tentacles tended to be longer and thicker, and marked with spiral
stripes—suggesting the traditional serpent-locks of Medusa.” It is “Fully ten feet high despite a shambling, crouching
attitude”, “starting forward from a Cyclopean ivory throne covered with grotesque carvings”, and “In the central pair of its
six legs it bore a crushed, flattened, distorted, bloodless thing, riddled with a million punctures”. “It came to the earth
from lead-grey Yuggoth, where the cities are under the warm deep sea.” Behind a door it is a splashing, “a padding or
shuffling, as of great wet paws”, “a sniffing or snorting”, “a sudden baying, trumpeting noise”, then “a malign, determined
pounding like the strokes of a battering-ram” and “a black paw ending in a crab-like claw”.

| The tale says | The sprite says | The model does |
|---|---|---|
| “an almost globular torso”, “dark, slender tentacles or sucking filaments, each tipped with a mouth” | A squat tan-brown globe set with thorns, 2.6 m high and 3.9 m wide as drawn. Frames 2220, 2241, 2233, 2241m, 2229, 2230. | A dark globe under a living fur of small mouths that turn toward whatever is nearest. No thorns; the tan stays in the skin under the fur. |
| “six long, sinuous limbs”, “black paws and crab-like claws” | Two raised arms with black pincers, four clawed legs, suckers down the flanks | Six alike, long and bending all their length, each a wet black paw with a crab’s claw at the end. |
| “a subsidiary globe bulged forward bubble-like”, a “triangle of three staring, fishy eyes” | Three dark eyes in the globe itself | A second globe pushed out in front of the first, on no neck. Three bulging fish’s eyes, one above two, pale and wet, not lit. |
| “its foot-long and evidently flexible proboscis” | A trunk down to the floor | Half a metre at rest, on a body this size, and never still. It stretches to a metre in the stab. |
| “a distended lateral system analogous to gills” | None | Add them: three swollen folds at each side of the head, dark red inside, that fill before it trumpets. |
| “serpent-locks”, “spiral stripes” | None | Add eight about the head and under the proboscis, as thick as a wrist, striped in spirals, each with an asp’s blind mouth. |
| “In the central pair of its six legs it bore a crushed, flattened, distorted, bloodless thing” | None | In the first half it is still at its meal, and carries it (decision 6): a flat pale hide full of holes, folded small. Nothing tells you whose it was. |

## Body, contact and motion

**H / R / aim** 3.000 / 1.500 / 1.800 m, `k` 1.579 (√k 1.257). 5,100 HP, 1,000 poise, damage 54, speed 3 m/s, aura 5, sanity
damage 12. Three metres is the tale’s ten feet, crouched. The torso is about 1.9 m through, the head 0.9 m, each limb 2.6 m
from shoulder to claw. About 105 bones: five and two for the claw in each of six limbs, eight locks of four, five in the
proboscis, six in the gills, three eyes, the torso and head, eight fields of fur, three for the hide.

It shambles. In the first half the hind pair and the knuckles of the front pair carry it while the central pair holds its
meal against the belly; in the second all six carry it, and it goes lower, longer and quicker. About 2.5 m a stride, 50
frames a cycle at 3 m/s, each paw set down flat with a slap and the globe swinging from side to side over them. The head
turns first, then the globe, and the limbs step round after. At rest the fur breathes in patches, the locks wind and unwind,
the proboscis sniffs at you, and the three eyes do not blink. The palms of the front paws go in toward its breast in the
embrace, lead the claws in a sweep and are flat on the floor in the pounding. Connect `foreclaws`, `foreclawR`, `foreclawL`,
`limbs`, `proboscis`, `head`, `forepaws` and `body` to the blows in §71.

- **Solid to its rim.** The globe hangs low between the limbs, so nobody stands under it. It joins `SOLID` in
  `tests/hurtShapes.test.ts`.
- **After each blow it sits back** on its haunches and the front comes down to 1.2 m: the head and the proboscis are where a
  blade can have them.

A killing blow severs dark matter (`gore.ts`): cap the proboscis, one front limb at its second joint and three of the locks.

**How it is heard:** wet paws on stone; the sniffing; under everything a very small sucking from everywhere at once; the
claws snapping shut; and for a voice only the tale’s baying trumpet, low and cracked. The library’s troll and its bellow go.

Current note: “a pallid, six-limbed, ruffed thing on a black throne in a wax museum, fed on blood” has the colour of both the
thing and the throne wrong. Proposed: *Rhan-Tegoth, the Horror in the Museum: ten feet high even crouched, six-limbed, its
whole dark hide a fur of little mouths. It came from the warm seas of Yuggoth, and it starts forward from an ivory throne
when it has been fed.*

## Shots and phases

- **The throne.** Today the hall’s far wall carries the same throne as the High Priest’s, cut from the wall’s own dark stone,
  with a seat 1.6 m wide. It stands about 22 m behind the place where the fight begins. Give Rhan-Tegoth a piece of his own
  on that wall (decision 7): ivory gone yellow, about 4 m wide and 5 m high under a 6 m roof, carved all over with things
  that have too many limbs. It is made in code, as the seat there now is.
- `cutscenesMore.ts` gives 3.4 / 2.6 / 2.6 s. “It has sat on its ivory throne since before the ice.” at 0.1 s: the model’s
  `arrive` act begins sunk over the hide, the fur flat, the eyes filmed, the throne straight behind it in the picture. On the
  croak at 2.8 s the eyes come up, one, then two. On “It has waited a long time to be fed.” at 3.9 s the proboscis draws out
  of the hide and points at you, and the fur turns to follow it. Named at 6 s.
- **At 50% it has fed** (docs/PHASE_CHANGES.md: shown, slow, overlapping, heard). The front pair close on the hide beside the
  central pair; every mouth on its breast fastens on it; it is wrung, three times, tighter each time, and something in it
  cracks. The gills fill. Then it is flung aside, the head goes up and the trumpet breaks out of it. The fur stands up from
  the head to the haunches, the locks lift, and it heaves itself forward on to all six. The charge, the trumpet and the
  pounding belong to this half. The hide is “bloodless” by the tale’s own word, so nothing bleeds: dust, and dry pieces. It
  comes apart where it lands. One body; the clips of the second half (`…@1`) carry the central pair free.
- **The fall.** It sits back, the limbs fold in, the eyes set. `bossDeathsDeep.ts` then turns it to the wax it was taken for,
  from the head down, and the wax sags in drips. Keep it, and the epitaph, “Back on its ivory throne, it waits for a feeding
  that will not come.”

## Invented, fitting

The tale never lets it be seen moving, so how it fights is ours, out of what was heard through the door: the pounding, the
trumpet, the claw through the plank. That it is still at its meal when you come is from the last figure in the museum. That
its voice wears at the mind is the man’s fright at that voice. The tale leaves a mangled head hanging from what it holds;
the model leaves that out. How the six limbs share the work, the three folds of gill and the eight locks are ours.

## Page and paint

One 1024 px page and 17,000 / 8,200 / 3,500 triangles, in the upper half of a horror’s range (§6): about 14,000 for the body
and its limbs, 3,000 for some 250 tufts of fur laid over it. Near black, wet, blue in the lights and brown in the shadows;
the skin between the tufts a dull tan; the claws black and polished; the locks striped dark and paler in spirals; the eyes a
yellowish fish’s white with black pupils; the insides of the gills and the little mouths dark red. The hide is the colour of
old paper.

## Reference synthesis (2026-12-22)

Looked for on two sites, DeviantArt (its search feed) and ArtStation (its search), with five queries on each: 248 different
results. Clear pictures by 20 artists were kept. ArtStation’s own pages answer with a check for browsers, which was not gone
round, so its pictures were read from the search’s covers and are marked “cover”. All are kept in the scratchpad, never
committed. The ones that settled the design:

| artist | picture | what it shows |
|---|---|---|
| Orm-Z-Gor | [Rhan-Tegoth](https://www.deviantart.com/orm-z-gor/art/Rhan-Tegoth-352569915) (ink) | on its throne: a shaggy dome, three small eyes in a triangle, pale striped locks for a beard, long jointed limbs, a drained body held by the central pair |
| Loneanimator | [Rhan-Tegoth](https://www.deviantart.com/loneanimator/art/Rhan-Tegoth-403087449) (a stop-motion puppet) | a blue-black globe, three yellow eyes in a triangle, a short wrinkled proboscis, frills of gill, six thin limbs with black crab’s claws, a white carved throne |
| SaReeNaShiNNoK | [Rhan-Tegoth](https://www.deviantart.com/sareenashinnok/art/Rhan-Tegoth-887976844) | three great yellow fish’s eyes, folds of red gill at the neck, a beard of suckers, a fur of small ones, a slab of carved ivory |
| Torpishev | [Rhan-Tegoth](https://www.deviantart.com/torpishev/art/Rhan-Tegoth-1000906622), [Horror in the museum](https://www.deviantart.com/torpishev/art/horror-in-the-museum-1002892930) | pale and long-limbed on a seat in the dark, red gills spread at the neck; then bursting the planks, a mass of red suckers, a body in its central limbs |
| Kleuren | [Rhan-Tegoth](https://www.deviantart.com/kleuren/art/Rhan-Tegoth-435236154) (ink) | a black shaggy bulk filling its throne, six heavy claws, a man beside it for size |
| EyelessEntity | [Rhan-Tegoth](https://www.deviantart.com/eyelessentity/art/Rhan-Tegoth-1064169408) (ink) | on its feet: a great furred globe, locks with snakes’ heads, a long striped proboscis, pincers to walk on |
| KingsOfEvilArt | [Lovecraft - Rhan-Tegoth](https://www.deviantart.com/kingsofevilart/art/Lovecraft---Rhan-Tegoth-354452312) (pencil; two more) | from the side: gills in rings behind the head, a long beard of suckers, a curled proboscis, thin hooked limbs |
| TCBaldwin | [Rhan-Tegoth](https://www.deviantart.com/tcbaldwin/art/Rhan-Tegoth-601416978) (ink) | three huge black fish’s eyes, a ringed trunk, a mane of curling suckers, spined fins for gills |
| Giulliadella | [Rhan-Tegoth](https://www.deviantart.com/giulliadella/art/Rhan-Tegoth-1365352580) (ink) | limbs like ringed hoses ending in pincers, a victim held low by the central pair |
| BWH-Twilightdrifter | [Rhan-Tegoth](https://www.deviantart.com/bwh-twilightdrifter/art/Rhan-Tegoth-1190971597) (ink) | a shaggy globe on jointed limbs in the snow, a beast in each claw of the central pair |
| BrianSoriano | [Rhan-Tegoth Sketch](https://www.deviantart.com/briansoriano/art/Rhan-Tegoth-Sketch-175329145) | the walk: low, humped, on all its limbs, the skin nothing but suckers, the trunk to the floor |
| Mediocre-Grimm | [Rhan-Tegoth of the Ivory Throne](https://www.deviantart.com/mediocre-grimm/art/Rhan-Tegoth-Of-The-Ivory-Throne-793742897) (pencil) | square to the front: six crab’s claws, a ruff of suckers under the proboscis |
| Daniel Marco | [Rhan-Tegoth](https://www.artstation.com/artwork/v2KrR6) (cover) | the face close to: three eyes in a triangle on a dark, spined head, pale sickles of gill, ropes for a beard |
| Teos Ulanti | [Rhan-Tegoth](https://www.artstation.com/artwork/rKODE) (cover) | round black eyes, six limbs like hoses with red claws, a carved seat |

Also clear: Disezno, jsantiagogutierrez, gogmangog, superasente, and on ArtStation Borja Pindado and Daniel Gorringe.

Left out: pictures made with AI; figures for games; humanised ones; jokes; one too dark to read.

**What they share, read against the tale:**

- **A globe with a globe on it.** The head is pushed out in front of the body and there is no neck (Loneanimator, Kleuren,
  EyelessEntity, SaReeNaShiNNoK, BWH-Twilightdrifter). It should look as though it could be drawn back in.
- **Three great round eyes in a triangle,** with nothing behind them (Loneanimator, TCBaldwin, SaReeNaShiNNoK, Orm-Z-Gor,
  Daniel Marco, Teos Ulanti). The tale does not say which way up. Most put one above two, and so does the model.
- **A beard of thick locks,** the rest a fur (Orm-Z-Gor, EyelessEntity, KingsOfEvilArt, Mediocre-Grimm). Striped in
  spirals, as the tale says and few draw.
- **Six thin limbs with heavy black claws,** all alike (Loneanimator, Mediocre-Grimm, Giulliadella, Teos Ulanti). Bending
  along all their length, not like a crab’s at three joints: the word is “sinuous”.
- **Something in the central pair** (Orm-Z-Gor, Giulliadella, Torpishev, BWH-Twilightdrifter), and the **ivory throne**
  carved all over (Loneanimator, SaReeNaShiNNoK, Orm-Z-Gor, Kleuren).
- **Colour.** Black, blue-black or dark brown, with red inside. The pale ones follow no word of the tale.
- **What makes it frightening.** It is greedy. It has not finished with the last one and it is already looking at you; and
  the whole of its skin is looking too, every hair of it a mouth, all of them turning as you walk round it.

Draft Tripo prompt for Rhan-Tegoth (nothing is generated until the author has decided)

> Rhan-Tegoth, a loathsome crouching alien god, seen whole from the front. A big dark globe-shaped body, and bulging out of
> the front of it a smaller globe for a head, with no neck. Three staring round bulging fish eyes in a triangle on the
> head, one above two, pale yellowish with black pupils. A short thick wrinkled flexible proboscis below the eyes. Swollen
> folds of gill at each side of the head. Six long sinuous limbs of equal size, three on each side, held apart and clear of
> the body, bending along their whole length, each ending in a wet black paw with a big black crab claw. The skin rough and
> matted with short dark tufts. Colour: near black, blue-black and dark brown, dark red inside the gills. Crouched on its
> hind limbs, symmetrical front-facing pose. Wet, ancient, greedy, cruel, realistic. No human parts, no mouth, no teeth, no
> horns, no wings, no tail, no throne, no base.
>
> Parts: one thick tapering lock like a snake, straight, striped in spirals, ending in a small blind asp’s mouth, laid eight
> times; one tuft of short dark tentacles, each tipped with a tiny mouth, laid over the body; one flat, dried, crumpled pale
> hide full of small holes, with no face and no hands.
