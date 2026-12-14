/** A set piece built in code: its pieces from the prop that stands it, and the stone colour of its realm (2026-12-12; render/setShapes.ts). */

import type { Prop } from '../../world/props';
import type { Rgb } from '../palette';
import type { Piece } from '../propShapes';

export type ShapeFn = (p: Prop, c: Rgb) => Piece[];
