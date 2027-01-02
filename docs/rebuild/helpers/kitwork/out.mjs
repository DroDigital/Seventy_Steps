import { writeFileSync } from "node:fs";
// ../wt/kit/src/core/rng.ts
/** Stateless hash of an integer lattice point to [0, 1). */
function hash2(x, y, seed) {
	let h = Math.imul(x | 0, 668265261) ^ Math.imul(y | 0, 374761393) ^ Math.imul(seed | 0, 0x9e3779b1);
	h = Math.imul(h ^ h >>> 15, 0x85ebca6b);
	h = Math.imul(h ^ h >>> 13, 0xc2b2ae35);
	return ((h ^ h >>> 16) >>> 0) / 4294967296;
}
// ../wt/kit/src/render/chambers/kit/mesh.ts
const lerp = (a, b, t) => a + (b - a) * t;
/** A smooth value noise over the plane, 0..1, `cell` metres to a wave. */
function noise2(x, y, seed, cell = 1) {
	const [u, v] = [x / cell, y / cell];
	const [i, j] = [Math.floor(u), Math.floor(v)];
	const [fu, fv] = [u - i, v - j];
	const [a, b] = [fu * fu * (3 - 2 * fu), fv * fv * (3 - 2 * fv)];
	return lerp(lerp(hash2(i, j, seed), hash2(i + 1, j, seed), a), lerp(hash2(i, j + 1, seed), hash2(i + 1, j + 1, seed), a), b);
}
// ../wt/kit/src/render/chambers/kit/curve.ts
/**
* The outlines of heads: what an arch's soffit is drawn on. A head is asked for by its clear breadth and height and by how far outside that the line is wanted (`off`): the
* orders of an arch are struck from the same centres, so each is the same curve farther out. Points run from the left foot up, over, and down to the right foot, as (x, y)
* with the middle of the threshold at the origin.
*/
/** An arc's points, from angle a to b about a centre. */
function arc(cx, cy, r, a, b, n) {
	const out = [];
	for (let i = 0; i <= n; i++) {
		const t = lerp(a, b, i / n);
		out.push([cx + Math.cos(t) * r, cy + Math.sin(t) * r]);
	}
	return out;
}
const PI = Math.PI;
/** Where a head's arch leaves its jambs, metres over the origin. */
function springOf(h) {
	return (h.sill ?? 0) + h.high - riseOf(h);
}
/** From the springing to the crown. */
function riseOf(h) {
	const w = h.wide;
	const most = h.high * .92;
	switch (h.kind) {
		case "round": return Math.min(most, w / 2);
		case "horseshoe": return Math.min(most, w * .62);
		case "segment": return Math.min(most, h.rise ?? w * .22);
		case "pointed": return Math.min(most, h.rise ?? w * .78);
		case "lancet": return Math.min(most, h.rise ?? w * 1.15);
		case "equilateral": return Math.min(most, w * (Math.sqrt(3) / 2));
		case "fourcentred": return Math.min(most, h.rise ?? w * .32);
		case "ogee": return Math.min(most, h.rise ?? w * .95);
		case "corbelled": return Math.min(most, h.rise ?? w * 1.1);
		default: return 0;
	}
}
/** The arch alone, from its left springing to its right, `off` metres outside its clear line; `n` stretches to each half. */
function archLine(h, off = 0, n = 10) {
	const [a, spring] = [h.wide / 2, springOf(h)];
	const rise = riseOf(h);
	const mirror = (left) => [...left, ...left.slice(0, -1).reverse().map(([x, y]) => [-x, y])];
	switch (h.kind) {
		case "round":
			if (rise < a - 1e-6) return segment(a, spring, rise, off, n);
			return mirror(arc(0, spring, a + off, PI, PI / 2, n));
		case "horseshoe": {
			const r = (a * a + rise ** 2) / (2 * rise);
			const cy = spring + rise - r;
			const start = Math.atan2(spring - cy, -a);
			return mirror(arc(0, cy, r + off, start < 0 ? start + 2 * PI : start, PI / 2, n));
		}
		case "segment": return segment(a, spring, rise, off, n);
		case "pointed":
		case "lancet":
		case "equilateral": {
			const r = (a * a + rise * rise) / (2 * a);
			const cx = r - a;
			const R = r + off;
			return mirror(arc(cx, spring, R, PI, PI - Math.acos(Math.min(1, cx / R)), n));
		}
		case "fourcentred": {
			const r1 = Math.min(rise * .72, a * .4);
			const c1 = [-a + r1, spring];
			let [lo, hi] = [.2, PI / 2 - .05];
			const centre = (t) => {
				const d = [Math.cos(PI - t), Math.sin(PI - t)];
				const p = [c1[0] + d[0] * r1, c1[1] + d[1] * r1];
				const q = [p[0] - 0, p[1] - (spring + rise)];
				const l = (q[0] * q[0] + q[1] * q[1]) / (2 * (q[0] * d[0] + q[1] * d[1]));
				return {
					x: p[0] - d[0] * l,
					y: p[1] - d[1] * l,
					r: l
				};
			};
			for (let i = 0; i < 40; i++) {
				const t = (lo + hi) / 2;
				const c = centre(t);
				const down = Math.atan2(spring + rise - c.y, -c.x);
				if (c.r > 0 && down > PI * .36 && down < PI * .62) lo = t;
				else hi = t;
			}
			const t = Math.max(.6, lo * .96);
			const c = centre(t);
			const left = arc(c1[0], c1[1], r1 + off, PI, PI - t, Math.max(3, Math.round(n * .45)));
			const top = Math.atan2(Math.sqrt(Math.max(0, (c.r + off) ** 2 - c.x * c.x)), -c.x);
			return mirror([...left.slice(0, -1), ...arc(c.x, c.y, c.r + off, PI - t, top, n)]);
		}
		case "ogee": {
			const lower = arc(0, spring, a + off, PI, PI - .95, Math.ceil(n * .6));
			const end = lower[lower.length - 1];
			const top = [0, spring + rise + off * 1.6];
			const upper = [];
			for (let i = 1; i <= Math.ceil(n * .6); i++) {
				const t = i / Math.ceil(n * .6);
				upper.push([lerp(end[0], top[0], t), end[1] + (top[1] - end[1]) * (.55 * t + .45 * t * t * t)]);
			}
			return mirror([...lower, ...upper]);
		}
		case "corbelled": {
			const k = Math.max(3, Math.round(rise / .34));
			const left = [];
			const top = Math.max(.12, a * .16);
			for (let i = 0; i < k; i++) {
				const x = lerp(a, top, (i + .35) / (k - .65));
				left.push([-x - off, spring + rise * i / k], [-x - off, spring + rise * (i + 1) / k]);
			}
			const crown = spring + rise + off;
			left[left.length - 1] = [left[left.length - 1][0], crown];
			return mirror([
				[-a - off, spring],
				...left,
				[0, crown]
			]);
		}
		case "trapezoid": {
			const top = a - (h.lean ?? h.wide * .18) / 2;
			const y = (h.sill ?? 0) + h.high;
			const slant = off * (Math.hypot(a - top, h.high) / h.high) - off * (a - top) / h.high;
			return [[-top - slant, y + off], [top + slant, y + off]];
		}
		default: return [[-a - off, spring + off], [a + off, spring + off]];
	}
}
function segment(a, spring, rise, off, n) {
	const r = (a * a + rise * rise) / (2 * rise);
	const cy = spring + rise - r;
	const t = Math.atan2(spring - cy, -a);
	const from = t < 0 ? t + 2 * PI : t;
	const left = arc(0, cy, r + off, from, PI / 2, n);
	return [...left, ...left.slice(0, -1).reverse().map(([x, y]) => [-x, y])];
}
/** The whole outline of an opening, feet and all; `foot` metres lower than its sill (a wall is cut a little under the threshold). */
function headLine(h, off = 0, n = 10, foot = 0) {
	const sill = (h.sill ?? 0) - foot;
	if (h.kind === "trapezoid") {
		const top = archLine(h, off, n);
		const out = (h.lean ?? h.wide * .18) / 2 / h.high;
		const x = top[1][0] + out * (top[1][1] - sill);
		return [
			[-x, sill],
			...top,
			[x, sill]
		];
	}
	if (h.kind === "broken") return ragged(h, off, sill);
	const top = archLine(h, off, n);
	const [l, q] = [top[0], top[top.length - 1]];
	const x = h.wide / 2 + off;
	const pts = [[-x, sill]];
	if (Math.abs(l[0] + x) > 1e-4) pts.push([-x, Math.min(l[1], springOf(h))]);
	return [
		...pts,
		...top,
		...Math.abs(q[0] - x) > 1e-4 ? [[x, Math.min(q[1], springOf(h))]] : [],
		[x, sill]
	];
}
/** A hole broken through a wall: no straight line in it, but its stones' edges. */
function ragged(h, off, sill) {
	const [a, seed] = [h.wide / 2, h.seed ?? 3];
	const out = [];
	const y0 = h.sill ?? 0;
	const n = Math.max(4, Math.round(h.high / .42));
	const bite = (i, k) => noise2(i * 1.37, k * 9.1, seed, 1) * .42 + off;
	for (let i = 0; i <= n; i++) {
		const t = i / n;
		const in0 = a * (t < .6 ? 1 : 1 - ((t - .6) / .4) ** 2 * .62);
		const y = y0 + h.high * t * .94;
		out.push([-in0 - bite(i, 1), i ? y : sill]);
		if (i < n) out.push([-in0 - bite(i, 1) + .02, y0 + h.high * ((i + 1) / n) * .94 - .03]);
	}
	const right = [];
	for (let i = 0; i <= n; i++) {
		const t = i / n;
		const in0 = a * (t < .55 ? 1 : 1 - ((t - .55) / .45) ** 2 * .7);
		const y = y0 + h.high * t * .97;
		right.push([in0 + bite(i, 2), i ? y : sill]);
		if (i < n) right.push([in0 + bite(i, 2) - .02, y0 + h.high * ((i + 1) / n) * .97 - .03]);
	}
	const top = [.1 * a, y0 + h.high + off + .1];
	return [
		...out,
		top,
		...right.reverse()
	];
}
// ../wt/kit/src/render/chambers/kit/profile.ts
/**
* The mason's and joiner's templates: the outline of a moulding as it is cut, seen from its end. x stands out of the wall (or of the arris it is cut on), y goes up it;
* a profile runs from where it leaves the wall at its foot to where it meets it again at its head, so its face is on the right hand of its line. A curve knows it is one:
* its points share their light, and where two members meet there is a sharp edge, as the chisel leaves it.
*
* The forms are the common ones of the books (Gibbs 1728, Langley 1740, Bloxam, Parker, Viollet-le-Duc), at the sizes they had; every one can be asked for in another.
*/
/** Draws a profile member by member. */
var Pen = class {
	knots = [];
	fine;
	constructor(x, y, fine = 5) {
		this.knots.push({
			x,
			y,
			soft: false
		});
		this.fine = fine;
	}
	get last() {
		return this.knots[this.knots.length - 1];
	}
	/** A flat member (a fillet, a fascia, a chamfer) to a point. */
	to(x, y) {
		this.knots.push({
			x,
			y,
			soft: false
		});
		return this;
	}
	/** ...by so much. */
	by(dx, dy) {
		return this.to(this.last.x + dx, this.last.y + dy);
	}
	/** The quarter of an ellipse to a point. `hollow`: it is bitten out (a cavetto); else it swells (an ovolo). */
	quarter(x, y, hollow, n = this.fine) {
		const { x: x0, y: y0 } = this.last;
		const upFirst = (x - x0) * (y - y0) >= 0 === hollow;
		for (let i = 1; i <= n; i++) {
			const a = i / n * (Math.PI / 2);
			const [s, c] = [Math.sin(a), 1 - Math.cos(a)];
			this.knots.push({
				x: lerp(x0, x, upFirst ? c : s),
				y: lerp(y0, y, upFirst ? s : c),
				soft: i < n
			});
		}
		return this;
	}
	cove(x, y) {
		return this.quarter(x, y, true);
	}
	ovolo(x, y) {
		return this.quarter(x, y, false);
	}
	/** A double curve to a point: hollow first and swelling after (a cyma recta), or the other way (a cyma reversa). */
	ogee(x, y, hollowFirst = true) {
		const { x: x0, y: y0 } = this.last;
		const [mx, my] = [(x0 + x) / 2, (y0 + y) / 2];
		this.quarter(mx, my, hollowFirst, Math.max(3, this.fine - 1));
		this.last.soft = true;
		return this.quarter(x, y, !hollowFirst, Math.max(3, this.fine - 1));
	}
	/** The round of a roll or a torus from here to a point, its belly to the right, standing out `out` (half of a circle where that is half the way). */
	roll(x, y, out, n = this.fine * 2 - 2) {
		const { x: x0, y: y0 } = this.last;
		const [dx, dy] = [x - x0, y - y0];
		const l = Math.hypot(dx, dy);
		const [nx, ny] = [dy / l, -dx / l];
		const b = out ?? l / 2;
		for (let i = 1; i <= n; i++) {
			const a = Math.PI * (i / n);
			const t = (1 - Math.cos(a)) / 2;
			const o = Math.sin(a) * b;
			this.knots.push({
				x: x0 + dx * t + nx * o,
				y: y0 + dy * t + ny * o,
				soft: i < n
			});
		}
		return this;
	}
	/** The hollow between two members, deeper than it is open (a scotia, a casement). */
	scotia(x, y, deep) {
		return this.roll(x, y, -deep);
	}
	done(closed = false) {
		return {
			knots: this.knots,
			closed
		};
	}
};
const pen = (x, y, fine) => new Pen(x, y, fine);
/** A profile at another size, or stretched. */
const scaled = (p, kx, ky = kx) => ({
	closed: p.closed,
	knots: p.knots.map((k) => ({
		x: k.x * kx,
		y: k.y * ky,
		soft: k.soft
	}))
});
const highOf = (p) => Math.max(...p.knots.map((k) => k.y)) - Math.min(...p.knots.map((k) => k.y));
const deepOf = (p) => Math.max(...p.knots.map((k) => k.x));
/**
* The mouldings, each with its own true size: how high it is (metres), and its form at that size. All of them leave the wall and come back to it at x = 0; what stands on
* the floor begins there.
*/
const MOULDINGS = {
	/** The base of a wall, its head sloped to throw the damp off: a mason's plinth. */
	plinth: () => pen(0, 0).to(.14, 0).to(.14, .62).to(0, .8),
	/** ...of two stages with a roll between them. */
	plinthDouble: () => pen(0, 0).to(.26, 0).to(.26, .5).to(.17, .62).to(.15, .62).to(.15, .98).roll(.13, 1.08, .05).to(.09, 1.1).cove(0, 1.24),
	/** The foot of a tower: leaning back from the ground. */
	batter: () => pen(0, 0).to(.55, 0).to(.12, 1.75).roll(.12, 1.91, .09).to(0, 1.98),
	/** An Attic base's mouldings, for a wall. */
	base: () => pen(0, 0).to(.13, 0).to(.13, .12).roll(.11, .24, .06).to(.085, .24).to(.085, .262).scotia(.055, .34, .03).to(.055, .362).roll(.045, .43, .035).to(0, .43),
	/** A band about a tower, its upper side sloped, its underside cut in to drop the rain. */
	string: () => pen(0, 0).cove(.07, .07).to(.1, .07).to(.1, .12).to(0, .2),
	/** ...of a church: a roll and a fillet over a hollow. */
	stringGothic: () => pen(0, 0).cove(.06, .055).roll(.105, .115, .045).to(.105, .13).to(0, .225),
	/** ...of a Norman house: square above, chamfered beneath. */
	stringNorman: () => pen(0, 0).to(.09, .09).to(.09, .17).to(0, .17),
	/** Over an arch, to keep the rain from it. (y outward from the arch, x out of the wall.) */
	hood: () => pen(0, 0).cove(.07, .06).roll(.12, .1, .028).to(.12, .115).to(0, .17),
	hoodNorman: () => pen(0, 0).to(.08, .08).to(.08, .15).to(0, .15),
	/** Under a roof or a vault: a hollow and its fillets. */
	cornice: () => pen(0, 0).to(.025, 0).to(.025, .04).cove(.16, .18).to(.18, .18).to(.18, .25).to(0, .25),
	/** ...a room's, of plaster, in the taste of 1730. */
	corniceRich: () => pen(0, 0, 6).roll(0, .03, .018).to(.012, .03).to(.012, .075).ogee(.05, .125, false).to(.06, .125).to(.06, .15).to(.1, .15).to(.1, .205).ovolo(.125, .235).to(.25, .235).to(.25, .3).to(.262, .3).ogee(.335, .375).to(.345, .375).to(.345, .4).to(0, .4),
	/** ...a great stone one, for what giants or princes built. */
	corniceGreat: () => pen(0, 0, 6).to(.05, 0).to(.05, .08).ogee(.17, .26, false).to(.2, .26).to(.2, .42).ovolo(.3, .52).to(.62, .52).to(.62, .74).to(.65, .74).ogee(.86, .98).to(.88, .98).to(.88, 1.06).to(0, 1.12),
	skirting: () => pen(0, 0).to(.022, 0).to(.022, .16).ogee(.004, .205).to(0, .205),
	skirtingPlain: () => pen(0, 0).to(.025, 0).to(.025, .15).to(.016, .162).to(0, .162),
	/** A chair rail, at 0.85 m or so. */
	dado: () => pen(0, 0).ogee(.022, .03, false).to(.034, .03).roll(.034, .058, .012).to(.02, .06).cove(.006, .085).to(0, .085),
	picture: () => pen(0, 0).ovolo(.014, .014).to(.014, .03).cove(.026, .042).roll(.012, .062, .008).to(0, .062),
	/** Where a pier's or a pilaster's shaft ends and an arch springs. */
	impost: () => pen(0, 0).roll(0, .045, .024).to(.012, .05).cove(.11, .17).to(.13, .17).to(.13, .27).to(0, .27),
	imposta: () => pen(0, 0).to(.1, .1).to(.1, .22).to(0, .22),
	/** The stone along the top of a low wall, a little over it on both sides, is `COPING` below. */
	astragal: () => pen(0, 0).roll(0, .05, .03),
	chamfer: () => pen(.06, 0).to(0, .06)
};
const cut = /* @__PURE__ */ new Map();
/** A moulding by its name, `high` metres high where that is not its own size (`out`: how far it stands out, else in proportion). */
function moulding(name, high, out) {
	const key = `${name}:${high ?? ""}:${out ?? ""}`;
	let p = cut.get(key);
	if (!p) {
		p = MOULDINGS[name]().done();
		if (high !== void 0 || out !== void 0) {
			const ky = high === void 0 ? 1 : high / highOf(p);
			p = scaled(p, out === void 0 ? ky : out / deepOf(p), ky);
		}
		cut.set(key, p);
	}
	return p;
}
/** A stair's handrail as it was turned about 1740: rounded above for the palm, a bead and a hollow each side, flat below. Its top is at y = 0. */
function handrail(k = 1) {
	const side = pen(.024, -.062, 4).to(.024, -.052).cove(.018, -.044).to(.03, -.04).roll(.031, -.018, .006).ovolo(0, 0).knots;
	const right = side.map((p, i) => ({
		...p,
		soft: p.soft || i === side.length - 1
	}));
	const left = side.slice(0, -1).reverse().map((p) => ({
		x: -p.x,
		y: p.y,
		soft: p.soft
	}));
	return scaled({
		closed: true,
		knots: [...right, ...left]
	}, k);
}
/** The stone over a parapet or a low wall `w` broad: sloped to both sides, dripping past its faces. */
function coping(w, high = .22, over = .06) {
	const a = w / 2 + over;
	return pen(w / 2 - .01, 0).to(w / 2 - .01, 0).to(a - .03, 0).to(a, .03).to(a, high * .42).to(0, high).to(-a, high * .42).to(-a, .03).to(-a + .03, 0).done(true);
}
/** ...with a roll along its top, as over a battlement. */
function copingRoll(w, high = .26, over = .07) {
	const a = w / 2 + over;
	const half = pen(a - .05, 0).to(a, .05).to(a, .1).to(.055, high - .06).knots;
	const top = pen(.055, high - .06).roll(-.055, high - .06, .06).knots.slice(1);
	return {
		closed: true,
		knots: [
			...half,
			...top,
			...half.slice(0, -1).reverse().map((k) => ({
				...k,
				x: -k.x
			}))
		]
	};
}
// curves.ts
let s = "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"1400\" height=\"900\" style=\"background:#fff\">";
[
	"flat",
	"round",
	"segment",
	"pointed",
	"lancet",
	"equilateral",
	"fourcentred",
	"ogee",
	"trapezoid",
	"corbelled",
	"broken",
	"horseshoe"
].forEach((k, i) => {
	const ox = 60 + i % 12 * 113, oy = 230;
	for (const off of [
		0,
		.2,
		.4
	]) s += `<polyline fill="none" stroke="${off ? "#c44" : "#000"}" points="${headLine({
		kind: k,
		wide: 1.6,
		high: 3.2
	}, off).map(([x, y]) => `${ox + x * 40},${oy - y * 40}`).join(" ")}"/>`;
	s += `<text x="${ox - 30}" y="250" font-size="11">${k}</text>`;
});
const ms = [...Object.keys(MOULDINGS)].map((n) => [n, moulding(n)]);
ms.push(["handrail", handrail()], ["coping", coping(.4)], ["copingRoll", copingRoll(.4)]);
ms.forEach(([n, p], i) => {
	const f = 120 / (Math.max(...p.knots.map((k) => Math.max(k.x, k.y))) - Math.min(...p.knots.map((k) => Math.min(k.x, k.y))));
	const ox = 30 + i % 9 * 152 + (p.closed ? 50 : 0), oy = 430 + Math.floor(i / 9) * 170;
	s += `<polyline fill="#ddd" stroke="#000" points="${p.knots.map((k) => `${ox + k.x * f},${oy - k.y * f}`).join(" ")}"/><text x="${ox}" y="${oy + 14}" font-size="11">${n}</text>`;
});
writeFileSync(process.argv[2], s + "</svg>");
export {};
