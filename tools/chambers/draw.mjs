/**
 * Draws a laid dungeon of chambers as an author's sheets (2026-12-31, docs/CHAMBERS.md §5): one a storey, seen from above with +x to the right and -z up the page as the plan's numbers go, and sections
 * along a line. tools/dungeon_map.mjs gives it the game's own modules, so what is drawn is what is laid: the walls are the layout's outlines, the ways its passages, the stairs its surfaces, a section the
 * answers of `standsIn` and `ceilingAt`. Each function returns an SVG.
 */

const PAPER = '#f3ecdc';
const INK = '#2a2520';
const WALL = '#5d554b';
const FLOOR = '#fffaf0';
const RAIL = '#a4642a';
const DROP = '#c8321e';
const UP = '#1f5f8b';
const FOE = '#b3201a';
const FIND = '#8a6a00';
const THING = '#7f8b6a';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const n1 = (v) => String(Math.round(v * 10) / 10);
const n2 = (v) => String(Math.round(v * 100) / 100);

/** The heights at which sheets are drawn: every chamber's floor and every broad deck, those within `near` metres of one another together. */
export function storeysOf(d, areaIn, near = 2.2) {
  const levels = [];
  for (const c of d.chambers.list) {
    levels.push({ y: c.floor, by: 1000 });
    for (const s of c.surfaces) if ((s.kind === 'deck' || s.kind === 'ring') && areaIn(s.region) > 10) levels.push({ y: s.y0, by: areaIn(s.region) });
    for (const s of c.surfaces) if (s.kind === 'basin') levels.push({ y: s.y0, by: 1 });
  }
  levels.sort((a, b) => a.y - b.y);
  const out = [];
  for (const l of levels) {
    const last = out[out.length - 1];
    if (last && l.y - last.from < near) {
      last.to = l.y;
      if (l.by > last.by) [last.y, last.by] = [l.y, l.by];
    } else out.push({ from: l.y, to: l.y, y: l.y, by: l.by });
  }
  return out.map((s, i) => ({ from: s.from - 0.6, to: out[i + 1] ? out[i + 1].from - 0.6 : Infinity, y: s.y }));
}

/** A sheet to draw on: metres in, pixels out. */
function sheet(rect, px, { left = 46, top = 60, right = 24, bottom = 54 } = {}) {
  const parts = [];
  const X = (x) => left + (x - rect.x0) * px;
  const Y = (z) => top + (z - rect.z0) * px;
  const size = { w: left + right + (rect.x1 - rect.x0) * px, h: top + bottom + (rect.z1 - rect.z0) * px };
  const ring = (p) => `M${p.map((q) => `${n1(X(q.x))} ${n1(Y(q.z))}`).join('L')}Z`;
  const line = (p) => `M${p.map((q) => `${n1(X(q.x))} ${n1(Y(q.z))}`).join('L')}`;
  return {
    X, Y, px, size, ring, line,
    raw: (s) => parts.push(s),
    path: (dd, o = '') => parts.push(`<path d="${dd}" ${o}/>`),
    text: (x, y, s, o = '') => parts.push(`<text x="${n1(x)}" y="${n1(y)}" ${o}>${esc(s)}</text>`),
    label: (x, z, s, { size: z2 = 11, fill = INK, bold = false, anchor = 'middle', dy = 0 } = {}) => parts.push(`<text x="${n1(X(x))}" y="${n1(Y(z) + dy)}" font-size="${z2}" fill="${fill}" text-anchor="${anchor}" ${bold ? 'font-weight="700"' : ''} stroke="${PAPER}" stroke-width="3" paint-order="stroke">${esc(s)}</text>`),
    done: () => `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.ceil(size.w)}" height="${Math.ceil(size.h)}" font-family="DejaVu Sans, Arial, sans-serif"><rect width="100%" height="100%" fill="${PAPER}"/>${parts.join('\n')}</svg>`,
  };
}

const STYLE = {
  flight: `fill="#dbe7ee" stroke="${UP}" stroke-width="0.8"`,
  deck: 'fill="#f3dfb8" stroke="#8c7443" stroke-width="0.8"',
  ring: 'fill="#f3dfb8" stroke="#8c7443" stroke-width="0.8"',
  spiral: `fill="#dbe7ee" stroke="${UP}" stroke-width="0.8"`,
  basin: 'fill="#e6dccb" stroke="#8c7443" stroke-width="0.8" stroke-dasharray="4 2"',
  pool: 'fill="#a8cfe0" stroke="#356a80" stroke-width="0.8"',
  chasm: 'fill="#3a332c" stroke="#000" stroke-width="0.8"',
};

const arrow = (s, a, b, colour, wide = 1.6) => {
  const [x0, y0, x1, y1] = [s.X(a.x), s.Y(a.z), s.X(b.x), s.Y(b.z)];
  const l = Math.hypot(x1 - x0, y1 - y0) || 1;
  const [ux, uy] = [(x1 - x0) / l, (y1 - y0) / l];
  const head = Math.min(8, l * 0.5);
  s.raw(`<path d="M${n1(x0)} ${n1(y0)}L${n1(x1)} ${n1(y1)}M${n1(x1 - ux * head - uy * head * 0.5)} ${n1(y1 - uy * head + ux * head * 0.5)}L${n1(x1)} ${n1(y1)}L${n1(x1 - ux * head + uy * head * 0.5)} ${n1(y1 - uy * head - ux * head * 0.5)}" fill="none" stroke="${colour}" stroke-width="${wide}"/>`);
};

/** One storey: what lies between `slice.from` and `slice.to`, the storey under it faint. */
export function storey(d, slice, under, { px = 14, title = '', faults = [], tools }) {
  const { inset, toWorld, inside } = tools;
  const pad = 3;
  const { list, ways } = d.chambers;
  const within = (y) => y >= slice.from && y < slice.to;
  /** Whether any of a chamber is in a storey: its floor, a deck, or a stretch of a stair. */
  const here = (c, k) => c.surfaces.some((q) => q.y1 >= k.from + 0.4 && q.y0 < k.to && (q.climb || q.spiral ? q.y1 > k.from + 0.7 : q.y0 >= k.from));
  const mine = list.filter((c) => here(c, slice));
  const below = under ? list.filter((c) => here(c, under) && !mine.includes(c)) : [];
  const r = { x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity };
  for (const c of [...mine, ...below]) {
    r.x0 = Math.min(r.x0, c.box.x0 - pad);
    r.x1 = Math.max(r.x1, c.box.x1 + pad);
    r.z0 = Math.min(r.z0, c.box.z0 - pad);
    r.z1 = Math.max(r.z1, c.box.z1 + pad);
  }
  r.x1 = Math.max(r.x1, r.x0 + 56); // (room for what is written over it)
  const s = sheet(r, px, { left: 46, top: 64, right: 24, bottom: 46 + 15 * Math.min(8, faults.length) });
  // The grid, in the plan's own metres.
  for (let x = Math.ceil(r.x0 / 5) * 5; x <= r.x1; x += 5) {
    s.raw(`<path d="M${n1(s.X(x))} ${n1(s.Y(r.z0))}V${n1(s.Y(r.z1))}" stroke="${x % 10 ? '#e4dac4' : '#d3c6a8'}" stroke-width="${x === 0 ? 1.6 : 0.8}"/>`);
    if (x % 10 === 0) s.text(s.X(x), s.Y(r.z0) - 5, x, 'font-size="10" text-anchor="middle" fill="#8a7d62"');
  }
  for (let z = Math.ceil(r.z0 / 5) * 5; z <= r.z1; z += 5) {
    s.raw(`<path d="M${n1(s.X(r.x0))} ${n1(s.Y(z))}H${n1(s.X(r.x1))}" stroke="${z % 10 ? '#e4dac4' : '#d3c6a8'}" stroke-width="${z === 0 ? 1.6 : 0.8}"/>`);
    if (z % 10 === 0) s.text(s.X(r.x0) - 5, s.Y(z) + 4, z, 'font-size="10" text-anchor="end" fill="#8a7d62"');
  }
  for (const c of below) s.path(s.ring(c.outline), 'fill="#e9dfc9" stroke="#c7b894" stroke-width="1"');
  for (const c of mine) for (const w of inset(c.outline, 0.5)) s.path(s.ring(w.outer) + s.ring([...c.outline].reverse()), `fill="${WALL}"`);
  for (const c of mine) s.path(s.ring(c.outline), `fill="${within(c.floor) ? FLOOR : '#ddd2bb'}" stroke="${INK}" stroke-width="1"`);

  // The ways at this height, drawn through the walls.
  const shown = ways.filter((w) => within(w.sill) || (w.kind === 'hatch' && within(w.sill)));
  for (const w of shown) {
    if (w.kind === 'hatch') continue;
    const fill = w.kind === 'window' || w.kind === 'balcony' ? '#bcd8e2' : w.def.hidden ? '#d9c9e8' : w.kind === 'shortcut' ? '#f0b98d' : w.kind === 'drop' ? '#f2c4bb' : FLOOR;
    s.path(s.ring(w.throat), `fill="${fill}" stroke="${INK}" stroke-width="0.5"`);
    if (w.drop > 0) arrow(s, { x: w.x - w.out.x, z: w.z - w.out.z }, { x: w.x + w.out.x * 1.6, z: w.z + w.out.z * 1.6 }, DROP);
  }

  for (const c of mine) {
    const put = [...c.surfaces].filter((q) => q.kind !== 'floor').sort((a, b) => a.y0 - b.y0);
    for (const q of put) {
      const flat = !q.climb && !q.spiral;
      const pit = q.kind === 'basin' || q.kind === 'pool' || q.kind === 'chasm';
      if (pit ? !within(c.floor) : flat ? !within(q.y0) : q.y1 <= slice.from + 0.7 || q.y0 >= slice.to) continue;
      if (q.spiral) {
        winding(s, q, slice);
        continue;
      }
      for (const g of q.region) s.path(s.ring(g.outer) + g.holes.map((h) => s.ring([...h].reverse())).join(''), STYLE[q.kind]);
      if (q.climb) {
        const { x, z, dx, dz, long } = q.climb;
        const wide = c.def.decks[q.of].wide / 2;
        const ramp = c.def.decks[q.of].ramp;
        const n = ramp ? 3 : Math.round(Math.abs(q.y1 - q.y0) / 0.17);
        for (let i = 1; i < n; i++) {
          const [ox, oz] = [x + (dx * long * i) / n, z + (dz * long * i) / n];
          s.path(s.line([{ x: ox + dz * wide, z: oz - dx * wide }, { x: ox - dz * wide, z: oz + dx * wide }]), `fill="none" stroke="${UP}" stroke-width="0.5" opacity="0.6" ${ramp ? 'stroke-dasharray="2 3"' : ''}`);
        }
        arrow(s, { x: x + dx * 0.2, z: z + dz * 0.2 }, { x: x + dx * (long - 0.2), z: z + dz * (long - 0.2) }, UP);
        s.label(x + dx * long * 0.5, z + dz * long * 0.5, `${n2(q.y0)}>${n2(q.y1)}`, { size: 9, fill: UP, dy: -2 });
      } else if (flat) {
        const o = middle(q, inside);
        s.label(o.x, o.z, q.kind === 'pool' ? `water ${n2(c.pits[q.of].water)} / ${n2(q.y0)}` : q.kind === 'chasm' ? `chasm ${n1(c.floor - q.y0)} m` : n2(q.y0), { size: 9.5, fill: q.kind === 'chasm' ? '#fff' : '#6b5522', dy: 3 });
      }
    }
    for (const k of [...c.decks.map((o) => o.edges), ...(within(c.floor) ? c.pits.map((o) => o.edges) : [])]) {
      for (const e of k) {
        if (!within(Math.max(e.ya, e.yb)) && !within(Math.min(e.ya, e.yb))) continue;
        const look = e.is === 'rail' ? `stroke="${RAIL}" stroke-width="2.6"` : e.is === 'open' ? `stroke="${DROP}" stroke-width="1.4" stroke-dasharray="3 2"` : e.is === 'gate' ? 'stroke="#3b7d3b" stroke-width="2" stroke-dasharray="5 2"' : null;
        if (look) s.path(s.line([e.a, e.b]), `fill="none" ${look}`);
      }
    }
    for (const m of c.masses) if (m.y0 < slice.from + 2 && m.y1 > slice.from + 0.9 && m.y0 < slice.to) s.path(s.ring(m.outline), `fill="#8b8071" stroke="${INK}" stroke-width="0.6"`);
    for (const k of c.columns) if (k.y0 < slice.to && k.y1 > slice.from + 1) s.raw(`<circle cx="${n1(s.X(k.x))}" cy="${n1(s.Y(k.z))}" r="${n1(Math.max(2, k.r * px))}" fill="${WALL}"/>`);
    for (const l of c.lifts) {
      if (!l.stops.some(within)) continue;
      s.path(s.ring(l.floor), 'fill="#cfe3c6" stroke="#3b7d3b" stroke-width="1.4"');
      s.label(l.x, l.z, 'lift', { size: 9.5, fill: '#2d5f2d', bold: true, dy: -2 });
      s.label(l.x, l.z, l.stops.map(n2).join(' / '), { size: 8.5, fill: '#2d5f2d', dy: 9 });
    }
    for (const l of c.ladders) {
      if (l.y1 < slice.from + 0.4 || l.y0 >= slice.to) continue;
      const [fx, fz] = [Math.sin(l.yaw), Math.cos(l.yaw)];
      for (const k of [-1, 1]) s.path(s.line([{ x: l.x + fz * 0.3 * k - fx * 0.2, z: l.z - fx * 0.3 * k - fz * 0.2 }, { x: l.x + fz * 0.3 * k + fx * 0.3, z: l.z - fx * 0.3 * k + fz * 0.3 }]), `stroke="${UP}" stroke-width="2"`);
      for (const t of [-0.15, 0.05, 0.25]) s.path(s.line([{ x: l.x - fz * 0.3 + fx * t, z: l.z + fx * 0.3 + fz * t }, { x: l.x + fz * 0.3 + fx * t, z: l.z - fx * 0.3 + fz * t }]), `stroke="${UP}" stroke-width="1"`);
      s.label(l.x, l.z, `ladder ${n2(l.y0)}>${n2(l.y1)}`, { size: 9, fill: UP, dy: 16 });
    }
    things(s, c, d, within, tools);
  }
  for (const w of shown) {
    if (w.kind === 'hatch') {
      s.path(s.ring(w.throat), `fill="#fff" stroke="${DROP}" stroke-width="1.4"`);
      s.path(s.line([w.throat[0], w.throat[2]]) + s.line([w.throat[1], w.throat[3]]), `stroke="${DROP}" stroke-width="1"`);
    } else if (!w.walked) s.path(s.line([w.jambs[0][0], w.jambs[1][0]]) + s.line([w.jambs[0][1], w.jambs[1][1]]), 'stroke="#2c6378" stroke-width="1.6"');
    const said = `${w.kind === 'open' ? '' : `${w.kind} `}${w.def.hidden ? 'hidden ' : ''}${n2(w.wide)}x${n2(w.high || (w.def.long ?? w.wide))}${d.rooms && Math.abs(w.sill - w.a.level) > 0.01 ? ` @${n2(w.sill)}` : ''}${w.b ? '' : ' OUT'}`;
    s.label(w.x, w.z, said, { size: 8.5, fill: w.def.hidden ? '#6a3f9a' : '#4a4a4a', dy: -4 });
  }
  for (const c of mine) {
    const o = toWorld(c.frame, 0, 0);
    const p = inside(c.outline, o.x, o.z) ? o : c.outline[0];
    s.label(p.x, p.z, c.def.id, { size: 13, bold: true, dy: -6 });
    s.label(p.x, p.z, `${n2(c.floor)}, ${n2(c.def.high)} high${c.box.x1 - c.box.x0 > 7 ? `, ${c.open ? 'open' : (c.def.roof?.kind ?? 'flat')}` : ''}`, { size: 9, fill: '#5b5142', dy: 6 });
  }

  s.text(46, 24, title, 'font-size="17" font-weight="700"');
  s.text(46, 42, `storey at ${n2(slice.y)} m (from ${n2(slice.from)} to ${Number.isFinite(slice.to) ? n2(slice.to) : 'the top'}): +x right, -z up. Brown a rail, red dashes an open edge, blue arrows climb.`, 'font-size="11" fill="#5b5142"');
  scale(s, px);
  faults.slice(0, 8).forEach((f, i) => s.text(46, s.size.h - 15 * Math.min(8, faults.length) + 15 * i + 4, `! ${f}`, `font-size="11" fill="${DROP}"`));
  return s.done();
}

function scale(s, px) {
  const [x, y] = [s.size.w - 24 - 10 * px, 40];
  s.raw(`<path d="M${n1(x)} ${y}h${10 * px}M${n1(x)} ${y - 4}v8M${n1(x + 5 * px)} ${y - 4}v8M${n1(x + 10 * px)} ${y - 4}v8" stroke="${INK}" stroke-width="1.4"/>`);
  s.text(x + 5 * px, y - 8, '10 m', 'font-size="11" text-anchor="middle"');
}

/** A place inside a deck to write on. */
function middle(q, inside) {
  const g = q.region[0];
  const b = q.box;
  const o = { x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2 };
  if (inside(g.outer, o.x, o.z) && !g.holes.some((h) => inside(h, o.x, o.z))) return o;
  const [p, n] = [g.outer[0], g.outer[1]];
  return { x: (p.x + n.x) / 2 * 0.9 + o.x * 0.1, z: (p.z + n.z) / 2 * 0.9 + o.z * 0.1 };
}

/** A winding stair: the part of it that is in the storey, its treads, and an arrow the way it climbs. */
function winding(s, q, slice) {
  const p = q.spiral;
  const [whole, by] = [Math.abs(p.sweep), Math.sign(p.sweep)];
  const t = (y) => (q.y1 - q.y0 < 1e-6 ? null : Math.min(1, Math.max(0, (y - q.y0) / (q.y1 - q.y0))) * whole);
  const [t0, t1] = q.y1 - q.y0 < 1e-6 ? [0, whole] : [t(slice.from), t(Math.min(slice.to, 1e6))];
  if (t1 - t0 < 1e-3) return;
  const at = (r, a) => ({ x: p.x + r * Math.sin(p.from + by * a), z: p.z - r * Math.cos(p.from + by * a) });
  const flat = q.y1 - q.y0 < 1e-6;
  const draw = (a0, a1) => {
    const n = Math.max(3, Math.ceil((a1 - a0) / 0.13));
    const arc = (r) => Array.from({ length: n + 1 }, (_, i) => at(r, a0 + ((a1 - a0) * i) / n));
    s.path(s.ring([...arc(p.r1), ...arc(p.r0).reverse()]), flat ? STYLE.deck : STYLE.flight);
    if (flat) return;
    const rise = ((q.y1 - q.y0) * (a1 - a0)) / whole;
    const k = Math.round(rise / 0.17);
    for (let i = 1; i < k; i++) s.path(s.line([at(p.r0, a0 + ((a1 - a0) * i) / k), at(p.r1, a0 + ((a1 - a0) * i) / k)]), `stroke="${UP}" stroke-width="0.5" opacity="0.6"`);
    const mid = arc((p.r0 + p.r1) / 2);
    s.path(s.line(mid), `fill="none" stroke="${UP}" stroke-width="1.5"`);
    arrow(s, mid[mid.length - 2], mid[mid.length - 1], UP, 1.5);
  };
  for (let a = t0; a < t1 - 1e-3; a += 2 * Math.PI) draw(a, Math.min(t1, a + 2 * Math.PI)); // (the winding over it drawn over it)
  const [ya, yb] = [q.y0 + ((q.y1 - q.y0) * t0) / whole, q.y0 + ((q.y1 - q.y0) * t1) / whole];
  const rm = (p.r0 + p.r1) / 2;
  if (flat) s.label(at(rm, whole / 2).x, at(rm, whole / 2).z, n2(q.y0), { size: 9.5, fill: '#6b5522', dy: 3 });
  else {
    s.label(at(rm, t0 + 0.1).x, at(rm, t0 + 0.1).z, n2(ya), { size: 9, fill: UP, dy: 3 });
    s.label(at(rm, t1 - 0.1).x, at(rm, t1 - 0.1).z, n2(yb), { size: 9, fill: UP, dy: 3 });
  }
}

/** Foes, finds, lights and what else stands in a chamber. */
function things(s, c, d, within, { toWorld, yawIn, floorsIn, highest, placesOf }) {
  const def = c.def;
  const level = (p, y) => (y === undefined ? highest(floorsIn(c, p.x, p.z), c.top) : c.base + y);
  const spot = (at, y) => {
    const p = toWorld(c.frame, at[0], at[1]);
    return { ...p, y: level(p, y) };
  };
  for (const [u, k] of (def.set ?? []).flatMap((q) => placesOf(c, q).map((o) => [o, q]))) {
    if (!within(u.y)) continue;
    s.raw(`<path d="M${n1(s.X(u.x) - 2.5)} ${n1(s.Y(u.z) - 2.5)}h5v5h-5z" fill="${THING}" opacity="0.85"><title>${esc(k.id)}</title></path>`);
  }
  for (const l of def.lights ?? []) {
    const p = toWorld(c.frame, l.at[0], l.at[1]);
    const y = l.y === undefined ? c.floor : c.base + l.y;
    if (within(y) || (within(c.floor) && y < c.spring && !within(y) && y - c.floor < 6 && c.surfaces.length === 1)) s.raw(`<circle cx="${n1(s.X(p.x))}" cy="${n1(s.Y(p.z))}" r="3.4" fill="#ffcf3a" stroke="#a87900" stroke-width="0.8"><title>${esc(l.look)}</title></circle>`);
  }
  for (const f of def.foes ?? []) {
    const p = spot(f.at, f.y);
    if (!within(p.y)) continue;
    if (f.walk?.length) s.path(s.line([...f.walk, f.walk[0]].map((u) => toWorld(c.frame, u[0], u[1]))), `fill="none" stroke="${FOE}" stroke-width="0.9" stroke-dasharray="2 3"`);
    if (f.face !== undefined) {
      const a = yawIn(c.frame, f.face);
      s.path(s.line([p, { x: p.x + Math.sin(a) * 0.9, z: p.z + Math.cos(a) * 0.9 }]), `stroke="${FOE}" stroke-width="1.6"`);
    }
    s.raw(`<circle cx="${n1(s.X(p.x))}" cy="${n1(s.Y(p.z))}" r="4" fill="${f.lurk ? PAPER : FOE}" stroke="${FOE}" stroke-width="1.6"/>`);
    s.label(p.x, p.z, f.id, { size: 8.5, fill: FOE, dy: 13 });
  }
  if (def.boss) {
    const p = spot(def.bossAt ?? [0, 0]);
    if (within(p.y)) {
      if (def.ring) {
        const o = toWorld(c.frame, def.ring.at[0], def.ring.at[1]);
        s.raw(`<circle cx="${n1(s.X(o.x))}" cy="${n1(s.Y(o.z))}" r="${n1(def.ring.r * s.px)}" fill="none" stroke="${FOE}" stroke-width="1" stroke-dasharray="7 4"/>`);
      }
      s.raw(`<path d="M${n1(s.X(p.x))} ${n1(s.Y(p.z) - 8)}l7 13h-14z" fill="${FOE}"/>`);
      s.label(p.x, p.z, def.boss.join(', '), { size: 10, fill: FOE, bold: true, dy: 18 });
    }
  }
  const finds = [['sign', def.sign?.name], ['gate', def.gate?.name], ['tome', def.tome?.name], ['hoard', def.hoard && `hoard ${def.hoard.echoes}`], ['vial', 'vial'], ['weapon', def.weapon?.id], ['ally', def.ally?.id], ['cache', 'casket'], ['box', 'cartridges']];
  for (const [k, name] of finds) {
    const f = def[k];
    if (!f) continue;
    const p = Array.isArray(f) ? spot(f) : spot(f.at, f.y);
    if (!within(p.y)) continue;
    s.raw(`<path d="M${n1(s.X(p.x))} ${n1(s.Y(p.z) - 6)}l6 6l-6 6l-6 -6z" fill="#ffd95a" stroke="${FIND}" stroke-width="1.2"/>`);
    s.label(p.x, p.z, name, { size: 8.5, fill: FIND, dy: 16 });
  }
}

/** The line that goes through the most chambers, along x or along z: [x0, z0, x1, z1]. */
export function bestLine(d, across) {
  const { list, ways } = d.chambers;
  let best = { at: 0, worth: -1 };
  const [from, to] = across ? [d.rect.z0, d.rect.z1] : [d.rect.x0, d.rect.x1];
  for (let t = from + 0.25; t < to; t += 0.5) {
    let worth = 0;
    for (const c of list) {
      const [a, b] = across ? [c.box.z0, c.box.z1] : [c.box.x0, c.box.x1];
      if (t > a + 0.3 && t < b - 0.3) worth += 1 + Math.min(1, c.surfaces.length / 6) + 0.3 * (1 - Math.abs((2 * (t - a)) / (b - a) - 1));
    }
    for (const w of ways) if (t > (across ? w.box.z0 : w.box.x0) + 0.2 && t < (across ? w.box.z1 : w.box.x1) - 0.2) worth += 0.35;
    if (worth > best.worth) best = { at: Math.round(t * 2) / 2, worth };
  }
  return across ? [d.rect.x0 - 1, best.at, d.rect.x1 + 1, best.at] : [best.at, d.rect.z1 + 1, best.at, d.rect.z0 - 1];
}

/** A section along a line from (x0, z0) to (x1, z1): what one sees who stands on its right and looks across it is not drawn, only what is cut. */
export function section(d, [x0, z0, x1, z1], { px = 14, title = '', tools }) {
  const { inside, inThroat, roofAt, standsIn } = tools;
  const long = Math.hypot(x1 - x0, z1 - z0);
  const [dx, dz] = [(x1 - x0) / long, (z1 - z0) / long];
  const { list, ways } = d.chambers;
  const low = Math.min(...list.map((c) => c.low), 0) - 1.5;
  const high = Math.max(...list.map((c) => c.top), 0) + 2;
  const s = sheet({ x0: 0, x1: long, z0: -high, z1: -low }, px);
  const P = (t, y) => ({ x: t, z: -y });
  s.raw(`<rect x="${n1(s.X(0))}" y="${n1(s.Y(-high))}" width="${n1(long * px)}" height="${n1(high * px)}" fill="#e3edf0"/>`);
  s.raw(`<rect x="${n1(s.X(0))}" y="${n1(s.Y(0))}" width="${n1(long * px)}" height="${n1(-low * px)}" fill="#c9b896"/>`);
  const step = 0.1;
  const n = Math.ceil(long / step);
  const column = (t, a, b, fill) => s.raw(`<rect x="${n1(s.X(t))}" y="${n1(s.Y(-b))}" width="${n1(step * px + 0.35)}" height="${n1(Math.max(0.6, (b - a) * px))}" fill="${fill}" shape-rendering="crispEdges"/>`);
  for (let i = 0; i < n; i++) { // the solid about each room first, then the air, then what stands in it
    const t = i * step;
    const [x, z] = [x0 + dx * (t + step / 2), z0 + dz * (t + step / 2)];
    for (const c of list) if (tools.near(c.outline, x, z, 0.5)) column(t, c.low - 0.5, (c.open ? c.top : Math.max(c.top, c.spring)) + (c.open ? 0 : 0.5), WALL);
  }
  for (let i = 0; i < n; i++) {
    const t = i * step;
    const [x, z] = [x0 + dx * (t + step / 2), z0 + dz * (t + step / 2)];
    for (const c of list) {
      if (!inside(c.outline, x, z)) continue;
      const stands = [];
      standsIn(c, x, z, (q) => { if (!Number.isNaN(q.y)) stands.push({ y: q.y, under: q.under, kind: q.of?.kind }); });
      const floor = Math.min(...stands.map((q) => q.y));
      const roof = c.open ? c.top + 1.5 : Math.min(roofAt(c, x, z), c.top + 1.5);
      if (stands.length) column(t, floor, roof, c.open ? '#eef5f6' : FLOOR);
      for (const q of stands) if (q.y > floor + 1e-6) column(t, Math.max(floor, q.under), q.y, '#b08d4c');
      for (const q of stands) if (q.kind === 'pool') column(t, q.y, c.pits.find((p) => p.water !== null && Math.abs(p.floor - q.y) < 1e-6)?.water ?? q.y, '#7fb5cc');
      for (const m of c.masses) if (inside(m.outline, x, z)) column(t, m.y0, m.y1, '#8b8071');
      for (const k of c.columns) if (Math.hypot(k.x - x, k.z - z) < k.r) column(t, k.y0, k.y1, '#8b8071');
    }
    for (const w of ways) {
      if (w.kind === 'hatch' ? inThroat(w, x, z) : inThroat(w, x, z) && !list.some((c) => inside(c.outline, x, z))) column(t, w.kind === 'hatch' ? w.sill - w.long : w.sill, w.kind === 'hatch' ? w.sill : w.sill + w.high, w.walked ? '#fff2cf' : '#bcd8e2');
    }
  }
  for (let y = Math.ceil(low / 5) * 5; y <= high; y += 5) {
    s.raw(`<path d="M${n1(s.X(0))} ${n1(s.Y(-y))}H${n1(s.X(long))}" stroke="${y === 0 ? INK : '#8a7d62'}" stroke-width="${y === 0 ? 1.2 : 0.5}" opacity="${y === 0 ? 0.9 : 0.5}"/>`);
    s.text(s.X(0) - 5, s.Y(-y) + 4, y, 'font-size="10" text-anchor="end" fill="#8a7d62"');
  }
  for (const c of list) {
    const ts = [];
    for (let t = 0; t <= long; t += 0.25) if (inside(c.outline, x0 + dx * t, z0 + dz * t)) ts.push(t);
    if (ts.length < 3) continue;
    const t = ts[Math.floor(ts.length / 2)];
    s.label(t, -(c.floor + Math.min(2, c.def.high / 2)), c.def.id, { size: 12, bold: true });
    s.label(t, -(c.floor + Math.min(2, c.def.high / 2)), `${n2(c.floor)}`, { size: 9, fill: '#5b5142', dy: 11 });
  }
  s.text(46, 24, title, 'font-size="17" font-weight="700"');
  s.text(46, 42, `section from (${n1(x0)}, ${n1(z0)}) on the left to (${n1(x1)}, ${n1(z1)}) on the right; 0 is the entrance's floor.`, 'font-size="11" fill="#5b5142"');
  scale(s, px);
  return s.done();
}
