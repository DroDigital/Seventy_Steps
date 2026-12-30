# The title, and the dark before it

What a player sees from the moment the game is opened until they stand in the world: black water, seventy lights that come down into it while the
game is made ready, the name and the menu, the thing that hangs behind them, the way down past it, and the lights that come again in the dark there
while the world is made. Read this before changing any of it, the light under a chosen line (every menu has it), or what is made ready ahead.

## The author's words

2026-12-28:

> Refine the title and main menu interface, and transition the background to a deep, abyssal blue-black. Significantly enhance the purple looped
> animation, elevating it to a more sophisticated and inspired aesthetic; please provide three visual concepts prior to implementation.
> Furthermore, adjust the selectors to feature subtle animations and seamless integration, replacing the current pronounced styling. Lower the
> logo slightly, as its current placement appears disproportionate during the full loop.
>
> Additionally, introduce a pre-menu phase dedicated to shader compilation and asset preparation to ensure a fluid startup. This sequence should
> maintain a minimalist design, remain silent until the main menu appears, and evoke a subtle sense of mystery and atmosphere.

Three moving concepts were shown. The choice: **"I want the "The thing in the deep""**.

What they had said before, and what still holds:

- No stairs and no flight of treads under the name (round 38). No box, frame or plaque in a menu. No line of keys ("this makes the player feel dumb").
- The title's menu does not shift sideways as lines are chosen.
- Seconds of pure black with nothing to see were a complaint; so were a "press any button" page that flashes by, and a hitch at the loop's first breath
  (2026-11-27: "give the opening more juice and polish it").
- The desktop game's menu opens whatever the sound does (1.0.7).
- Kept as chosen on 2026-12-24: the menus' mist without an edge, the lantern-light cursor, pages that dissolve in place.

## What is seen

**The water.** Blue-black: `#081128` a little above the middle, `#020309` at the edges (`src/data/abyss.ts`). The page is that colour before any script
has run (`index.html`), and so is the desktop's window before there is a page. Snow sinks through it for ever. All of it is drawn at the game's own
grain, about 360 rows, in thirteen violets, dithered as the world's picture is.

**The seventy.** One light for each step down. They fall with the snow, one by one as the game is made ready, and catch on something that cannot be
seen; from its root to its crown they show what it is, the Elder Sign. They are the whole of the progress there is to read: no bar, no figure, no
word. However quick the machine, they are seen to come (1.2 s at the least). On a long wait something else can be made out from about ten seconds
on: a dark in the water, coming up. Nothing sounds.

**The opening.** The last light lands and the sign stands for a breath (0.55 s). The theme begins, and the seventy leave the sign and swim to the name:
five to each letter of SEVENTY, seven to each letter of STEPS, and each letter takes fire as its own arrive. Below, the menu gathers a line at a
time. Behind, light runs through the thing from its crown to the ends of its threads, and it is seen for what it is.

**The thing.** It is drawn only in its own small lights: a bell that beats, rings, threads that fall about the menu, ruffled arms within. One loop is 84
seconds and twelve beats, without a seam. It hangs and turns; about twenty seconds after the menu opens it has turned to face us, and is an eye,
which watches the chosen line. It looks for some fifteen seconds and hangs again. A choice sends a faint ring of light out through it.

**The name.** It stands lower than it did: its middle at 0.62 of the room over the menu, so that it is nearer to the menu than to the window's edge, and
the two read as one thing in the water in every phase of the loop (`nameAt`, `src/ui/titleScreen.ts`). The light behind the words is quiet. Percent of
the window's height, the letters alone, in the desktop's title (with its "Quit"); the menu stands where it stood:

| Window | | Name before | Name now | Menu | Room above, between, below, now |
|---|---|---|---|---|---|
| 1280×720 (and 1920×1080) | no save | 22 to 34 | 28 to 41 | 54 to 78 | 28, 13, 22 |
| | a save | 17 to 30 | 22 to 35 | 45 to 87 | 22, 10, 13 |
| 1280×800 | no save | 23 to 34 | 29 to 41 | 55 to 77 | 29, 14, 23 |
| | a save | 19 to 30 | 24 to 36 | 47 to 85 | 24, 11, 15 |
| 1024×768 | a save | 18 to 30 | 23 to 36 | 47 to 85 | 23, 11, 15 |
| 960×540 | no save | 18 to 35 | 23 to 41 | 50 to 82 | 23, 9, 18 |

Where a small window is filled by its menu (960×540 with a save, 640×360) there is no room to go lower, and the name stands where it stood.

**The light under a chosen line.** See below: it is every menu's.

**Going down.** A choice begins the dream: the words drift up and thin out, the thing and its lights go up past us, faster and faster, and after 1.7 s
there is only the snow, drawn out into long lines. Since 2026-12-30 it is heard, under the theme: the water shuts, and the thing goes by, turning over (`GOES_DOWN` in `src/data/journeySounds.ts`). Then the page has the world to make, and the water goes on, so there is no
black picture between the menu and the world. The fall eases into a slow drift within two seconds; the place's name is written, as at the end of any journey; and over it the seventy come once more, this time up from under us, and light the sign from its root to its crown as the world
is made. They are the same sign, in the same place and of the same size, as on every journey after. When the world stands and the last light has landed (it is waited for 1.2 s at the most) the sign's lights run back into one flame, the flame goes to where the lantern hangs, and the world
comes together about it: from here on it is a journey like any other (docs/VEIL.md, which took the place of the old veil's dark here a day after this was built).

**A new game** goes the same way down, and the first page of its beginning comes up out of the same water. When the opening ends its mist falls away over that water again, with the sign already coming in it (2026-12-30: it had cut from black to blue).

**The dream begun anew** after an ending has no menu: the water, the seventy, and down.

**With reduced motion** nothing falls, swims, sways or turns: the lights come and go where they are, the thing hangs lit and still, and the way down is a
dusk and a dawn. **Without WebGL 2** the water's ground stands alone, and nobody waits for a light: on the way in there is that ground, with the place's name on it.

**In a browser** no sound is let out before a key or a click. There alone something is said, "press any key", under the finished sign, and only once
the browser has refused. A key pressed while the lights are still coming counts.

## The light under a chosen thing

Before: a bar with a cut edge, two hairlines and a glowing lozenge. Now (`src/ui/lightLook.ts`, `src/ui/menuLight.ts`) there is no edge anywhere:

- a pool of violet that breathes (6.5 s), brightest where the words begin, gone before any edge;
- under the words one thread of light, two waves that run against each other, so that no two moments of it are alike.

It lies under the words themselves, however long they are. Between two lines it is one drop drawn out along the way: the near edge sets out first, the far
one comes after, and the thread lets go of the one word and takes hold of the other. In a list the thread begins under the name's first letter; on the
title it lies about the middle; on a card under the whole of it. An open tab keeps the thread. What is taken is lit through for a moment. With reduced
motion the light stands where it is put. The crash screen has the same light, out of strings alone, for it may lean on nothing.

A new kind of row needs nothing: any focused button, `label` or `[data-row]` gets the light. Give a thing whose words are not at its left
`[data-lit="mid"]` on its body, and a line of plain words that should only brighten `.quiet`.

## Where it lives

| What | Where |
|---|---|
| The colours of the ground | `src/data/abyss.ts` |
| The way in, from ready to the world | `src/ui/titleFlow.ts`; what the page was opened for: `src/ui/entry.ts`; the first code to run: `src/boot.ts` |
| The water while the world is made | `src/ui/veil.ts` (`darken`: it takes the water over from the title), `src/ui/journeys.ts` (what the way in waits for); what is seen and heard there: [VEIL.md](VEIL.md) |
| The menu, the name's place, its opening and going | `src/ui/titleScreen.ts`, `titleWake.ts`, `titleCall.ts` ("press any key") |
| The water on the page: its canvas, its worker, its grid | `src/ui/deep.ts` |
| The picture | `src/render/deep/`: `moment.ts` (the clock, pure: what is seen at a moment), `seventy.ts` (pure: the lights' places), `thing.ts` and `water.ts` (GLSL), `picture.ts` (WebGL 2), `runner.ts` and `deepWorker.ts` (its thread) |
| The name | `src/ui/logo.ts` (where in each letter the lights go, and when), `logoArt.ts`, `logoPlan.ts` |
| What is made ready, and in what order | `src/ui/ready.ts` over `src/core/jobs.ts` |
| The stage: renderer, land, bodies, programs | `src/render/stage.ts` |
| Shader programs ahead | `src/render/programsAhead.ts` (how), `src/render/kindsAhead.ts` (which) |
| Surfaces, leaves, waves and thrown bodies, painted on other threads | `src/render/madeAhead.ts`, `madeWorker.ts`; which surfaces: `src/render/wornSurfaces.ts` |
| What those threads make last, with nobody waiting for it | the sounds drawn in code (`src/render/audio/drawnSounds.ts`), the far silhouettes (`src/render/farShapes.ts`), the gates' openings (`src/render/portalOutline.ts`) |
| Files read once | `src/render/assets.ts` |

The water is drawn in a worker, on a canvas of its own, so nothing the page is busy with can make it stutter: this is what lets the page work without
pause before the menu. Where a worker cannot draw, the page does.

## What is made ready in the dark

`prepare` (`src/ui/ready.ts`) does these side by side, each as soon as what it waits for is done:

| Piece | Waits for | What it is |
|---|---|---|
| renderer | | the one the game will play with |
| theme, name | | the title's music fetched, the letters cut |
| surfaces, thrown | | painted and sculpted on up to four other threads |
| models, flora, people, mounts, fires, creatures | | the files |
| sprites | | the creatures' drawn pictures |
| passes | renderer | the programs of the picture's own passes and the sky |
| bodies | passes, creatures | a body of every creature in every skin, and its programs |
| kinds | passes, surfaces | the programs of every kind of surface in the world |
| plans | | the land's sites (an arena or a dungeon at a time: `layoutStep`), every realm, the gates |
| figures | people, renderer, surfaces | the people's programs |
| land | plans, flora, models, fires, surfaces | the ground where the investigator will wake, and all that stands on it |
| scene, forms, looks | land and all programs | what stands there, its shadows, and a look each way that nobody sees, which sends it to the graphics card |
| pictures | people, models | the first pictures of the pause menu |

- The game then **takes the stage as it stands** (`Stage.take`, `src/main.ts`): the same renderer, lights and land. What is not done it makes for itself, as
  it always did: nothing here is needed, it is only out of the way.
- **45 seconds at the most.** Then all of it **stands still** (`hold`, `src/core/jobs.ts`), but for the step it is in, until the menu's lines have come, and
  goes on behind them, 8 ms to a frame (2026-12-30: until then the way was open for the menu, yet each of the few turns it needs came only after a step of
  everything else; on a slow processor that was minutes). The limit is no mere timer, which would wait in the same queue: whatever is next begun finds that it is
  past (`atLatest`). It goes on at once where a key is waited for, or a choice made. Whatever is new and long here
  rests by `rest()`, or asks `still()` before a step that does not. A graphics card's very first meeting with the game may
  take that long; later starts find its programs in the browser's cache, which `desktop/main.js` makes large enough to hold them (256 MB on the disk,
  where Chromium keeps 6).
- **A program is made wholly ready**: compiled, waited for, and drawn with once into a picture of the very kind it will be drawn to, for many drivers build it
  again at that first draw. The draw is of three points in one place, which covers no pixel.
- **Only a few programs are under way at a time** (2026-12-30): two fewer than the processor has threads, whoever asks, and one once the menu is open. The browser
  makes them in turn on a few threads, and the page's own pictures need those too: with all 170 asked for at once, the menu could stand on the page and not
  be seen until the last was made. What the page says of itself (`checkVisibility`, a frame drawn) does not show this: photograph the screen.
- **On a renderer that draws with the processor** (no graphics card) no program is made ahead and nothing is drawn: each costs it a second or more, on the
  threads that everything seen is drawn by too.
- Behind the menu the land farther off is raised as well, until a choice is made; and the threads draw the sounds, the far silhouettes and the gates'
  openings. Whatever has not come by the time it is wanted is made on the page, as before.
- **After the choice only what can be seen is waited for.** A figure for everyone within 100 m stands there at once, and the others get theirs as the frames
  have time; an open arena's gate is hung when its court stands; a site more than a chunk away, in the mist, holds the veil 1.8 s at the most.
- Quitting to the title loads the page anew, so the phase comes again: it has to stay short.

### If you add something

- **A surface with a new kind or seed**: name it in `src/render/wornSurfaces.ts`. `tests/wornSurfaces.test.ts` says which is missing.
- **A material with a shader or defines of its own**: if it stands where the investigator wakes, it is found by itself. If not, ask for one like it in
  `kindsAhead` (`tests/kindsAhead.test.ts`; `node tools/programs.mjs --tour` walks the whole world and lists what was late).
- **A file the world is made of**: `src/render/assets.ts`.
- **A long piece of work at the start**: a job in `ready.ts`, cut up by `await breathe()`, or a task of `madeWorker.ts` where it needs no page.
- **A long piece of work as the world begins**: a task of `madeWorker.ts` whose numbers are kept until they are asked for (`soundOf`, `farShape`, `openingOf`
  are three such), or something that can wait until it is near.
- Nothing in this phase may write on the screen, sound, or wait for the player.

## See it, and measure it

```bash
node tools/title_shots.mjs <out dir> [--saved] [--web] [--reduced] [--size 1280x720] [--lang de] dark:1.5 sign:0.2 open:1.2 open:8 open:26 page:1
node tools/title_shots.mjs <out dir> --saved sink:0.8 down:0.1 down:0.8 down:2 down:4                            # the way down, while a world is made in 3 s
node tools/menu_shots.mjs <out dir> --check title title_new title_load title_difficulty pause settings_display   # the light under a chosen line
node tools/programs.mjs [--tour]                                                                                 # which programs were late
```

`title_shots` lets every clock of the page go a frame at a time, so the same moment is always the same picture. With `?debug`, `window.readied` says when each
piece of the work began and ended.

Measured on 2026-12-28, the old game and the new one the same way, twice each: the bundle as it ships, a journey kept, four slow cores (2.1 GHz), and a
graphics card that does nothing in place of a real one, so that only the processor's share is in it. What a real card and its driver need for the shaders
comes on top: before the menu now, and after the choice, or in the middle of the world, before.

| | Before | Now |
|---|---|---|
| Programs ready when the menu opens | 0 of 152 | 153 of 188 (those left are small, and made under the water) |
| From opening the game to the menu | 2.1 s, with nothing ready (its opening played after that) | 17.3 s, all but one of them the phase |
| From Continue to the world | 24 to 25 s | 6.6 to 6.9 s |
| From opening the game to the world, with 1.5 s in the menu | 28 s | 25.7 s |
| The longest the page stood still on the way in | 3.7 s | 0.9 s, behind water that goes on moving |

So most of the wait has gone from after the choice to before the menu, where there is something to see and nothing to miss. What is left between the choice
and the world is the sinking (1.7 s, on purpose), the game itself (some 0.3 s), its first frame (0.7 s), the last of the seventy coming, and the veil opening.

## Considered, and not done

- **The whole game made ahead for the likeliest choice**: it would be thrown away whenever another is taken, and holds a save's state open behind a menu.
- **The surfaces baked into a file, or kept in the browser's storage**: the threads have them done before the page could use them, and every change to a painter
  would need the file made again.
- **The plans in a worker**: they are functions and classes, which do not cross; the page has the time.
- **Remembering how long the last start took**, to spread the lights evenly: they come unevenly on purpose, as things do in water.
- **A key to skip the phase**: what it skipped would be waited for at once, in worse places.

## What was not judged

A real graphics card (its first start with an empty cache, and its frame rate over the water), and the theme's entry by ear. The other two concepts (their
pictures and code) are not in the repository.
