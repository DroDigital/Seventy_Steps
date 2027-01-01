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
  'coop.n.joined': "A companion joins the dream",
  'coop.n.left': "The companion wakes, and is gone",
  'coop.n.downed': "Companion down · Go to them to revive",
  'coop.n.raised': "Your companion rises",
  'coop.n.bledOut': "Your companion sinks into the dream",
  'coop.n.returned': "Your companion returns",
  'coop.n.lost': "The companion’s controller is lost",
  'coop.n.found': "The companion’s controller is found",
  'coop.raise': "Hold {interact} to revive your companion",
  'coop.tag': 'II',
  'coop.bleeding': "Bleeding out · {n}",
  'coop.away': "Returns in {n}",
  'coop.aboard': "Aboard",
} as const;

export type CoopKey = keyof typeof EN_COOP;
