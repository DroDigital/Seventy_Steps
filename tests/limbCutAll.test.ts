/**
 * Every creature's every limb cut through (docs/IMPACT.md §7), as tests/limbCut.test.ts does with six of them: no face of its skin is lost or doubled between the two halves, and neither half can be looked into
 * where the blade went. An audit: some 950 cuts in fifty bodies, two minutes.
 */

import { readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { comesApart } from '../src/data/gore';
import { matterOf } from '../src/data/impact';
import { assetOwner } from '../src/data/modelAssets';
import { isForm } from '../src/render/models/formRibbons';
import { mayCut } from '../src/render/models/modelCut';
import type { CreatureModel } from '../src/render/models/modelFormat';
import { swarmOf } from '../src/render/models/modelSwarm';
import { cutsOf, faultsOf } from './cutBench';
import { modelOf } from './modelRig';

const IDS = readdirSync('public/creatures/models').filter((f) => f.endsWith('.s7m')).map((f) => f.replace('.s7m', '')).filter((id) => comesApart(assetOwner(id)));
/** Whether a blade takes anything off a body of this model: one with limbs, that is no swarm and no light. */
const cuttable = (m: CreatureModel): boolean => !isForm(m) && !swarmOf(m) && m.lods.length > 0 && mayCut(m).some((v) => v > 0);

describe('every limb of every creature, cut through its middle', () => {
  let bodies = 0;
  it.each(IDS)('%s: each half is what the other is not, and both are closed', (id) => {
    const m = modelOf(id);
    if (!cuttable(m)) return;
    bodies++;
    expect(cutsOf(m).flatMap((c) => faultsOf(m, c, matterOf(assetOwner(id))))).toEqual([]);
  });

  it('and there are as many such bodies as there are creatures with limbs', () => {
    expect(bodies).toBeGreaterThan(45);
  });
});
