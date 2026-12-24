/**
 * Local co-op's words in English (2026-11-30; systems/coop.ts, ui/coopPage.ts, ui/coopHud.ts): the pause menu's page, the notices of the
 * companion's life, its tag and the host's prompt to raise it. Spread into the English table (data/lang/en.ts); each language holds the same keys.
 */

export const EN_COOP = {
  'pause.coop': 'Companion',
  'coop.title': 'COMPANION',
  'coop.note': 'Your companion plays on the same screen and shares your levels, weapons and Echoes. They have their own equipped weapon, revolver, Reagent and target lock. You control the camera, map, Elder Signs and conversations. If they fall, hold {interact} beside them before they bleed out.',
  'coop.call': 'Call a companion',
  'coop.waiting': 'Press {interact} or {pause} on your companion’s controller…',
  'coop.noPad': 'Connect a controller for your companion and press a button on it. Each player using a controller needs their own.',
  'coop.dismiss': 'Send the companion home',
  'coop.holds': 'The companion holds {pad}.',
  'coop.lost': 'The companion’s controller is not heard. Reconnect it, or send them home.',
  'coop.controls': 'THEIR CONTROLLER',
  'coop.controlsLine': '{light} light attack · {heavy} heavy attack · {block} guard · {parry} parry · {dodge} roll, hold to run · {shoot} fire · D-pad ← reload · {heal} Reagent · {lock} lock on, flick right stick to switch · D-pad → next weapon · {pause} pause',
  'coop.harder': 'With a companion standing, every foe and every horror has twice its health.',
  'coop.n.joined': 'A COMPANION JOINS THE DREAM',
  'coop.n.left': 'THE COMPANION WAKES, AND IS GONE',
  'coop.n.downed': 'COMPANION DOWN · GO TO THEM TO REVIVE',
  'coop.n.raised': 'YOUR COMPANION RISES',
  'coop.n.bledOut': 'YOUR COMPANION SINKS INTO THE DREAM',
  'coop.n.returned': 'YOUR COMPANION RETURNS',
  'coop.n.lost': 'THE COMPANION’S CONTROLLER IS LOST',
  'coop.n.found': 'THE COMPANION’S CONTROLLER IS FOUND',
  'coop.raise': 'HOLD {key} · REVIVE COMPANION',
  'coop.tag': 'II',
  'coop.bleeding': 'BLEEDING · {n}',
  'coop.away': 'RETURNS IN {n}',
  'coop.aboard': 'ABOARD',
} as const;

export type CoopKey = keyof typeof EN_COOP;
