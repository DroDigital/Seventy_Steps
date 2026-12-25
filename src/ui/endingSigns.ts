/** The sign each ending is known by, on its achievement and on its own card (2026-12-24). A table by itself, so that the demo's build leaves it out (tools/demo/rules/ui.ts). */

import type { EndingId } from '../data/endings';
import type { SignName } from './signs';

export const ENDING_SIGNS: Readonly<Partial<Record<EndingId, SignName>>> = { seal: 'elder', silver_key: 'key', herald: 'tentacle' };
