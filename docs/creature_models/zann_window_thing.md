# 74. The Thing Beyond Erich Zann’s Window

[Phase 19 attack review](../CREATURE_REVIEWS.md#74-the-thing-beyond-erich-zanns-window) · `zann_window_thing` · horror · built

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

Every piece wears the picture it was generated with (the last section). The wood grey and wormed, its paint gone; the glass almost
black; the curtains a faded violet-grey, moth-eaten, torn at the foot; his coat a rusty black gone green and threadbare, his
head and hands a dead man’s tallow, red only about the eyes, which are blue and glassy, and down the folds of his face. The viol’s red is the
warmest thing in the picture. The strings’ violet is the sprite’s, and lit only while something sounds.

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

Draft Tripo prompts for the Thing Beyond Erich Zann’s Window (nothing was generated until the author had decided)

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

## Built (Phase 19b, 2026-12-24)

Built and drawn under `?models` and `?spawn=zann_window_thing`. 16,080 / 7,516 / 3,544 triangles, 128 bones, 2.80 m to the point of its gable.
One 1024 px page at 95 texels to the metre. Every piece is Tripo’s and was made alone, none rigged.

**The dark is a place.** The strings, the pages going in and the smoke stand metres past the window’s plane; the game only never
lets them out of the opening. So what is in it slides behind the sill as you go round it, and is cut by a post before you have
gone far. The dark itself is drawn: smoke behind smoke, going away, a flash far down in it, and now and then, small and gone when
you look, somebody dancing. From behind it is blacker, and nothing stands in it.

**It is an ordinary window.** A low boarded base, a deep sill, two posts and a steep gable, all one generated piece and cut among five
bones; one generated leaf of a casement laid twice; a shutter; one moth-eaten curtain laid twice, each cloth in two edges of
eight links, so that the wind goes down it and the two edges never swing together. It leans, and rights itself, and the shutter
bangs on the beat.

**Erich Zann** came as an old man on a chair, and was cut from it. Every finger of his left hand and the bow’s grip of his right are
on bones, and his bald head is the first of him to be seen in the dark. The viol came as a cello, and its shoulders are drawn down into a viol’s. How he holds it is worked out afresh in
each frame: his hand goes up and down between the viol’s shoulders and its pegs and turns round the neck toward its own forearm, the
bow is never drawn farther than his arm goes, and his head is kept from both.

- **How it is met** (`arrive`, 430 frames): shut, its curtains drawn, a light behind them that is no lamp. The shutter is tried, and
  tried again. At the gust it goes, the leaves burst into the room, the curtains with them, the sheets come up off the floor
  one after another, and the light is not there. Every string sounds before its name is told.
- **It never rests**: the curtains breathe, sixteen sheets of his music go round the window and in on a loop of their own, which no
  blow breaks off and a gust hurries, and the dark hangs over the sill in five ribbons.
- **Its blows.** For the wind (`zann_gale`) all of it is drawn in, and then the casements are thrown back and the curtains go out
  straight. For the dark the leaves swing to and what hung over the sill comes on into the room; the chord is every string at
  once. For the shriek the strings stand white and the panes shake in their bars. The five notes are struck out of the dark.
- **He is brought to the sill** (`phase`, 214 frames): something pale nods in time far down in the dark, and grows, and is an old man
  on a chair with his back to you. The chair is set down in the window; he is turned round, his head left behind and coming round last;
  and his eyes are open. No blood.
- **From then on he plays**, and the same blows have him in them (`…@1`): he draws one long stroke in with the wind and flings it
  out, screams high up on the neck, strikes the five notes off the strings. Three are his alone. `zann_music` is one stroke
  of all the bow from one side of him to the other. In `zann_frenzy` there is a stroke to each volley, his back and his head going
  after it, and the window rocks with him. For `zann_bow` he takes the bow off the strings and swings it out over the sill
  from his right hand across to his left.
- **The fall** (80 frames): a string snaps, and the wind turns. The bow stops first and the nodding a moment later; the
  pages go in, and he after them, small; the dark draws in from the rim; the leaves swing to on bare boards. By frame 62 it
  is shut, and only then does the window go, from its edges in.

Its blows are in `src/data/bossMovesLast.ts`, as the review’s table has them, no damage changed; its health is 5000, not 5500
(docs/DECISIONS.md, Phase 19b). No killing cut
parts it: its fall is its own. No blade meets what is past the sill, nor paper, nor smoke. The other window of the
garret is down. Fifteen sounds are its own (`public/audio/CREDITS.md`). Guard break and parried borrow the stagger.

### Tripo

Twelve generations (all `hd`, `v3.5-20261108`, text to model, textured), none of them rigged by Tripo. Nine are in it. The
author accepted the draft prompts with the decisions; they were sharpened piece by piece, for the window has to be made
apart to be opened.

The window’s frame, **`s19b-zann-frame-p1-20261223`**, task `01a2a510-b752-7b38-8963-c374de58ca88`, model
`01a2a512-5e10-7410-b731-dd5c63c9cf32`, whose posts, sill and gable are its bones:

> One single old attic WINDOW FRAME standing free on its own, seen flat from the front, with NO WALL round it and NOTHING IN
> IT: only the wooden frame. The OPENING is one plain tall empty RECTANGLE, taller than it is wide, completely open: you see
> straight through it to the other side. No glass, no panes, no bars, no crossbar, no doors. On each side a thick upright
> weathered wooden post; at the bottom a deep heavy worn SILL that juts out toward the viewer, on a low boarded wooden base
> down to the floor; at the top a STEEP POINTED TRIANGULAR GABLE of solid old boards with a plain moulding along both
> slopes, like the front of a little dormer in a roof. Grey, wormed, cracked wood, the paint long gone, rusty hinge plates
> on the inner edges of the posts. Symmetrical. Old, lonely, sinister, realistic.

Negative prompt: `glass, window panes, muntins, crossbars, mullion, lattice, shutters, casements, doors, curtains, wall,
bricks, stone, roof tiles, plants, flower box, figure, person, lamp, mirror, picture, poster, bright paint, white paint,
gold, ornate baroque carving, stone base, pedestal, ground plate, cartoon, cute, toy, shiny plastic`

One leaf of the casement, **`s19b-zann-casement-p1-20261223`**, task `01a2a511-0a36-73e6-85fd-6327fdf39848`, model
`01a2a511-f068-7a64-9b8f-dfbd53d8b226`, laid twice, the second turned about, half its panes gone:

> One single LEAF of an old wooden casement window, taken off its hinges, on its own, standing upright, seen flat from the
> front: a tall very narrow wooden frame, three times as tall as it is wide, divided by thin wooden glazing bars into TWO
> columns and FIVE rows of small panes. HALF of the panes are EMPTY HOLES you can see straight through, with a few jagged
> splinters of glass left at their edges; the other panes still hold very dark, almost BLACK, dirty old glass, some of it
> cracked. Grey, wormed, weathered wood, paint long gone, two rusty iron hinges on the left edge. Thin and flat like a door.
> Realistic, old, broken. Nothing else: no wall, no outer frame, no sill, no second leaf, no base.

Negative prompt: `wall, bricks, window sill, outer frame, two leaves, pair, double window, arched top, gothic tracery,
stained glass, coloured glass, bright glass, sky reflection, curtains, shutters, louvres, door handle, mirror, white paint,
plants, person, stand, stone base, pedestal, ground plate, thick box, cartoon, cute, toy, shiny plastic`

The curtain, **`s19b-zann-curtain-p1-20261223`**, task `01a2a510-c1a0-750a-a7b5-e62a5807c598`, model
`01a2a512-1a67-7464-99a4-5e1b8c3a0ee0`, laid twice, its panel cut into eight links with two edges that never swing together:

> One single long old CURTAIN hanging straight down on its own, seen flat from the front: a tall narrow panel of thin worn
> cloth, four times as tall as it is wide, gathered at the very top into a plain narrow heading and falling in soft long
> vertical folds to a RAGGED TORN HEM that ends in a few long uneven strips. Dull VIOLET-GREY, faded, paler and dustier
> along both edges, eaten by moths, with small holes and thin places in the lower half and one long tear from the hem
> upward. Limp, heavy with dust, realistic thin cloth. Nothing else: no rod, no rings, no window, no tieback, no second
> curtain, no base.

Negative prompt: `curtain rod, pole, rings, window, wall, two curtains, pair, tieback, rope, tassel, fringe, valance,
pattern, flowers, lace, stripes, red velvet, bright colours, person, ghost, dress, robe, cape, flag, stand, stone base,
pedestal, ground plate, floor, cartoon, cute, toy, shiny plastic`

The shutter, **`s19b-zann-shutter-p1-20261223`**, task `01a2a511-0f1c-772b-9a7e-8fa7d8e7eda4`, model
`01a2a512-8555-782b-b54f-beebe8df9fca`, which hangs crooked:

> One single old wooden WINDOW SHUTTER, taken off its hinges, on its own, standing upright, seen flat from the front: a tall
> narrow plain wooden panel, three times as tall as it is wide, a simple frame filled with horizontal LOUVRE SLATS, two of
> the slats broken and one hanging crooked. Grey, wormed, weathered, cracked wood with a last few flakes of dark paint, two
> long rusty iron strap hinges on one edge. Thin and flat like a door. Realistic, old, worn by wind. Nothing else: no
> window, no wall, no second shutter, no base.

Negative prompt: `window, glass, wall, bricks, pair, two shutters, sill, curtains, heart cut out, bright paint, white,
green, blue, flowers, person, stand, stone base, pedestal, ground plate, thick box, cartoon, cute, toy, shiny plastic`

Erich Zann and his chair, **`s19b-zann-man-a1-20261223`**, task `01a2a510-babd-7034-94d6-db0a22cf06f0`, model
`01a2a512-bdbd-7469-b1b9-a8d014bc5ed8`, cut apart from it, each of his fingers on a bone:

> A small lean BENT DEAD OLD MAN SITTING ON A PLAIN OLD WOODEN CHAIR with a low straight back, seen whole from the front. He
> wears a shabby rusty-black old coat, worn dark trousers and cracked old shoes, a limp grey shirt collar. His face is
> grotesque, narrow and deeply wrinkled like an old satyr's, with a long thin nose, sunken cheeks and a slack half-open
> mouth; his head is NEARLY BALD, with only a few thin white wisps behind the ears; his pale BLUE EYES are wide open,
> bulging, glassy, staring at nothing. Skin grey as tallow. His KNEES ARE WIDE APART with an empty space between them, both
> feet flat on the floor. Both arms are BENT AND HELD WELL CLEAR OF THE BODY: his LEFT hand is raised in the air in front of
> his left shoulder, fingers curled round something that is not there; his RIGHT hand is held out low in front of his right
> knee, fingers bent. Thin bony hands with long separate fingers. Shoulders hunched, back bent. Realistic, pitiful,
> horrible.

Negative prompt: `instrument, violin, cello, viol, guitar, bow, stick, cane, sword, horns, hooves, pointed ears, beard,
moustache, thick hair, long hair, glasses, hat, tie, cape, gloves, armchair, throne, wheelchair, cushion, arms resting on
knees, arms touching body, folded hands, closed eyes, skeleton, zombie wounds, blood, young man, muscular, fat, stone base,
pedestal, ground plate, cartoon, cute, toy, shiny plastic`

The viol, **`s19b-zann-viol-p2-20261223`**, task `01a2a514-b8c4-7a98-b1f9-405d6f5ec94a`, model
`01a2a515-edba-7a28-b143-32dd3a022ce7`, cello-shaped as it came, so its shoulders are drawn down into a viol’s slope:

> One single VIOLA DA GAMBA of about 1680, a big deep BASS VIOL as large as a cello, on its own, standing perfectly upright,
> seen flat from the front. The shoulders of the wooden body SLOPE steeply down from the neck like the shoulders of a
> bottle; the body is a plain smooth outline with NO points at the corners of the waist; the ribs are DEEP, as thick as a
> cello's, and the back is flat. Two plain C-SHAPED sound holes. A wide black fingerboard with seven thin gut frets tied
> across it, SIX parallel strings over a wide arched bridge, a plain black tailpiece. A long narrow peg box with SIX long
> wooden pegs, three on each side, and at the very top a small carved bearded old man's HEAD. Worn warm red-brown varnish,
> bare pale wood along the edges, scratched, cracked, dusty. Museum piece, realistic, symmetrical. Nothing else: no bow, no
> player, no stand, no spike.

Negative prompt: `violin, viola, fiddle, chin rest, shoulder rest, four strings, f holes, scroll, pointed corners, thin
body, bow, player, person, hand, stand, chair, guitar, lute, electric, end pin, spike, case, sheet music, bright orange,
white, black body, gold, stone base, pedestal, ground plate, cartoon, cute, toy, shiny plastic, broken in pieces`

The bow, **`s19b-zann-bow-p2-20261223`**, task `01a2a514-bc26-7cb1-910e-282b7535f094`, model
`01a2a515-7c5e-76a3-890b-fe729909e517`, pressed thin:

> One single plain CELLO BOW, on its own, standing perfectly upright, seen exactly from the side. A thin ROUND straight dark
> brown wooden stick, long and slender, with a small neat pointed head at the top end and a small black wooden frog block at
> the bottom end. Parallel to the stick, a finger's width away from it, runs one FLAT SMOOTH pale cream BAND OF HAIR
> stretched tight and perfectly straight from the head to the frog, with a long narrow empty gap between the band and the
> stick. Clean simple shape, everything smooth and unbroken. Worn old wood. Realistic. Nothing else.

Negative prompt: `loose threads, broken hair, tangled hair, strings, knots, roots, sabre, sword, blade, scabbard, horn,
tusk, archery bow, arrow, violin, cello body, instrument, hand, person, whip, gold, thick stick, wide stick, curved like a
sickle, stand, case, stone base, pedestal, ground plate, cartoon, cute, toy, shiny plastic`

A sheet of his music, **`s19b-zann-sheet-p1-20261223`**, task `01a2a511-15cf-7dbf-9224-2f78c0d28df3`, model
`01a2a512-923c-7c26-bc7e-9aa9e7a3592a`, of which its curl is kept: the leaf is laid sixteen times and the writing on it
ruled by the painter (until 2026-12-28; since then it wears its own):

> One single loose SHEET OF OLD PAPER with HANDWRITTEN MUSIC on it, on its own, caught in a wind, seen from the front: a
> rectangular yellowed page, taller than it is wide, very thin, gently CURLED along one side with one corner bent over, a
> little torn at the foot. Hand-ruled staves of five thin lines run across it from top to bottom, crowded with hurried
> scribbled black ink notes and blots, wilder and wilder toward the bottom. Realistic thin paper. Nothing else: no book, no
> stand, no hand, no second sheet, no base.

Negative prompt: `book, notebook, stack of paper, several sheets, scroll, rolled up, music stand, printed text, letters,
picture, frame, envelope, newspaper, hand, person, instrument, bright white, thick, cardboard, stone base, pedestal, ground
plate, cartoon, cute, toy, shiny plastic`

The bare boards, **`s19b-zann-boards-p1-20261223`**, task `01a2a516-a964-7c12-8e47-c055bcdce6fe`, model
`01a2a518-8d17-79b4-95e1-55debedc781b`, of which the front alone is kept:

> One single flat PANEL OF OLD ATTIC BOARDS, a piece of a blank garret wall on its own, standing upright, seen flat from the
> front: a plain rectangle, a little taller than it is wide, made of six wide rough vertical planks nailed side by side to
> two crosspieces at the back, thin and flat like a door. Bare grey-brown wormed wood, a few narrow dark cracks between the
> planks, dust and faint pale stains, rusty nail heads. Dull, blank, ordinary. Realistic. Nothing else: no window, no door,
> no handle, no frame, no base.

Negative prompt: `window, opening, hole, glass, door handle, hinges, picture, poster, writing, bright paint, white paint,
plants, person, fence, gate, pallet, gaps you can see through, stand, stone base, pedestal, ground plate, thick box,
cartoon, cute, toy, shiny plastic`

Not used: `s19b-zann-viol-p1-20261223` (`01a2a511-dd51-726f-a810-cdc314576015`) and `s19b-zann-viol-p3-20261223`
(`01a2a518-29b5-7229-84b0-765b00f94934`), both a modern violin with a chin rest; `s19b-zann-bow-p1-20261223`
(`01a2a512-2972-7b12-a139-94259766e0a3`), which came as a frayed sabre.

## What I could not judge

Its sounds by ear: the fifteen recordings were chosen from their pictures and timed by its frames. Its fight in the hand: I have
it from pictures, tests and the tests’ own fighters, not at sixty frames a second with a controller. Whether the dancers in the smoke
are seen by someone who has not been told of them: they are meant to be doubted.

## Proof pictures (photographed in the running game)

- [zann_window_thing_turn.png](zann_window_thing_turn.png): its four sides, by moon and by lantern, beside its sprite
- [zann_window_thing_close.png](zann_window_thing_close.png): Erich Zann at the sill, close to
- [zann_window_thing_far.png](zann_window_thing_far.png): at 5, 10 and 25 m, beside its sprite
- [zann_window_thing_arrive.png](zann_window_thing_arrive.png): how it is met
- [zann_window_thing_gait.png](zann_window_thing_gait.png): how it stands and goes, empty and with him in it
- [zann_window_thing_first.png](zann_window_thing_first.png): the wind, the dark, the chord, the shriek and the five notes
- [zann_window_thing_change.png](zann_window_thing_change.png): he is brought to the sill
- [zann_window_thing_second.png](zann_window_thing_second.png): the music, the frenzy, the bow and the wind with him in it
- [zann_window_thing_fall.png](zann_window_thing_fall.png): the fall, and what a killing blow does in the fight

## Its page, tried anew and taken back (2026-12-24; overtaken by what follows)

Tripo's own texture was tried on it with the painted-in light evened and the highlights held down. In the game it lost highlights or detail by it, as did those the
author asked to have back (docs/DECISIONS.md, that day, "The highlights stay"), and this page was put back as it was.

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the pictures Tripo AI made with its pieces, on their own unwrap and in full colour (`zann_frame`, `zann_curtain_960` (960 px), `zann_boards`,
`zann_man_1024` (1024 px); 2048 px a side where nothing else is said), on one sheet of 4096 × 4032: 375 texels to the metre where the baked page had 113. The
pieces laid on it many times, and the triangles that no cut could put right, 36 % of its surface, wear a picture sampled anew from the originals' own colours
(`zann_window_thing_laid.jpg`). Cut along the pictures' islands, its three levels have 42,506 / 18,451 / 8,914 triangles (they had 16,080 / 7,516 / 3,544);
shape, bones, clips and hurt shapes are as they were. The file is 5,176 kB (was 3,942). What no generator made of it, 11 % of its surface, is painted by its
painter, at the new grain and in the colours of what it joins. Put right on the generator's own picture, at its full size and no further than this
(`tools/creatures/mends/zann_window_thing.py`): The “single gable window”, of old grey wood with its paint long gone. It came the grey of wet slate, and by
lantern it stood darker than the night about it: the raised grain of it is as pale as weathered boards are, and its cracks and worm-holes are as black as they
were. “nondescript curtains”, old and faded: they came a clear violet, and dark. Most of the violet is out of them and they are dusty, palest down the ridges
of their folds. Of the same wood as the window before them (`_wood`), and hardly darker than it as they came. “the ice-cold, stiffened, unbreathing face whose
glassy eyes bulged uselessly into the void”: the generator gave a dead man a living one's pink face and hands, the palm as red as if he had bled. His skin is
tallow, and only about his eyes, in his ears and down the folds of his face does some of the red stay. The gust “caught up the manuscript and bore it toward
the window”, written that same night: the sheets came as brown and gold as a treasure map, and by lantern they were taken for gold leaf. The paper is lighter
and hardly yellow; the ink on it as black as it was.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

The curtains, the boards, the old man and his viol keep the stuff and the colours they were made with; only the sheets of music are mended. What the painter still
paints is the black that stands in the opening, two flat pieces at the back of it (the share of the surface named above), and the strings and what hangs over the
sill, which are ribbons and have a page of their own. A little light of their own lies, as before, on the curtains' pale folds, the paper and his skin, so that the
garret's dark does not lose them. The blue eyes the painter had drawn lay as flat patches over the generator's and are gone: his own are lit half instead
(`zann_window_thing_wear.py`), for they came as the tale has them, blue, bulging and glassy. His flesh came warmer than the tallow the old page had,
and was left so.
