/**
 * No two surfaces of a boss's court or a monument in one plane, and nothing of either hanging in the air (2026-12-22, reported in the
 * dungeons and found out here as well): each place gathered whole as it is drawn, its land under it (planeAudit.ts `landSoup`), and read
 * as the dungeons are (planeFights.test.ts, afloat.test.ts).
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { REGIONS } from '../src/data/regions';
import { loadFlora } from '../src/render/floraData';
import { loadModels } from '../src/render/modelKit';
import { monumentPlaces } from '../src/world/monumentPlan';
import { worldLayout } from '../src/world/placements';
import { regionPlan } from '../src/world/regionPlan';
import { surface } from '../src/world/terrain';
import { landAfloat } from './airAudit';
import { barrowEyes, BARROWS, barrowSoup, groundOver } from './barrowSoup';
import { landEyes, landSoup, planeFights, type Soup } from './planeAudit';

const only = process.env.PLACE?.split(',');
/** What a place is drawn as, gathered once for both its tests (they run one after the other). */
let last: { id: string; soup: Soup[] } | null = null;
const soupOf = (p: Place): Soup[] => (last?.id === p.id ? last : (last = { id: p.id, soup: landSoup(p.x, p.z, p.r) })).soup;
interface Place { id: string; x: number; z: number; r: number }
const PLACES: readonly Place[] = [
  ...worldLayout().arenas.map((a) => ({ id: a.bosses[0] ?? 'arena', x: a.x, z: a.z, r: a.radius + 34 })),
  ...monumentPlaces().map((m) => ({ id: m.def.id, x: m.x, z: m.z, r: 26 })),
].filter((p) => !only || only.includes(p.id));

/** Square metres of one pair of looks in one place that are let be: out here a face of one bay is a metre wide. */
const SEEN = 0.05;
/** How far a small thing may stand from what holds it: a twig off its bough, a hand off its rope, a boat off the bed its water hides. */
const NEAR = 0.26;

/** What hangs on nothing by design: whose place, what it is, and why. */
const HUNG: readonly { at: string; what: RegExp; why: string }[] = [
  { at: 'azathoth', what: /aza_|px_sphere|px_globes|fg_dance/, why: 'the court at the centre of all: its vortex, its globes and the dancers who tread no floor' },
  { at: 'yog_sothoth', what: /yog_|px_armillary/, why: 'the congeries of iridescent globes, and what turns before the Gate' },
  { at: 'zkauba', what: /yad_|px_ring/, why: 'the light-wave envelopes, risen, and the cylinders hung between the pylons' },
  { at: 'other_gods', what: /hk_skystone/, why: "the rocks that fell up from Hatheg-Kla's broken peak" },
  { at: 'hastur', what: /px_ring/, why: 'the black sun risen over the lake' },
  { at: 'colour_out_of_space', what: /col_ridge/, why: 'the Colour, spilling along the roof into the sky' },
  { at: 'nyarlathotep', what: /nya_pharaoh/, why: 'the light in the hood that has no face, and its crown of stars' },
  { at: 'ancient_ones', what: /anc_sphere|anc_shape/, why: 'the sphere of the Most Ancient One, and the shapes on their pedestals that sit a hand above them' },
  { at: 'martins_beach_horror', what: /rowboat|nt_canoe|mb_cradle\/glass/, why: 'boats on the basin and the glass eye of what is under it: held by water, which is no face here' },
  { at: 'edward_hutchinson', what: /hc_castle/, why: "stones of the castle's inner stair, behind its walls" },
  { at: 'daemon_pipers', what: /bn_ribcage/, why: 'ribs from which the gristle has gone, a finger of air between them and the spine' },
  { at: 'wood_rib_vault', what: /bn_ribcage/, why: 'the same' },
  { at: 'pnakotus_vaulted_hall', what: /px_armillary/, why: 'the rings of the sphere turn about it on no axle that a man could find' },
  { at: 'lattice_cage', what: /work_frame/, why: 'the figure drawn in light within the cage' },
];

const under = (x: number, y: number, z: number): boolean => y < surface(x, z) - 0.05;

describe.each(PLACES.map((p) => [p.id, p] as const))('%s', (id, p) => {
  beforeAll(async () => void (await Promise.all([loadModels(), loadFlora()])));
  it('has no two surfaces in one plane', () => {
    const found = planeFights(soupOf(p), landEyes(p.x, p.z, p.r), { under }).filter((f) => f.area >= SEEN);
    expect(found.map((f) => `${f.key} ${f.area.toFixed(2)} m² (${f.seen}) at ${f.at}`)).toEqual([]);
  }, 120_000);
  it('has nothing hanging in the air', () => {
    const loose = landAfloat(p.x, p.z, p.r, soupOf(p)).filter((a) => (a.gap ?? 0) > NEAR && !HUNG.some((h) => h.at === id && h.what.test(a.what)));
    expect(loose.map((a) => `${a.what} ${a.at} gap ${(a.gap ?? 0).toFixed(2)}`)).toEqual([]);
  }, 120_000);
});

// 2026-12-23: the hills over the barrows, the fronts of their ways in, what is left on their crests and what lies about them (world/moundHill.ts)
describe.each(BARROWS.filter((b) => !only || only.includes(b.id)).map((b) => [b.id, b] as const))('the barrow %s', (_id, { d, hill }) => {
  beforeAll(async () => void (await Promise.all([loadModels(), loadFlora()])));
  const over = groundOver(hill);
  it('has no two surfaces in one plane', () => {
    const found = planeFights(barrowSoup(d, hill), barrowEyes(d, hill), { under: (x, y, z) => y < over(x, z) - 0.05 }).filter((f) => f.area >= SEEN);
    expect(found.map((f) => `${f.key} ${f.area.toFixed(2)} m² (${f.seen}) at ${f.at}`)).toEqual([]);
  }, 120_000);
  it('has nothing hanging in the air', () => {
    const { rect } = d.layout;
    const [x, z] = [(rect.x0 + rect.x1) / 2, (rect.z0 + rect.z1) / 2];
    const loose = landAfloat(x, z, 400, barrowSoup(d, hill).filter((s) => s.tag !== 'hill'), over).filter((a) => (a.gap ?? 0) > NEAR);
    expect(loose.map((a) => `${a.what} ${a.at} gap ${(a.gap ?? 0).toFixed(2)}`)).toEqual([]);
  }, 120_000);
});

describe('the land between', () => {
  beforeAll(async () => void (await Promise.all([loadModels(), loadFlora()])));
  it.each(REGIONS.map((r) => [r.id, r] as const))('%s: a sample of its houses, walls, ruins and towers, no two surfaces in one plane', (_id, region) => {
    const chunks = [...regionPlan(region).props.values()].filter((props) => props.some((p) => /house|wall|ruin|fence|steeple|tower|cone/.test(p.kind)));
    const found: string[] = [];
    for (const props of only ? [] : chunks.filter((_, i) => i % 12 === 5)) {
      const [x, z] = [props[0]!.x, props[0]!.z];
      for (const f of planeFights(landSoup(x, z, 40), landEyes(x, z, 30), { under })) if (f.area >= 0.5) found.push(`${f.key} ${f.area.toFixed(2)} m² (${f.seen}) at ${f.at}`);
    }
    expect(found).toEqual([]);
  }, 120_000);
});
