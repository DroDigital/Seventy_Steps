/**
 * What is laid about a monument once its blueprint stands (world/monumentPlan.ts; 2026-12-25): the moon on its front and over its heart,
 * a pair of lights on the way in, what the years have banked against its walls and grown up them, stones fallen at their feet, the litter
 * of whatever goes on there (data/monuments.ts `kind`), and its mist. Each realm has its own of all of these. Nothing here has a collider
 * but the lights' posts, and nothing is set where a guard stands, on a stair or a mound, or in a doorway. Deterministic. Pure: no Three.js.
 */

import type { Glow } from '../data/arenaSets';
import type { MonumentDef } from '../data/monuments';
import type { Vec3 } from '../data/tuning';
import type { Prop } from './props';
import type { SceneKit, SceneOpt } from './sceneKit';

/** A piece and how it is set. */
type Set = readonly [id: string, o?: SceneOpt];

interface RealmDress {
  lights: Set; // a post's, either side of the way in
  up?: Set; // what has grown up its walls
  bank?: Set; // what the wind has banked at their feet
  fallen: readonly Set[]; // what has come down
  mist: Vec3;
}

const STONES: readonly Set[] = [['nt_stone_flat', { s: 0.5 }], ['st_rock_1', { s: 0.55 }], ['tp_rubble_2', { s: 0.9 }], ['st_rock_3', { s: 0.5 }], ['rn_bricks', { s: 0.7 }]];
const RUBBLE: readonly Set[] = [['tp_rubble_1', { s: 0.9 }], ['pd_debris', { s: 0.8 }], ['tp_rubble_2', {}], ['st_rock_5', { s: 0.4 }]];
const POST: Set = ['swp_lantern', { lit: 'lamp', flame: 0.95 }];
const IVY: Set = ['sc_ivy'];
const fire = (hue: 'cold' | 'sickly' | 'violet'): Set => ['px_brazier', { lit: 'fire', hue, round: true, s: 1.05 }];

const REALMS: Readonly<Record<string, RealmDress>> = {
  hub: { lights: POST, up: IVY, fallen: STONES, mist: [0.44, 0.5, 0.62] },
  arkham: { lights: POST, up: IVY, fallen: STONES, mist: [0.44, 0.48, 0.58] },
  dunwich: { lights: POST, up: IVY, fallen: STONES, mist: [0.46, 0.5, 0.5] },
  innsmouth: { lights: POST, up: ['sc_weed'], fallen: STONES, mist: [0.42, 0.52, 0.52] },
  providence: { lights: POST, up: IVY, fallen: STONES, mist: [0.46, 0.48, 0.56] },
  vermont: { lights: POST, up: IVY, fallen: STONES, mist: [0.44, 0.52, 0.54] },
  mountains: { lights: fire('cold'), bank: ['sc_bank', { v: 0 }], fallen: RUBBLE, mist: [0.66, 0.72, 0.82] },
  pnakotus: { lights: fire('cold'), bank: ['sc_bank', { v: 1 }], fallen: RUBBLE, mist: [0.56, 0.5, 0.42] },
  kn_yan: { lights: ['wa_cur_brazier', { s: 1.05 }], bank: ['sc_bank', { v: 1 }], fallen: RUBBLE, mist: [0.42, 0.44, 0.6] },
  dreamlands: { lights: ['sc_dream_lamp', { glow: 'purple' }], up: IVY, fallen: STONES, mist: [0.5, 0.46, 0.66] },
  rlyeh: { lights: fire('sickly'), up: ['sc_weed'], fallen: RUBBLE, mist: [0.36, 0.52, 0.48] },
  yuggoth: { lights: fire('violet'), bank: ['sc_bank', { v: 2 }], fallen: RUBBLE, mist: [0.44, 0.4, 0.58] },
  beyond: { lights: ['sc_dream_lamp', { glow: 'purple' }], bank: ['sc_bank', { v: 2 }], fallen: RUBBLE, mist: [0.48, 0.42, 0.6] },
  cloud_summit: { lights: ['sc_dream_lamp', { glow: 'purple' }], bank: ['sc_bank', { v: 0 }], fallen: RUBBLE, mist: [0.7, 0.72, 0.82] },
  black_wood: { lights: ['wa_cur_brazier', { s: 1.05 }], up: ['sc_ivy', { v: 1 }], fallen: RUBBLE, mist: [0.5, 0.22, 0.2] },
  pale_lattice: { lights: ['sc_dream_lamp', { glow: 'purple' }], bank: ['sc_bank', { v: 0 }], fallen: RUBBLE, mist: [0.66, 0.6, 0.72] },
  piping_dark: { lights: ['sc_dream_lamp', { glow: 'green' }], bank: ['sc_bank', { v: 2 }], fallen: RUBBLE, mist: [0.42, 0.46, 0.26] },
  spheres: { lights: fire('sickly'), bank: ['sc_bank', { v: 2 }], fallen: RUBBLE, mist: [0.3, 0.5, 0.52] },
  court_centre: { lights: fire('violet'), bank: ['sc_bank', { v: 2 }], fallen: RUBBLE, mist: [0.52, 0.28, 0.38] },
};
const FALLBACK: RealmDress = { lights: POST, fallen: STONES, mist: [0.46, 0.48, 0.56] };

const HUES: Readonly<Record<Glow, Vec3>> = { magenta: [1, 0.32, 0.72], purple: [0.72, 0.42, 1], green: [0.42, 1, 0.5] };

/** What lies about by what goes on there: what was read, what was hidden, what was eaten, what was lit, what will not lie still. */
const LITTER: Readonly<Record<MonumentDef['kind'], readonly Set[]>> = {
  tale: [['lb_sheets', { s: 1.2 }], ['bookpile', {}], ['lantern', { lit: 'lamp', flame: 0.7 }], ['lb_sheets', { s: 1 }], ['sc_boards', {}]],
  hoard: [['fh_crate', { s: 1.2 }], ['sc_boards', {}], ['tp_vase_3', { s: 0.7 }], ['fh_trunk', { s: 1.1 }], ['fh_crate', { s: 0.9 }]],
  den: [['sc_bone_drift', {}], ['bn_ribcage', { s: 1.3 }], ['bn_leg', {}], ['bn_pile_skull', { s: 0.7 }], ['bn_spine', { s: 1.1 }]],
  rite: [['sc_candles', { v: 0 }], ['sc_candles', { v: 2, s: 1.2 }], ['bowl', {}], ['sc_candles', { v: 2 }], ['bn_pile_skull', { s: 0.6 }]],
  anomaly: [['sc_fused', {}], ['sc_fused', { s: 1.3 }], ['sc_prints', { v: 1 }], ['sc_fused', { s: 0.8 }]],
};

const MASONRY = /^work_(wall|belfry|drum|lighthouse|star|twist)$/;
const ROUND = /^work_(drum|lighthouse|star|twist)$/;

/** How high the ground stands over the site at (a, c), as its blueprint heaped and dug it; none on a slope of it, or within `by` metres of one. */
function floorAt(k: SceneKit, a: number, c: number, by = 0.6): number | null {
  const p = k.at(a, c);
  let y = 0;
  for (const q of k.pads) {
    if (q.kind !== 'shape') continue;
    const d = q.shape.dist(p.x, p.z);
    if (d < -by) y = q.level - k.site.y;
    else if (d < q.blend + by) return null;
  }
  return y;
}
/** Is there a drift at (a, c) already? What falls there would lie under it. */
const banked = (k: SceneKit, a: number, c: number): boolean => {
  const p = k.at(a, c);
  return k.props.some((q) => {
    if (q.set?.id !== 'sc_bank') return false;
    const [dx, dz, cs, sn] = [p.x - q.x, p.z - q.z, Math.cos(q.yaw), Math.sin(q.yaw)];
    return Math.abs(dx * cs - dz * sn) < q.w + 0.3 && Math.abs(dx * sn + dz * cs) < q.d + 0.3;
  });
};
/** What stands though no one is stopped by it: a wheel in its race, a car's body, a flume. */
const STANDS = /^work_(wheel|wall|gable|mole|skiff|galley)$/;
/** How far past its own measure a piece's foot is spread: a lighthouse sweeps out to its steps. */
const spread = (p: Prop): number => (p.set?.id === 'work_lighthouse' ? 1.2 : 1);
/** Does anything stand at (a, c) (overhead or underfoot apart)? */
const taken = (k: SceneKit, a: number, c: number, r: number, but?: Prop): boolean => {
  const p = k.at(a, c);
  if ([...k.posts, k.chestAt, k.flaskAt].some((q) => q && Math.hypot(q.x - p.x, q.z - p.z) < r + 0.7)) return true;
  return k.props.some((q) => {
    if (q === but || (q.set?.walk && !STANDS.test(q.set.id)) || q.y - k.site.y - (floorAt(k, a, c, 0) ?? 0) > 1.5) return false;
    const [dx, dz] = [p.x - q.x, p.z - q.z];
    const [cs, sn] = [Math.cos(q.yaw), Math.sin(q.yaw)];
    const [lx, lz] = [Math.abs(dx * cs - dz * sn) - q.w * spread(q), Math.abs(dx * sn + dz * cs) - Math.max(q.d, 0.05) * spread(q)];
    return Math.hypot(Math.max(0, lx), Math.max(0, lz)) < r;
  });
};

/** The feet of its walls: what has grown, banked or fallen there, a side at a time. */
function feet(k: SceneKit, dress: RealmDress): void {
  const built = k.props.filter((p) => p.set && !p.set.walk && MASONRY.test(p.set.id) && p.h > 1.8);
  for (const p of built) {
    const round = ROUND.test(p.set!.id);
    const sides = p.set!.id === 'work_wall' ? [1, -1] : [0, 1, 2, 3];
    for (const side of sides) {
      const [turn, along, out] = p.set!.id === 'work_wall' ? [side > 0 ? 0 : Math.PI, p.w, p.d] : [(side * Math.PI) / 2, p.w * (round ? 0.5 : 0.8), p.w * spread(p)];
      const yaw = p.yaw + turn; // the way this face looks
      const spots = Math.max(1, Math.round(along / 2.4));
      for (let i = 0; i < spots; i++) {
        const t = ((i + 0.5) / spots) * 2 - 1;
        const at = (off: number, slide: number): readonly [number, number] => {
          const x = Math.cos(yaw) * slide + Math.sin(yaw) * (out + off);
          const z = -Math.sin(yaw) * slide + Math.cos(yaw) * (out + off);
          return k.frame(p.x + x, p.z + z);
        };
        const degrees = ((Math.atan2(k.site.front.x, k.site.front.z) - yaw) * 180) / Math.PI;
        const chance = k.rng();
        const wide = Math.min(along / spots, 2.6) * 0.94;
        const [fa, fc] = at(0.9, t * along);
        const y = floorAt(k, fa, fc, 0.2);
        if (y === null || Math.abs(y - p.y) > 0.2 || Math.hypot(fa, fc) > k.radius - 1.5) continue; // (nothing under it here, or it stands on another's head)
        if (dress.up && !round && chance < 0.42 && wide > 0.6 && p.set!.v !== 2) { // (not over a window)
          const [a, c] = at(0.13, t * along);
          const tall = Math.min(p.h * 0.92, 2 + k.rng() * 4);
          if ([-0.8, 0, 0.8].some((s) => taken(k, ...at(0.4, t * along + s * wide), 0.05, p))) continue; // (another wall stands against it here: none would see it)
          k.put(dress.up[0], a, c, { ...dress.up[1], size: [wide, 0.16, tall], face: degrees, y, walk: true });
        } else if (dress.bank && chance < 0.55 && wide > 0.6) {
          const d = 0.6 + k.rng() * 0.5;
          const [a, c] = at(round ? d - 0.35 : d + 0.06, t * along);
          if (banked(k, a, c) || [-0.8, 0, 0.8].some((s) => taken(k, ...at(d, t * along + s * wide), 0.05, p))) continue;
          k.put(dress.bank[0], a, c, { ...dress.bank[1], size: [wide * 1.05, d, 0.4 + k.rng() * 0.6], face: degrees, y, walk: true });
        }
        if (k.rng() < 0.4) {
          const [id, o] = dress.fallen[Math.floor(k.rng() * dress.fallen.length)]!;
          const [a, c] = at(0.55 + k.rng() * 0.7, t * along + (k.rng() - 0.5) * 1.4);
          if (floorAt(k, a, c, 0.2) === y && !taken(k, a, c, 0.35) && !banked(k, a, c)) k.put(id, a, c, { ...o, face: k.rng() * 360, y: y - 0.1, floor: y, walk: true });
        }
      }
    }
  }
}

/** Two lights on the way in, at the first place out from its floor where both have room. */
function lights(k: SceneKit, dress: RealmDress): void {
  const edge = Math.min(k.radius - 1.5, k.paved ?? k.radius * 0.7);
  for (let a = edge; a > edge * 0.4; a -= 1.2) for (const c of [2.9, 3.8, 5]) {
    const floors = [c, -c].map((q) => floorAt(k, a, q, 1));
    if (floors[0] === null || floors[0] !== floors[1] || [c, -c].some((q) => taken(k, a, q, 1.1))) continue;
    for (const s of [1, -1]) k.put(dress.lights[0], a, s * c, { ...dress.lights[1], face: s * 90, y: floors[0]! });
    return;
  }
}

/** Dresses a monument that its blueprint has stood. */
export function dressMonument(k: SceneKit, def: MonumentDef): void {
  const dress = REALMS[def.region] ?? FALLBACK;
  const [r, tall] = [k.radius, k.props.reduce((h, p) => Math.max(h, p.y + p.h), 6)];
  lights(k, dress);
  feet(k, dress);
  const heart = k.chestAt ? k.frame(k.chestAt.x, k.chestAt.z) : ([0, 0] as const);
  const litter = LITTER[def.kind];
  k.strew(litter.length + 2, 1.7, Math.min(6, r * 0.4), (a, c, i) => {
    const y = floorAt(k, a, c, 0.3);
    if (y === null || Math.hypot(a, c) > r - 2 || taken(k, a, c, 0.7)) return;
    const [id, o] = litter[i % litter.length]!;
    k.put(id, a, c, { ...o, face: k.rng() * 360, y, floor: y, walk: true });
  }, { at: heart, gap: 0.5, apart: 1.1, way: 0 });
  const [key, reach] = [7 + tall * 0.35, 2.6 + tall * 0.03]; // (a tower's is the stronger and the higher: it fell short of all but its foot)
  k.moon(r * 0.85, r * 0.42, Math.min(20, 5 + tall * 0.42), key, reach); // on its front, from one side, so what stands proud of it throws its shade across
  k.moon(-r * 0.3, -r * 0.6, Math.min(24, tall * 0.8), key * 0.45, reach * 0.9);
  k.mist(0, 0, r * 0.75, { colour: dress.mist, rate: 3.2, size: [2.2, 4.2], alpha: 0.1 });
  const hue = def.monument.glow;
  if (!hue) return;
  k.motes(0, 0, r * 0.5, HUES[hue], { rate: 4, y: [0.3, 5] });
  k.glow(heart[0], heart[1], hue, 3.4, 0.75, 1.9);
}
