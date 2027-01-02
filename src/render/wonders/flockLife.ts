/**
 * How the watchers over the university go up (2027-01-01; data/wondersTown.ts FLOCK): a cloud of some hundreds of birds, each of which minds no more than the seven nearest to it, whether those
 * are near or far (as starlings were found to), keeps its room among them, goes their way and closes on them. So nobody leads the cloud and nothing says what shape it has: it folds, and
 * thins and thickens, because its birds are never done turning. What the whole of it does is asked of each by a faint pull toward one point that goes up from the roof, out to the moon,
 * to and fro before it, and away. Now and then one takes fright, and its fright runs through the others faster than they fly: that is the dark band that goes over such a cloud.
 * Pure: no Three.js.
 */

import type { V3 } from '../../core/geom';
import { createRng, type Rng } from '../../core/rng';
import { FLOCK } from '../../data/wondersTown';

const F = FLOCK;
const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
const smooth = (a: number, b: number, x: number): number => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const between = (r: number, [lo, hi]: readonly [number, number]): number => lo + (hi - lo) * r;

export interface Flock {
  n: number;
  /** Seconds since they went up. */
  t: number;
  at: Float32Array; // where each is (x, y, z)
  go: Float32Array; // how it goes (m/s)
  bank: Float32Array; // how far it leans into its turn, radians: below nought to its left
  beat: Float32Array; // where its wings are in their beat, radians
  flap: Float32Array; // how hard they beat: 1 whole, 0 held out
  starts: Float32Array; // when it leaves its perch
  seed: Float32Array;
  fright: Float32Array; // 1 as it takes fright, running down
  calm: Float32Array; // seconds before it can again
  near: Int16Array; // the seven nearest to each
  asks: number; // which of them asks next who is near it
  scare: number; // seconds to the next fright, and which way that one throws them
  shy: V3;
  home: V3; // the middle of the library's roof
  roof: number; // the height of the land there
  side: 1 | -1; // which way round they swing first
  rng: Rng;
  /** When they turn from the moon and make off, and which way. */
  leaves: number;
  away: { x: number; z: number } | null;
  middle: V3; // the middle of the cloud
}

/** What they go by: where he who watches stands, and which way the moon is from there. */
export interface Sky {
  eye: V3;
  moon: V3;
}

/** The birds at their perches about `home`, the middle of a roof, over land at `land`. */
export function newFlock(home: V3, land: number, seed: number, n: number = F.of): Flock {
  const rng = createRng(seed);
  rng();
  const f: Flock = {
    n, t: 0, at: new Float32Array(n * 3), go: new Float32Array(n * 3), bank: new Float32Array(n), beat: new Float32Array(n), flap: new Float32Array(n).fill(1), starts: new Float32Array(n),
    seed: new Float32Array(n), fright: new Float32Array(n), calm: new Float32Array(n), near: new Int16Array(n * F.hears).fill(-1), asks: 0, scare: 5, shy: { x: 0, y: 1, z: 0 },
    home, roof: land, side: rng() < 0.5 ? 1 : -1, rng, leaves: Infinity, away: null, middle: { ...home },
  };
  for (let i = 0; i < n; i++) {
    const a = rng() * Math.PI * 2;
    const r = between(Math.sqrt(rng()), F.perch);
    f.at.set([home.x + Math.sin(a) * r, home.y + 0.6 + 1.5 * rng(), home.z + Math.cos(a) * r], i * 3);
    f.seed[i] = rng();
    f.beat[i] = rng() * 6.28;
    const last = rng() < 0.07;
    f.starts[i] = last ? F.burst[1] + (F.late - F.burst[1]) * rng() : between(rng() * rng(), F.burst) + 0.02 * r; // (the fright goes out from the middle)
  }
  return f;
}

/** Where before the moon they swing: on the way to it from where he stands. */
function before(f: Flock, sky: Sky): V3 {
  const off = Math.hypot(f.home.x - sky.eye.x, f.home.z - sky.eye.z);
  const flat = clamp(off * 0.95, ...F.before) / Math.max(0.2, Math.hypot(sky.moon.x, sky.moon.z));
  return { x: sky.eye.x + sky.moon.x * flat, y: Math.max(f.roof + F.over + 5, sky.eye.y + sky.moon.y * flat), z: sky.eye.z + sky.moon.z * flat };
}

/** Where the cloud is bound at its moment `t`: over the roof, out before the moon, to and fro there, and off. */
export function boundFor(f: Flock, sky: Sky, out: V3): V3 {
  const m = before(f, sky);
  const from = { x: f.home.x, y: Math.max(f.home.y + F.high, m.y * 0.9 + f.home.y * 0.1), z: f.home.z };
  const way = Math.hypot(m.x - from.x, m.z - from.z);
  const reaches = 4 + way / F.cruise;
  if (f.leaves === Infinity && f.t > reaches) f.leaves = reaches + F.dances;
  const [rx, rz] = [Math.cos(Math.atan2(sky.moon.x, sky.moon.z)), -Math.sin(Math.atan2(sky.moon.x, sky.moon.z))]; // to the side, as he sees it
  const go = smooth(1.5, reaches, f.t);
  const s = Math.max(0, f.t - reaches * 0.7) * 0.62;
  const swing = smooth(reaches * 0.6, reaches, f.t);
  const [aside, up, deep] = [Math.sin(s) * F.sweep * f.side, Math.sin(s * 2 + 0.6) * 5, Math.cos(s * 1.3) * 9];
  out.x = from.x + (m.x - from.x) * go + (rx * aside - sky.moon.x * deep) * swing;
  out.y = from.y * smooth(-0.5, 2.5, f.t) + f.home.y * (1 - smooth(-0.5, 2.5, f.t)) + (m.y - from.y) * go + up * swing;
  out.z = from.z + (m.z - from.z) * go + (rz * aside - sky.moon.z * deep) * swing;
  return out;
}

/** The seven nearest to bird `i`. */
function ask(f: Flock, i: number, best: Float32Array): void {
  const { at, near, starts, n } = f;
  const k = F.hears;
  const mine = i * k;
  for (let s = 0; s < k; s++) best[s] = Infinity;
  const x = at[i * 3]!;
  const y = at[i * 3 + 1]!;
  const z = at[i * 3 + 2]!;
  for (let j = 0; j < n; j++) {
    const dx = at[j * 3]! - x;
    const dy = at[j * 3 + 1]! - y;
    const dz = at[j * 3 + 2]! - z;
    const d = dx * dx + dy * dy + dz * dz;
    if (d >= best[k - 1]! || j === i || starts[j]! > f.t) continue;
    let s = k - 1;
    while (s > 0 && best[s - 1]! > d) {
      best[s] = best[s - 1]!;
      near[mine + s] = near[mine + s - 1]!;
      s--;
    }
    best[s] = d;
    near[mine + s] = j;
  }
}

const best = new Float32Array(F.hears);
const bound: V3 = { x: 0, y: 0, z: 0 };

/** One moment of the cloud's life. It is over once this says false. */
export function fly(f: Flock, dt: number, sky: Sky): boolean {
  for (let left = Math.min(dt, 0.2); left > 1e-5; left -= 1 / 30) step(f, Math.min(left, 1 / 30), sky);
  let x = 0;
  let y = 0;
  let z = 0;
  let up = 0;
  let far = 0;
  for (let i = 0; i < f.n * 3; i += 3) {
    if (f.starts[i / 3]! > f.t) continue;
    x += f.at[i]!;
    y += f.at[i + 1]!;
    z += f.at[i + 2]!;
    up++;
    if (Math.hypot(f.at[i]! - sky.eye.x, f.at[i + 2]! - sky.eye.z) > F.gone) far++;
  }
  if (up) {
    f.middle.x = x / up;
    f.middle.y = y / up;
    f.middle.z = z / up;
  }
  return far < f.n * 0.97 && f.t < 90;
}

/** They make off now, whatever they were at (a fight has begun under them). */
export function makeOff(f: Flock): void {
  f.leaves = Math.min(f.leaves, Math.max(f.t, 2.5));
}

/** (A few hundred birds are asked this sixty times a second while they are up: plain numbers, and nothing made and thrown away.) */
function step(f: Flock, dt: number, sky: Sky): void {
  f.t += dt;
  const { n, at, go, near, starts, seed, fright, calm, bank, flap, beat } = f;
  const k = F.hears;
  boundFor(f, sky, bound);
  const off = f.t > f.leaves ? smooth(0, 2.5, f.t - f.leaves) : 0;
  if (off > 0 && !f.away) { // straight on past the moon, and a little to the side they are swinging to
    const a = Math.atan2(sky.moon.x, sky.moon.z) + 0.34 * f.side;
    f.away = { x: Math.sin(a), z: Math.cos(a) };
  }
  for (let q = Math.ceil(n / 8); q > 0; q--) ask(f, (f.asks = (f.asks + 1) % n), best);
  if ((f.scare -= dt) <= 0) { // one of them takes fright
    f.scare = 2.2 + 3.4 * f.rng();
    const who = Math.floor(f.rng() * n);
    const a = f.rng() * 6.28;
    f.shy = { x: Math.sin(a), y: 0.5 * (f.rng() - 0.6), z: Math.cos(a) };
    if (starts[who]! < f.t) fright[who] = 1;
  }
  const slow = f.t * 0.21;
  for (let i = 0; i < n; i++) {
    const since = f.t - starts[i]!;
    if (since < 0) continue;
    const q = i * 3;
    const own = seed[i]!;
    const x = at[q]!;
    const y = at[q + 1]!;
    const z = at[q + 2]!;
    let vx = go[q]!;
    let vy = go[q + 1]!;
    let vz = go[q + 2]!;
    if (since < dt) { // it leaps up, and outward
      vx = Math.sin(own * 40) * 3.5;
      vy = F.leap * (0.7 + 0.5 * own);
      vz = Math.cos(own * 40) * 3.5;
    }
    const settled = smooth(0.6, 2.4, since); // (it is out of the trees, and sees the others)
    // its neighbours: where they are, how they go, and which are too near
    let cx = 0;
    let cy = 0;
    let cz = 0;
    let hx = 0;
    let hy = 0;
    let hz = 0;
    let sx = 0;
    let sy = 0;
    let sz = 0;
    let m = 0;
    let scared = 0;
    for (let s = 0; s < k; s++) {
      const j = near[i * k + s]!;
      if (j < 0 || starts[j]! > f.t) continue;
      const w = j * 3;
      const dx = at[w]! - x;
      const dy = at[w + 1]! - y;
      const dz = at[w + 2]! - z;
      const d = Math.sqrt(dx * dx + dy * dy + dz * dz) + 1e-4;
      cx += dx;
      cy += dy;
      cz += dz;
      hx += go[w]!;
      hy += go[w + 1]!;
      hz += go[w + 2]!;
      m++;
      if (d < F.room * 1.5) {
        const p = (1 - d / (F.room * 1.5)) / d;
        sx -= dx * p;
        sy -= dy * p;
        sz -= dz * p;
      }
      if (fright[j]! > 0.25 && fright[j]! < 0.82) scared++;
    }
    const v = Math.sqrt(vx * vx + vy * vy + vz * vz) + 1e-4;
    const wants = F.cruise + (F.race - F.cruise) * off + 1.6 * (own - 0.5) + 3 * fright[i]!;
    const haste = ((wants - v) * 1.1) / v;
    let ax = vx * haste;
    let ay = vy * haste;
    let az = vz * haste;
    if (m) {
      const minds = settled * (1 - 0.35 * off);
      const edge = Math.min(1, Math.sqrt(cx * cx + cy * cy + cz * cz) / m / (F.room * 1.3)); // (one at the rim has all of them to one side of it, and turns in the harder)
      const c = ((1.1 + 2.6 * edge) * minds) / m;
      const h = (2.3 * minds) / m;
      const r = 13 * settled;
      ax += cx * c + (hx - vx * m) * h + sx * r;
      ay += cy * c + (hy - vy * m) * h + sy * r;
      az += cz * c + (hz - vz * m) * h + sz * r;
    }
    if (off < 1) { // toward where they are bound, the harder the farther it has strayed
      const dx = bound.x - x;
      const dz = bound.z - z;
      const flat = Math.sqrt(dx * dx + dz * dz) + 1e-3;
      const pull = ((1 - off) * settled * 7 * clamp((flat - F.wide) / F.wide, 0, 1.6)) / flat;
      ax += dx * pull;
      az += dz * pull;
      ay += (1 - off) * clamp((bound.y - y) * 0.75, -7, 9) * (0.35 + 0.65 * settled);
    }
    if (f.away) {
      ax += (f.away.x * F.race - vx) * 1.5 * off;
      az += (f.away.z * F.race - vz) * 1.5 * off;
      ay += (F.climbs - vy) * 1.1 * off;
    }
    // the air itself: one part of the cloud is carried up and over while another goes under, which is how it folds
    const u = Math.sin(x * 0.11 + slow * 7 + Math.sin(z * 0.075 - slow * 4));
    const w = Math.sin(z * 0.1 - slow * 6 + Math.sin(x * 0.085 + slow * 5));
    const stirs = F.stirs * settled * (1 - 0.6 * off);
    ax += stirs * w * 0.8;
    az -= stirs * u * 0.8;
    ay += stirs * u * w * 1.1;
    // its fright: it throws itself over, the same way the one before it did
    calm[i] = Math.max(0, calm[i]! - dt);
    if (fright[i]! > 0) {
      const e = Math.sin(Math.min(1, (1 - fright[i]!) * 1.4) * Math.PI) * 26;
      ax += f.shy.x * e;
      ay += f.shy.y * e;
      az += f.shy.z * e;
      fright[i] = fright[i]! - dt * 2.1;
      if (fright[i]! <= 0) {
        fright[i] = 0;
        calm[i] = 1.9;
      }
    } else if (scared > 1 && calm[i]! <= 0) fright[i] = 1;
    const low = f.roof + F.over * settled - y;
    if (low > 0) ay += low * 5;
    // no bird turns harder than it can; what it has to spare it climbs or stoops with
    const along = (ax * vx + ay * vy + az * vz) / (v * v);
    let tx = ax - vx * along;
    let ty = ay - vy * along;
    let tz = az - vz * along;
    const hard = Math.sqrt(tx * tx + ty * ty + tz * tz);
    const most = F.turns * (1 + 0.7 * fright[i]!);
    if (hard > most) {
      tx *= most / hard;
      ty *= most / hard;
      tz *= most / hard;
    }
    const on = clamp(along * v, -9, 11) / v;
    vx += (tx + vx * on) * dt;
    vy += (ty + vy * on) * dt;
    vz += (tz + vz * on) * dt;
    const flat = Math.sqrt(vx * vx + vz * vz) + 1e-3;
    if (settled > 0.9 && Math.abs(vy) > 0.75 * flat) vy = 0.75 * flat * Math.sign(vy);
    const now = Math.sqrt(vx * vx + vy * vy + vz * vz) + 1e-3;
    if (now < F.stalls * settled) { // (none hangs in the air)
      const more = (F.stalls * settled) / now;
      vx *= more;
      vy *= more;
      vz *= more;
    }
    go[q] = vx;
    go[q + 1] = vy;
    go[q + 2] = vz;
    at[q] = x + vx * dt;
    at[q + 1] = y + vy * dt;
    at[q + 2] = z + vz * dt;
    // it leans into its turn, and beats its wings as it must: hard as it goes up and in a fright, and between that by fits, held out in between
    const turning = (tx * vz - tz * vx) / flat;
    bank[i] = bank[i]! + (Math.atan(turning / 8) - bank[i]!) * (1 - Math.exp(-dt * 9));
    const held = 0.5 + 0.5 * Math.sin(f.t * (2.1 + own) + own * 50);
    const beats = Math.max(1 - smooth(1.5, 4, since), smooth(0.5, 4, vy), fright[i]!, 0.9 * off, smooth(0.35, 0.6, held));
    flap[i] = flap[i]! + (beats - flap[i]!) * (1 - Math.exp(-dt * 8));
    beat[i] = (beat[i]! + dt * (30 + 16 * beats + 7 * own)) % 628.318;
  }
}
