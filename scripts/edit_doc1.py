from pathlib import Path
R = Path('/home/user/Seventy_Steps')
def sub(f, pairs):
    p = R / f
    s = p.read_text()
    for a, b in pairs:
        assert s.count(a) == 1, (f, s.count(a), a[:90])
        s = s.replace(a, b)
    p.write_text(s)
sub('docs/TITLE.md', [
('''What a player sees from the moment the game is opened until the dream begins: black water, seventy lights that come down into it while the game
is made ready, the name and the menu, the thing that hangs behind them, and the way down. Read this before changing any of it, the light under a
chosen line (every menu has it), or what is made ready ahead.
''', '''What a player sees from the moment the game is opened until they stand in the world: black water, seventy lights that come down into it while the
game is made ready, the name and the menu, the thing that hangs behind them, the way down past it, and the lights that come again in the dark there
while the world is made. Read this before changing any of it, the light under a chosen line (every menu has it), or what is made ready ahead.
'''),
('''**Going down.** A choice begins the dream: the words drift up and thin out, the lights go up past us, faster and faster, and after 1.7 s it is dark. Only
then does the veil take the screen and the world begin.

**The dream begun anew** after an ending has no menu: the water, the seventy, and down.
''', '''**Going down.** A choice begins the dream: the words drift up and thin out, the thing and its lights go up past us, faster and faster, and after 1.7 s
there is only the snow, drawn out into long lines. Then the page has the world to make, and the water goes on: it stands in the place of the veil's
dark, so there is no black picture between the menu and the world. The fall eases into a slow drift within two seconds; the place's name is written, as
at the end of any journey; and over it the seventy come once more, this time up from under us, and light the sign from its root to its crown as the world
is made. They are the same sign, in the same place and of the same size, that the veil shows on every journey after. When the world stands and the last
light has landed (it is waited for 1.2 s at the most) the veil's own dark comes over the water, in 0.3 s, and breaks open upon the world as it always did.

**A new game** goes the same way down, and the first page of its beginning comes up out of the same water.

**The dream begun anew** after an ending has no menu: the water, the seventy, and down.
'''),
('''**With reduced motion** nothing falls, swims, sways or turns: the lights come and go where they are, and the thing hangs lit and still. **Without
WebGL 2** the water's ground stands alone, and nobody waits for a light.
''', '''**With reduced motion** nothing falls, swims, sways or turns: the lights come and go where they are, the thing hangs lit and still, and the way down is a
dusk and a dawn. **Without WebGL 2** the water's ground stands alone, and nobody waits for a light: the way in has the veil's own dark and sign.
'''),
('''| The way in, from ready to the world | `src/ui/titleFlow.ts`; what the page was opened for: `src/ui/entry.ts`; the first code to run: `src/boot.ts` |
''', '''| The way in, from ready to the world | `src/ui/titleFlow.ts`; what the page was opened for: `src/ui/entry.ts`; the first code to run: `src/boot.ts` |
| The water in the place of the veil's dark | `src/ui/veil.ts` (`Under`: what stands there), `src/ui/journeys.ts` (what the way in waits for) |
'''),
('''| Surfaces, leaves, waves and thrown bodies, painted on other threads | `src/render/madeAhead.ts`, `madeWorker.ts`; which surfaces: `src/render/wornSurfaces.ts` |
''', '''| Surfaces, leaves, waves and thrown bodies, painted on other threads | `src/render/madeAhead.ts`, `madeWorker.ts`; which surfaces: `src/render/wornSurfaces.ts` |
| What those threads make last, with nobody waiting for it | the sounds drawn in code (`src/render/audio/drawnSounds.ts`), the far silhouettes (`src/render/farShapes.ts`), the gates' openings (`src/render/portalOutline.ts`) |
'''),
('''- **45 seconds at the most.** Then the menu opens and the rest goes on behind it, 5 ms to a frame.''', '''- **45 seconds at the most.** Then the menu opens and the rest goes on behind it, 8 ms to a frame.'''),
('''- Behind the menu the land farther off is raised as well, until a choice is made.
''', '''- Behind the menu the land farther off is raised as well, until a choice is made; and the threads draw the sounds, the far silhouettes and the gates'
  openings. Whatever has not come by the time it is wanted is made on the page, as before.
- **After the choice only what can be seen is waited for.** A figure for everyone within 100 m stands there at once, and the others get theirs as the frames
  have time; an open arena's gate is hung when its court stands; a site more than a chunk away, in the mist, holds the veil 1.8 s at the most.
'''),
('''- **A long piece of work at the start**: a job in `ready.ts`, cut up by `await breathe()`, or a task of `madeWorker.ts` where it needs no page.
''', '''- **A long piece of work at the start**: a job in `ready.ts`, cut up by `await breathe()`, or a task of `madeWorker.ts` where it needs no page.
- **A long piece of work as the world begins**: a task of `madeWorker.ts` whose numbers are kept until they are asked for (`soundOf`, `farShape`, `openingOf`
  are three such), or something that can wait until it is near.
'''),
('''node tools/title_shots.mjs <out dir> [--saved] [--web] [--reduced] [--size 1280x720] [--lang de] dark:1.5 sign:0.2 open:1.2 open:8 open:26 page:1 sink:0.8
''', '''node tools/title_shots.mjs <out dir> [--saved] [--web] [--reduced] [--size 1280x720] [--lang de] dark:1.5 sign:0.2 open:1.2 open:8 open:26 page:1
node tools/title_shots.mjs <out dir> --saved sink:0.8 down:0.1 down:0.8 down:2 down:4                            # the way down, while a world is made in 3 s
'''),
])
