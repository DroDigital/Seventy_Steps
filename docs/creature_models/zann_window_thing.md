# 74. The Thing Beyond Erich Zann’s Window

[Phase 19 attack review](../CREATURE_REVIEWS.md#74-the-thing-beyond-erich-zanns-window) · `zann_window_thing` · horror · design
for review

[The Music of Erich Zann](https://www.hplovecraft.com/writings/texts/fiction/mez.aspx) never shows it. An old viol-player in a
garret plays every night against something outside his “single gable window”. The one who tells it looks out at last and sees
“no city spread below, and no friendly lights gleaming from remembered streets, but only the blackness of space illimitable;
unimagined space alive with motion and music, and having no semblance to anything on earth”. What comes in is a wind, a dark,
and a sound: “a calm, deliberate, purposeful, mocking note from far away in the west”. In the dark there is “some chill thing”
that “brushed me”, and that is all anyone learns.

What the tale does show is the window and the man. The shutter “commenced slamming against the window. Then the glass broke
shiveringly”. The wind takes the pages out. And Zann goes on playing: “the madly sawing bow struck me”; “He did not respond,
and still the viol shrieked on without slackening”; “the ice-cold, stiffened, unbreathing face whose glassy eyes bulged
uselessly into the void”. He is dead, and the music has not stopped.

| The tale says | The sprite says | The model does |
|---|---|---|
| “single gable window”, “the lone curtained window” | Torn pale curtains with nothing to hang from. Frames 1749, 1762, 1758, 1762m, 1754, 1755. | **The window itself**, standing on the garret’s floor with no wall round it: a tall old casement in its frame, and wherever you go it is turned to you. |
| “nondescript curtains” | Violet-grey rags, wisps at the back | Keep the rags and their colour: two long curtains, always blown inward, into the room. |
| “the glass broke shiveringly” | None | Two casements on their hinges, half their panes gone, and a shutter that slams. |
| “the blackness of space illimitable; unimagined space alive with motion and music” | A black hollow crossed by bright violet strings | Keep both. Behind the sill it is black and very deep, and things pass in it. The strings are what the music looks like from here: they shake when it sounds. |
| “caught up the manuscript and bore it toward the window” | None | Loose sheets of music, going round the window and in. |
| “the frenzy of his unutterable music”, “glassy-eyed thing in the dark” | None | **At 50% he comes out of the dark with his chair, playing** (decision 6). |
| Nothing with limbs | None | No limbs, no face, no eyes. What looks out is never made out. |

## Body, contact and motion

**H / R / aim** 2.800 / 1.200 / 1.680 m, `k` 1.474 (√k 1.214). 5,500 HP, 1,000 poise, damage 112, speed 0, aura 4, sanity
damage 12; blades, blunt blows and shot all do less to it (`resist`). The frame is 2.8 m to its peak and 1.7 m across, and
with both casements open it fills its 2.4 m. It is a body to strike at: old wood that splits and glass that breaks. It has no
back. From behind there is the same window, the same dark, and the curtains blowing toward you, for it has turned.

Its gore is `none` (`data/gore.ts`), so what is alive in it is **a form** (the brief, §4): a depth, light and moving dark made
in code, with the machinery of the Moon-Bog Wraith and the Voice in the Tomb (`formRibbons.ts`, `formViews.ts`,
`formTuning.ts`) laid over solid parts from Tripo, as a form’s veils already are over a mesh. About 110 bones: the frame, two
casements, a shutter, four chains of eight in the curtains, sixteen sheets, and for Zann his chair, his viol, his bow and a
man’s thirty.

It does not move from its place. It is never still in it. The frame leans a little and rights itself, as a door does in a
house that is settling. The curtains breathe in, and now and then they breathe out. The shutter bangs, and always on the beat
of whatever is being played. **The depth is the thing to get right**: as you go round it, what is inside must slide behind the
sill as a real distance does, so that it is not a picture of a dark in a frame. Connect `sill`, `casements`, `curtains`,
`dark`, `strings`, `viol` and `bow` to the blows in §74.

- **It is in the middle of the room**, where every blow of its is measured from; the ring is 23 m. `hallSetsLairs.ts` hangs
  another window on the far wall, dark, 5.4 m to one side. With both there would be two: take that one down, and let the bare
  boards show where it was (decision 7).
- **The arena is dark** (`darkness` in both phases). The window is seen by the lantern and by the faint grey of its curtains,
  and everything that it looses is seen first inside it, coming.
- **Solid to its rim** when the casements stand open, not when they are shut. The blade must bite the frame, the curtains and,
  after 50%, the chair and what is in it.

A killing blow leaves no blood. Panes and pages.

**How it is heard:** its own recorded shriek of the viol, the gust and the wings stay. New: the shutter, glass, paper, and the
one “shriller, steadier note that was not from the viol”, held under everything, very quiet, from the west. When Zann comes out
the viol is at last in the room.

Current note: “A viol held it back for years. The viol has stopped.” In the tale it has not. New note: “A chaos of music-fed
darkness beyond a gable window in the Rue d’Auseil, at the end of a street no one has found since. A viol held it back for
years. The player is dead, and still playing.”

## Shots and phases

- `cutscenesMore.ts` gives 3 / 3 / 2.4 s. A shut window stands in the garret, its curtains drawn, and behind them is a light
  that is no lamp. “A window on no street of this world.” At 1.2 the gust: the shutter goes, the casements burst inward, the
  curtains stream, and the light is not there. “The viol is playing somewhere, very fast.” Named at 5.8.
- **At 50% he is brought to the sill** (docs/PHASE_CHANGES.md: shown, slow, overlapping, heard). The viol gets nearer. Far down
  in the dark something pale nods, no bigger than a hand. It nods in time. It grows without hurrying and without ever quite
  being seen to move, and it is an old man on a chair with his back to us, sawing at a viol held upright between his knees.
  The chair’s feet come over the sill and stand in the window. He is turned round, as the window turns, and his eyes are open.
  Nothing has wounded it: no blood.
- **He is not the horror and he does not fight you.** He plays because he cannot stop. The fan of nine, the frenzy and the bow
  belong to this phase already, and two of their lessons already name what he does. Nothing in the weights changes.
- One body. Zann is folded away in the dark until then, and the clips of the second phase (`…@1`) carry him.
- **The fall** (`bossDeathsWaking.ts`) stays: the viol’s string snaps, the wind goes out and the pages after it, and the dark
  draws in from the rim. The bow stops first, and the nodding a moment later. He is taken back in with the pages. The casements
  close on bare boards, and there is no window. Keep the epitaph: “The viol is still.”

## Invented, fitting

The window that has come away from its wall and turns to look at you is ours, and so is its leaning; that the thing has a voice
of its own but no shape is the tale’s. That the strings of the music can be seen is the painter’s, kept because the tale has
its music do what only a body does. In the tale Zann is left in his chair in the dark garret, somewhere before the window, not
in it; nobody says what became of him, and the dark’s having him is ours. His looks are the tale’s to the last word: “a small, lean,
bent person, with shabby clothes, blue eyes, grotesque, satyr-like face, and nearly bald head”.

The tale’s “shadowy satyrs and Bacchanals dancing and whirling insanely through seething abysses of clouds and smoke and
lightning” are what one man almost sees in the music. They may be almost seen here: far in, small, never in the light, and gone
if you look for them.

## Page and paint

One 1024 px page and 17,000 / 8,200 / 3,500 triangles, about a third of them his. The wood grey and wormed, its paint gone; the
glass almost black; the curtains the sprite’s violet-grey, moth-eaten, paler at the edge; his coat rusty black, his hands and
head the colour of tallow, his eyes blue and dull. The viol is the only warm thing in the picture. The strings’ violet is the
sprite’s, and lit only while something sounds.

## Reference synthesis (2026-12-23)

Looked for on two sites, DeviantArt (its search feed) and ArtStation (its search), with six queries on each: 258 different
results. Clear pictures of the window, the dark in it or the player before it, by 20 artists, were kept in the scratchpad,
never committed. The ones that settled the design:

| artist | picture | what it shows |
|---|---|---|
| uunborn | [la ventana al vacío de Erich Zann](https://www.deviantart.com/uunborn/art/la-ventana-al-vaco-de-Erich-Zann-799946924) | the window alone: broken glass, the curtains blown, stars in the black. This is the body |
| TomXaros | [The music of Erich Zann](https://www.deviantart.com/tomxaros/art/The-music-of-Erich-Zann-623903419) | from the other side: a lit window hanging in space with no house |
| Alex Wucherer | [Die Musik des Erich Zann](https://www.artstation.com/artwork/Nq52N) | the grey player on his chair before a black window, between curtains and pages. This is the second phase |
| kanovsky | [The Music of Erich Zann 3](https://www.deviantart.com/kanovsky/art/The-Music-of-Erich-Zann-3-674886290) | from behind the chair, a black whirl in the window |
| zombiequadrille | [The Music of Erich Zann](https://www.deviantart.com/zombiequadrille/art/H.P.-Lovecraft%3A-The-Music-of-Erich-Zann-300256985) | a sculpture seen from four sides: the bent old man, his shabby coat, the viol held like a cello |
| kodamazone | [La Musique d’Erich Zann](https://www.deviantart.com/kodamazone/art/La-Musique-d%27Erich-Zann-176001745) | a true viol, upright between the knees |
| MFPrietoCane | [The music of Erich Zann](https://www.deviantart.com/mfprietocane/art/The-music-of-Erich-Zann-841527776) | the window blown in, the pages sucked out into the black |
| ximenland | [The Music of Erich Zann](https://www.artstation.com/artwork/Ev8AGv) | the gable; a tangle of lines coming in over the sill |
| Ksenia Nova Tsvetkova | [Music by Erich Zann](https://www.artstation.com/artwork/OvWyD8) | black streamers out of the dark, round the player |
| oncewewereheroes | [The Music Of Erich Zann](https://www.deviantart.com/oncewewereheroes/art/The-Music-Of-Erich-Zann-1143279802) | a violet turning in the black pane |
| Theocrata | [Howard Phillips Lovecraft 5](https://www.deviantart.com/theocrata/art/Howard-Phillips-Lovecraft-5-650910732) | the player’s white eyes; curtains that are nearly limbs |
| burmaci2000 | [The Music of Erich Zann](https://www.deviantart.com/burmaci2000/art/The-Music-of-Erich-Zann-76815752) | the empty chair, the viol, the black window |

Also clear: lyghur, Tillinghast23, LevyTheMachine, jackchickengravy, xiaotao PIPI, ChadODellRoberts, Xel-Lotath and
KittyWillCutYou. Left out: pictures that looked made with AI, and portraits with no window.

**What they share, read against the tale:**

- **The window is the monster** (uunborn, TomXaros, burmaci2000, oncewewereheroes): tall, old, open on black. It frightens most
  where nothing is in it.
- **Curtains and paper say which way the wind goes** (uunborn, MFPrietoCane, Alex Wucherer, jackchickengravy). In the model the
  curtains blow in and the pages go out, both at once.
- **A player who does not look at you** (Alex Wucherer, kanovsky, zombiequadrille). Most give him a violin. The tale’s “viol”
  stands on the floor or between the knees.
- **Something with arms at the sill** (LevyTheMachine, Theocrata, xiaotao PIPI). The tale has none; left out.
- **What makes it frightening.** It is an ordinary window, and it is looking at you. Then the music gets closer, and there is
  somebody in it.

Draft Tripo prompts for the Thing Beyond Erich Zann’s Window (nothing is generated until the author has decided)

> *The window.* A single tall old attic window standing free with no wall around it, seen whole from the front: a narrow
> weathered wooden frame with a steep pointed gable top and a deep worn sill, two small-paned casements standing open toward
> the viewer on their hinges, half the panes broken to jagged edges, one louvred wooden shutter hanging crooked. The opening
> is empty. Grey, wormed, paint long gone. Symmetrical front view. Old, lonely, sinister, realistic. No curtains, no wall, no
> bricks, no plants, no figure, no lamp, no base.
>
> *Erich Zann.* A small lean bent dead old man seated on a plain old wooden chair, seen whole from the front: shabby rusty
> black coat, trousers and worn shoes, a grotesque deeply wrinkled satyr-like face, a nearly bald head, pale blue eyes wide
> open and staring at nothing, tallow-grey skin. Knees apart, both arms bent and held clear of the body as if playing a tall
> instrument that is not there. Realistic, pitiful, horrible. No instrument, no bow, no horns, no hooves, no glasses, no hat,
> no base.
>
> Parts: one old bass viol with six strings and a carved head; its bow; one long moth-eaten violet-grey curtain, torn along its
> foot; one curled sheet of handwritten music.
