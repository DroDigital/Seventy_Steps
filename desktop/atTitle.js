/**
 * How a packed game is known to stand at its title (`--smoke-test`: main.js), by what whoever sits before it has: a "New game" with nothing over it,
 * and its letters in the picture. Until 2026-12-30 it asked for a part of the page that had to be clear, the old veil; the new opening has no such
 * part, and every packed build was said never to reach the title it stood at. So it leans on the one line it is about and on nothing else of the page.
 */

/** Asked in the page (its own source is sent there, so it may use nothing from here): where "New game" is, if it can be chosen; and whether the shell's bridge is there. */
export function lookForTitle() {
  const { document, desktop } = /** @type {any} */ (globalThis); // (the page's: the shell itself has neither, and is checked as having neither)
  const line = document.querySelector('[data-menu]:not([data-ghost]) button[data-title-new-game]');
  const box = line?.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) ? line.getBoundingClientRect() : null;
  const over = box && document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
  return {
    line: line && box && over && line.contains(over) ? { x: Math.floor(box.x), y: Math.floor(box.y), width: Math.ceil(box.width), height: Math.ceil(box.height) } : null,
    bridge: typeof desktop?.quit === 'function',
    dlcImport: typeof desktop?.importAutomobileDlc === 'function',
  };
}

const APART = 90; // of 255, how much lighter the letters are than the dark they stand on: bone on black water is 200 and more, and half that while they come
const LETTERS = 0.004; // the least share of the line's own box that is as light as that

/** Whether there are words in that part of the picture (`bitmap`: four bytes a pixel, the colours first), and not one flat dark, or nothing at all. */
export function wordsIn(bitmap) {
  const light = [];
  for (let i = 0; i + 3 < bitmap.length; i += 4) light.push((bitmap[i] + bitmap[i + 1] + bitmap[i + 2]) / 3);
  if (!light.length) return false;
  const ground = [...light].sort((a, b) => a - b)[light.length >> 1];
  return light.filter((l) => l - ground >= APART).length >= light.length * LETTERS;
}
