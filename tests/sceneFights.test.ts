/**
 * No two surfaces of a secret's scene in one plane, and nothing of it hanging in the air (2026-12-25): each scene (world/scenePlan.ts)
 * gathered whole as it is drawn, its land under it, and read as the courts and the monuments are (landFights.test.ts).
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { REGIONS } from '../src/data/regions';
import { loadFlora } from '../src/render/floraData';
import { loadModels } from '../src/render/modelKit';
import { scenesOf } from '../src/world/scenePlan';
import { surface } from '../src/world/terrain';
import { landAfloat } from './airAudit';
import { landEyes, landSoup, planeFights, type Soup } from './planeAudit';

const only = process.env.PLACE?.split(',');
const PLACES = REGIONS.flatMap((r) => scenesOf(r.id)).filter((s) => !only || only.includes(s.def.id));

/** Square metres of one pair of looks in one place that are let be, and how far a small thing may stand from what holds it (both as at the monuments). */
const SEEN = 0.05;
const NEAR = 0.26;

/** What hangs on nothing by design: what it is, and why. */
const HUNG: readonly { at?: string; what: RegExp; why: string }[] = [
  { at: 'lattice_stilled_court', what: /./, why: 'the court where an hour was stopped: its leaves, its lamps, its chair and its spilt cups hang where they were' },
  { what: /sc_reeds\/cloth/, why: 'the heads of reeds, on stalks that are foliage: the audit reads no foliage' },
  { what: /sc_birds/, why: 'whippoorwills, on the wing' },
  { what: /sc_facet/, why: 'a facet of another place, open in the air' },
  { what: /sc_dancer/, why: 'dancers of the mute choir, risen off their feet' },
  { what: /sc_bore\/glow/, why: 'the eyes that form and unform in what fills the tunnel' },
  { what: /sc_bubbles|yog_globe/, why: 'the congeries of globes' },
  { what: /px_armillary/, why: 'its rings turn about it on no axle, as at the vaulted hall of the Yithians' },
  { at: 'cloud_sea_edge', what: /work_skiff/, why: 'a boat moored on the sea of cloud, which is no face here' },
];

let last: { id: string; soup: Soup[] } | null = null;
const under = (x: number, y: number, z: number): boolean => y < surface(x, z) - 0.05;

describe.each(PLACES.map((s) => [s.def.id, s] as const))('%s', (id, s) => {
  const reach = Math.max(8, s.radius) + 2;
  const soup = (): Soup[] => (last?.id === id ? last : (last = { id, soup: landSoup(s.x, s.z, reach) })).soup;
  beforeAll(async () => void (await Promise.all([loadModels(), loadFlora()])));
  it('has no two surfaces in one plane', () => {
    const found = planeFights(soup(), landEyes(s.x, s.z, reach), { under }).filter((f) => f.area >= SEEN);
    expect(found.map((f) => `${f.key} ${f.area.toFixed(2)} m² (${f.seen}) at ${f.at}`)).toEqual([]);
  }, 120_000);
  it('has nothing hanging in the air', () => {
    const loose = landAfloat(s.x, s.z, reach + 6, soup()).filter((a) => (a.gap ?? 0) > NEAR && !HUNG.some((h) => (!h.at || h.at === id) && h.what.test(a.what)));
    expect(loose.map((a) => `${a.what} ${a.at} gap ${(a.gap ?? 0).toFixed(2)}`)).toEqual([]);
  }, 120_000);
});
