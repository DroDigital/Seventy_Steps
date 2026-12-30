from pathlib import Path
R = Path('/home/user/Seventy_Steps')
def sub(f, pairs):
    p = R / f
    s = p.read_text()
    for a, b in pairs:
        assert s.count(a) == 1, (f, s.count(a), a[:90])
        s = s.replace(a, b)
    p.write_text(s)
sub('tools/title_shots.mjs', [
(''' * Photographs the title at exact moments (2026-12-28; docs/TITLE.md): the dark before the menu, the opening, the loop behind the menu, its pages, and
 * the sinking. The real title runs (src/ui/titleFlow.ts), over work that takes as long as you say, and every clock of the page is let go a frame at a
 * time, so the same moment is the same picture however slowly it is drawn. Needs `npm run dev`.
 *
 *   node tools/title_shots.mjs <out dir> [--url u] [--size 1280x720] [--scale 1] [--takes 4] [--saved] [--web] [--reduced] [--lang de] [--ui 1.5] <moment ...>
''', ''' * Photographs the title at exact moments (2026-12-28; docs/TITLE.md): the dark before the menu, the opening, the loop behind the menu, its pages, the
 * sinking, and the dark under it where the world is made. The real title runs (src/ui/titleFlow.ts), over work that takes as long as you say, and every
 * clock of the page is let go a frame at a time, so the same moment is the same picture however slowly it is drawn. Needs `npm run dev`.
 *
 *   node tools/title_shots.mjs <out dir> [--url u] [--size 1280x720] [--scale 1] [--takes 4] [--world 3] [--saved] [--web] [--reduced] [--lang de] [--ui 1.5] <moment ...>
'''),
(''' *   sink:0.6     the dream is begun, so long ago
''', ''' *   sink:0.6     the dream is begun, so long ago
 *   down:1.5     so long after we have sunk past it, while the world is made (`--world`: how long that lasts)
'''),
('''usage: title_shots.mjs <out dir> [--size WxH] [--scale n] [--takes s] [--saved]''', '''usage: title_shots.mjs <out dir> [--size WxH] [--scale n] [--takes s] [--world s] [--saved]'''),
('''const VALUED = ['--url', '--size', '--scale', '--takes', '--lang', '--ui'];
''', '''const VALUED = ['--url', '--size', '--scale', '--takes', '--world', '--lang', '--ui'];
'''),
('''new URLSearchParams({ takes: flag('--takes', '4'), ''', '''new URLSearchParams({ takes: flag('--takes', '4'), world: flag('--world', '3'), '''),
('''    if (stage === 'sink' && l.said.chosen === null) {
''', '''    if ((stage === 'sink' || stage === 'down') && l.said.chosen === null) {
'''),
])
sub('tools/title_shots.page.js', [
('''  const takes = Number(q.get('takes') ?? 4); // seconds the work before the menu takes
''', '''  const takes = Number(q.get('takes') ?? 4); // seconds the work before the menu takes
  const world = Number(q.get('world') ?? 3); // ...and the making of the world
'''),
('''  title(shell, new Promise((resolve) => (done = resolve)), () => (said.begun = clock.now()));
''', '''  title(shell, new Promise((resolve) => (done = resolve)), () => {
    said.begun = clock.now();
    shell.veil.darken(story('Miskatonic University').toUpperCase()); // (as an arrival says it: src/ui/journeys.ts)
  });
'''),
('''      deep.kindle(Math.min(1, share));
''', '''      if (said.chosen === null) deep.kindle(Math.min(1, share));
      else if (said.begun !== null) shell.veil.progress(Math.min(1, (clock.now() - said.begun) / 1000 / world));
'''),
('''sink: () => said.chosen }[what];
''', '''sink: () => said.chosen, down: () => said.begun }[what];
'''),
('''import { theDeep } from '/src/ui/deep.ts';
''', '''import { story } from '/src/core/i18n.ts';
import { theDeep } from '/src/ui/deep.ts';
'''),
])
