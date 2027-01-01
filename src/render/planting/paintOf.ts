/** A family's sheet, painted, with its smaller copies. Pure: no Three.js. */
import { Brush, type Copy } from './brush';
import type { Family } from './family';

export function paintOf(f: Family): Copy[] {
  const b = new Brush(f.sheet);
  f.paint(b);
  return b.copies();
}
