exec(open('/tmp/claude-0/s/063095132402/scratchpad/scripts/edit_down.py').read().split("sub('src/render/deep/seventy.ts'")[0])
sub('src/ui/veil.ts', [
(""" * breaks. 2026-12-28: it no longer hangs about the edges of the title, which stands in black water of
 * its own (ui/deep.ts); it takes the screen from that water once a dream is begun and all is dark.
 */""",
""" * breaks. 2026-12-28: it no longer hangs about the edges of the title, which stands in black water of
 * its own (ui/deep.ts); and a dream begun from there is waited for in that water (`Under`), which moves
 * when nothing on the page can: the veil has only its words over it, and its own dark as it draws back.
 */"""),
("""const WORDS_OUT = 0.4; // seconds the words take to fade as the dark breaks

export interface Veil {""",
"""const WORDS_OUT = 0.4; // seconds the words take to fade as the dark breaks
const OVER = 0.3; // seconds the veil's own dark takes to come over what stood in its place, before it breaks (a third of a second into a lift)
const PATIENCE = 1200; // ms that what stands in its place may take to come to its end, once the world is made

/** What may stand in the dark's place while the world is made, moving of its own accord: the title's water, once we have sunk through it (ui/deep.ts). */
export interface Under {
  readonly stands: boolean; // it is there to be seen
  kindle(share: number): void; // so much of the world is made (0..1)
  again(): Promise<void>; // all that it shows of that is there
  end(): void; // it is let go of: the veil's own dark stands over it
}

export interface Veil {"""),
("""  /** Covers at once (over a screen that is already dark). */
  darken(words?: string): void;
""",
"""  /** Covers at once (over a screen that is already dark); with what has made it dark, where that goes on until the veil draws back. */
  darken(words?: string, under?: Under): void;
  /** Its own dark takes the place of what stood in it (which something else hides by now). */
  alone(): void;
  /** What stands in its place has come to its end, once the world is made (nothing, where nothing stands there: there is no end to wait for). */
  settled(): Promise<unknown> | undefined;
"""),
("""  let light: Light | null = null; // a gate's journey: the dark wells up from the middle behind a ring of this light
""",
"""  let light: Light | null = null; // a gate's journey: the dark wells up from the middle behind a ring of this light
  let under: Under | null = null; // what stands in the dark's place
  let signed = true; // whether the sign is the veil's to show, and its line: not where something else has shown one
"""),
("""    const sign = wordsShown * (0.75 + 0.25 * Math.sin(t * 2.2)); //""",
"""    const sign = signed ? wordsShown * (0.75 + 0.25 * Math.sin(t * 2.2)) : 0; //"""),
("""    words.style.filter = full || !wordsShown ? '' : `blur(${(1 - wordsShown) * 4}px)`;
    canvas.style.display = coverage > 0 ? 'block' : 'none';
    if (coverage > 0) paint(now);
""",
"""    words.style.filter = full || !wordsShown ? '' : `blur(${(1 - wordsShown) * 4}px)`;
    const over = to === 1 ? 0 : Math.min(1, (now - startedAt) / (OVER * 1000)); // how far its own dark has come over what stands in its place
    if (under && (!under.stands || over >= 1)) alone(under.stands);
    canvas.style.opacity = under ? `${over}` : '';
    const drawn = coverage > 0 && (!under || over > 0);
    canvas.style.display = drawn ? 'block' : 'none';
    if (drawn) paint(now);
"""),
("""  function go(target: number, secs: number): Promise<void> {""",
"""  /** `shown`: what stood there showed how far the world is made, so the veil's own sign is not to come up after it. */
  function alone(shown = false): void {
    under?.end();
    [under, signed] = [null, !shown];
  }

  function go(target: number, secs: number): Promise<void> {"""),
("""    cover(text = '', secs = 0.9, line, through) {
      light = through ?? null;
""",
"""    cover(text = '', secs = 0.9, line, through) {
      alone();
      light = through ?? null;
"""),
("""    darken(text = '') {
      say(text);
""",
"""    darken(text = '', through) {
      if (through) [under, signed] = [through, false];
      say(text);
"""),
("""      made = Math.max(made, Math.min(1, Math.max(0, share)));
    },
""",
"""      made = Math.max(made, Math.min(1, Math.max(0, share)));
      under?.kindle(made);
    },
    alone: () => alone(),
    settled: () => (under?.stands ? Promise.race([under.again(), new Promise((resolve) => setTimeout(resolve, PATIENCE))]) : undefined),
"""),
])
sub('src/ui/deep.ts', [
(""" * script has run), in which the seventy lights come down while the game is made ready, and which hangs behind the menu afterwards. It is drawn in a
 * worker""",
""" * script has run), in which the seventy lights come down while the game is made ready, which hangs behind the menu afterwards, and through which we
 * sink once a dream is begun, to wait in it far down while the world is made. It is drawn in a worker"""),
("""  /** We sink: resolves once it is dark. */
  sink(): Promise<void>;
""",
"""  /** We sink: resolves once it is dark. From there it lies over all of the page but the veil's words, and `kindle` is told how much of the world is made. */
  sink(): Promise<void>;
  /** Whether we have sunk, and there is a picture of the dark down there. */
  readonly stands: boolean;
  /** Every one of the seventy has come again, down there. */
  again(): Promise<void>;
"""),
("""  let [drawn, lost, ended, readied] = [false, false, false, false];
  let settle = (): void => undefined;
  const whole = new Promise<void>((resolve) => (settle = resolve));
""",
"""  let [drawn, lost, ended, readied, down] = [false, false, false, false, false];
  let settle = (): void => undefined;
  const whole = new Promise<void>((resolve) => (settle = resolve));
  let again = Promise.resolve();
"""),
("""    } else if ('whole' in m) settle();
    else if ('gone' in m) sunk?.();
""",
"""    } else if ('whole' in m) settle();
    else if ('gone' in m) {
      down = true;
      again = new Promise((resolve) => (settle = resolve));
      el.style.zIndex = '8'; // (the veil's own, which comes after it on the page: ui/veil.ts)
      sunk?.();
    }
"""),
("""    [lost, send] = [true, null];
    canvas.remove();
    if (readied) settle();
""",
"""    [lost, send] = [true, null];
    canvas.remove();
    if (readied || down) settle();
"""),
("""    end() {
      if (ended) return;
      tell({ end: true });""",
"""    get stands() {
      return down && !lost && !ended;
    },
    again: () => again,
    end() {
      if (ended) return;
      tell({ end: true });"""),
])
sub('src/ui/titleFlow.ts', [
(""" * a theme that has neither sounded nor been refused (a slow line: it joins when it can). The desktop menu waits for no sound at all. A choice made,
 * we sink: the lights go up past us, and once it is dark the veil has the screen, and the world is made under it.
 */""",
""" * a theme that has neither sounded nor been refused (a slow line: it joins when it can). The desktop menu waits for no sound at all. A choice made,
 * we sink: the thing goes up past us, and once it is dark the world is made, under a veil that has the water in its dark's place (ui/veil.ts): the
 * seventy come again there, up out of the deep, until it draws back.
 */"""),
("""      sinkInto(shell, deep.sink(), () => (close(), start(fresh, difficulty)));
""",
"""      sinkInto(shell, () => (close(), start(fresh, difficulty)));
"""),
("""  void ready.then(() => deep.whole).then(() => after(HOLD)).then(() => sinkInto(shell, deep.sink(), start));
}

/** Once it is dark, the veil's dark stands in for the water's, and the world is made under it. */
function sinkInto(shell: Shell, dark: Promise<void>, start: () => void): void {
  void dark.then(() => {
    shell.veil.darken();
    start();
    theDeep().end();
  });
}""",
"""  void ready.then(() => deep.whole).then(() => after(HOLD)).then(() => sinkInto(shell, start));
}

/** Once it is dark, the world is made under the veil: with the water in the place of its dark, or that dark alone where nothing can draw the water. */
function sinkInto(shell: Shell, start: () => void): void {
  const deep = theDeep();
  void deep.sink().then(() => {
    const goesOn = deep.stands;
    shell.veil.darken('', goesOn ? deep : undefined);
    start();
    if (!goesOn) deep.end(); // (it stayed until there was something over it)
  });
}"""),
])
sub('src/ui/journeys.ts', [
("""      [phase, least] = ['readying', HOLD_MS[0]];
      if (ready) void ready().then(lift, lift);
      else lift();
""",
"""      [phase, least] = ['readying', HOLD_MS[0]];
      const waits = [ready?.(), veil.settled()].filter((w) => w !== undefined); // (what stands in the veil's place comes to its end meanwhile: the last of the seventy)
      if (waits.length) void Promise.all(waits).then(lift, lift);
      else lift();
"""),
])
