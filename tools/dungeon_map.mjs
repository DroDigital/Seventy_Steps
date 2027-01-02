/**
 * Draws the dungeons' plans, loading the game's own modules through Vite, so that what it shows is what the game lays.
 *
 *   node tools/dungeon_map.mjs [dungeon id ...] [--cells]                        a dungeon of square rooms, as text
 *   node tools/dungeon_map.mjs <id ...> --out <dir> [--section x0,z0,x1,z1] ...  a dungeon of chambers, as sheets
 *
 * **Chambers** (docs/CHAMBERS.md; `proving` is the proving ground, data/plans/proving.ts): prints every chamber with its floor, height, size, how far it lies from the entrance on foot and the ways out of
 * it, and every fault the validator finds, with its place. With `--out` it also draws, in metres as the plan is written (+x right, -z up): a sheet for each storey (outlines and walls, decks with their
 * heights, stairs with the way they climb, rails, open edges, pits, ways with their breadth, height and sill, foes and the way they face, rounds, finds, lights and what stands there) and sections: along
 * the two lines that cut most rooms, or along each `--section` given in the plan's metres. They are SVGs; with a Chromium (`PLAYWRIGHT_MODULE`, as the photographing tools have it) PNGs too.
 *   --storey <y>     only the sheet on which that height is          --px <n>   pixels a metre (14)
 *   --plan <file>    a plan that is not among the game's: a module with a `DungeonPlan` in it, or `chambers` and `ways`
 *   --walk a,b       also prints the way on foot from chamber a to chamber b
 *
 * **Square rooms** (round 127, docs/LEVEL_DESIGN.md): each dungeon's plan as text, its rooms on the kit's 16 m grid, north up, with their floors, doorways, and the second ways of world/dungeonLinks.ts,
 * and whatever the layout cannot build. `--cells`: each room's cell and floor, too.
 * In a room: its id, then its kind's letter and floor (a stair: foot>top), `*` an Elder Sign, `!` a boss, `@` a gate, `?` a hidden
 * doorway into it, `~` foes that lie in wait. On a wall: a gap is a doorway (`IN` the way in), `S` a shortcut (its arrow points away
 * from the side it is opened from), `D` a drop (its arrow points down it), `#` a window, `?` a hidden way.
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createServer } from 'vite';
import { bestLine, section, storey, storeysOf } from './chambers/draw.mjs';

const DIR = { n: { x: 0, z: 1 }, e: { x: 1, z: 0 }, s: { x: 0, z: -1 }, w: { x: -1, z: 0 } };
const ARROW = { n: '^', e: '>', s: 'v', w: '<' };
const W = 10; // characters a cell is wide...
const H = 4; // ...and high

const args = process.argv.slice(2);
const options = { out: null, section: [], storey: null, px: 14, plan: [], walk: [] };
const ids = [];
let cellsToo = false;
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === '--cells') cellsToo = true;
  else if (a === '--out') options.out = resolve(args[++i]);
  else if (a === '--section') options.section.push(args[++i].split(',').map(Number));
  else if (a === '--storey') options.storey = Number(args[++i]);
  else if (a === '--px') options.px = Number(args[++i]);
  else if (a === '--plan') options.plan.push(resolve(args[++i]));
  else if (a === '--walk') options.walk.push(args[++i].split(','));
  else if (a.startsWith('--')) throw new Error(`what is ${a}?`);
  else ids.push(a);
}

const want = new Set(ids);
const vite = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error' });
const made = []; // the SVGs, for the PNGs
try {
  const load = (path) => vite.ssrLoadModule(path);
  const { DUNGEONS } = await load('/src/data/dungeons.ts');
  const { layoutDungeon } = await load('/src/world/dungeonKit.ts');
  const { gathered } = await load('/src/data/chamberRooms.ts');
  const known = [...DUNGEONS, gathered((await load('/src/data/plans/proving.ts')).PROVING)];
  const mine = [];
  for (const file of options.plan) {
    const m = await load(file);
    const plan = Object.values(m).find((v) => v && typeof v === 'object' && v.chambers && v.ways) ?? { id: file.split('/').pop().replace(/\.\w+$/, ''), name: 'a draft', region: 'arkham', chambers: m.chambers, ways: m.ways };
    mine.push(gathered(plan));
  }
  for (const id of want) if (!known.some((d) => d.id === id)) console.log(`no dungeon is called ${id}`);
  for (const def of [...known.filter((d) => (want.size ? want.has(d.id) : !mine.length && d.id !== 'proving')), ...mine]) {
    const d = layoutDungeon(def, { x: 0, z: 0 }, 0);
    if (d.chambers) await chambers(d, load);
    else rooms(d);
  }
} finally {
  await vite.close();
}
if (made.length) await pictures();

/** A dungeon of chambers: its table, its faults, its sheets. */
async function chambers(d, load) {
  const outline = await load('/src/world/chambers/outline.ts');
  const surfaces = await load('/src/world/chambers/surfaces.ts');
  const { solidsOf } = await load('/src/world/chambers/solids.ts');
  const nav = await load('/src/world/chambers/nav.ts');
  const { areaIn } = await load('/src/world/chambers/decks.ts');
  const puts = await load('/src/world/chambers/puts.ts');
  const { list, ways } = d.chambers;
  const net = nav.navOf(d, solidsOf(d));
  const door = ways.find((w) => !w.b && w.a.index === 0) ?? ways.find((w) => !w.b);
  const from = door ? nav.nodeAt(net, door.x - door.out.x, door.sill, door.z - door.out.z) : 0;
  console.log(`\n${d.def.id} (${d.def.name}): ${list.length} chambers, ${ways.length} ways, ${fmt(d.rect.x1 - d.rect.x0)} by ${fmt(d.rect.z1 - d.rect.z0)} m, from ${fmt(Math.min(...list.map((c) => c.low)))} to ${fmt(Math.max(...list.map((c) => c.top)))} m`);
  console.log(d.errors.length ? `  ${d.errors.length} FAULTS:\n${d.errors.map((e) => `    ${e}`).join('\n')}` : '  no faults');
  console.log(`  ${'chamber'.padEnd(18)}${'kind'.padEnd(9)}${'floor'.padStart(6)}${'high'.padStart(6)}${'across'.padStart(13)}${'m2'.padStart(6)}${'far'.padStart(6)}  ways`);
  for (const c of list) {
    const to = nav.nodesTo(net, from, placeOf(net, c), { by: nav.BY.all });
    const far = to ? to.slice(1).reduce((m, q, i) => m + Math.hypot(net.x[q.n] - net.x[to[i].n], net.y[q.n] - net.y[to[i].n], net.z[q.n] - net.z[to[i].n]), 0) : null;
    const by = to ? [...new Set(to.map((q) => q.by))].filter((k) => k !== nav.BY.walk).map((k) => ({ 2: 'ladder', 4: 'lift', 8: 'drop' })[k]) : [];
    const out = ways.filter((w) => w.a.chamber === c || w.b?.chamber === c).map((w) => {
      const other = w.a.chamber === c ? w.b?.def.id ?? 'OUT' : w.a.def.id;
      const kind = w.kind === 'open' ? '' : ` ${w.kind}${w.kind === 'drop' || w.kind === 'hatch' ? (w.a.chamber === c ? ' down' : ' from') : w.kind === 'shortcut' ? (w.a.chamber === c ? ' opened here' : ' barred') : ''}`;
      return `${other}${Math.abs(w.sill - c.floor) > 0.01 ? `@${fmt(w.sill)}` : ''}${kind}${w.def.hidden ? ' hidden' : ''}`;
    });
    const [us, vs] = [0, 1].map((k) => outline.shapePoints(c.def.shape).map((p) => p[k]));
    console.log(`  ${c.def.id.padEnd(18)}${c.def.kind.padEnd(9)}${fmt(c.floor).padStart(6)}${fmt(c.def.high).padStart(6)}${`${fmt(Math.max(...us) - Math.min(...us))} x ${fmt(Math.max(...vs) - Math.min(...vs))}`.padStart(13)}${String(Math.round(outline.areaOf(c.outline))).padStart(6)}${(far === null ? '-' : String(Math.round(far))).padStart(6)}  ${out.join(', ')}${by.length ? `  (by ${by.join(', ')})` : ''}`);
  }
  for (const [a, b] of options.walk) {
    const [p, q] = [a, b].map((id) => list.find((c) => c.def.id === id));
    if (!p || !q) continue;
    const path = nav.nodesTo(net, placeOf(net, p), placeOf(net, q), { by: nav.BY.all });
    const through = path ? path.map((o) => list[net.room[o.n]].def.id).filter((id, i, all) => id !== all[i - 1]) : null;
    console.log(`  ${a} to ${b}: ${through ? through.join(' > ') : 'no way'}`);
  }
  if (!options.out) return;
  mkdirSync(options.out, { recursive: true });
  const tools = { ...outline, ...surfaces, placesOf: (c, p) => puts.placesOf(c, ways, p), near: (p, x, z, by) => outline.inside(p, x, z) || outline.nearestOn(p, x, z).d < by };
  const save = (name, svg) => {
    const path = `${options.out}/${d.def.id}_${name}`;
    writeFileSync(`${path}.svg`, svg);
    made.push(path);
  };
  const storeys = storeysOf(d, areaIn);
  storeys.forEach((s, i) => {
    if (options.storey !== null && !(options.storey >= s.from && options.storey < s.to)) return;
    save(`${i + 1}_at_${fmt(s.y)}`, storey(d, s, storeys[i - 1], { px: options.px, title: `${d.def.id}: ${d.def.name}`, faults: d.errors, tools }));
  });
  if (options.storey !== null && !options.section.length) return;
  const lines = options.section.length ? options.section : [bestLine(d, true), bestLine(d, false)];
  lines.forEach((l, i) => save(`section_${i + 1}`, section(d, l, { px: options.px, title: `${d.def.id}: ${d.def.name}`, tools })));
}

/** A place of the net in a chamber, nearest its middle, on its own floor if it has one. */
function placeOf(net, c) {
  let [best, off] = [-1, Infinity];
  for (let n = 0; n < net.n; n++) {
    if (net.room[n] !== c.index || net.way[n] >= 0) continue;
    const o = Math.hypot(net.x[n] - c.frame.x, net.z[n] - c.frame.z) + (net.on[n] >= 0 ? 50 : 0);
    if (o < off) [best, off] = [n, o];
  }
  return best;
}

/** The sheets as PNGs, if there is a Chromium to draw them. */
async function pictures() {
  let chromium;
  try {
    ({ chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright'));
  } catch {
    console.log(`\n${made.map((p) => `${p}.svg`).join('\n')}\n(PNGs too with PLAYWRIGHT_MODULE set)`);
    return;
  }
  const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
  const page = await browser.newPage();
  for (const p of made) {
    await page.goto(`file://${p}.svg`);
    const size = await page.evaluate(() => ({ width: document.documentElement.width.baseVal.value, height: document.documentElement.height.baseVal.value }));
    await page.setViewportSize({ width: Math.ceil(size.width), height: Math.ceil(size.height) });
    await page.screenshot({ path: `${p}.png` });
  }
  await browser.close();
  console.log(`\n${made.map((p) => `${p}.png`).join('\n')}`);
}

/** A dungeon of square rooms. */
function rooms(d) {
  const { def } = d;
  console.log(`\n${def.id} (${def.name}): ${d.rooms.length} rooms, ${d.doors.filter((o) => o.link).length + d.windows.length} links`);
  if (d.errors.length) console.log(`  ERRORS:\n${d.errors.map((e) => `    ${e}`).join('\n')}`);
  console.log(plan(d));
  if (cellsToo) for (const r of d.rooms) console.log(`  ${r.def.id.padEnd(14)} ${r.def.kind.padEnd(8)} cell (${r.i}, ${r.j})${r.size === 3 ? ' wide' : ''}  floor ${fmt(r.level)}${r.rise ? ` > ${fmt(r.level + r.rise)} (${r.axis})` : ''}`);
}

/** A floor's height, to a tenth. */
function fmt(v) {
  return String(Math.round(v * 10) / 10);
}

/** The plan of a laid dungeon, as lines of text. */
function plan(d) {
  const cells = new Map();
  for (const r of d.rooms) {
    const h = (r.size - 1) / 2;
    for (let di = -h; di <= h; di++) for (let dj = -h; dj <= h; dj++) cells.set(`${r.i + di},${r.j + dj}`, r);
  }
  const ks = [...cells.keys()].map((k) => k.split(',').map(Number));
  const [i0, i1] = [Math.min(...ks.map((c) => c[0])), Math.max(...ks.map((c) => c[0]))];
  const [j0, j1] = [Math.min(...ks.map((c) => c[1])), Math.max(...ks.map((c) => c[1]))];
  const cols = (i1 - i0 + 1) * W + 1;
  const rows = (j1 - j0 + 1) * H + 1;
  const g = Array.from({ length: rows }, () => Array(cols).fill(' '));
  const put = (x, y, s) => { for (let k = 0; k < s.length; k++) if (y >= 0 && y < rows && x + k >= 0 && x + k < cols) g[y][x + k] = s[k]; };
  const at = (i, j) => cells.get(`${i},${j}`);
  const X = (i) => (i - i0) * W; // a cell's west wall
  const Y = (j) => (j1 - j) * H; // its north wall
  for (let j = j0 - 1; j <= j1 + 1; j++) {
    for (let i = i0 - 1; i <= i1 + 1; i++) {
      const r = at(i, j);
      if (r !== at(i, j + 1)) put(X(i) + 1, Y(j), '-'.repeat(W - 1)); // the wall on its north side
      if (r !== at(i - 1, j)) for (let k = 1; k < H; k++) put(X(i), Y(j) + k, '|'); // on its west
      const around = [at(i - 1, j), at(i, j), at(i - 1, j + 1), at(i, j + 1)]; // the four cells about its north-west corner
      if (around.some((c) => c !== around[0])) put(X(i), Y(j), '+');
      if (r && r.i === i && r.j === j) {
        const marks = `${r.def.sign ? '*' : ''}${r.def.boss ? '!' : ''}${r.def.gate ? '@' : ''}${r.def.hidden ? '?' : ''}${r.def.lurk?.length ? '~' : ''}`;
        const floor = r.def.kind === 'stair' ? `${fmt(r.level)}>${fmt(r.level + r.rise)}` : fmt(r.level);
        put(X(i) + 1, Y(j) + 1, r.def.id.slice(0, W - 1));
        put(X(i) + 1, Y(j) + 2, `${r.def.kind[0]}${floor}${marks}`.slice(0, W - 1));
        const foes = (r.def.spawns?.length ?? 0) + (r.def.lurk?.length ?? 0);
        if (foes) put(X(i) + 1, Y(j) + 3, `${foes} foe${foes > 1 ? 's' : ''}`);
      }
    }
  }
  /** Marks the doorway `o` on its wall with `ch` (two characters on a north or south wall, one on an east or west). */
  const mark = (o, ch) => {
    const n = DIR[o.side];
    const p = { x: -n.z, z: n.x };
    const r = o.a;
    const h = (r.size - 1) / 2;
    for (let k = -h; k <= h; k++) {
      const [ex, ez] = [r.x + n.x * r.half + p.x * k * 16, r.z + n.z * r.half + p.z * k * 16];
      if (Math.abs(o.x - ex) > 0.01 || Math.abs(o.z - ez) > 0.01) continue;
      const [ci, cj] = [r.i + n.x * h + p.x * k, r.j + n.z * h + p.z * k]; // the cell of `r` whose wall it is
      if (n.z !== 0) put(X(ci) + W / 2 - 1, n.z > 0 ? Y(cj) : Y(cj) + H, ch.slice(0, 2).padEnd(2, ' '));
      else put(n.x > 0 ? X(ci) + W : X(ci), Y(cj) + 2, ch[0]);
    }
  };
  for (const o of d.doors) {
    if (!o.b) mark(o, 'IN');
    else if (o.hidden) mark(o, '??');
    else if (!o.link || o.link.kind === 'open') mark(o, '  ');
    else if (o.link.kind === 'shortcut') mark(o, `S${ARROW[o.link.side]}`);
    else mark(o, `D${ARROW[o.link.side]}`);
  }
  for (const o of d.windows) mark(o, '##');
  return g.map((l) => l.join('').trimEnd()).join('\n');
}
