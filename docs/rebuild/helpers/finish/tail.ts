/** A thing that stands by itself. */
function stood(p: Prop, id: string, fit: Fit, rng: Rng, ground: Ground | null, foot: number): Worn[] {
  const m = PROP_MODELS[id]!;
  const { s, quarter } = sizes(fit, p, m);
  const vary = fit.vary ?? 0;
  const one = (k: number): number => k * (1 + (rng() - 0.5) * 2 * vary);
  const size = new THREE.Vector3(one(s[0]), one(s[1]), one(s[2]));
  const mirrored = !m.steady && rng() < 0.5;
  const turn = TURN[fit.turn](rng) + (quarter ? Math.PI / 2 : 0);
  const q = new THREE.Quaternion().setFromAxisAngle(UP, p.yaw + turn);
  const high = m.size[1] * size.y;
  let y = foot - (fit.sink ?? 0) * high;
  if (fit.lean) {
    const a = rng() * Math.PI * 2;
    q.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), ((fit.lean * Math.PI) / 180) * (rng() * 2 - 1)));
  }
  const slope = fit.slope;
  if (ground && slope && slope !== 'bays') {
    const [rx, rz] = [(m.size[0] * size.x) / 2, (m.size[2] * size.z) / 2];
    const ax = new THREE.Vector3(1, 0, 0).applyAxisAngle(UP, p.yaw + turn);
    const az = new THREE.Vector3(0, 0, 1).applyAxisAngle(UP, p.yaw + turn);
    const gx = (ground(p.x + ax.x * rx, p.z + ax.z * rx) - ground(p.x - ax.x * rx, p.z - ax.z * rx)) / (2 * rx);
    const gz = (ground(p.x + az.x * rz, p.z + az.z * rz) - ground(p.x - az.x * rz, p.z - az.z * rz)) / (2 * rz);
    const up = new THREE.Vector3(0, 1, 0).addScaledVector(ax, -gx * slope.tilt).addScaledVector(az, -gz * slope.tilt).normalize();
    q.premultiply(new THREE.Quaternion().setFromUnitVectors(UP, up));
    const mid = (ground(p.x + ax.x * rx, p.z + ax.z * rx) + ground(p.x - ax.x * rx, p.z - ax.z * rx) + ground(p.x + az.x * rz, p.z + az.z * rz) + ground(p.x - az.x * rz, p.z - az.z * rz)) / 4;
    y += Math.min(0, mid - ground(p.x, p.z)); // (on a knoll it goes down to where its rim lies)
    y -= (1 - slope.tilt) * Math.hypot(gx * rx, gz * rz); // (and where it stands straighter than the land, its lower side is in it still)
  }
  const tone = toneOf(id) * (1 + (rng() - 0.5) * 0.12);
  const broad = (fit.broad ?? 0) * p.w;
  const slim = broad > 0 ? Math.max(m.size[0] * size.x, m.size[2] * size.z) / broad : 1;
  if (mirrored) size.x = -size.x;
  const base = new THREE.Matrix4().compose(new THREE.Vector3(p.x, y, p.z), q, size);
  if (!fit.crowd || slim >= fit.crowd) return [{ id, at: base, tone }];
  // several of them out of one foot, each leaning its own way, the tallest in the middle
  const n = slim < fit.crowd * 0.6 ? 4 : 3;
  const from = rng() * Math.PI * 2;
  const reach = broad / 2 - (Math.max(m.size[0] * Math.abs(size.x), m.size[2] * size.z) / 2) * 0.8;
  const out: Worn[] = [{ id, at: base, tone }];
  for (let i = 0; i < n; i++) {
    const a = from + (i / n) * Math.PI * 2 + (rng() - 0.5) * 0.7;
    const k = 0.45 + 0.4 * rng();
    const far = reach * (0.75 + 0.3 * rng());
    const [x, z] = [p.x + Math.sin(a) * far, p.z + Math.cos(a) * far];
    const turned = new THREE.Quaternion().setFromAxisAngle(UP, rng() * Math.PI * 2);
    turned.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(Math.cos(a), 0, -Math.sin(a)), (0.1 + 0.2 * rng())));
    const own = new THREE.Vector3(Math.abs(size.x) * k * 1.1 * (!m.steady && rng() < 0.5 ? -1 : 1), size.y * k, size.z * k * 1.1);
    const at = ground ? Math.min(foot, ground(x, z) - propDrop(p)) : foot;
    out.push({ id, at: new THREE.Matrix4().compose(new THREE.Vector3(x, at - (fit.sink ?? 0) * high * k - 0.04, z), turned, own), tone: tone * (1 + (rng() - 0.5) * 0.08) });
  }
  return out;
}

/** The share of its length by which a bay stands in the next. */
const BAY_LAP = 0.07;

/** What runs along a line, bay by bay: as many as fill it, each with its two ends on the land, one model beside another where there are several. */
function bays(p: Prop, may: readonly string[], fit: Fit, rng: Rng, ground: Ground | null, foot: number): Worn[] {
  const long = (fit.broad ?? 2) * p.w;
  const high = (fit.high ?? 1) * p.h;
  const [s, c] = [Math.sin(p.yaw), Math.cos(p.yaw)];
  const first = PROP_MODELS[may[0]!]!;
  const size = (m: PropModel): number => clamp(high / m.size[1], 0.6, 1.5);
  const n = Math.max(1, Math.round(long / (first.size[0] * size(first))));
  const bay = long / n;
  const drop = propDrop(p);
  const level = (x: number): number => (ground ? Math.min(ground(p.x + x * c, p.z - x * s), p.y + 6) - drop : foot);
  const out: Worn[] = [];
  let last = -1;
  for (let i = 0; i < n; i++) {
    let which = Math.floor(rng() * may.length);
    if (may.length > 1 && which === last) which = (which + 1) % may.length;
    last = which;
    const m = PROP_MODELS[may[which]!]!;
    const [x0, x1] = [-long / 2 + i * bay, -long / 2 + (i + 1) * bay];
    const [y0, y1] = [level(x0), level(x1)];
    const mid = (x0 + x1) / 2;
    const sag = Math.min(0, level(mid) - (y0 + y1) / 2); // (over a dip it goes down into it)
    const tall = size(m) * (1 + (rng() - 0.5) * 2 * (fit.vary ?? 0));
    const lap = 1 + BAY_LAP; // (their ends are not square: a dry wall leans in)
    const sx = ((bay * lap) / m.size[0]) * (rng() < 0.5 && !m.steady ? -1 : 1);
    const sz = clamp(Math.abs(sx), tall / fit.stretch, tall * fit.stretch) * (i % 2 ? 0.965 : 1); // (no two that overlap have a face in one plane)
    const about = TURN[fit.turn](rng);
    const rise = (y1 - y0) / bay;
    // the model's own axes, sheared up the slope, then turned as the prop is
    const at = new THREE.Matrix4().makeRotationY(p.yaw).setPosition(p.x + mid * c, 0, p.z - mid * s);
    at.multiply(new THREE.Matrix4().set(1, 0, 0, 0, rise, 1, 0, (y0 + y1) / 2 + sag - (fit.sink ?? 0) * high, 0, 0, 1, 0, 0, 0, 0, 1));
    at.multiply(new THREE.Matrix4().makeRotationY(about)).multiply(new THREE.Matrix4().makeScale(sx, tall, sz));
    out.push({ id: may[which]!, at, tone: toneOf(may[which]!) * (1 + (rng() - 0.5) * 0.12) });
  }
  return out;
}
