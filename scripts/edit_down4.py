exec(open('/tmp/claude-0/s/063095132402/scratchpad/scripts/edit_down.py').read().split("sub('src/render/deep/seventy.ts'")[0])
sub('src/ui/intro.ts', [
(""" * as long as it takes to read. One page throughout, its place never moving: the cards are its own to change (a
 * page change would drift the old words away over the new). The world waits until it is done (main.ts).
 */""",
""" * as long as it takes to read. One page throughout, its place never moving: the cards are its own to change (a
 * page change would drift the old words away over the new). The world waits until it is done (main.ts).
 * 2026-12-28: its mist rises over the dark water we have sunk through (ui/deep.ts), which moves until it is hidden (`up`).
 */"""),
("""const CLOSE = 1800; // ms for the mist to fade to black after the last card (a skip: half of it)
""",
"""const OPEN = 1500; // ms for the mist to come over the dark there was before it
const CLOSE = 1800; // ms for the mist to fade to black after the last card (a skip: half of it)
"""),
("""export function showIntro(done: () => void, engine?: AudioEngine): Intro {""",
"""export function showIntro(done: () => void, engine?: AudioEngine, up?: () => void): Intro {"""),
("""  screen.show(page);
  return {
    get open() {
      return screen.open;
    },
  };
}""",
"""  screen.show(page);
  screen.root.animate([{ opacity: 0 }, { opacity: 1 }], { duration: OPEN, easing: 'ease-in-out' }).finished.catch(() => undefined).then(up);
  return {
    get open() {
      return screen.open;
    },
  };
}"""),
])
sub('src/main.ts', [
("""showIntro(() => (capture(), journeys.arrive(reveal)), shell.engine) : null; // the world is made behind it""",
"""showIntro(() => (capture(), journeys.arrive(reveal)), shell.engine, veil.alone) : null; // the world is made behind it"""),
])
sub('tests/journeys.test.ts', [
("""    darken: () => void (covered = true),
""",
"""    darken: () => void (covered = true),
    alone: () => undefined,
    settled: () => undefined,
"""),
])
