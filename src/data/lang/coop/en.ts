/**
 * Local co-op's words in English (2026-11-30; systems/coop.ts, ui/coopPage.ts, ui/coopHud.ts): the pause menu's page, the notices of the
 * companion's life, its tag and the host's prompt to raise it. Spread into the English table (data/lang/en.ts); each language holds the same keys.
 */

export const EN_COOP = {
  'pause.coop': 'Companion',
  'coop.title': 'COMPANION',
  'coop.note': 'A second dreamer at this screen, on a controller of their own. They share your levels, your weapons and your Echoes; the weapon in their hand, their revolver, their Reagent and their lock are their own. The camera, the map, the signs and the people are yours. Struck down, they bleed out unless you kneel beside them and hold {interact}.',
  'coop.call': 'Call a companion',
  'coop.waiting': 'Press A or Start on the second controller…',
  'coop.noPad': 'No second controller is heard yet: connect one and press a button on it. If you play on a controller yourself, the companion needs another.',
  'coop.dismiss': 'Send the companion home',
  'coop.holds': 'The companion holds {pad}.',
  'coop.lost': 'The companion’s controller is not heard. Reconnect it, or send them home.',
  'coop.controls': 'THEIR CONTROLLER',
  'coop.controlsLine': 'RB, RT strike · LB guard · LT parry · B roll, hold to run · X revolver · D-pad ← reload · Y Reagent · R3 lock, right stick flick to switch · D-pad → next weapon · Start pause',
  'coop.harder': 'With a companion standing, every foe and every horror has twice its health.',
  'coop.n.joined': 'A COMPANION JOINS THE DREAM',
  'coop.n.left': 'THE COMPANION WAKES, AND IS GONE',
  'coop.n.downed': 'YOUR COMPANION IS STRUCK DOWN · KNEEL BESIDE THEM',
  'coop.n.raised': 'YOUR COMPANION RISES',
  'coop.n.bledOut': 'YOUR COMPANION SINKS INTO THE DREAM',
  'coop.n.returned': 'YOUR COMPANION RETURNS',
  'coop.n.lost': 'THE COMPANION’S CONTROLLER IS LOST',
  'coop.n.found': 'THE COMPANION’S CONTROLLER IS FOUND',
  'coop.raise': '{key} · HOLD · RAISE YOUR COMPANION',
  'coop.tag': 'II',
  'coop.bleeding': 'BLEEDING · {n}',
  'coop.away': 'RETURNS IN {n}',
  'coop.aboard': 'ABOARD',
} as const;

export type CoopKey = keyof typeof EN_COOP;
