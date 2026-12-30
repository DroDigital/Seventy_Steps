from pathlib import Path
R = Path('/home/user/Seventy_Steps')
def sub(f, pairs):
    p = R / f
    s = p.read_text()
    for a, b in pairs:
        assert s.count(a) == 1, (f, s.count(a), a[:90])
        s = s.replace(a, b)
    p.write_text(s)
sub('docs/MAP.md', [
('''`render/assets.ts` (the files, each read once),
  `render/models/modelBatches.ts` (a creature's body in every skin); `tests/{abyss,entry,jobs,seventy,deepMoment,titleName,titleFlow,titleOpening,menuLight,kindsAhead,madeAhead,wornSurfaces,modelPages}.test.ts`; tools `title_shots.mjs`, `programs.mjs` (over `nullgl.js`, a graphics card that does nothing).
''', '''`render/assets.ts` (the files, each read once),
  `render/models/modelBatches.ts` (a creature's body in every skin); what those threads make last, for the way into the world: `render/audio/drawnSounds.ts` (the sounds that are drawn in code), `render/farShapes.ts` (the far silhouettes of `skyline.ts`), `render/portalOutline.ts` `everyOpening`, all three over `render/sculpted.ts` (a body as
  bare numbers, which can cross to another thread); the water in the place of the veil's dark while a world is made: `ui/veil.ts` `Under`; `tests/{abyss,entry,jobs,seventy,deepMoment,titleName,titleFlow,titleOpening,menuLight,kindsAhead,madeAhead,wornSurfaces,modelPages,drawnSounds,veilUnder,farFigures,farSites}.test.ts`;
  tools `title_shots.mjs`, `programs.mjs` (over `nullgl.js`, a graphics card that does nothing).
'''),
])
sub('docs/TOOLS.md', [
('''[--saved] [--web] [--reduced] [--takes 4] [--size 1280x720] [--scale 1] [--lang de] [--ui 1.5] [--url u] <dark|sign|call|open|page|line|sink>:<seconds> ...` (2026-12-28; Playwright, `npm run dev`; docs/TITLE.md): photographs the title at exact moments: the dark before the menu, the finished sign, the opening, the thing at any point of its loop (`open:26`: it looks at us), a page, the way down.''',
'''[--saved] [--web] [--reduced] [--takes 4] [--world 3] [--size 1280x720] [--scale 1] [--lang de] [--ui 1.5] [--url u] <dark|sign|call|open|page|line|sink|down>:<seconds> ...` (2026-12-28; Playwright, `npm run dev`; docs/TITLE.md): photographs the title at exact moments: the dark before the menu, the finished sign, the opening, the thing at any point of its loop (`open:26`: it looks at us), a page, the way down, and the dark under it while a world is made (`--world`: in so many seconds).'''),
])
