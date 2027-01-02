/**
 * node tools/foe_loot.mjs [foe ...] [--runs 200] [--room 0.7]
 *
 * What the ordinary foes leave (docs/LOOT.md, src/data/foeLoot.ts), by the rolls the game itself throws (systems/foeLoot.ts). First each
 * foe's odds (or those named): the share of its kills that leave anything, and of each thing, in hundredths of its kills. Then what a journey
 * pays: every ordinary foe of the world's layout killed once, realm by realm, `--runs` times over, with a pocket that has room for a supply
 * `--room` of the time (0 to 1; the rest is drawn again, as it is in the game).
 */
import { createServer } from 'vite';

const args = process.argv.slice(2);
const option = (name, or) => (args.includes(name) ? Number(args.splice(args.indexOf(name), 2)[1]) : or);
const [runs, room] = [option('--runs', 200), option('--room', 0.7)];
const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error', define: { __DEMO__: 'false' } });
const load = (file) => vite.ssrLoadModule(file);
const [{ LOOT_IDS, LOOT_OF, isSupply }, { rollLoot }, { createRng }, { getEntity }, { REGIONS }, { regionPlan }, { worldLayout }] = await Promise.all([
  '/src/data/foeLoot.ts', '/src/systems/foeLoot.ts', '/src/core/rng.ts', '/src/data/registry.ts', '/src/data/regions.ts', '/src/world/regionPlan.ts', '/src/world/placements.ts',
].map(load));

const short = { reagent: 'reag', laudanum: 'laud', oil: 'oil', rounds: 'rnds', copper: 'cu', verdigris: 'verd', potash: 'pot', olibanum: 'olib', petrol: 'petr', sanctuary: 'sanc', river: 'rivr', ghazi: 'ghaz', dothur: 'doth', leech: 'leec', aconite: 'acon', phosphorus: 'phos', rime: 'rime', moontree: 'moon', gold: 'gold', ruby: 'ruby', leaf: 'leaf', star_stone: 'STAR', shard: 'SHARD' };
const line = (name, cells) => console.log(name.padEnd(24) + cells.map((c) => String(c).padStart(7)).join(''));
const rng = createRng(20281228);

const KILLS = 40000;
console.log(`each foe, in hundredths of its kills (${KILLS} of each; nothing in the pockets, no dry run)\n`);
line('', ['any', 'two', ...LOOT_IDS.map((id) => short[id]), 'Echoes', '+/kill']);
for (const id of args.length ? args : Object.keys(LOOT_OF)) {
  const got = Object.fromEntries(LOOT_IDS.map((x) => [x, 0]));
  let [any, two, worth] = [0, 0, 0];
  const bounty = getEntity(id).drops.echoes;
  for (let i = 0; i < KILLS; i++) {
    const drawn = rollLoot(rng, id, { bounty });
    if (drawn.length) any++;
    if (drawn.length > 1) two++;
    for (const d of drawn) {
      got[d.id]++;
      worth += d.worth;
    }
  }
  const pct = (n) => ((n / KILLS) * 100).toFixed(n / KILLS < 0.01 ? 2 : 1);
  line(id, [pct(any), pct(two), ...LOOT_IDS.map((x) => (got[x] ? pct(got[x]) : '·')), bounty, (worth / KILLS).toFixed(1)]);
}

if (!args.length) {
  const foes = new Map(REGIONS.map((r) => [r.id, []]));
  const add = (s) => {
    const d = getEntity(s.entity);
    if (d && LOOT_OF[d.id] && !s.id.startsWith('boss:') && s.variant !== 'boss') foes.get(s.region)?.push(d);
  };
  worldLayout().spawns.forEach(add);
  for (const r of REGIONS) for (const list of regionPlan(r).spawns.values()) list.forEach(add);

  console.log(`\na journey: every ordinary foe killed once, room for a supply ${room * 100} % of the time (the mean of ${runs} journeys)\n`);
  line('', ['foes', ...LOOT_IDS.map((id) => short[id]), 'Echoes', 'from', 'share']);
  const total = { foes: 0, worth: 0, paid: 0, ...Object.fromEntries(LOOT_IDS.map((x) => [x, 0])) };
  const spread = { star_stone: [], shard: [], leaf: [] };
  for (let i = 0; i < runs; i++) for (const k in spread) spread[k].push(0);
  for (const [realm, list] of foes) {
    const got = Object.fromEntries(LOOT_IDS.map((x) => [x, 0]));
    let worth = 0;
    for (let i = 0; i < runs; i++) {
      let dry = 0;
      for (const d of list) {
        const drawn = rollLoot(rng, d.id, { bounty: d.drops.echoes, dry, room: () => rng() < room });
        dry = drawn.length ? 0 : dry + 1;
        for (const x of drawn) {
          got[x.id] += isSupply(x.id) ? x.n : 1;
          worth += x.worth;
          if (spread[x.id]) spread[x.id][i]++;
        }
      }
    }
    const paid = list.reduce((sum, d) => sum + d.drops.echoes, 0);
    line(realm, [list.length, ...LOOT_IDS.map((x) => (got[x] / runs).toFixed(1)), Math.round(worth / runs), paid, `${((worth / runs / paid) * 100).toFixed(0)}%`]);
    total.foes += list.length;
    total.worth += worth / runs;
    total.paid += paid;
    for (const x of LOOT_IDS) total[x] += got[x] / runs;
  }
  line('ALL', [total.foes, ...LOOT_IDS.map((x) => total[x].toFixed(1)), Math.round(total.worth), total.paid, `${((total.worth / total.paid) * 100).toFixed(0)}%`]);
  for (const [k, all] of Object.entries(spread)) {
    all.sort((a, b) => a - b);
    console.log(`${k}: between ${all[Math.floor(runs * 0.05)]} and ${all[Math.floor(runs * 0.95)]} in nine journeys of ten`);
  }
}
await vite.close();
