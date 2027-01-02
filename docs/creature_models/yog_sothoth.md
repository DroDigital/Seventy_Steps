# 80. Yog-Sothoth

[Phase 20 attack review](../CREATURE_REVIEWS.md#80-yog-sothoth) · `yog_sothoth` · horror · built (Phase 20d)

One sentence in all the tales describes him. In [The Horror in the
Museum](https://www.hplovecraft.com/writings/texts/fiction/hm.aspx) a frightened man almost sees “the shocking form of
fabulous Yog-Sothoth—only a congeries of iridescent globes, yet stupendous in its malign suggestiveness. What was this
accursed mass slowly floating toward him”. [The Dunwich
Horror](https://www.hplovecraft.com/writings/texts/fiction/dh.aspx) says what he is: “Yog-Sothoth knows the gate.
Yog-Sothoth is the gate. Yog-Sothoth is the key and guardian of the gate. Past, present, future, all are one in
Yog-Sothoth”; he is called by standing stones on a hill, and lightning answers. [Through the Gates of the Silver
Key](https://www.hplovecraft.com/writings/texts/fiction/tgsk.aspx) meets him with the eyes shut: “There was no visual
image”, but “an All-in-One and One-in-All of limitless being and self”, whose thought comes as “prodigious waves that
smote and burned and thundered—a concentration of energy that blasted its recipient with well-nigh unendurable
violence”.

| The tale says | The sprite says | The model does |
|---|---|---|
| “a congeries of … globes” | Seven, veined with light. Frames 2413, 2426, 2422, 2418, 2419, 2420. | **Many**: seven great ones, which are struck, and some sixty from a man’s height down to a fist, crowding and parting. |
| “iridescent” | Violet, dark green, grey-pink, each its own | **Iridescent, truly**: no colour of its own. It is a film, as on oil or a bubble, and it runs as you walk round. |
| “only … globes” | Sparks, veins, the look of flesh | Nothing else. No flesh, no eye, no tentacle, no string between them. |
| “slowly floating toward him” | It hangs | The mass hangs, and always leans a little your way. |
| “stupendous in its malign suggestiveness” | None | They arrange themselves. For a moment it is nearly a face, or a door. Then not. |
| “Past, present, future, all are one” | None | What is seen in a globe is this place, a moment ago, or in a moment (decision 7). |
| “the gate”, “the key” | None | The great ring behind him is empty until he is in it. |

## Body, contact and motion

**H / R / aim** 20.000 / 7.600 / 6.000 m, `k` 10.526 (√k 3.244). 6,100 HP, 5,000 poise, damage 25 (30 proposed), speed
1, aura 10, sanity damage 25; `canonLooks`, and it stays so. Gore `none`. No Tripo: globes are made in code. About 80
bones, one to a globe.

**A form of light and nothing else** (the brief, §4). Each globe is a sphere of 150 to 1,200 triangles with its own film
in the shader: colour by the angle of sight, a bright rim, the inside clear and black, and in it a small picture. Seven stand where the seven `hit` spheres of today do, and are the body to a blow; the others are drawn,
not struck. They pass through each other without touching, and where two overlap the film doubles.

He does not strike with limbs. **He strikes by being elsewhere.** A globe swells, or is suddenly near, or was there
already. Connect `globe_0` to `globe_6`, `middle` and `ring` to the blows in §80.

- **The film is all.** Nearest filtering and 1024 px cannot carry it, so it is not painted: it is reckoned per pixel and
  laid down in steps, as the rest of the game’s light is.
- It must not be pretty. The colours are of oil, not soap: green-black, dull rose, a sour yellow, and a violet that
  comes last.
- **No heat and no gore.** A struck globe rings, goes dark, and is lit again from its neighbour.
- Reachable: the lowest of the seven all but touches the floor in the middle, and two hang out to the rim with their
  undersides at a man’s waist.
- `arena.ts` ‘spheres’ makes gates of globes. They take the same film, and one looks through them at where one will come
  out.

**How he is heard:** choral and rumble stay, lower. The chant when he is struck goes: it is his worshippers’. New:
glass, wet and rubbed, one note to a globe; and before the lightning, whippoorwills. His recorded lines do not change.

Current note: “… Past, present and future are one in Yog-Sothoth, which knows where the Old Ones broke through.” It is
the *Necronomicon*’s passage, shortened. Keep it, and add the only sight of him there is: “Seen once, or nearly: only a
congeries of iridescent globes.”

## Shots and phases

- `cutscenesBoss.ts` keeps its 3.6 and 3.2 s and its caption. Three rings and dark globes, and nothing in the middle
  one. At 0.1 he is there; he was not moving, and there was no moment between. At 1.3 “Past, present, future: all are
  one.” In the nearest globe the investigator is seen from behind. Named at 4.2.
- **At 60% the gate is opened** (`camera_warp`, the dhole). The globes draw off from the middle until they stand in a
  ring, and in the ring is another place, with a dhole in it, and it comes through. They close again behind it. Three
  seconds.
- **At 25% he is not one place any more** (`time_skip`). Every globe shows a different moment. The mass begins to come
  apart and to be together at the same time: each globe leaves an after-image where it will be, not where it was.
  Nothing is wounded: no blood.
- **The fall** stays: the globes go out one by one, and all closes to a point of violet. The last to go out is the
  smallest. Keep the epitaph.

## Invented, fitting

The sentence gives the globes and the film; the pictures in them are ours, from “all are one”. That they almost make a
face is “malign suggestiveness”, taken at its word. That he lets one of Yaddith’s burrowers in is the game’s; they are
in the same tale as the Gate.

## Page and paint

Next to none: a page of 256 px holds the dark clear stuff behind the film, and the film and its ramp are the shader's. He was left so when
the other creatures were given their generators' own pictures (2026-12-28), for no generator made him. The colours above; never the
pure cyan and magenta of a bubble, and never brighter than the arena’s own lights but in the ray and the burst.

## Reference synthesis (2026-12-23)

Looked for on two sites with six queries: 550 results, 376 kept to look through. The ones that settled the design:

| artist | picture | what it shows |
|---|---|---|
| handtoeye | [Yog Sothoth](https://www.deviantart.com/handtoeye/art/Yog-Sothoth-782531038) | a few great globes with the colours running over them, burning at the edges, and nothing else. Nearest to the sentence |
| Auto. | [Yog-Sothoth](https://www.artstation.com/artwork/qyymy) | a long drift of violet bubbles, dense in the middle, thin at the ends |
| Drhoz | [Yog-Sothoth](https://www.deviantart.com/drhoz/art/Yog-Sothoth-28652556) | glass globes over a ring of stones by night. This is the arena |
| CursedFreak | [Summoning Yog-Sothoth](https://www.deviantart.com/cursedfreak/art/Summoning-Yog-Sothoth-323927562) | an altar, raised arms, and the whole height above filled with pale globes, each with weather in it |
| Hvergi | [Yog-Sothoth](https://www.deviantart.com/hvergi/art/Yog-Sothoth-95763380) | rims of light with a dark clear inside: how to draw one cheaply |
| Loïc Muzy | [Yog-sothoth](https://www.artstation.com/artwork/XBDaEL) | how a cluster hangs, close in the middle and loose outside |
| Daniel Marco | [Yog-Sothoth](https://www.artstation.com/artwork/3dxX2v) | each globe with its own world on it |
| Paru-sa | [Yog-Sothoth](https://www.deviantart.com/paru-sa/art/Yog-Sothoth-200744512) | globes that merge and drip, on a page |
| Maria Lovecraft | [H. P. Lovecraft’s Yog-Sothoth](https://www.artstation.com/artwork/qwoPe) | bubbles coming up the stairs of an ordinary house |
| gomro | [A nightmare of Yog-Sothoth](https://www.deviantart.com/gomro/art/A-nightmare-of-Yog-Sothoth-11-23-13-429356041) | the mass low among trees, with small lightnings |
| Jason Engle | [Yog sothoth](https://www.artstation.com/artwork/w8GrPY) | the size of it over standing stones |
| Brian T. | [Yog-Sothoth](https://www.artstation.com/artwork/aR1GwL) | a wall of globes over a small hill |
| TheSocietyPage | [Yog-Sothoth](https://www.deviantart.com/thesocietypage/art/Yog-Sothoth-258649987) | how many sizes there have to be |
| KingsOfEvilArt | [Lurker At the Threshold](https://www.deviantart.com/kingsofevilart/art/Lovecraft---Yog-Sothoth---Lurker-At-the-Threshold-373819633) | the crowding |

**What they share, read against the tale:**

- **Many sizes, one middle** (Auto., Loïc Muzy, TheSocietyPage). Equal globes are frogspawn.
- **The rim is bright and the inside is dark** (Drhoz, Hvergi, handtoeye).
- **Eyes and tentacles** in more than half (Brian T., KingsOfEvilArt, Daniel Marco, Jason Engle). “Only a congeries of
  iridescent globes”; left out.
- **What makes it frightening.** They are only bubbles. You are in all of them, and in one of them you are lying down.

Nothing is asked of Tripo for Yog-Sothoth: the globes, their film and what is seen in them are made in code (nothing was
built until the author had decided).

## Tripo

None. A globe is a ball, and all that is seen of one is a film; both are made here.

## Built (Phase 20d, 2026-12-24)

Built and drawn under `?models` and `?spawn=yog_sothoth`: 30,974 triangles over three levels, 77 bones, 31 clips, 2.3 MB. Seven great
globes where the fight's seven hit spheres stand, the smallest in the middle of them, sixty small ones, the seven once more as they will
be a moment on, and the disc in which the other place stands (`tools/creatures/creatures/yog_sothoth*.py`).

- **The film** is the shader's (`src/render/shaders/globes.ts`): green-black, dull rose, sour yellow, and violet last, by how thick it lies and
  how aslant one looks. Behind it is this place, small and bent round, as it was a few moments ago; each globe has a moment of its own.
- **They move as weights on springs**, the small sooner than the great, so that no two arrive together and none stops dead. Once in a round
  they very nearly make something: a face; in the second phase a door with a light in it.
- **A blow is a swelling, a light, or an absence.** One globe fills until its film goes white (`yog_ray`); all go into the smallest, and it is
  elsewhere (`yog_gate`); they swell until they touch (`yog_spheres`); the greatest draws up and comes down with the rest behind it (`yog_keeper`).
- **At 60% the gate is opened**, and what is in the ring comes through with the dhole. **At 25%** each great globe has an after-image
  where it will be.
- **Struck, he rings** like a bag of glass: the globe that was struck goes dark, and its note is its own.
- **He is there.** The arrival has no moment in which he was not. **He goes out** globe after globe, the smallest last.

What the sheet asked for and is not so: the spheres that are gates in his court do not show where they lead, but this place a moment off,
as his own do. Health and poise are not changed; damage 25 to 30, as accepted.

Looked at in the running game, in his own court: standing, three blows, both changes and the fall. His film was made lighter there, for it was nearly
black against that sky. **Not judged:** how he sounds, his blows against a real player, and his cost on a real GPU.

![In his court](yog_sothoth_game.png)
![The gate opened](yog_sothoth_phase.png)
