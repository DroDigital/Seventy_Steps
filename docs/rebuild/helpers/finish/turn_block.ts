const TURN: Readonly<Record<Fit['turn'], (r: Rng) => number>> = {
  none: () => 0,
  half: (r) => (r() < 0.5 ? 0 : Math.PI),
  quarter: (r) => (Math.floor(r() * 4) * Math.PI) / 2,
  free: (r) => r() * Math.PI * 2,
};

const UP = new THREE.Vector3(0, 1, 0);
const clamp = (x: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, x));

/** How much larger than the model each way a prop's box is, its size taken as its fit says. `quarter`: the model is turned a quarter to lie along it. */
function sizes(fit: Fit, p: Prop, m: PropModel): { s: [number, number, number]; quarter: boolean } {
  let [mw, mh, md] = m.size;
  const box = [(fit.broad ?? 0) * p.w, (fit.high ?? 0) * p.h, (fit.deep ?? 0) * (p.d || p.w)];
  const quarter = fit.turn !== 'none' && box[0]! > 0 && box[2]! > 0 && !m.steady && (box[0]! > box[2]! * 1.15) !== (mw > md) && Math.abs(mw / md - 1) > 0.15;
  if (quarter) [mw, md] = [md, mw];
  const r = [box[0]! / mw, box[1]! / mh, (box[2]! || (fit.by === 'broad' ? box[0]! : 0)) / md];
  const told = r.filter((x) => x > 0);
  const all = Math.exp(told.reduce((sum, x) => sum + Math.log(x), 0) / Math.max(1, told.length));
  const s = told.length === 0 ? 1 : fit.by === 'high' && r[1]! > 0 ? r[1]! : fit.by === 'broad' && r[0]! > 0 ? (fit.turn === 'free' ? (box[0]! * 2) / (mw + md) : r[0]!) : all;
  const held = (x: number): number => (x > 0 ? clamp(x, s / fit.stretch, s * fit.stretch) : s);
  const free = fit.turn === 'free' && !fit.deep; // (a round box: broad and deep alike)
  const out: [number, number, number] = free ? [s, held(r[1]!), s] : [held(r[0]!), held(r[1]!), held(r[2]!)];
  return { s: quarter ? [out[2], out[1], out[0]] : out, quarter };
}

