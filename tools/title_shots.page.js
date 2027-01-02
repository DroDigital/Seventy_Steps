// Dev only (tools/title_shots.mjs): the title as main.ts opens it, over work that takes as long as the photographer says, with the page's clocks
// in hand (title_shots.html). Nothing here stands in for the game's own code but the work before the menu and the world after it.
import { story } from '/src/core/i18n.ts';
import { theDeep } from '/src/ui/deep.ts';
import { createShell } from '/src/ui/shell.ts';
import { loadFonts } from '/src/ui/fonts.ts';
import { title } from '/src/ui/titleFlow.ts';
import { wordmark } from '/src/ui/logo.ts';
import { createWorldGame } from '/src/systems/game.ts';
import { snapshot, slotKey } from '/src/systems/save.ts';
import { signPlace } from '/src/systems/checkpoints.ts';

const q = new URLSearchParams(location.search);
const { clock } = window;

/** Two journeys kept, as a player would have them after some evenings. */
function keep(store) {
  const at = (id, more) => ({ ...snapshot(createWorldGame({ difficulty: 'deep' })), at: { ...signPlace(id).rest }, sign: id, ...more });
  store.setItem(slotKey(1), JSON.stringify(at('innsmouth_square', { levels: { vigour: 7, endurance: 6, might: 8 }, tally: { frames: 60 * 60 * 60 * 11.4, kills: 214, deaths: 23, echoes: 48210 } })));
  store.setItem(slotKey(2), JSON.stringify(at('dream_wood', { cycle: 1, difficulty: 'mad', levels: { vigour: 14, endurance: 11, might: 15 }, tally: { frames: 60 * 60 * 60 * 31.2, kills: 900, deaths: 61, echoes: 90000 } })));
}

export async function startLab() {
  await loadFonts();
  localStorage.clear();
  const shell = createShell();
  if (q.has('saved')) keep(shell.store);
  if (q.has('lang')) shell.change('language', ['en', 'de', 'fr', 'es'].indexOf(q.get('lang')));
  if (q.has('ui')) shell.change('uiScale', Number(q.get('ui')));
  if (q.has('still')) shell.change('reducedMotion', 1);
  const deep = theDeep();
  deep.hold(true);
  wordmark().cut();
  const takes = Number(q.get('takes') ?? 4); // seconds the work before the menu takes
  const world = Number(q.get('world') ?? 3); // ...and the making of the world
  const said = { whole: null, opened: null, chosen: null, begun: null }; // when each came, by the page's clock
  const open = deep.open;
  deep.open = (spots, at) => (open(spots, at), (said.opened = at));
  const sink = deep.sink;
  deep.sink = () => ((said.chosen = clock.now()), sink());
  void deep.whole.then(() => (said.whole = clock.now()));
  const began = clock.now();
  let done;
  title(shell, new Promise((resolve) => (done = resolve)), () => {
    said.begun = clock.now();
    shell.veil.darken(story('Miskatonic University').toUpperCase()); // (as an arrival says it: src/ui/journeys.ts)
  });
  await deep.step(0.02);
  for (const c of document.querySelectorAll('#deep canvas')) c.style.transition = 'none';

  /** Lets `seconds` go by, a thirtieth at a time (a tenth, where `coarse`). */
  const pass = async (seconds, coarse = false) => {
    const one = coarse ? 0.1 : 1 / 30;
    for (let left = seconds; left > 1e-6; left -= one) {
      const dt = Math.min(left, one);
      const share = (clock.now() - began) / 1000 / takes;
      if (said.chosen === null) deep.kindle(Math.min(1, share));
      else if (said.begun !== null) shell.veil.progress(Math.min(1, (clock.now() - said.begun) / 1000 / world));
      if (share >= 1) done();
      void deep.step(dt, false);
      await clock.frame(dt * 1000);
    }
    await deep.step(0);
  };
  const until = async (what, seconds) => {
    const at = { dark: () => began, sign: () => said.whole, open: () => said.opened, sink: () => said.chosen, down: () => said.begun }[what];
    for (let i = 0; at() === null; i++) {
      if (i > 2000) throw new Error(`"${what}" never came: ${JSON.stringify(said)}`);
      await pass(1 / 30);
    }
    const left = seconds - (clock.now() - at()) / 1000;
    if (left > 8) await pass(left - 4, true);
    await pass(Math.max(0, seconds - (clock.now() - at()) / 1000));
  };
  const choices = () => [...document.querySelectorAll('[data-menu]:not([data-ghost]) button:not(:disabled)')].filter((b) => b.getClientRects().length);
  return {
    pass, until, said, deep,
    key: (code = 'Enter') => dispatchEvent(new KeyboardEvent('keydown', { code, key: code, bubbles: true })),
    focus: (n) => choices()[n].focus(),
    click: (n) => choices()[n].click(),
    choices: () => choices().map((c) => c.textContent),
    seen: () => clock.wait(160), // (the worker's picture is on the page a moment after it is drawn)
  };
}
