/** A line that names keys or buttons, with each of them drawn as the key or button it is (2026-12-23): `{act}` in the text, by the device in hand. */

import { deviceInUse } from '../core/device';
import { glyph, isAct } from './glyphs';
import { box } from './menuParts';
import { typeset } from './typeset';

export function keyed(host: HTMLElement, text: string): HTMLElement {
  for (const [i, bit] of typeset(text).split(/\{(\w+)\}/).entries()) {
    if (i % 2 === 0) host.append(bit);
    else if (isAct(bit)) box(host, deviceInUse() === 'pad' ? 'pad' : '', glyph(bit), 'kbd');
    else host.append(`{${bit}}`);
  }
  return host;
}
