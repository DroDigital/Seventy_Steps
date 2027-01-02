/**
 * Button names for the device in hand (playtest round 12: every prompt and hint said E, T, Space or
 * Esc even with a pad in hand). With keyboard and mouse a prompt names the key the player bound
 * (core/bindings.ts), as their board prints it (core/keyPrint.ts); with a pad, the standard layout's buttons as its maker prints
 * them. Every name of a button on the screen comes from here (2026-12-23: the map, the Controls page and the companion's page had
 * the Xbox pad's written into them).
 * Texts carry `{action}` tokens that `fill` replaces.
 */

import { t } from '../core/i18n';
import { keyLayout, keyName } from '../core/bindings';
import { deviceInUse } from '../core/device';
import { PAD_HELD, PAD_WITH } from '../core/input';
import { padFamily, type PadFamily } from '../core/padFamily';
import type { PadButtonName } from '../core/padMap';
import { padInHand } from '../core/pads';

export type Act = 'move' | 'look' | 'light' | 'heavy' | 'block' | 'parry' | 'dodge' | 'shoot' | 'reload' | 'lock' | 'heal' | 'item' | 'throw' | 'salt' | 'pour' | 'oil' | 'interact' | 'map' | 'journal' | 'mount' | 'limb' | 'pause' | 'back';

type Printed = Readonly<Record<PadButtonName, string>>;
const XBOX: Printed = { a: 'A', b: 'B', x: 'X', y: 'Y', lb: 'LB', rb: 'RB', lt: 'LT', rt: 'RT', select: 'View', start: 'Menu', l3: 'L3', r3: 'R3', up: 'D-pad ↑', down: 'D-pad ↓', left: 'D-pad ←', right: 'D-pad →' };
const SONY: Printed = { ...XBOX, a: '✕', b: '○', x: '□', y: '△', lb: 'L1', rb: 'R1', lt: 'L2', rt: 'R2', select: 'Create', start: 'Options' };
/** What each maker prints on the button in each place (round 47; the standard layout numbers them by place, so an act stays on the same one). */
const PRINTED: Readonly<Record<PadFamily, Printed>> = {
  xbox: XBOX,
  playstation: SONY,
  ps4: { ...SONY, select: 'Share' },
  nintendo: { ...XBOX, a: 'B', b: 'A', x: 'Y', y: 'X', lb: 'L', rb: 'R', lt: 'ZL', rt: 'ZR', select: '−', start: '+' },
};
/** The button of each act (core/input.ts reads them so; tests/buttonNames.test.ts holds the two to each other). */
const BUTTON_OF: Readonly<Record<Exclude<Act, 'move' | 'look'>, PadButtonName>> = {
  light: 'rb', heavy: 'rt', block: 'lb', parry: 'lt', dodge: 'b', shoot: 'x', reload: 'left', lock: 'r3', heal: 'y', item: 'down', throw: 'up', salt: 'right', pour: 'up', oil: 'right', interact: 'a', mount: 'l3', limb: 'l3',
  map: 'select',
  journal: 'start', // the pad has no button to spare: the pause menu holds it
  pause: 'start',
  back: 'b',
};

/** The acts that are a button held (core/input.ts `PAD_HELD`), and are named so. */
const HELD: ReadonlySet<Act> = new Set(PAD_HELD.map(([held]) => held));
/** The acts that are a button pressed while another is held down, by that other. */
const WITH: ReadonlyMap<Act, Act> = new Map(PAD_WITH.map(([act, held]) => [act, held]));

/** What is printed on a button of the pad in hand, or of a `family`. */
export const padButton = (button: PadButtonName, family: PadFamily = padFamily(padInHand())): string => PRINTED[family][button];

export const isAct = (name: string): name is Act => name === 'move' || name === 'look' || name in BUTTON_OF;

/** What the keyboard and mouse call an act. */
export function keyGlyph(act: Act): string {
  const k = keyLayout;
  switch (act) {
    case 'move':
      return [k.forward, k.left, k.back, k.right].map(keyName).join('');
    case 'look':
      return t('key.mouse');
    case 'light':
      return t('keyname.lmb');
    case 'heavy':
      return `${t('keyname.shift')}+${t('keyname.lmb')}`;
    case 'block':
      return t('keyname.rmb');
    case 'parry':
      return `${t('keyname.shift')}+${t('keyname.rmb')}`;
    case 'pause':
    case 'back':
      return t('keyname.esc');
    default:
      return keyName(k[act]);
  }
}

/** The name of the button for `act` on the device in hand. */
export function padName(act: Act, family: PadFamily = padFamily(padInHand())): string {
  if (act === 'move') return t('pad.moveStick');
  if (act === 'look') return t('pad.lookStick');
  const button = padButton(BUTTON_OF[act], family);
  const held = WITH.get(act);
  if (held) return `${padName(held, family)} + ${button}`;
  return HELD.has(act) ? t('pad.held', { button }) : button;
}
/** The same in its two pieces, for a cap too narrow for one line: the button, and how it is pressed where it is not tapped ("hold"; '' where it is). */
export function padCap(act: Act): readonly [button: string, how: string] {
  if (!HELD.has(act)) return [padName(act), ''];
  const button = padButton(BUTTON_OF[act as keyof typeof BUTTON_OF]);
  return [button, padName(act).replace(button, '').replace(/[()]/g, '').trim()];
}
export const glyph = (act: Act): string => (deviceInUse() === 'pad' ? padName(act) : keyGlyph(act));

/** `text` with each `{act}` replaced by its button's name on a pad of the `family` given (the one in hand if none is), whatever device is in hand (a companion's controller). */
export const fillPad = (text: string, family?: PadFamily): string => text.replace(/\{(\w+)\}/g, (m, act: string) => (isAct(act) ? padName(act, family) : m));

/** `text` with each `{act}` replaced by its button's name (in capitals for a line in capitals). */
export const fill = (text: string, upper = false): string =>
  text.replace(/\{(\w+)\}/g, (m, act: string) => (isAct(act) ? (upper ? glyph(act).toUpperCase() : glyph(act)) : m));
