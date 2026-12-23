# 79. The Daemon Pipers

[Phase 20 attack review](../CREATURE_REVIEWS.md#79-the-daemon-pipers) · `daemon_pipers` · horror · design for review

[The Rats in the Walls](https://www.hplovecraft.com/writings/texts/fiction/rw.aspx) counts them: at the earth’s centre
“Nyarlathotep, the mad faceless god, howls blindly to the piping of two amorphous idiot flute-players”. They play for
Azathoth too. In [The Haunter of the Dark](https://www.hplovecraft.com/writings/texts/fiction/hd.aspx) he is “lulled by
the thin monotonous piping of a daemoniac flute held in nameless paws”, and the sonnet
[Azathoth](https://www.hplovecraft.com/writings/texts/poetry/p289.aspx) hears “the high, thin whining / Of a cracked
flute clutched in a monstrous paw, / Whence flow the aimless waves whose chance combining / Gives each frail cosmos its
eternal law”. In [The Dream-Quest](https://www.hplovecraft.com/writings/texts/fiction/dq.aspx) it is “the thin,
monotonous whine of accursed flutes”, with “the muffled, maddening beating of vile drums”.

So there are two; they have no shape, and no mind; they have paws; and a flute, and it is cracked. What comes out of it
is aimless, and worlds are made by accident of it.

| The tale says | The sprite says | The model does |
|---|---|---|
| “two … flute-players” | **One.** Frames 2379, 2392, 2388, 2384, 2385, 2386. | **Two, out of one mass.** Two necks of it stand up and each plays. One name, one health, as now (decision 5). |
| “amorphous” | A hunched ragged man with a long bone face | No bone, no man. It sags, and stands up again somewhere else. It never has the same outline twice. |
| “idiot” | A long pale beak of bone, bent to its work | No face. Where one would be, it closes round the flute’s end like a lip. |
| “monstrous paw”, “nameless paws” | Bony fingers | **Thick paws, two or three to each**, too big for the holes. They cover them all, and it plays. |
| “cracked flute” | A plain pipe | Each flute long, pale, split down one side. The crack is where the light and the sound get out. |
| “thin”, “monotonous” | None | The notes are seen as rings, small and pale, all alike. |

## Body, contact and motion

**H / R / aim** 2.520 / 0.616 / 1.512 m, `k` 1.326 (√k 1.152). 3,900 HP, 300 poise, damage 133, speed 2, aura 6, sanity
damage 14. Gore `none`. About 110 bones: a base of twelve lobes, two necks of eight, five arms of five with paws, two
flutes, folds.

Morphs carry most of the motion, as in the shoggoth: it swells before a note as a throat does, and falls in after it.
The two never look at each other and never breathe together. The first plays; the second is late, and higher. **When it
walks, the base goes and the two necks are dragged along, still playing.** Connect `flute_a`, `flute_b`, `paw_a`,
`paw_b` and `mass` to the blows in §79.

- **Two players in a body 1.2 m across.** The necks part to 0.5 m each side of the middle at the top and share all of
  the foot. The capsule holds them, and one may strike either.
- **Lock on the parting**, where the necks divide; from every side there is one player before and one behind.
- It must not read as a two-headed beast. No necks with skulls on them: a mass that stands up in two places.
- The arena has flutes, drums and four dancing gods already; nothing here competes with them by size.

A killing blow leaves no blood. A long wrong note, and the crack in the flute goes the rest of the way.

**How they are heard:** this is the horror one hears. The voice ‘pipes’ stays. The bat goes (nothing here has a throat)
and the gust becomes breath through a cracked tube. The two flutes are two voices a little apart in pitch, left and
right as they stand. When one is struck its line stumbles and the other goes on.

Current note: “The two pipers who play for Azathoth, shapeless, flute-voiced. They are the sounds the idiot god hears.”
They hold their flutes, they are not voiced like them. New note: “The two amorphous idiot flute-players who pipe at the
centre of Chaos. The flute is cracked, the paw that clutches it was never meant to, and out of the tune, by chance, come
worlds.”

## Shots and phases

- `cutscenesDeep.ts` keeps its 3 / 2.8 / 2.6 s and its captions. “Thin, monotonous piping, from nowhere.” Among the
  black bone flutes of the ring one breathes. At 1.0 the notes come off it as rings and we see that a paw is on it. At
  3.2 “The dance has not stopped. It is not going to.” The second one stands up out of the first. Named at 5.7.
- **At 50% they fall into step** (`camera_warp`). For half the fight they have been apart by a beat. Now the second
  catches the first up: one stumble, one swallowed note, and they are on it together, and the picture bends. The two
  necks wind once round each other and the flutes stand out of the top side by side. From here a chord is a chord. Two
  seconds; nothing opens and nothing bleeds.
- **The fall** (`bossDeathsDeep.ts`) stays: they ripple thin as a plucked string does, and it snaps. The flutes fall
  last, and one of them rolls. Keep the epitaph.

## Invented, fitting

That the two share a mass is ours: it fits “amorphous”, and it fits a body 1.2 m wide with one health. So are the number
of paws and the rings. The rest is quoted. The tabletop game’s “servitor”, a toad with tentacles that nothing can hurt,
is another author’s; left out, and so is every eye and beak it has been painted with.

## Page and paint

One 1024 px page and 17,000 / 8,200 / 3,500 triangles. Grey of wet clay, a little violet low down, thin and nearly
see-through where it stretches over a paw; the flutes old ivory, the crack black with a pale edge. No eyes, no teeth.

## Reference synthesis (2026-12-23)

Looked for on two sites with seven queries: 140 results. The ones that settled the design:

| artist | picture | what it shows |
|---|---|---|
| verreaux | [Amorphous Flute Player](https://www.deviantart.com/verreaux/art/Amorphous-Flute-Player-283299563) | a body that is all folds, bent round its flute; what is arm and what is cloth cannot be said. Nearest to the tale |
| EderNogueira | [Azathoth’s Court](https://www.deviantart.com/edernogueira/art/Azathoth%27s-Court-681219108) | a shapeless lump of flesh with holes, no player and no face. This is the mass |
| AshleyRussell | [Piper of Azathoth III](https://www.deviantart.com/ashleyrussell/art/Piper-of-Azathoth-III-589651285) | a body that is itself the bellows of its pipe |
| hubertspala | [Flutist of Azathoth](https://www.deviantart.com/hubertspala/art/INKTOBER-12---Flutist-of-Azathoth-640298137) | one body, two flutes, held out to both sides |
| MalakiaLaGatta | [.Pipers of Azathoth.](https://www.deviantart.com/malakialagatta/art/.Pipers-of-Azathoth.-624705937) | small players before what they play to |
| Loïc Muzy | [Servitor of the Outer Gods](https://www.artstation.com/artwork/yb8kJ9) | how a boneless back bends to a flute; a man for scale |
| stranger86 | [Servitor Of The Outer Gods](https://www.deviantart.com/stranger86/art/Servitor-Of-The-Outer-Gods-669658289) | an outline that runs |
| dante2906 | [Servitor of the Outer Gods](https://www.deviantart.com/dante2906/art/Card-game-art-%3A-Servitor_of_the_Outer_Gods-Cthulhu-703191956) | a long pale flute that looks like bone |
| Nyarla | [Piper of Azathoth](https://www.artstation.com/artwork/dOdLB1) | a swollen dancing body, green and dim, others behind |
| MarianoNavarro | [Servitor of the Outer Gods](https://www.deviantart.com/marianonavarro/art/Servitor-of-the-Outer-Gods.-1373687042) | a sack of a body sitting in its own limbs |
| Daniel Marco | [Servitors of the Outer Gods](https://www.artstation.com/artwork/5XRzzW) | the player before an eclipse; the flute reads first |
| HorizonPointShawn | [The Court of Azathoth](https://www.deviantart.com/horizonpointshawn/art/The-Court-of-Azathoth-325583940) | light that ripples as sound would |

**What they share, read against the tale:**

- **The flute is read first, always** (Daniel Marco, dante2906, Loïc Muzy). It is the one straight thing on a body with
  no line in it.
- **Folds, not limbs** (verreaux, stranger86, EderNogueira).
- **Nearly all have tentacles and eyes**, after the tabletop game. The tale has paws, and an idiot; left out.
- **What makes it frightening.** They are not playing to you, or to anyone. They cannot stop, and it would be worse if
  they did.

Draft Tripo prompt for the Daemon Pipers (nothing is generated until the author has decided)

> A shapeless boneless living mass standing upright, seen whole from the front: one broad sagging base of heavy wet
> folds on the ground that rises and divides into two thick bent necks of the same flesh, side by side, slightly
> different in height, each ending in a blunt rounded end with a puckered opening like a lip. From each neck two or
> three short arms with thick clumsy paws reach forward, held as if clutching a long flute that is not there. Wet
> clay-grey flesh, thin and translucent over the paws, faint violet low down. Mindless, soft, sad and horrible,
> realistic. No eyes, no teeth, no skull, no face, no tentacles, no suckers, no clothes, no flutes, no base.
>
> Parts: one long crude old-ivory flute with few holes, split by a crack along half its length.
