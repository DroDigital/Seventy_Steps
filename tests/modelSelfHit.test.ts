/**
 * Nothing passes through its own body (docs/CREATURE_MODELS.md §12). tools/creatures/build.py measures every frame of every clip of a
 * creature's model with the gate of tools/creatures/selfhit.py and writes what it found in the file's meta (`selfHit`), beside the
 * digest of the bytes it measured: here every shipped model was measured by the gate as it now stands, on the very bytes it ships,
 * and no two of its parts pass into each other past the gate's depth on any frame, but for a touch too brief and shallow to be seen in
 * play (`BRIEF`, `BRIEF_DEPTH`: a note, 2026-12-06), or a graze however long (`GRAZE_DEPTH`; the author, 2026-12-21: "a graze or brief
 * touch should never count as a hit"). A creature's `death` is measured and its worst frames said, but nothing in it fails
 * (`ADVISORY`, kept apart as `advisory`), and so is its change of phase, `phase` (the author, 2026-12-20: "when phase change the
 * self-hit is not a problem"), a later stage's own (`phase@2`) and the move a second body opens its phase with (`OPENS`) with them;
 * the chains of one soft part (`SOFT_PARTS`) may press each other as deep as cloth gives (`SOFT_DEPTH`): both the author's,
 * 2026-12-12. What a creature names loose (`LOOSE_PARTS`: a score of thin feelers) is said by the build where it passes in, never a
 * fault, for it is not seen in play (the author, 2026-12-19); the parts so named are its own. A colossus (`COLOSSAL` metres or more) may
 * be measured by its own height (`own`, 2026-12-23; from 18 m since 2026-12-24): brought down to a man's, so that the same limits lie as deep in it as in him.
 */

import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { clipBase } from '../src/data/modelStages';
import { ENTITIES, variantOf } from '../src/data/registry';
import { constant, names } from './selfHitGate';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const DIR = join(ROOT, 'public', 'creatures', 'models');

interface Give { parts: string[]; depth: number; worst: number }
interface SelfHit { version: number; depth: number; worst: number; faults: unknown[]; digest: string; cloth?: Give; soft?: Give; advisory?: unknown[][]; loose?: string[]; own?: number }

/** The container's meta and the blob after it (tools/creatures/s7m.py `pack`: magic, version, the meta's length, the meta, the blob). */
function open(bytes: Buffer): { meta: { height: number; selfHit?: SelfHit; parts?: { name: string }[] }; blob: Buffer } {
  expect(bytes.subarray(0, 4).toString('latin1')).toBe('S7CM');
  const length = bytes.readUInt32LE(8);
  return { meta: JSON.parse(bytes.subarray(12, 12 + length).toString('utf8')), blob: bytes.subarray(12 + length) };
}

const files = readdirSync(DIR).filter((f) => f.endsWith('.s7m')).sort();

describe('no creature passes through its own body', () => {
  it('the gate names its version and its depth, and there are models to hold to it', () => {
    expect(constant('VERSION')).toBeGreaterThan(0);
    expect(constant('DEPTH')).toBeGreaterThan(0);
    expect(constant('DEPTH'), 'under a pixel in play: 2.9 cm at the default 640 x 360, 8 m off (the author, 2026-12-13)').toBeLessThanOrEqual(0.025);
    expect(constant('CLOTH_DEPTH'), 'cloth gives, but no further than a fold of it (docs/CREATURE_MODELS.md, Brief: motion)').toBeLessThanOrEqual(0.05);
    expect(constant('SOFT_DEPTH'), 'a soft part\'s chains give each other no more than cloth gives').toBeLessThanOrEqual(constant('CLOTH_DEPTH'));
    expect(constant('GRAZE_DEPTH'), 'a graze, however long, lies no deeper than a brief touch may').toBeLessThanOrEqual(constant('BRIEF_DEPTH'));
    expect(names('ADVISORY'), 'only a death (2026-12-12) and a change of phase (2026-12-20) are said and not held').toEqual(['death', 'phase']);
    expect(files.length).toBeGreaterThan(0);
  });

  it('what it says and does not hold of a second body is the move its phase opens with, and no other', () => {
    const forms = ENTITIES.flatMap((def) => [def, variantOf(def, 'eldritch'), variantOf(def, 'boss')]);
    const opens = forms.flatMap((def) => def?.bossScript?.phases ?? []).flatMap((phase) => phase.opening?.move ?? []);
    expect(names('OPENS').sort()).toEqual([...new Set(opens)].sort());
  });

  it.each(files)('%s was measured on its own bytes by the gate as it stands, and is clear', (file) => {
    const { meta, blob } = open(Buffer.from(readFileSync(join(DIR, file))));
    const hit = meta.selfHit;
    expect(hit, 'built by build.py, which measures it').toBeDefined();
    expect(hit!.version, 'measured by the gate as it stands (build.py again)').toBe(constant('VERSION'));
    expect(hit!.depth, 'measured at the gate\'s depth, or a stricter one: what is clear under a stricter limit is clear under a looser').toBeLessThanOrEqual(constant('DEPTH'));
    expect(hit!.digest, 'the bytes it ships are the bytes that were measured').toBe(createHash('sha256').update(blob).digest('hex').slice(0, 16));
    expect(hit!.faults, 'check.py names each clip, frame and pair of parts').toEqual([]);
    for (const name of hit!.loose ?? []) expect((meta.parts ?? []).map((p) => p.name), `${file}: its loose part ${name} is one of its parts`).toContain(name);
    const brief = constant('BRIEF_DEPTH'); // (past its limit only for a few frames, too short and shallow to be seen in play: a note)
    expect(hit!.worst).toBeLessThanOrEqual(hit!.depth * brief);
    if (hit!.own !== undefined) { // a colossus brought down to a man's height to be measured: every limit as deep in him as in a man, and no deeper
      expect(meta.height, 'only a colossus is measured by his own height').toBeGreaterThanOrEqual(constant('COLOSSAL'));
      expect(hit!.own).toBeCloseTo(meta.height / constant('MAN'), 3);
    }
    if (hit!.cloth) { // what it names as cloth, a limb may press as far as the gate lets cloth give, and no further
      expect(hit!.cloth.depth).toBe(constant('CLOTH_DEPTH'));
      expect(hit!.cloth.worst).toBeLessThanOrEqual(hit!.cloth.depth * brief);
    }
    if (hit!.soft) { // the chains of what it names soft press each other as far as the gate lets them, and no further
      expect(hit!.soft.depth).toBe(constant('SOFT_DEPTH'));
      expect(hit!.soft.worst).toBeLessThanOrEqual(hit!.soft.depth * brief);
    }
    for (const row of hit!.advisory ?? []) expect([...names('ADVISORY'), ...names('OPENS')], 'only a death and a change of phase, whichever stage\'s, are said and not held').toContain(clipBase(String(row[0])));
  });
});
